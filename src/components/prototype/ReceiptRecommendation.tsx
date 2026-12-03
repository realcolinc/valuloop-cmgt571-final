import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { saveReceiptContext } from "@/lib/receipt-context.functions";
import { CancellationProgress } from './CancellationProgress';
import { contextPurposes, recommendation, type Decision } from "@/lib/receipt-recommendations";
import { receiptPaymentMethod } from "@/lib/subscription-rules";
import { receiptPresentation } from '@/lib/receipt-presentation';
import type { getSubscriptions } from "@/lib/subscriptions.functions";
type Data = Awaited<ReturnType<typeof getSubscriptions>>;
type Sub = Data["subscriptions"][number];
const dollars = (n: number | null, c = "USD") =>
  n === null
    ? "Unknown"
    : new Intl.NumberFormat("en-US", { style: "currency", currency: c }).format(n / 100);
const day = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export function ReceiptRecommendation({
  sub,
  all,
  evidence,
  prices,
  refresh,
}: {
  sub: Sub;
  all: Sub[];
  evidence: Data["evidence"];
  prices: Data["prices"];
  refresh: () => Promise<void>;
}) {
  const save = useServerFn(saveReceiptContext);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<Decision | null>(null);
  const r = recommendation(sub, all, prices);
  const preset = receiptPresentation(sub);
  async function persist(fields: {
    mustKeep?: boolean;
    purposes?: typeof sub.context_purposes;
    decision?: Decision;
    approved?: boolean;
  }) {
    setBusy(true);
    setError("");
    try {
      await save({ data: { id: sub.id, ...fields } });
      await refresh();
      if (fields.decision) {
        setNotice(
          fields.decision === "keep"
            ? "Saved. We'll check again before the next renewal."
            : "Decision saved. Nothing has been changed with your provider.",
        );
      }
    } catch {
      setError("Could not save your choice. Try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!sub.recommendation_updated_at) void persist({});
  }, [sub.id]);
  useEffect(()=>{
    const resume=(event:Event)=>{const detail=(event as CustomEvent).detail;if(detail?.subscription===sub.id)setConfirm(detail.kind);};
    window.addEventListener('valuloop-continue-action',resume);
    return ()=>window.removeEventListener('valuloop-continue-action',resume);
  },[sub.id]);
  const card = "rounded-[22px] border border-foreground/15 bg-card p-3.5 shadow-card";
  return (
    <div className="pb-4">
      <h2 className="mb-2 mt-6 text-sm font-semibold text-muted-foreground">Your context</h2>
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold">Must keep</p>
            <p className="text-xs text-muted-foreground">
              Protect this subscription from change recommendations.
            </p>
          </div>
          <Switch
            aria-label="Must keep"
            checked={sub.must_keep}
            disabled={busy}
            onCheckedChange={(mustKeep) => void persist({ mustKeep })}
          />
        </div>
        <p className="mt-4 text-xs font-bold">What is it important for?</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {contextPurposes.map((p) => (
            <Button
              key={p}
              variant="outline"
              disabled={busy}
              aria-pressed={sub.context_purposes.includes(p)}
              className={`min-h-9 h-auto rounded-full px-3 text-xs font-bold ${sub.context_purposes.includes(p) ? "border-primary bg-primary text-primary-foreground" : "bg-background"}`}
              onClick={() =>
                void persist({
                  purposes: sub.context_purposes.includes(p)
                    ? sub.context_purposes.filter((x) => x !== p)
                    : [...sub.context_purposes, p],
                })
              }
            >
              {p}
            </Button>
          ))}
        </div>
      </section>
      <h2 className="mb-2 mt-6 text-sm font-semibold text-muted-foreground">Estimates</h2>
      <section className={`${card} flex items-center gap-4`}>
        <div className="relative grid size-16 shrink-0 place-items-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${r.score * 0.974} 100`}
              className="text-foreground"
            />
          </svg>
          <span className="text-lg font-bold">{r.score}</span>
        </div>
        <div>
          <p className="text-sm font-semibold">Value Score {r.score}/100</p>
          <p className="text-xs text-muted-foreground">
            Based on price, overlap, and your context. Usage not measured yet.
          </p>
        </div>
      </section>
      <div className="mb-2 mt-6 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1 text-sm font-semibold text-ai">
          <Sparkles className="size-3.5" />
          AI recommendation
        </h2>
        <span className="text-xs text-muted-foreground">
          Updated {day(sub.recommendation_updated_at ?? new Date().toISOString())}
        </span>
      </div>
      <section className="rounded-[22px] border border-ai/30 bg-ai-soft/60 p-3.5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase text-ai">Review outcome</p>
          <span className="rounded-full border border-primary/50 px-2 py-0.5 text-[10px] font-extrabold text-primary">
            {r.decision === "keep" ? "Keep" : "Review a change"}
          </span>
        </div>
        <p className="mt-1 text-lg font-bold">{r.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{r.explanation}</p>
        <div className="mt-3 flex items-center justify-between gap-2 rounded-full bg-card p-3">
          <span className="text-sm">Estimated future impact</span>
          <span className="shrink-0 text-sm font-bold text-success">
            {r.impact > 0 ? "Up to " : ""}
            {dollars(r.impact)}/yr
          </span>
        </div>
        {r.impact > 0 && (
          <p className="mt-1 text-xs text-muted-foreground">
            If the difference is not tax. Estimate only, not confirmed savings.
          </p>
        )}
        <p className="mt-3 text-xs font-semibold">What you may lose</p>
        <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
          {r.losses.map((l) => (
            <li key={l} className="flex gap-1.5">
              <Info className="mt-0.5 size-3 shrink-0" />
              {l}
            </li>
          ))}
        </ul>
        <details className="mt-3 rounded-full border border-foreground/10 bg-card p-3 text-xs open:rounded-[22px]">
          <summary className="cursor-pointer font-extrabold text-primary">
            Why this suggestion?
          </summary>
          <div className="mt-2 space-y-2 text-muted-foreground">
            <p>
              Rule:{" "}
              {sub.must_keep
                ? "Must keep overrides change recommendations"
                : r.decision === "keep"
                  ? "Keep when no supported price reduction is indicated"
                  : "Review a plan price difference; never assume it is avoidable tax"}
              .
            </p>
            <p>
              Monthly receipt price: {dollars(r.monthly, sub.currency ?? "USD")}. Listed price:{" "}
              {dollars(r.listed, sub.currency ?? "USD")}. Annual difference: {dollars(r.impact)}.
            </p>
            <p>
              Same-category active overlap: {r.overlap}. Selected context:{" "}
              {sub.context_purposes.join(", ") || "None"}. Must keep: {sub.must_keep ? "Yes" : "No"}
              .
            </p>
            <p>
              Score: base 70; listed-price comparison +10 or −20; each overlap −10 (up to 3); each
              selected context +4; Must keep +30; bounded to 0–100.
            </p>
            {r.official && (
              <a
                className="text-primary underline"
                href={r.official.source_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Official listed price
              </a>
            )}
            <p>
              Usage not measured yet. Receipt evidence does not confirm your plan eligibility or
              tax.
            </p>
          </div>
        </details>
      </section>
      <h2 className="mb-2 mt-6 text-sm font-semibold text-muted-foreground">Evidence used</h2>
      <section className="divide-y overflow-hidden rounded-[22px] border border-foreground/15 bg-card shadow-card">
        {preset ? preset.entries.map(e => (
          <div key={e.date} className="px-4 py-2.5">
            <p className="text-xs font-semibold">Email receipt</p>
            <p className="text-xs text-muted-foreground">US{dollars(e.amount, e.currency)} via {e.payment} — {new Date(e.date+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}</p>
          </div>
        )) : evidence.map((e) => (
          <div key={e.id} className="px-4 py-2.5">
            <p className="text-xs font-semibold">{(/paypal/i.test(e.email_subject+e.snippet) ? "PayPal" : /apple/i.test(e.email_subject+e.snippet) ? "Apple" : /stripe/i.test(e.email_subject+e.snippet) ? "Stripe" : "Email")} receipt</p>
            <p className="text-xs text-muted-foreground">
              {dollars(e.receipt_amount, e.receipt_currency ?? sub.currency ?? "USD")} via{" "}
              {receiptPaymentMethod(e.snippet) ?? sub.billing_source.replace("_", " ")} ({day(e.email_date)}) ·{" "}
              {e.connector_id === "microsoft_outlook" || e.message_id.startsWith("outlook:")
                ? "Outlook"
                : "Gmail"}
            </p>
          </div>
        ))}
        <div className="px-4 py-2.5">
          <p className="text-xs font-semibold">Usage signal</p>
          <p className="text-xs text-muted-foreground">Not measured yet</p>
        </div>
      </section>
      <h2 className="mb-3 mt-6 text-sm font-semibold text-muted-foreground">Your decision</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {(["keep", "downgrade", "pause", "cancel"] as Decision[]).map((d) => (
          <Button
            key={d}
            disabled={busy}
            variant="outline"
            className={`relative h-12 rounded-full font-semibold ${r.decision === d ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 bg-card"} ${sub.must_keep && (d === "cancel" || d === "downgrade") ? "text-muted-foreground" : ""}`}
            onClick={() => (d === "keep" ? void persist({ decision: d }) : setConfirm(d))}
          >
            {d[0]?.toUpperCase()}
            {d.slice(1)}
            {r.decision === d && (
              <span className="absolute -top-2 right-2 rounded-full bg-success px-1.5 text-[10px] text-primary-foreground">
                Recommended
              </span>
            )}
          </Button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        AI suggests. You decide. Nothing happens without your approval.
      </p>
      {(notice || sub.user_decision) && (
        <p role="status" className="mt-3 text-xs text-primary">
          {notice ||
            (sub.user_decision === "keep"
              ? "Saved. We'll check again before the next renewal."
              : `Saved decision: ${sub.user_decision}. Nothing has been changed with your provider.`)}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs">
          {error}
        </p>
      )}
      <CancellationProgress sub={sub} confirm={confirm !== null && confirm !== 'keep'} kind={confirm === 'pause' || confirm === 'downgrade' ? confirm : 'cancel'} onClose={() => setConfirm(null)} />
    </div>
  );
}
