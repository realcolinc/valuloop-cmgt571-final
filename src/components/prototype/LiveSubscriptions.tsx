import { recordSubscriptionAction } from "@/lib/cancellation.functions";
import {
  readRecovery,
  clearRecovery,
  recoveryAttempt,
  type RecoveryMarker,
} from "@/lib/action-recovery";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Bell,
  ChevronRight,
  FileText,
  LoaderCircle,
  Plus,
  Pin,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  getSubscriptions,
  syncSubscriptions,
  reviewSubscription,
  pinSubscription,
} from "@/lib/subscriptions.functions";
import type { MailConnector } from "@/lib/mail-providers";
import {
  monthlyCents,
  periodSchema,
  sourceSchema,
  includedInMonthlyTotal,
  renewalInsight,
} from "@/lib/subscription-rules";
import { useAccount } from "./Accounts";
import { ReceiptDetail, ReceiptLogo, receiptName } from "./ReceiptDetail";
import { homeCharges, sortCharges } from "@/lib/subscription-identity";
import { actionProjectsRenewal, currentAction, projectedSubscription } from "@/lib/action-rules";
import { dashboardSubscriptions } from "./dashboard-presentation";
import { GUEST_LIVE_DATA } from "./data";
type Data = Awaited<ReturnType<typeof getSubscriptions>>;
type Subscription = Data["subscriptions"][number];
type State = {
  data: Data | undefined;
  guest: boolean;
  recovery: RecoveryMarker | null;
  handleRecovery: () => void;
  loading: boolean;
  busy: boolean;
  error: string;
  sync: (
    start?: boolean,
    connectorId?: MailConnector,
    rescan?: boolean,
    connectionId?: string,
  ) => Promise<void>;
  refresh: () => Promise<void>;
};
const Context = createContext<State | null>(null);
export function LiveSubscriptionsProvider({
  children,
  guest = false,
}: {
  children: ReactNode;
  guest?: boolean;
}) {
  const { email, account } = useAccount();
  const qc = useQueryClient();
  const read = useServerFn(getSubscriptions);
  const run = useServerFn(syncSubscriptions);
  const saveAction = useServerFn(recordSubscriptionAction);
  const [recovery, setRecovery] = useState<RecoveryMarker | null>(null);
  const handled = useRef<string | null>(null);
  const activeOwner = useRef<string | undefined>(undefined);
  const recovering = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  const key = ["real-subscriptions", email];
  const query = useQuery({
    queryKey: key,
    queryFn: () => read(),
    enabled: Boolean(email) && !guest,
    refetchInterval: busy ? 1500 : 10000,
  });
  useEffect(() => {
    activeOwner.current = account?.profile.id;
    handled.current = null;
    setRecovery(null);
  }, [account?.profile.id]);
  useEffect(() => {
    const owner = account?.profile.id;
    if (!owner || !query.data) return;
    async function recover() {
      if (!owner || recovering.current) return;
      const marker = readRecovery(owner);
      if (!marker || `${marker.attempt}:${marker.at}` === handled.current) return;
      const current = qc.getQueryData<Data>(key);
      const canonical = current?.subscriptions.find((s) => s.id === marker.subscription);
      if (!canonical) return;
      const existing = recoveryAttempt(marker, current?.actions ?? []);
      if (existing && existing.state !== "pending") {
        clearRecovery(owner);
        setRecovery(null);
        return;
      }
      recovering.current = true;
      try {
        const saved = await saveAction({
          data: {
            id: marker.subscription,
            kind: marker.kind,
            operation: "start",
            attempt: marker.attempt,
          },
        });
        if (activeOwner.current !== owner) return;
        await qc.invalidateQueries({ queryKey: key });
        if (activeOwner.current !== owner) return;
        const restored = { ...marker, attempt: saved.attempt ?? marker.attempt };
        const result = recoveryAttempt(restored, qc.getQueryData<Data>(key)?.actions ?? []);
        if (result && result.state !== "pending") {
          clearRecovery(owner);
          setRecovery(null);
          return;
        }
        setRecovery(restored);
        handled.current = `${marker.attempt}:${marker.at}`;
      } catch {
        if (activeOwner.current === owner) {
          handled.current = `${marker.attempt}:${marker.at}`;
          setError("Could not restore action progress. Retry saving progress before confirming.");
          setRecovery(marker);
        }
      } finally {
        recovering.current = false;
      }
    }
    void recover();
    const focus = () => {
      void recover();
    };
    const visible = () => {
      if (document.visibilityState === "visible") void recover();
    };
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [account?.profile.id, Boolean(query.data)]);
  async function refresh() {
    if (guest) return;
    await qc.invalidateQueries({ queryKey: key });
  }
  async function sync(
    start = true,
    connectorId?: MailConnector,
    rescan = false,
    connectionId?: string,
  ) {
    if (guest) return;
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      let result = await run({ data: { start, connectorId, connectionId, rescan } });
      await refresh();
      while (
        "remaining" in result &&
        typeof result.remaining === "number" &&
        result.remaining > 0
      ) {
        result = await run({ data: { start: false, connectorId, connectionId } });
        await refresh();
        if ("busy" in result && result.busy) break;
      }
      if ("error" in result && typeof result.error === "string") setError(result.error);
    } catch {
      setError("Sync did not finish. Please try Sync now.");
    } finally {
      setBusy(false);
      running.current = false;
    }
  }
  useEffect(() => {
    if (
      !guest &&
      account?.connections.some((connection) => connection.connector_id === "google_mail") &&
      query.data &&
      !busy &&
      sessionStorage.getItem("valuloop-start-gmail-sync")
    ) {
      const connectionId = sessionStorage.getItem("valuloop-start-gmail-sync") ?? undefined;
      sessionStorage.removeItem("valuloop-start-gmail-sync");
      void sync(true, "google_mail", false, connectionId);
      return;
    }
    if (
      account?.connection &&
      query.data &&
      !busy &&
      !query.data.sync?.reconnect_required &&
      (!query.data.sync || query.data.sync.phase === "running")
    )
      void sync(false);
  }, [
    account?.connection,
    account?.connections,
    query.data?.sync?.phase,
    query.data?.sync?.processed,
    Boolean(query.data),
  ]);
  const runningSync = query.data?.syncs.find(
    (item) => item.phase === "running" && !item.reconnect_required,
  );
  useEffect(() => {
    if (guest) return;
    if (!runningSync || busy) return;
    const timer = window.setTimeout(() => {
      const connector =
        runningSync.connector_id === "google_mail" ||
        runningSync.connector_id === "microsoft_outlook"
          ? runningSync.connector_id
          : undefined;
      void sync(false, connector, false, runningSync.connection_id);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [busy, runningSync?.connection_id, runningSync?.phase, runningSync?.processed]);
  return (
    <Context.Provider
      value={{
        data: guest ? (GUEST_LIVE_DATA as Data) : query.data,
        guest,
        recovery,
        handleRecovery: () => setRecovery(null),
        loading: guest ? false : query.isLoading,
        busy,
        error:
          error ||
          (guest
            ? ""
            : query.isError
              ? "Could not load your subscriptions."
              : (query.data?.sync?.error ?? "")),
        sync,
        refresh,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useLiveSubscriptions() {
  const context = useContext(Context);
  if (!context) throw new Error("Missing subscription provider");
  return context;
}
export function currencyMoney(amount: number | null, currency: string | null) {
  if (amount === null || !currency) return "Unknown";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
  } catch {
    return "Unknown";
  }
}
function dateLabel(date: string | null) {
  return date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Unknown";
}
export function SyncControls() {
  const { data, busy, error, sync } = useLiveSubscriptions();
  const { account } = useAccount();
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-muted-foreground">
        Last synced:{" "}
        {data?.sync?.last_synced_at ? new Date(data.sync.last_synced_at).toLocaleString() : "Never"}
      </p>
      <Button
        variant="outline"
        disabled={busy || !account?.connection || data?.sync?.reconnect_required}
        onClick={() => void sync(true)}
      >
        {busy ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}Sync now
      </Button>
      {error && (
        <p role="alert" className="text-xs font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
function SyncProgress() {
  const { data, busy, error } = useLiveSubscriptions();
  const { account } = useAccount();
  const running = busy || data?.sync?.phase === "running";
  return (
    <>
      {running && (
        <div role="status" className="my-4 border-y border-primary py-4">
          <p className="flex items-center gap-2 text-sm font-bold text-primary">
            <LoaderCircle className="size-4 animate-spin" />
            Finding your subscriptions…
          </p>
          <progress
            aria-label="Receipt sync progress"
            className="mt-3 h-2 w-full accent-primary"
            value={data?.sync?.processed ?? 0}
            max={Math.max(1, data?.sync?.total ?? 1)}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {data?.sync?.processed ?? 0} / {data?.sync?.total ?? 0} receipts
          </p>
        </div>
      )}
      {data?.sync?.reconnect_required && (
        <p role="alert" className="my-3 border-2 border-foreground p-3 text-sm">
          Your email access needs to be renewed. Reconnect your email in Profile.
        </p>
      )}
      {!account?.connection && (
        <p className="my-3 text-sm text-muted-foreground">
          Connect Gmail or Outlook in Profile to find your subscriptions.
        </p>
      )}
      {error && (
        <p role="alert" className="my-3 text-xs font-semibold">
          {error}
        </p>
      )}
    </>
  );
}
function ReceiptCard({ sub, onOpen }: { sub: Subscription; onOpen: () => void }) {
  const { data } = useLiveSubscriptions();
  const evidence = data?.evidence.find((e) => e.subscription_id === sub.id);
  return (
    <Button
      variant="ghost"
      onClick={onOpen}
      className="h-auto w-full justify-start gap-3 rounded-md border px-3 py-4 text-left"
    >
      <FileText className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 whitespace-normal">
        <span className="block text-sm font-bold">{receiptName(sub)}</span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {dateLabel(sub.next_renewal_date)}
          {sub.renewal_estimated ? " · Estimated" : ""} · {sub.billing_source.replace("_", " ")}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          Source: {evidence?.message_id.startsWith("outlook:") ? "Outlook" : "Gmail"} · receipt from{" "}
          {evidence
            ? new Date(evidence.email_date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })
            : "Unknown"}
        </span>
      </span>
      <span className="shrink-0 text-sm font-bold">{currencyMoney(sub.amount, sub.currency)}</span>
      <ChevronRight className="size-4 shrink-0" />
    </Button>
  );
}
export function LiveHome({
  all = false,
  filter,
  onViewAll,
  onBack,
  onAsk,
  requestedDetail,
  onDetailOpened,
}: {
  requestedDetail?: string | null;
  onDetailOpened?: () => void;
  all?: boolean;
  filter?: "dashboard";
  onViewAll?: () => void;
  onBack?: () => void;
  onAsk?: (question: string) => void;
}) {
  const { account } = useAccount();
  const { data, guest, loading, sync, busy, refresh } = useLiveSubscriptions();
  const save = useServerFn(reviewSubscription);
  const savePin = useServerFn(pinSubscription);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState("");
  const [selected, setSelected] = useState<Subscription | null>(null);
  const [detail, setDetail] = useState<Subscription | null>(null);
  const [editing, setEditing] = useState(false);
  const [approve, setApprove] = useState<"confirm" | "exclude" | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [question, setQuestion] = useState("");
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  useEffect(() => {
    if (!requestedDetail) return;
    const sub = data?.subscriptions.find((s) => s.id === requestedDetail);
    if (sub) {
      setDetail(sub);
      onDetailOpened?.();
    }
  }, [requestedDetail, data]);
  const [form, setForm] = useState({
    merchant: "",
    plan: "",
    amount: "",
    currency: "",
    period: "unknown",
    source: "unknown",
    date: "",
  });
  const subs = data?.subscriptions ?? [];
  const projected = subs
    .map((s) => projectedSubscription(s, data?.actions ?? []))
    .filter((s) => actionProjectsRenewal(currentAction(data?.actions ?? [], s.id)));
  const active = projected.filter(includedInMonthlyTotal);
  const chargeItems = subs.filter((s) => s.status === "active");
  const listItems = all
    ? sortCharges(chargeItems)
    : filter === "dashboard"
      ? dashboardSubscriptions(data)
      : sortCharges(chargeItems);
  const upcoming = sortCharges(
    projected
      .filter((s) => s.status === "active")
      .filter(
        (s) => s.next_renewal_date && s.next_renewal_date >= new Date().toISOString().slice(0, 10),
      ),
  );
  const next = upcoming.find((s) => s.record_kind !== "payment_plan");
  const totals = new Map<string, number>();
  let unknown = 0;
  for (const s of active) {
    const amount = monthlyCents(s.amount, s.billing_period, s.period_days);
    if (amount === null || !s.currency) {
      unknown++;
      continue;
    }
    totals.set(s.currency, (totals.get(s.currency) ?? 0) + amount);
  }
  const review = subs.filter((s) => s.status === "needs_review");
  const duplicates = active.filter((s) => s.possible_duplicate);
  function open(sub: Subscription) {
    setSelected(sub);
    setEditing(false);
    setApprove(null);
    setError("");
    setForm({
      merchant: sub.merchant,
      plan: sub.plan_name ?? "",
      amount: sub.amount === null ? "" : (sub.amount / 100).toFixed(2),
      currency: sub.currency ?? "",
      period: sub.billing_period,
      source: sub.billing_source,
      date: sub.next_renewal_date ?? "",
    });
  }
  async function commit(action: "confirm" | "edit" | "exclude") {
    if (!selected) return;
    if (guest) {
      setError("Sign in to save changes. Guest records stay read-only.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (action === "edit" && form.amount && !/^\d+(\.\d{1,2})?$/.test(form.amount))
        throw new Error("Enter a valid amount with up to two decimal places.");
      const amount = form.amount
        ? Number(form.amount.split(".")[0]) * 100 +
          Number((form.amount.split(".")[1] ?? "").padEnd(2, "0"))
        : null;
      await save({
        data: {
          id: selected.id,
          action,
          ...(action === "edit"
            ? {
                merchant: form.merchant,
                plan_name: form.plan || null,
                amount,
                currency: form.currency.toUpperCase() || null,
                billing_period: periodSchema.parse(form.period),
                billing_source: sourceSchema.parse(form.source),
                next_renewal_date: form.date || null,
              }
            : {}),
        },
      });
      await refresh();
      setSelected(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save review.");
    } finally {
      setSaving(false);
    }
  }
  const insights = subs.filter(
    (s) =>
      s.id !== next?.id &&
      (s.status === "needs_review" ||
        s.possible_duplicate ||
        (s.status === "active" &&
          renewalInsight(s.next_renewal_date, new Date().toISOString().slice(0, 10)))),
  );
  const days = next?.next_renewal_date
    ? Math.round(
        (Date.parse(`${next.next_renewal_date}T00:00:00Z`) -
          Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`)) /
          86400000,
      )
    : null;
  const renewalWhen =
    days === 0 ? "today" : days === 1 ? "tomorrow" : days !== null ? `in ${days} days` : "";
  const totalLabel = totals.size
    ? [...totals].map(([c, n]) => currencyMoney(n, c)).join(" + ")
    : active.length
      ? "Unknown"
      : "$0.00";
  function rows(items: Subscription[]) {
    return (
      <div className="overflow-hidden rounded-[22px] border border-foreground/15 bg-card shadow-card">
        {items.map((s, i) => (
          <Button
            key={s.id}
            variant="ghost"
            onClick={() => {
              setInsightsOpen(false);
              setDetail(s);
            }}
            className={`h-auto w-full justify-start gap-3 rounded-none px-3.5 py-3 text-left ${i ? "border-t border-foreground/10" : ""}`}
          >
            <ReceiptLogo name={s.merchant} />
            <span className="min-w-0 flex-1 whitespace-normal">
              <span className="block text-sm font-bold">
                {receiptName(s)}
                {all && s.pinned_to_home && (
                  <Pin aria-label="Pinned to Home" className="ml-1 inline size-3 text-primary" />
                )}
              </span>
              <span className="block text-xs text-muted-foreground">
                {dateLabel(s.next_renewal_date)}
                {s.renewal_estimated ? " · Est." : ""}
              </span>
            </span>
            <span className="shrink-0 text-sm font-extrabold tabular-nums">
              {currencyMoney(s.amount, s.currency)}
            </span>
            <ChevronRight className="shrink-0 text-muted-foreground" />
          </Button>
        ))}
      </div>
    );
  }
  if (detail)
    return (
      <ReceiptDetail
        sub={data?.subscriptions.find((s) => s.id === detail.id) ?? detail}
        evidence={(data?.evidence ?? []).filter((e) => e.subscription_id === detail.id)}
        onBack={() => setDetail(null)}
        pinBusy={pinBusy}
        pinError={pinError}
        onPin={async (pinned) => {
          if (guest) {
            setPinError("Sign in to save Home pins. Guest records stay read-only.");
            return;
          }
          setPinBusy(true);
          setPinError("");
          try {
            await savePin({ data: { id: detail.id, pinned } });
            await refresh();
          } catch {
            setPinError("Could not save Home pin. Try again.");
          } finally {
            setPinBusy(false);
          }
        }}
        onReview={() => {
          open(detail);
          setDetail(null);
        }}
      />
    );
  return (
    <div className="pb-4 text-foreground">
      {all ? (
        <div className="mb-5 flex items-center gap-3 px-4 pt-5">
          <Button
            size="icon"
            variant="ghost"
            onClick={onBack}
            aria-label={filter === "dashboard" ? "Back to Dashboard" : "Back to Home"}
          >
            <ArrowLeft />
          </Button>
          <h1 className="flex-1 text-xl font-extrabold">Your subscriptions</h1>
          <Button
            size="icon"
            variant="outline"
            disabled={guest || busy || !account?.connection}
            aria-label="Refresh subscriptions"
            onClick={() => void sync(true)}
          >
            <RefreshCw className={busy ? "animate-spin" : ""} />
          </Button>
        </div>
      ) : (
        <>
          <header className="flex items-center justify-between px-5 pb-3 pt-5">
            <div className="flex items-center gap-2">
              <img
                src="/valuloop-logo.png"
                alt=""
                className="size-8 rounded-[10px] object-contain"
              />
              <span className="text-lg font-extrabold">
                Valu<span className="text-primary">Loop</span>
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="outline"
                className="size-10 rounded-full border-primary/40 text-primary"
                disabled={guest || busy || !account?.connection}
                aria-label="Refresh subscriptions"
                onClick={() => void sync(true)}
              >
                <RefreshCw className={busy ? "animate-spin" : ""} />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="size-10 rounded-full border-primary/40 text-foreground"
                aria-label="Subscription notifications"
                onClick={() => setInsightsOpen(true)}
              >
                <Bell />
              </Button>
            </div>
          </header>
          <div className="mb-4 flex items-end justify-between gap-3 px-4">
            <div>
              <h1 className="break-words text-2xl font-extrabold">
                Hi, {guest ? "Guest" : (account?.profile.username ?? "there")}
              </h1>
              <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <Button
              size="icon"
              variant="outline"
              className="size-11 shrink-0 rounded-full border-primary text-primary"
              aria-label="Add a subscription"
              onClick={() => setConnectOpen(true)}
            >
              <Plus className="size-5" />
            </Button>
          </div>
        </>
      )}
      <div className="px-4">
        {(busy || data?.sync?.phase === "running" || data?.sync?.reconnect_required) && (
          <SyncProgress />
        )}
        {!all && (
          <>
            <section className="rounded-[22px] border border-primary bg-primary p-4 text-primary-foreground shadow-glow">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase">
                  <Sparkles className="size-4" />
                  AI daily briefing
                </p>
                <span className="rounded-full bg-background/15 px-2.5 py-1 text-[10px] font-extrabold">
                  Priority
                </span>
              </div>
              <h2 className="mt-4 text-[28px] font-extrabold leading-[1.05]">
                {next ? `${receiptName(next)} renews ${renewalWhen}` : "No renewals found yet"}
              </h2>
              <p className="mt-2 text-sm font-bold">
                {next
                  ? `${currencyMoney(next.amount, next.currency)} will be charged on ${dateLabel(next.next_renewal_date)}${next.renewal_estimated ? " (est.)" : ""}`
                  : "Sync your email to find subscriptions"}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  className="min-h-11 rounded-full bg-background px-4 font-extrabold text-foreground hover:bg-background/90"
                  disabled={!next && (busy || !account?.connection)}
                  onClick={() => (next ? setDetail(next) : void sync(true))}
                >
                  {next ? "Review renewal" : "Sync now"}
                  {next ? <ChevronRight /> : <RefreshCw />}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11 rounded-full border border-background/25 px-3 text-xs font-extrabold hover:bg-background/10 hover:text-primary-foreground"
                  onClick={() => setInsightsOpen(true)}
                >
                  {insights.length} more insights
                </Button>
              </div>
            </section>
            <section className="mt-3 rounded-[24px] border border-primary/65 p-3.5 shadow-glow">
              <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-primary">
                    Ask ValuLoop AI
                  </p>
                  <h2 className="mt-0.5 text-lg font-extrabold">What do you want to know?</h2>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Sparkles className="size-4" />
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (question.trim()) {
                    onAsk?.(question);
                    setQuestion("");
                  }
                }}
                className="flex items-center gap-2 rounded-[18px] border-2 border-primary bg-card p-2 pl-3 shadow-glow"
              >
                <Sparkles className="size-4 shrink-0 text-primary" />
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  aria-label="Ask ValuLoop from your briefing"
                  placeholder="Ask about spending or subscriptions…"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-bold text-foreground outline-none placeholder:text-muted-foreground"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!question.trim()}
                  aria-label="Ask ValuLoop"
                  className="size-9 shrink-0 rounded-full"
                >
                  <ArrowUp />
                </Button>
              </form>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {["What should I review?", "What renews next?"].map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outline"
                    className="h-auto rounded-full border-foreground/15 bg-muted px-3 py-1.5 text-[10px] font-extrabold"
                    onClick={() => onAsk?.(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </section>
            <section
              aria-label="Subscription totals"
              className="mt-3 flex items-center gap-4 rounded-[22px] border border-foreground/15 bg-card p-3.5 shadow-card"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase text-primary">Monthly total</p>
                <p className="mt-1 break-words text-2xl font-extrabold tabular-nums">
                  {totalLabel}
                </p>
                {(unknown > 0 || totals.size > 1) && (
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {unknown ? `${unknown} with unknown monthly cost` : ""}
                    {totals.size > 1 ? " Separate currencies" : ""}
                  </p>
                )}
              </div>
            </section>
          </>
        )}
        <div className="mb-3 mt-6 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {all ? "All subscriptions" : "Upcoming charges"}
          </h2>
          {!all && (
            <Button variant="link" className="h-auto p-0 text-xs font-bold" onClick={onViewAll}>
              View all
            </Button>
          )}
        </div>
        {loading ? (
          <LoaderCircle aria-label="Loading subscriptions" className="animate-spin text-primary" />
        ) : (all ? listItems.length : upcoming.length) ? (
          rows(all ? listItems : homeCharges(upcoming))
        ) : (
          <div className="rounded-[22px] border border-foreground/15 bg-card p-5 text-sm text-muted-foreground">
            No upcoming charges yet
          </div>
        )}
        {all && filter !== "dashboard" && review.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 text-sm font-bold">Needs Review · {review.length}</h2>
            {rows(review)}
          </section>
        )}
        <Dialog open={insightsOpen} onOpenChange={setInsightsOpen}>
          <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Subscription insights</DialogTitle>
            </DialogHeader>
            {insights.length ? (
              rows(insights)
            ) : (
              <p className="text-sm text-muted-foreground">No other items need attention.</p>
            )}
          </DialogContent>
        </Dialog>
        <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Find subscriptions</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {guest
                ? "Guest mode uses private sample receipt records. Sign in from Profile to connect your own email."
                : account?.connection
                  ? "Find subscriptions from your email receipts."
                  : "Connect Gmail or Outlook in Profile to find your subscriptions."}
            </p>
            <Button
              disabled={guest || busy || !account?.connection}
              onClick={() => {
                setConnectOpen(false);
                void sync(true);
              }}
            >
              <RefreshCw />
              Sync now
            </Button>
          </DialogContent>
        </Dialog>
        {all && filter !== "dashboard" && duplicates.length > 0 && (
          <section className="mt-6 border-y-2 border-foreground py-4">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <AlertTriangle className="size-5" />
              Possible duplicate
            </h2>
            <p className="my-2 text-xs text-muted-foreground">
              Overlapping billing periods through different sources. Nothing has been cancelled.
            </p>
            <div className="space-y-2">
              {duplicates.map((s) => (
                <ReceiptCard key={s.id} sub={s} onOpen={() => setDetail(s)} />
              ))}
            </div>
          </section>
        )}
        <Dialog
          open={Boolean(selected)}
          onOpenChange={(value) => {
            if (!value) setSelected(null);
          }}
        >
          <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selected ? receiptName(selected) : ""} · Receipt evidence</DialogTitle>
            </DialogHeader>
            {selected && (
              <>
                <p className="text-sm">
                  {selected.status.replace("_", " ")} · {selected.billing_source.replace("_", " ")}{" "}
                  · {Math.round(selected.confidence * 100)}% confidence
                </p>
                <p className="text-xs text-muted-foreground">
                  Next renewal: {dateLabel(selected.next_renewal_date)}
                  {selected.renewal_estimated ? " · Estimated" : ""}
                </p>
                {(data?.evidence ?? [])
                  .filter((e) => e.subscription_id === selected.id)
                  .map((e) => (
                    <div key={e.id} className="border-t py-3">
                      <p className="break-words text-sm font-bold">{e.email_subject}</p>
                      <p className="mt-1 text-xs text-primary">
                        Source: {e.message_id.startsWith("outlook:") ? "Outlook" : "Gmail"} ·{" "}
                        {new Date(e.email_date).toLocaleDateString()}
                      </p>
                      <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">
                        {e.snippet || "Unknown"}
                      </p>
                    </div>
                  ))}
                {editing ? (
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commit("edit");
                    }}
                  >
                    {(["merchant", "plan", "amount", "currency", "date"] as const).map((field) => (
                      <label key={field} className="block text-xs font-semibold">
                        {field === "date" ? "Next renewal" : field}
                        <Input
                          className="mt-1"
                          type={field === "date" ? "date" : "text"}
                          value={form[field]}
                          onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                        />
                      </label>
                    ))}
                    <label className="block text-xs">
                      Billing period
                      <select
                        aria-label="Billing period"
                        className="mt-1 h-10 w-full rounded-md border bg-background p-2"
                        value={form.period}
                        onChange={(e) => setForm({ ...form, period: e.target.value })}
                      >
                        {periodSchema.options.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs">
                      Billing source
                      <select
                        aria-label="Billing source"
                        className="mt-1 h-10 w-full rounded-md border bg-background p-2"
                        value={form.source}
                        onChange={(e) => setForm({ ...form, source: e.target.value })}
                      >
                        {sourceSchema.options.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    <Button type="submit" disabled={saving}>
                      Approve changes
                    </Button>
                  </form>
                ) : approve ? (
                  <div className="border-t pt-4">
                    <p className="mb-3 text-sm">
                      {approve === "exclude"
                        ? "Mark this as not a subscription? It will be excluded from your totals."
                        : "Confirm this is an active subscription?"}
                    </p>
                    <Button disabled={saving} onClick={() => void commit(approve)}>
                      Approve {approve === "exclude" ? "exclusion" : "confirmation"}
                    </Button>
                    <Button variant="ghost" onClick={() => setApprove(null)}>
                      Not now
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => setApprove("confirm")}>Confirm</Button>
                    <Button variant="outline" onClick={() => setEditing(true)}>
                      Edit
                    </Button>
                    <Button variant="ghost" onClick={() => setApprove("exclude")}>
                      Not a subscription
                    </Button>
                  </div>
                )}
                {error && (
                  <p role="alert" className="text-sm font-semibold">
                    {error}
                  </p>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
