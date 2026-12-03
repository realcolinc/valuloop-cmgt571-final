import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/oauth/google/return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const success = url.searchParams.get("success") === "true";
        const code = url.searchParams.get("code");
        const result = {
          type: success && code ? "appUserConnectorOAuthComplete" : "appUserConnectorOAuthFailed",
          connectorId: url.searchParams.get("connector_id"),
          code: success ? code : null,
          attempt: url.searchParams.get("attempt"),
        };
        const safe = JSON.stringify(result).replace(/</g, "\\u003c");
        return new Response(
          `<!doctype html><html><head><title>ValuLoop — Email connection</title></head><body><p>${success && code ? "Finishing Email connection…" : "Email access was not connected. Return to ValuLoop to try again."}</p><script>if(window.opener){window.opener.postMessage(${safe},window.location.origin);window.close();}else{const r=${safe};const p=new URLSearchParams({mail_result:r.type,mail_attempt:r.attempt??"",mail_code:r.code??""});window.location.replace("/#"+p.toString());}</script></body></html>`,
          {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
              "Referrer-Policy": "no-referrer",
            },
          },
        );
      },
    },
  },
});
