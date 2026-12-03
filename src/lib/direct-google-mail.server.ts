import { z } from "zod";

const directGoogleCredentialSchema = z.object({
  kind: z.literal("direct_google_oauth"),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1).nullable(),
  expiresAt: z.number().int().positive(),
});

export type DirectGoogleCredential = z.infer<typeof directGoogleCredentialSchema>;

export function encodeDirectGoogleCredential(value: DirectGoogleCredential) {
  return JSON.stringify(value);
}

export function parseDirectGoogleCredential(value: string) {
  try {
    return directGoogleCredentialSchema.safeParse(JSON.parse(value));
  } catch {
    return directGoogleCredentialSchema.safeParse(null);
  }
}

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(1).optional(),
});

export async function refreshDirectGoogleCredential(credential: DirectGoogleCredential) {
  if (credential.expiresAt > Date.now() + 5 * 60 * 1000) return credential;
  if (!credential.refreshToken) throw new Error("RECONNECT");

  const clientId = process.env["GOOGLE_OAUTH_CLIENT_ID"];
  const clientSecret = process.env["GOOGLE_OAUTH_CLIENT_SECRET"];
  if (!clientId || !clientSecret) throw new Error("RECONNECT");

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: credential.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) throw new Error("RECONNECT");
  const token = tokenResponseSchema.parse(await response.json());
  return {
    kind: "direct_google_oauth" as const,
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? credential.refreshToken,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
}

export async function directGoogleRequest(
  credential: DirectGoogleCredential,
  path: string,
  init?: RequestInit,
) {
  if (!path.startsWith("/gmail/v1/") && path !== "/batch/gmail/v1") {
    throw new Error("Invalid Gmail API path");
  }
  if (credential.expiresAt <= Date.now()) throw new Error("RECONNECT");
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${credential.accessToken}`);
  return fetch(`https://gmail.googleapis.com${path}`, { ...init, headers });
}
