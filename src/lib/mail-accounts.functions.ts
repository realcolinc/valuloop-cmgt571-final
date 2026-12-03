import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { connectorSchema, mailScopes } from "./mail-providers";
import { normalizeEmail } from "./account-rules";
const GATEWAY = "https://connector-gateway.lovable.dev";

export const finishDirectGoogleMailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        expectedEmail: z.string().transform(normalizeEmail).pipe(z.string().email()),
        accessToken: z.string().min(20).max(8192),
        refreshToken: z.string().min(20).max(8192).nullable().optional(),
        expiresIn: z.number().int().min(60).max(86400).optional(),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const profileResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
      headers: { Authorization: `Bearer ${data.accessToken}` },
    });
    if (!profileResponse.ok) {
      throw new Error(
        profileResponse.status === 401 || profileResponse.status === 403
          ? "Gmail permission was not granted. Please reconnect and allow read-only access."
          : "Could not verify this Gmail account.",
      );
    }
    const mailbox = z
      .object({ emailAddress: z.string().email() })
      .parse(await profileResponse.json()).emailAddress;
    if (normalizeEmail(mailbox) !== data.expectedEmail) {
      return { ok: false as const, email: mailbox };
    }

    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { encryptConnectionKey } = await import("./connectionKeyCrypto.server");
    const { encodeDirectGoogleCredential } = await import("./direct-google-mail.server");
    const credential = encodeDirectGoogleCredential({
      kind: "direct_google_oauth",
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? null,
      expiresAt: Date.now() + (data.expiresIn ?? 3300) * 1000,
    });
    const { data: connection, error: save } = await db
      .from("app_user_connections")
      .upsert(
        {
          user_id: context.userId,
          connector_id: "google_mail",
          email: normalizeEmail(mailbox),
          connection_key_ciphertext: encryptConnectionKey(credential),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,connector_id,email" },
      )
      .select("id")
      .single();
    if (save) throw new Error("Could not save your Gmail connection.");
    if (!connection) throw new Error("Could not save your Gmail connection.");
    await db.from("mail_sync_state").upsert(
      {
        user_id: context.userId,
        connector_id: "google_mail",
        connection_id: connection.id,
        reconnect_required: false,
        error: null,
        phase: "idle",
      },
      { onConflict: "user_id,connection_id" },
    );
    return { ok: true as const, email: mailbox, connectionId: connection.id };
  });
export const startMailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        connectorId: connectorSchema,
        expectedEmail: z.string().transform(normalizeEmail).pipe(z.string().email()),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const clientAPIKey =
      process.env[
        data.connectorId === "google_mail"
          ? "GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"
          : "MICROSOFT_OUTLOOK_APP_USER_CONNECTOR_CLIENT_API_KEY"
      ];
    if (!clientAPIKey) throw new Error("Email connection is not configured.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const state = crypto.randomUUID();
    const { error } = await db.from("mail_oauth_attempts").insert({
      state,
      user_id: context.userId,
      connector_id: data.connectorId,
      expected_email: data.expectedEmail,
    });
    if (error) throw new Error("Could not start email connection.");
    const request = getRequest(),
      url = new URL(request.url);
    const host = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL(
      "/api/public/oauth/google/return",
      host ? `https://${host}` : url.origin,
    );
    returnUrl.searchParams.set("attempt", state);
    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const result = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY,
      connectorId: data.connectorId,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl: returnUrl.toString(),
      credentialsConfiguration: {
        scopes: mailScopes(data.connectorId),
        ...(data.connectorId === "microsoft_outlook"
          ? { domain_hint: "none", prompt: "select_account" }
          : {}),
      },
    });
    return { ...result, state };
  });
export const finishMailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ code: z.string().min(1).max(4096), state: z.string().uuid() }).parse(v),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    // Consume the attempt atomically, and scope it to the verified caller before redeeming a code.
    const { data: attempt, error } = await db
      .from("mail_oauth_attempts")
      .delete()
      .eq("state", data.state)
      .eq("user_id", context.userId)
      .gt("expires_at", new Date().toISOString())
      .select("connector_id,expected_email")
      .maybeSingle();
    if (error || !attempt) throw new Error("Email connection expired. Please try again.");
    const id = connectorSchema.parse(attempt.connector_id);
    const { exchangeAppUserOAuthCode, callAsAppUser, disconnectAppUser } =
      await import("@/integrations/lovable/appUserConnector");
    const { connectorId, connectionAPIKey } = await exchangeAppUserOAuthCode(GATEWAY, data.code);
    if (connectorId !== id) throw new Error("Wrong email provider.");
    const res = await callAsAppUser({
      gatewayBaseUrl: GATEWAY,
      connectorId,
      connectionAPIKey,
      path:
        id === "google_mail" ? "/gmail/v1/users/me/profile" : "/me?$select=mail,userPrincipalName",
      requiredScopes: mailScopes(id),
    });
    if (!res.ok) throw new Error(`Mailbox verification failed (${res.status}). Please try again.`);
    const raw: unknown = await res.json();
    const mailbox =
      id === "google_mail"
        ? z.object({ emailAddress: z.string().email() }).parse(raw).emailAddress
        : (() => {
            const m = z
              .object({ mail: z.string().nullable(), userPrincipalName: z.string() })
              .parse(raw);
            return z
              .string()
              .email()
              .parse(m.mail ?? m.userPrincipalName);
          })();
    if (normalizeEmail(mailbox) !== attempt.expected_email) {
      await disconnectAppUser({ gatewayBaseUrl: GATEWAY, connectorId, connectionAPIKey });
      return { ok: false as const, email: mailbox };
    }
    const { encryptConnectionKey } = await import("./connectionKeyCrypto.server");
    const { data: connection, error: save } = await db
      .from("app_user_connections")
      .upsert(
        {
          user_id: context.userId,
          connector_id: connectorId,
          email: normalizeEmail(mailbox),
          connection_key_ciphertext: encryptConnectionKey(connectionAPIKey),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,connector_id,email" },
      )
      .select("id")
      .single();
    if (save) throw new Error("Could not save your email connection.");
    if (!connection) throw new Error("Could not save your email connection.");
    await db.from("mail_sync_state").upsert(
      {
        user_id: context.userId,
        connector_id: id,
        connection_id: connection.id,
        reconnect_required: false,
        error: null,
        phase: "idle",
      },
      { onConflict: "user_id,connection_id" },
    );
    return { ok: true as const, email: mailbox, connectionId: connection.id };
  });
export const disconnectMail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ connectionId: z.string().uuid() }).parse(v))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await db
      .from("app_user_connections")
      .select("connection_key_ciphertext,connector_id")
      .eq("id", data.connectionId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Could not load email connection.");
    if (row) {
      const { decryptConnectionKey } = await import("./connectionKeyCrypto.server");
      const decrypted = decryptConnectionKey(row.connection_key_ciphertext);
      const { parseDirectGoogleCredential } = await import("./direct-google-mail.server");
      const direct = parseDirectGoogleCredential(decrypted);
      if (!direct.success) {
        const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
        await disconnectAppUser({
          gatewayBaseUrl: GATEWAY,
          connectorId: connectorSchema.parse(row.connector_id),
          connectionAPIKey: decrypted,
        });
      }
      const { error: removed } = await db
        .from("app_user_connections")
        .delete()
        .eq("id", data.connectionId)
        .eq("user_id", context.userId);
      if (removed) throw new Error("Could not disconnect email.");
    }
    return { ok: true };
  });
