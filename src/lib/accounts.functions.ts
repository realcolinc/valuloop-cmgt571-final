import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { registrationSchema, usernameSchema } from "./account-rules";
export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: storedProfile, error } = await context.supabase
      .from("profiles")
      .select("id,username,birthday,email,completed")
      .eq("id", context.userId)
      .single();
    if (error) throw new Error("Could not load your profile.");
    const { data: auth } = await context.supabase.auth.getUser(context.accessToken);
    const metadataProfile = registrationSchema.safeParse(
      auth.user?.user_metadata?.["valuloop_profile"],
    );
    const profile =
      !storedProfile.completed &&
      metadataProfile.success &&
      auth.user?.email?.toLowerCase() === metadataProfile.data.email
        ? {
            ...storedProfile,
            username: metadataProfile.data.username,
            birthday: metadataProfile.data.birthday,
            email: metadataProfile.data.email,
            completed: true,
          }
        : storedProfile;
    const hasAdmin = Boolean(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
    const canConnectMail = Boolean(
      hasAdmin &&
      (process.env["APP_USER_CONNECTION_KEY_SECRET"] ||
        (process.env["LOVABLE_API_KEY"] &&
          (process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"] ||
            process.env["MICROSOFT_OUTLOOK_APP_USER_CONNECTOR_CLIENT_API_KEY"]))),
    );
    let connection: { id: string; email: string; connector_id: string }[] = [];
    // Local exports do not receive Lovable's server-only secrets. A completed
    // account can still sign in and read its RLS-protected subscription data;
    // connected-mail management simply stays unavailable until those secrets
    // are configured on the deployment.
    if (hasAdmin) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const result = await supabaseAdmin
        .from("app_user_connections")
        .select("id,email,connector_id")
        .eq("user_id", context.userId);
      if (result.error) throw new Error("Could not load your email connection.");
      connection = result.data ?? [];
    }
    return {
      profile,
      connections: connection ?? [],
      connection: connection?.[0] ?? null,
      capabilities: { mailConnection: canConnectMail },
    };
  });
export const checkUsername = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: string) => usernameSchema.parse(v))
  .handler(async ({ data, context }) => {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { available: true };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("username", data.replace(/_/g, "\\_"))
      .maybeSingle();
    if (error) throw new Error("Could not check username.");
    return { available: !row || row.id === context.userId };
  });
export const completeProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => registrationSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: auth, error } = await context.supabase.auth.getUser(context.accessToken);
    if (error || auth.user?.email?.toLowerCase() !== data.email)
      throw new Error("Use your signed-in email.");
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      const url = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
      const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
      if (!url || !key) throw new Error("Supabase is not configured.");
      const response = await fetch(`${url}/auth/v1/user`, {
        method: "PUT",
        headers: {
          apikey: key,
          Authorization: `Bearer ${context.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: {
            ...(auth.user.user_metadata ?? {}),
            valuloop_profile: data,
          },
        }),
      });
      if (!response.ok) throw new Error("Could not save your profile.");
      return { ok: true, storage: "auth_metadata" as const };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const canConnectMail = Boolean(
      process.env["LOVABLE_API_KEY"] &&
      (process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"] ||
        process.env["MICROSOFT_OUTLOOK_APP_USER_CONNECTOR_CLIENT_API_KEY"]),
    );
    let provider = auth.user.app_metadata?.["provider"] === "azure" ? "microsoft" : "google";
    if (canConnectMail) {
      const { data: connection } = await supabaseAdmin
        .from("app_user_connections")
        .select("email,connector_id")
        .eq("user_id", context.userId)
        .eq("email", data.email)
        .limit(1)
        .maybeSingle();
      if (!connection || connection.email.toLowerCase() !== data.email)
        throw new Error("Connect your email before completing registration.");
      provider = connection.connector_id === "google_mail" ? "google" : "microsoft";
    }
    const { error: saveError } = await supabaseAdmin
      .from("profiles")
      .update({
        ...data,
        provider,
        completed: true,
      })
      .eq("id", context.userId);
    if (saveError?.code === "23505") throw new Error("Username taken");
    if (saveError) throw new Error("Could not save your profile.");
    return { ok: true };
  });
