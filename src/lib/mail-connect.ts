import { startMailConnect, finishMailConnect } from "./mail-accounts.functions";
import type { MailConnector } from "./mail-providers";
import { supabase } from "@/integrations/supabase/client";
export const MAIL_DENIED = "ValuLoop needs read-only email access to find your subscriptions.";
export async function connectMail(connectorId: MailConnector, expectedEmail: string) {
  if (connectorId === "google_mail") {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const appSession = sessionData.session;
    if (sessionError || !appSession) {
      throw new Error("Sign in to ValuLoop again before connecting another Gmail account.");
    }
    sessionStorage.setItem(
      "valuloop-gmail-connect",
      JSON.stringify({
        expectedEmail,
        startedAt: Date.now(),
        appUserId: appSession.user.id,
        appAccessToken: appSession.access_token,
        appRefreshToken: appSession.refresh_token,
      }),
    );
    sessionStorage.setItem("valuloop-mail-return", "profile");
    const options = {
      redirectTo: window.location.origin,
      scopes: "openid email profile https://www.googleapis.com/auth/gmail.readonly",
      queryParams: {
        access_type: "offline",
        prompt: "consent select_account",
        include_granted_scopes: "true",
        login_hint: expectedEmail,
      },
    };
    // Gmail consent is separate from the ValuLoop login identity. The OAuth
    // callback can temporarily expose the selected Gmail as the current auth
    // session, so the original ValuLoop session above is restored before any
    // connection is saved.
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options });
    if (error) {
      sessionStorage.removeItem("valuloop-gmail-connect");
      sessionStorage.removeItem("valuloop-mail-return");
      throw error;
    }
    return await new Promise<Awaited<ReturnType<typeof finishMailConnect>>>(() => {});
  }
  // Standalone consent uses a full-page redirect; only the embedded preview needs a popup.
  if (window.top === window.self) {
    const { authorizationUrl } = await startMailConnect({ data: { connectorId, expectedEmail } });
    window.location.assign(authorizationUrl);
    return await new Promise<Awaited<ReturnType<typeof finishMailConnect>>>(() => {});
  }
  const popup = window.open("", "valuloop-mail", "width=600,height=720");
  if (!popup) throw new Error("Allow popups to connect your email.");
  try {
    const { authorizationUrl, state } = await startMailConnect({
      data: { connectorId, expectedEmail },
    });
    const code = await new Promise<string>((resolve, reject) => {
      const cleanup = () => {
        window.removeEventListener("message", onMessage);
        clearInterval(poll);
        clearTimeout(timeout);
      };
      const onMessage = (event: MessageEvent) => {
        if (
          event.origin !== window.location.origin ||
          event.source !== popup ||
          event.data?.connectorId !== connectorId ||
          event.data?.attempt !== state
        )
          return;
        if (
          !["appUserConnectorOAuthComplete", "appUserConnectorOAuthFailed"].includes(
            event.data?.type,
          )
        )
          return;
        cleanup();
        if (
          event.data.type === "appUserConnectorOAuthComplete" &&
          typeof event.data.code === "string"
        )
          resolve(event.data.code);
        else reject(new Error(MAIL_DENIED));
      };
      window.addEventListener("message", onMessage);
      const poll = window.setInterval(() => {
        if (popup.closed) {
          cleanup();
          reject(new Error(MAIL_DENIED));
        }
      }, 500);
      const timeout = window.setTimeout(() => {
        cleanup();
        popup.close();
        reject(new Error("Email connection timed out. Please try again."));
      }, 300000);
      popup.location.href = authorizationUrl;
    });
    return await finishMailConnect({ data: { code, state } });
  } finally {
    popup.close();
  }
}
