import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/gmail-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { syncGmailStep } = await import("@/lib/gmail-sync.server");
        const { data: connections, error } = await supabaseAdmin
          .from("app_user_connections")
          .select("id,user_id,connector_id")
          .in("connector_id", ["google_mail", "microsoft_outlook"]);
        if (error)
          return Response.json({ error: "Could not load connected accounts" }, { status: 500 });
        const { data: states, error: stateError } = await supabaseAdmin
          .from("mail_sync_state")
          .select("user_id,connection_id,connector_id,last_synced_at,reconnect_required,phase");
        if (stateError)
          return Response.json({ error: "Could not load sync state" }, { status: 500 });
        const candidates = (connections ?? [])
          .filter(
            (c) =>
              !states?.find((s) => s.user_id === c.user_id && s.connection_id === c.id)
                ?.reconnect_required,
          )
          .filter((c) => {
            const s = states?.find((s) => s.user_id === c.user_id && s.connection_id === c.id);
            return (
              s?.phase !== "error" &&
              (s?.phase === "running" ||
                !s?.last_synced_at ||
                Date.now() - new Date(s.last_synced_at).getTime() > 86400000)
            );
          })
          .slice(0, 5);
        for (const c of candidates) {
          const { connectorSchema } = await import("@/lib/mail-providers");
          const id = connectorSchema.safeParse(c.connector_id);
          if (id.success) await syncGmailStep(c.user_id, true, id.data, false, c.id);
        }
        return Response.json({ processed: candidates.length });
      },
    },
  },
});
