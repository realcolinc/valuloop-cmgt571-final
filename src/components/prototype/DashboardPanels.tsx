import { Building2, Check, ChevronRight, CreditCard, Link2, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReceiptLogo } from "./ReceiptDetail";
import { dashboardMoney, dashboardTotals, type DashboardInsight } from "./dashboard-data";
import type { dashboardPresentation } from "./dashboard-presentation";
import {
  ASSET_TOTALS,
  GUEST_ASSET_SNAPSHOT,
  GUEST_ASSET_TOTALS,
  PERSONAL_ASSET_SNAPSHOT,
  assetMoney,
  assetTotal,
  type AssetRegion,
} from "./personal-assets";

export function DashboardState({
  loading,
  error,
  empty,
}: {
  loading: boolean;
  error: string;
  empty: boolean;
}) {
  if (loading)
    return (
      <div aria-label="Loading dashboard" className="space-y-3 px-4 pt-1">
        {[0, 1, 2].map((n) => (
          <div
            key={n}
            className="h-36 animate-pulse rounded-[22px] border border-foreground/10 bg-card p-4 shadow-card"
          >
            <div className="h-11 w-11 rounded-2xl bg-muted" />
            <div className="mt-3 h-5 w-3/4 rounded bg-muted" />
            <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  return (
    <div className="px-4 pt-1">
      <div
        role="status"
        className="rounded-[22px] border border-foreground/10 bg-card p-4 shadow-card text-sm text-muted-foreground"
      >
        {error
          ? "Could not load your dashboard. Please try again."
          : empty
            ? "Connect your email to see your dashboard"
            : ""}
      </div>
    </div>
  );
}
function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className="rounded-2xl border bg-card p-3.5">
      <div className="space-y-2">
        {rows.map(([label, n]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,110px)_1fr_72px] items-center gap-2 text-xs"
          >
            <span className="text-muted-foreground">{label}</span>
            <div className="h-1.5 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(n / max) * 100}%` }}
              />
            </div>
            <span className="text-right font-semibold tabular-nums">{dashboardMoney(n)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function DashboardMoneyPanels({
  summary,
  guest = false,
}: {
  summary: ReturnType<typeof dashboardPresentation>;
  guest?: boolean;
}) {
  const snapshot = guest ? GUEST_ASSET_SNAPSHOT : PERSONAL_ASSET_SNAPSHOT;
  const totals = guest ? GUEST_ASSET_TOTALS : ASSET_TOTALS;
  const institutionCount = new Set(snapshot.accounts.map((account) => account.institution)).size;
  return (
    <>
      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Your Money</h2>
        <span className="rounded-full border border-primary/35 bg-primary-soft px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-primary">
          Synced accounts
        </span>
      </div>
      <div className="overflow-hidden rounded-[24px] border border-primary/35 bg-card shadow-card">
        <div className="bg-primary p-4 text-primary-foreground">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] opacity-75">
            Personal asset snapshot
          </p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums">
            {assetMoney(totals.usdNetCents)}
          </p>
          <p className="text-[11px] font-semibold opacity-80">
            USD net assets · plus {assetMoney(totals.hkdCashCents, "HKD")}
          </p>
        </div>
        <div className="grid grid-cols-2 divide-x divide-foreground/10 p-3 text-center">
          <div>
            <p className="text-[10px] text-muted-foreground">Gross assets</p>
            <p className="text-sm font-extrabold tabular-nums">
              {assetMoney(totals.usdGrossCents)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Card liability</p>
            <p className="text-sm font-extrabold tabular-nums text-destructive">
              −{assetMoney(totals.usdLiabilityCents)}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-foreground/10 px-3 py-2 text-[10px] text-muted-foreground">
          <span>{snapshot.source}</span>
          <span>As of {snapshot.asOf}</span>
        </div>
      </div>

      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Accounts by region</h2>
        <span className="text-[10px] font-bold text-primary">
          {institutionCount} institutions · {snapshot.accounts.length} accounts
        </span>
      </div>
      <div className="space-y-3">
        {(["United States", "Hong Kong"] as AssetRegion[]).map((region) => {
          const accounts = snapshot.accounts.filter((account) => account.region === region);
          const usdTotal = assetTotal(accounts, "USD");
          const hkdTotal = assetTotal(accounts, "HKD");
          return (
            <div
              key={region}
              className="overflow-hidden rounded-[22px] border border-foreground/10 bg-card shadow-card"
            >
              <div className="flex items-center justify-between gap-3 border-b border-foreground/10 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-sm font-extrabold">
                  <MapPin className="size-3.5 text-primary" /> {region}
                </p>
                <p className="text-right text-[10px] font-bold text-muted-foreground">
                  {assetMoney(usdTotal)}
                  {hkdTotal > 0 && ` + ${assetMoney(hkdTotal, "HKD")}`}
                </p>
              </div>
              <div className="divide-y divide-foreground/10">
                {accounts.map((account) => (
                  <div key={account.id} className="flex items-center gap-3 px-3.5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary-soft text-primary">
                      <Building2 className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold">
                        {account.institution} · {account.name}
                      </p>
                      <p className="text-[10px] leading-snug text-muted-foreground">
                        {account.type}
                        {account.note ? ` · ${account.note}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-extrabold tabular-nums">
                        {assetMoney(account.balanceCents, account.currency)}
                      </p>
                      <p className="text-[9px] font-semibold text-primary">Connected</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 rounded-[20px] border border-foreground/10 bg-card p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-extrabold">
            <CreditCard className="size-3.5 text-destructive" /> Liabilities
          </p>
          <span className="text-xs font-extrabold tabular-nums text-destructive">
            −{assetMoney(totals.usdLiabilityCents)}
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {snapshot.liabilities[0]?.name ?? "Credit balance"} · included in net assets.
        </p>
      </div>

      <div className="mt-3 rounded-[20px] border border-primary/25 bg-primary-soft p-3.5 text-[11px] leading-relaxed text-muted-foreground">
        <p className="font-extrabold text-foreground">Reference conversion</p>
        <p className="mt-1">
          Gross assets ≈ {assetMoney(totals.grossHkdEquivalentCents, "HKD")} at USD 1 = HKD{" "}
          {snapshot.referenceUsdToHkd}. Each balance is included once.
        </p>
        <p className="mt-2">
          BEA maturity estimate: {assetMoney(snapshot.termDepositDetail.estimatedMaturityCents)}{" "}
          including {assetMoney(snapshot.termDepositDetail.estimatedInterestCents)} estimated
          interest. Interest is not included in current assets.
        </p>
      </div>

      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Subscription money</h2>
        <span className="rounded-full border border-primary/35 bg-primary-soft px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-primary">
          From saved receipts
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-[22px] border border-primary/50 bg-card p-4 shadow-card">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">
            <Check className="size-3" />
            Saved with ValuLoop
          </span>
          <p className="mt-2 text-xs text-muted-foreground">Cancelled subscriptions / month</p>
          <p className="text-xl font-extrabold tabular-nums text-primary text-glow">
            {dashboardTotals(summary.saved)}
          </p>
          {!summary.saved.size && (
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">No changes yet</p>
          )}
        </div>
        <div className="rounded-[22px] border border-foreground/10 bg-card p-4 shadow-card">
          <span className="inline-flex items-center gap-1 rounded-full border border-foreground/30 px-2 py-0.5 text-[10px] font-bold">
            <Link2 className="size-3" />
            Receipts
          </span>
          <p className="mt-2 text-xs text-muted-foreground">Current monthly subscriptions</p>
          <p className="text-xl font-extrabold tabular-nums">{dashboardTotals(summary.totals)}</p>
          <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
            Across {summary.activeCount} active plans
          </p>
        </div>
      </div>
      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Spending by category</h2>
        <span className="text-xs font-semibold text-success">
          {dashboardMoney(summary.categoryTotal)} / mo
        </span>
      </div>
      <Bars rows={[...summary.categories]} />
    </>
  );
}
export function DashboardOverlap({
  insights,
  openSub,
}: {
  insights: DashboardInsight[];
  openSub: (id: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      {insights.map((item) => (
        <div
          key={item.id}
          className="rounded-[22px] border-2 border-foreground/70 bg-card p-4 shadow-card"
        >
          <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" />
            AI Insight
          </p>
          <h3 className="mt-1 font-extrabold">{item.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{item.text}</p>
          <div className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10 bg-background">
            {item.lines?.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2 px-3 py-2 text-xs">
                <span className="text-muted-foreground">{label}</span>
                <span className="text-right font-bold tabular-nums">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[item.related, item.subscription]
              .filter((s) => s !== undefined)
              .map((s) => (
                <Button
                  key={s.id}
                  variant="outline"
                  onClick={() => openSub(s.id)}
                  className="min-h-11 h-auto whitespace-normal rounded-xl border-primary/50 bg-background px-2 text-xs font-bold"
                >
                  Review {s.merchant}
                  <ChevronRight className="size-3 shrink-0" />
                </Button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
export function DashboardReceiptMark({ name, size = 36 }: { name: string; size?: number }) {
  return <ReceiptLogo name={name} size={size} />;
}
