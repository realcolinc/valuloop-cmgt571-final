import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Info,
  ShieldCheck,
  Pin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { managementDestination } from "@/lib/subscription-rules";
import { subscriptionActionStatus } from '@/lib/action-rules';
import type { getSubscriptions } from "@/lib/subscriptions.functions";
import { BrandLogo, brandKey } from "./Brand";
import { cleanSubscriptionIdentity } from "@/lib/subscription-identity";
import { hasRecommendationDetail } from "@/lib/receipt-recommendations";
import { ReceiptRecommendation } from "./ReceiptRecommendation";
import { CancellationProgress } from "./CancellationProgress";
import { useLiveSubscriptions } from "./LiveSubscriptions";
import { siClaude, siSpotify } from "simple-icons";

type Data = Awaited<ReturnType<typeof getSubscriptions>>;
type Subscription = Data["subscriptions"][number];
export function receiptName(sub: Pick<Subscription, "merchant" | "plan_name">) {
  const { merchant, plan } = cleanSubscriptionIdentity(sub.merchant, sub.plan_name);
  if (merchant === "bilibili" && plan) return `${merchant} – ${plan}`;
  return plan && plan.toLowerCase().includes(merchant.toLowerCase())
    ? plan
    : plan
      ? `${merchant} ${plan}`
      : merchant;
}
export function ReceiptLogo({ name, size = 36 }: { name: string; size?: number }) {
  const normalized = name.toLowerCase().replace(/[^a-z]/g, "");
  const official = normalized.startsWith("claude")
    ? siClaude
    : normalized.startsWith("spotify")
      ? siSpotify
      : null;
  if (official)
    return (
      <span
        className={`grid shrink-0 place-items-center bg-foreground ${size > 40 ? "size-14 rounded-[16px]" : "size-9 rounded-[10px]"}`}
      >
        <svg
          role="img"
          aria-label={`${official.title} logo`}
          viewBox="0 0 24 24"
          className={size > 40 ? "size-8" : "size-5"}
        >
          <path d={official.path} fill={`#${official.hex}`} />
        </svg>
      </span>
    );
  const key =
    ["chatgpt", "youtube", "applemusic", "icloud", "headspace", "duolingo"].find((k) =>
      normalized.startsWith(k),
    ) ?? brandKey(name);
  return key ? (
    <BrandLogo id={key} name={name} size={size} />
  ) : (
    <span
      role="img"
      aria-label={`${name} icon`}
      className={
        size > 40
          ? "grid size-14 shrink-0 place-items-center rounded-[16px] border bg-card text-xl font-bold"
          : "grid size-9 shrink-0 place-items-center rounded-[10px] border bg-card text-sm font-bold"
      }
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
function money(amount: number | null, currency: string | null) {
  if (amount === null || !currency) return "Unknown";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
  } catch {
    return "Unknown";
  }
}
function date(value: string | null, full = false) {
  return value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
        month: full ? "long" : "short",
        day: "numeric",
        ...(full ? { year: "numeric" as const } : {}),
      })
    : "Unknown";
}
export function ReceiptDetail({
  sub,
  evidence,
  onBack,
  onReview,
  onPin,
  pinBusy,
  pinError,
}: {
  sub: Subscription;
  evidence: Data["evidence"];
  onBack: () => void;
  onReview: () => void;
  onPin: (pinned: boolean) => void;
  pinBusy: boolean;
  pinError: string;
}) {
  const [sources, setSources] = useState(false);
  const [continueAction,setContinueAction]=useState<'cancel'|'pause'|'downgrade'|null>(null);
  const live = useLiveSubscriptions();
  const name = receiptName(sub);
  const destination = managementDestination(sub.billing_source, sub.merchant);
  const period = sub.period_days
    ? ` / ${sub.period_days} days`
    : sub.billing_period === "monthly"
      ? "/mo"
      : sub.billing_period === "yearly"
        ? "/yr"
        : sub.billing_period === "weekly"
          ? "/wk"
          : " · Unknown period";
  const facts = [
    ["Renews", `${sub.renewal_estimated ? "Est. " : ""}${date(sub.next_renewal_date)}`],
    [
      sub.record_kind === "payment_plan" ? "Remaining balance" : "Current price",
      sub.record_kind === "payment_plan"
        ? money(sub.remaining_balance, sub.currency)
        : `${money(sub.amount, sub.currency)}${period}`,
    ],
    ["Previous price", money(sub.previous_amount, sub.currency)],
    ["Measured usage", "Not measured yet"],
  ];
  return (
    <div className="pb-5 text-foreground">
      <header className="flex items-center gap-3 px-4 py-4">
        <Button size="icon" variant="ghost" onClick={onBack} aria-label="Back to subscriptions">
          <ArrowLeft />
        </Button>
        <h1 className="min-w-0 break-words text-lg font-bold">{name}</h1>
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          disabled={pinBusy}
          aria-label="Pin to Home"
          title="Pin to Home"
          aria-pressed={sub.pinned_to_home}
          onClick={() => onPin(!sub.pinned_to_home)}
        >
          <Pin className={sub.pinned_to_home ? "size-4 fill-primary text-primary" : "size-4"} />
        </Button>
      </header>
      {pinError && (
        <p role="alert" className="px-4 text-sm">
          {pinError}
        </p>
      )}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-3">
          <ReceiptLogo name={sub.merchant} size={54} />
          <div className="min-w-0">
            <h2 className="break-words text-lg font-bold">{name}</h2>
            <p className="text-xs text-muted-foreground">
              {sub.record_kind === "payment_plan" ? "Payment plan" : (sub.category ?? "Unknown")} ·{" "}
               {subscriptionActionStatus(live.data?.actions ?? [], sub.id)}
            </p>
          </div>
        </div>
        <h2 className="mb-2 mt-6 text-sm font-semibold text-muted-foreground">Known facts</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-[22px] border border-foreground/15 bg-card p-4 text-sm shadow-card">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 break-words font-semibold">{value}</p>
            </div>
          ))}
        </div>
        <section className="mt-3 rounded-[22px] border border-primary/45 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Management</h2>
            <Button variant="link" className="h-auto p-0 text-xs" onClick={() => setSources(true)}>
              <Info className="size-3.5" />
              Why this source?
            </Button>
          </div>
          <div className="mt-4 overflow-hidden rounded-[22px] border border-foreground/15">
            <div className="flex items-center gap-3 p-3">
              <ReceiptLogo
                name={sub.billing_source === "direct" ? sub.merchant : destination.place}
              />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Managed through</p>
                <p className="break-words text-sm font-semibold">{destination.place}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-foreground/10 p-3">
              <CalendarDays className="size-8 shrink-0 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Next charge</p>
                <p className="text-sm font-semibold">
                  {sub.renewal_estimated ? "Est. " : ""}
                  {date(sub.next_renewal_date, true)}
                </p>
              </div>
            </div>
          </div>
          {destination.url ? (
            <Button asChild className="mt-3 h-11 w-full rounded-full font-bold shadow-glow">
              <a href={destination.url} target="_blank" rel="noopener noreferrer">
                Manage on {sub.billing_source === "direct" ? sub.merchant : destination.place}
                <ChevronRight />
              </a>
            </Button>
          ) : (
            <Button disabled className="mt-3 h-11 w-full rounded-full">
              Manage on Unknown
            </Button>
          )}
          <p className="mt-4 flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            ValuLoop reads receipts from your connected email (read-only) and never changes a
            subscription without your approval.
          </p>
        </section>
        {hasRecommendationDetail(sub) && live.data && (
          <ReceiptRecommendation
            sub={sub}
            all={live.data.subscriptions}
            evidence={evidence}
            prices={live.data.prices}
            refresh={live.refresh}
          />
        )}
        {!hasRecommendationDetail(sub) && <CancellationProgress sub={sub} confirm={continueAction!==null} kind={continueAction ?? 'cancel'} onClose={()=>setContinueAction(null)} onContinue={setContinueAction} />}
        {sub.status === "needs_review" && (
          <Button variant="outline" className="mt-4 w-full" onClick={onReview}>
            Review receipt details
          </Button>
        )}
      </div>
      <Dialog open={sources} onOpenChange={setSources}>
        <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Receipt evidence</DialogTitle>
          </DialogHeader>
          {evidence.length ? (
            evidence.map((e) => (
              <div key={e.id} className="border-t py-3">
                <p className="break-words text-sm font-bold">{e.email_subject}</p>
                <p className="mt-1 break-words text-xs text-primary">
                  {e.connector_id === "microsoft_outlook" || e.message_id.startsWith("outlook:")
                    ? "Outlook"
                    : "Gmail"}{" "}
                  · {e.account_email ?? sub.account_email} ·{" "}
                  {new Date(e.email_date).toLocaleDateString("en-US")}
                </p>
                <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">
                  {e.snippet || "Unknown"}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm">Unknown</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
