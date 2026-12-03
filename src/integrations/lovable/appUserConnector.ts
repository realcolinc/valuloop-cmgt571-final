/** Server-only; import only within server function handlers. */
function requireApiKey() {
  const key = process.env['LOVABLE_API_KEY'];
  if (!key) throw new Error("Email connection is not configured.");
  return key;
}
export async function authorizeAppUserOAuth(params: {gatewayBaseUrl: string; connectorId: string; appUserId: string; clientAPIKey: string; returnUrl: string; credentialsConfiguration?: Record<string, unknown>}) {
  const res = await fetch(`${params.gatewayBaseUrl}/api/v1/app-users/oauth2/authorize`, {method:"POST", headers:{Authorization:`Bearer ${requireApiKey()}`, "Content-Type":"application/json", "X-Client-Api-Key":params.clientAPIKey}, body:JSON.stringify({connector_id:params.connectorId, app_user_id:params.appUserId, return_url:params.returnUrl, credentials_configuration:params.credentialsConfiguration})});
  const text = await res.text();
  if (!res.ok) throw new Error(`Email authorization failed (${res.status}): ${text}`);
  const body = JSON.parse(text);
  if (typeof body.authorization_url !== "string") throw new Error("Email authorization URL missing.");
  return {authorizationUrl:body.authorization_url as string, sessionId:body.session_id ?? ""};
}
export async function exchangeAppUserOAuthCode(gatewayBaseUrl: string, code: string) {
  const res = await fetch(`${gatewayBaseUrl}/api/v1/app-users/oauth2/exchange`, {method:"POST", headers:{Authorization:`Bearer ${requireApiKey()}`, "Content-Type":"application/json"}, body:JSON.stringify({code})});
  const text = await res.text();
  if (!res.ok) throw new Error(`Email connection failed (${res.status}): ${text}`);
  const body = JSON.parse(text);
  if (typeof body.api_key !== "string" || typeof body.connector_id !== "string") throw new Error("Email connection response invalid.");
  return {connectionAPIKey:body.api_key as string, connectorId:body.connector_id as string};
}
export async function callAsAppUser(params: {gatewayBaseUrl:string; connectionAPIKey:string; connectorId:string; path:string; init?:RequestInit; requiredScopes?:string[]}) {
  const headers = new Headers(params.init?.headers);
  headers.set("Authorization", `Bearer ${requireApiKey()}`);
  headers.set("X-Connection-Api-Key", params.connectionAPIKey);
  if (params.requiredScopes?.length) headers.set("X-Lovable-Required-Scopes", params.requiredScopes.join(" "));
  return fetch(`${params.gatewayBaseUrl}/${params.connectorId}${params.path.startsWith("/") ? params.path : `/${params.path}`}`, {...params.init, headers});
}
export async function appUserReconnectRequired(res: Response) {
  if (res.status !== 401) return false;
  const body = await res.clone().json().catch(() => null) as {type?: unknown} | null;
  return typeof body?.type === "string" && body.type.startsWith("credential_");
}
export async function disconnectAppUser(params: {gatewayBaseUrl:string; connectionAPIKey:string; connectorId:string}) {
  const res = await fetch(`${params.gatewayBaseUrl}/api/v1/app-users/connection`, {method:"DELETE", headers:{Authorization:`Bearer ${requireApiKey()}`, "X-Connection-Api-Key":params.connectionAPIKey, "Content-Type":"application/json"}, body:JSON.stringify({connector_id:params.connectorId})});
  if (!res.ok) throw new Error(`Email disconnect failed (${res.status}): ${await res.text()}`);
}