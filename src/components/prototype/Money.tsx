import { useLiveSubscriptions, currencyMoney } from "./LiveSubscriptions";
import { confirmedSavings } from "@/lib/action-rules";
import { BrandLogo, brandKey } from "./Brand";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Info,
  Landmark,
  LineChart,
  Link2,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  Unplug,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { money } from "./data";

/* ---------- mock money data (integer cents) ---------- */
export type AccountId = "checking" | "savings" | "brokerage";
export type Balances = Record<AccountId, number>;
export const START_BALANCES: Balances = { checking: 524018, savings: 1260000, brokerage: 894532 };
export const ACCOUNTS: {
  id: AccountId;
  name: string;
  type: string;
  inst: string;
  initials: string;
  updated: string;
}[] = [
  {
    id: "checking",
    name: "Bank of America Checking",
    type: "Checking",
    inst: "Bank of America",
    initials: "BA",
    updated: "Updated 2 min ago",
  },
  {
    id: "savings",
    name: "Bank of America Savings",
    type: "Savings",
    inst: "Bank of America",
    initials: "BA",
    updated: "Updated 2 min ago",
  },
  {
    id: "brokerage",
    name: "Robinhood Brokerage",
    type: "Brokerage",
    inst: "Robinhood",
    initials: "RH",
    updated: "Updated 5 min ago",
  },
];
export const totalAssets = (b: Balances) => b.checking + b.savings + b.brokerage;
export const DISCLAIMER =
  "Account balances are displayed through read-only connections. ValuLoop is not affiliated with Bank of America or Robinhood.";

export type SavingsItem = {
  id?: string;
  label: string;
  kind: string;
  cents: number | null;
  currency?: string | null;
  month: string;
};

export const ALLOCATIONS = [
  {
    id: "cash",
    name: "Keep as Cash",
    text: "Maintain flexibility and avoid investment risk.",
    risk: "Lowest risk",
    Icon: Wallet,
  },
  {
    id: "treasuries",
    name: "Short-Term U.S. Treasuries",
    text: "Designed for capital preservation with limited price movement.",
    risk: "Lower risk",
    Icon: Landmark,
  },
  {
    id: "index",
    name: "Diversified Index Portfolio",
    text: "Designed for long-term growth but may rise or fall in value.",
    risk: "Higher variability",
    Icon: LineChart,
  },
] as const;
export const SIM_DISCLOSURE =
  "Investment choices carry risk and are not financial advice. Review all details before authorizing a transfer.";

/* ---------- small pieces ---------- */
function Panel({
  children,
  className,
  onClick,
  label,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  label?: string;
}) {
  const C = onClick ? "button" : "div";
  return (
    <C
      onClick={onClick}
      aria-label={label}
      className={cn(
        "block w-full rounded-[22px] border border-foreground/10 bg-card p-4 text-left shadow-card",
        onClick && "transition-colors hover:border-primary/40",
        className,
      )}
    >
      {children}
    </C>
  );
}
function Title({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between">
      <h2 className="text-sm font-semibold text-muted-foreground">{children}</h2>
      {action}
    </div>
  );
}
function Bar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-2 px-4 backdrop-blur-md">
      <button
        onClick={onBack}
        aria-label="Back"
        className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted"
      >
        <ArrowLeft className="size-5" />
      </button>
      <h1 className="flex-1 truncate text-base font-semibold">{title}</h1>
    </header>
  );
}
function Row({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("text-right font-bold tabular-nums", green && "text-primary")}>
        {value}
      </span>
    </div>
  );
}

/* ---------- Dashboard: Your Money + Connected Accounts ---------- */
export function MoneyOverview({
  balances,
  savedCents,
  onSaved,
  onManage,
}: {
  balances: Balances;
  savedCents: number;
  onSaved: () => void;
  onManage: () => void;
}) {
  const live = useLiveSubscriptions();
  const confirmed = confirmedSavings(live.data?.actions ?? []);
  const savingsLabel =
    [...confirmed.totals].map(([currency, cents]) => currencyMoney(cents, currency)).join(" + ") ||
    (live.loading ? "—" : "$0.00");
  return (
    <>
      <Title>Your Money</Title>
      <Panel>
        <p className="text-xs text-muted-foreground">Total Assets</p>
        <p className="text-3xl font-extrabold tracking-tight tabular-nums">
          {money(totalAssets(balances))}
        </p>
        <p className="text-[11px] text-muted-foreground">Across all connected accounts</p>
      </Panel>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Panel onClick={onSaved} label="Confirmed savings" className="border-primary/50">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">
            <Check className="size-3" />
            Confirmed
          </span>
          <p className="mt-2 text-xs text-muted-foreground">Confirmed savings</p>
          <p className="text-xl font-extrabold tabular-nums text-primary text-glow">
            {savingsLabel}
          </p>
          <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
            Based on changes you confirmed, through Dec 31, {confirmed.year}.
          </p>
          <span className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-bold">
            View <ChevronRight className="size-3" />
          </span>
        </Panel>
        <Panel onClick={onManage} label="Manage connected accounts">
          <span className="inline-flex items-center gap-1 rounded-full border border-foreground/30 px-2 py-0.5 text-[10px] font-bold">
            <Link2 className="size-3" />
            Read-only
          </span>
          <p className="mt-2 text-xs text-muted-foreground">Connected accounts</p>
          <p className="text-xl font-extrabold tabular-nums">{ACCOUNTS.length}</p>
          <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
            Bank and brokerage balances in one view
          </p>
          <span className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-bold">
            Manage <ChevronRight className="size-3" />
          </span>
        </Panel>
      </div>

      <Title
        action={
          <button onClick={onManage} className="text-xs font-semibold text-primary">
            Manage Connections
          </button>
        }
      >
        Connected Accounts
      </Title>
      <div className="space-y-2">
        {ACCOUNTS.map((a) => (
          <Panel key={a.id} className="flex items-center gap-3 p-3.5">
            <BrandLogo id={brandKey(a.inst)} name={a.inst} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{a.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {a.type} · {a.updated}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold tabular-nums">{money(balances[a.id])}</p>
              <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                Connected
              </p>
            </div>
          </Panel>
        ))}
        <div className="flex items-center justify-between px-1 pt-1 text-sm">
          <span className="text-muted-foreground">Total</span>
          <span className="font-extrabold tabular-nums">{money(totalAssets(balances))}</span>
        </div>
        <p className="px-1 text-[10.5px] text-muted-foreground">{DISCLAIMER}</p>
      </div>
    </>
  );
}

/* ---------- Manage Connections (mock) ---------- */
export function ConnectionsScreen({ onBack }: { onBack: () => void }) {
  const [connected, setConnected] = useState({ boa: true, rh: true });
  const [confirm, setConfirm] = useState<null | "boa" | "rh">(null);
  const [note, setNote] = useState<string | null>(null);
  const inst = [
    { id: "boa" as const, name: "Bank of America", sub: "Checking, Savings", Icon: Building2 },
    { id: "rh" as const, name: "Robinhood", sub: "Brokerage", Icon: LineChart },
  ];
  return (
    <>
      <Bar title="Manage Connections" onBack={onBack} />
      <div className="px-4 pt-2">
        <div className="grid grid-cols-2 gap-2.5">
          {["Connect Bank Account", "Connect Brokerage Account"].map((l) => (
            <button
              key={l}
              onClick={() =>
                setNote(
                  `Secure connection request sent to ${l}. Complete authorization to finish setup.`,
                )
              }
              className="flex min-h-14 items-center gap-2 rounded-2xl border border-primary/40 bg-card px-3 text-left text-[13px] font-bold hover:bg-primary-soft"
            >
              <Plus className="size-4 shrink-0 text-primary" />
              {l}
            </button>
          ))}
        </div>
        {note && (
          <p className="mt-2 flex gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {note}
          </p>
        )}
        <Title>Institutions</Title>
        <div className="space-y-2.5">
          {inst.map(({ id, name, sub, Icon }) => (
            <Panel key={id} className="p-3.5">
              <div className="flex items-center gap-3">
                {brandKey(name) ? (
                  <BrandLogo id={brandKey(name)} name={name} size={40} />
                ) : (
                  <div className="grid size-10 place-items-center rounded-xl border border-foreground/15 bg-background">
                    <Icon className="size-5" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="text-sm font-semibold">{name}</p>
                  <p className="text-[11px] text-muted-foreground">{sub} · Read-only access</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    connected[id]
                      ? "bg-primary text-primary-foreground"
                      : "border-2 border-foreground",
                  )}
                >
                  {connected[id] ? "Connected" : "Disconnected"}
                </span>
              </div>
              {connected[id] ? (
                <button
                  onClick={() => setConfirm(id)}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-foreground text-xs font-bold"
                >
                  <Unplug className="size-3.5" />
                  Disconnect
                </button>
              ) : (
                <button
                  onClick={() => setConnected((c) => ({ ...c, [id]: true }))}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-bold text-primary-foreground"
                >
                  <Link2 className="size-3.5" />
                  Reconnect
                </button>
              )}
            </Panel>
          ))}
        </div>
        <Title>Data permissions</Title>
        <Panel className="space-y-2 text-sm">
          <p className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            Read-only: balances and transactions
          </p>
          <p className="flex gap-2">
            <X className="mt-0.5 size-4 shrink-0 text-primary" />
            No passwords, account numbers or transfers stored
          </p>
          <p className="flex gap-2">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            You can disconnect at any time
          </p>
        </Panel>
        <p className="mt-3 text-[11px] text-muted-foreground">{DISCLAIMER}</p>
      </div>
      {confirm && (
        <Sheet onClose={() => setConfirm(null)} label="Disconnect">
          <h2 className="text-xl font-extrabold">
            Disconnect {confirm === "boa" ? "Bank of America" : "Robinhood"}?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            ValuLoop will stop reading balances from this connected account. Nothing at the
            institution changes.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setConfirm(null)}
              className="h-12 rounded-2xl border border-primary font-bold"
            >
              Go Back
            </button>
            <button
              onClick={() => {
                setConnected((c) => ({ ...c, [confirm]: false }));
                setConfirm(null);
              }}
              className="h-12 rounded-2xl border-2 border-foreground bg-foreground font-bold text-background"
            >
              Disconnect
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

function Sheet({
  children,
  onClose,
  label,
}: {
  children: ReactNode;
  onClose: () => void;
  label: string;
}) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative max-h-[90%] overflow-y-auto rounded-t-3xl border-t border-foreground/10 bg-card p-5 pb-7 animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
        {children}
      </div>
    </div>
  );
}

/* ---------- Saved with ValuLoop detail ---------- */
export function SavingsScreen({
  items,
  onBack,
  onInvest,
}: {
  items: SavingsItem[];
  onBack: () => void;
  onInvest: () => void;
}) {
  const live = useLiveSubscriptions();
  const confirmed = confirmedSavings(live.data?.actions ?? []);
  const totalLabel =
    [...confirmed.totals].map(([currency, cents]) => currencyMoney(cents, currency)).join(" + ") ||
    "$0.00";
  const usd = items.filter((i) => i.currency === "USD" && i.cents !== null);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ].map((m) => ({
    m,
    cents: usd.filter((i) => i.month === m).reduce((a, i) => a + (i.cents ?? 0), 0),
  }));
  const max = Math.max(...months.map((m) => m.cents), 1);
  const kinds = ["Paused", "Cancelled", "Downgraded", "Other"].map((k) => ({
    k,
    cents: usd.filter((i) => i.kind === k).reduce((a, s) => a + (s.cents ?? 0), 0),
  }));
  return (
    <>
      <Bar title="Confirmed savings" onBack={onBack} />
      <div className="px-4 pt-2">
        <Panel className="border-primary/50 text-center">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">
            <Check className="size-3" />
            Confirmed savings
          </span>
          <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums text-primary text-glow">
            {totalLabel}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Based on changes you confirmed, through Dec 31, {confirmed.year}.
          </p>
        </Panel>
        <Title>Savings by month · USD</Title>
        <Panel>
          <div className="flex h-28 items-end gap-3">
            {months.map((m) => (
              <div key={m.m} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-semibold tabular-nums">
                  {m.cents ? money(m.cents) : "—"}
                </span>
                <div
                  className="w-full rounded-t-lg bg-primary"
                  style={{
                    height: `${Math.max(4, (m.cents / max) * 72)}px`,
                    opacity: m.cents ? 1 : 0.2,
                  }}
                />
                <span className="text-[11px] text-muted-foreground">{m.m}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Title>Savings by action · USD</Title>
        <Panel className="divide-y divide-foreground/10 p-0">
          {kinds.map((k) => (
            <Row
              key={k.k}
              label={k.k === "Other" ? "Other" : `${k.k} subscriptions`}
              value={money(k.cents)}
              green={k.cents > 0}
            />
          ))}
        </Panel>
        <Title>Activity</Title>
        <Panel className="divide-y divide-foreground/10 p-0">
          {items.map((i) => (
            <Row
              key={i.id ?? i.label}
              label={i.label}
              value={
                i.cents === null
                  ? "Savings unavailable"
                  : currencyMoney(i.cents, i.currency ?? null)
              }
              green={i.cents !== null && i.cents > 0}
            />
          ))}
        </Panel>
      </div>
    </>
  );
}

/* ---------- Optional investing flow (educational, simulated) ---------- */
export function InvestFlow({
  savedCents,
  balances,
  onBack,
  onTransfer,
  onDone,
}: {
  savedCents: number;
  balances: Balances;
  onBack: () => void;
  onTransfer: (cents: number) => void;
  onDone: () => void;
}) {
  const [preset, setPreset] = useState<number | "custom">(10000);
  const [custom, setCustom] = useState("");
  const [alloc, setAlloc] = useState<(typeof ALLOCATIONS)[number]["id"] | null>(null);
  const [learn, setLearn] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const amount = preset === "custom" ? Math.round((parseFloat(custom) || 0) * 100) : preset;
  const valid = amount > 0 && amount <= balances.savings;
  const chosen = ALLOCATIONS.find((a) => a.id === alloc);

  if (done && chosen) {
    return (
      <div className="px-5 pt-14 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow animate-pop">
          <Check className="size-10" strokeWidth={2.5} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold">Allocation preference saved</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <b className="text-primary">{money(amount)}</b> to {chosen.name}.
        </p>
        <Panel className="mt-6 divide-y divide-foreground/10 p-0">
          <Row label="Bank of America Savings" value={money(balances.savings)} />
          <Row label="Robinhood Brokerage" value={money(balances.brokerage)} />
          <Row label="Total Assets (unchanged)" value={money(totalAssets(balances))} green />
        </Panel>
        <p className="mt-3 text-left text-[11px] text-muted-foreground">
          Moving money between your own accounts doesn’t change your total assets. {SIM_DISCLOSURE}
        </p>
        <button
          onClick={onDone}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground shadow-glow"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <>
      <Bar title="Put My Savings to Work" onBack={onBack} />
      <div className="px-4 pt-2">
        <div className="flex gap-2">
          <div className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <Sparkles className="size-3.5" />
          </div>
          <div className="rounded-[20px] rounded-tl-md border border-foreground/10 bg-card p-3.5 text-sm leading-relaxed">
            You have <b className="text-primary">{money(savedCents)}</b> in confirmed savings.
            Before investing, make sure you have enough emergency savings for unexpected expenses.
          </div>
        </div>

        <Title>Amount</Title>
        <div className="grid grid-cols-4 gap-2">
          {([5000, 10000, 20000, "custom"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPreset(p)}
              aria-pressed={preset === p}
              className={cn(
                "h-11 rounded-xl border text-sm font-bold",
                preset === p
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-foreground/15 bg-card",
              )}
            >
              {p === "custom" ? "Custom" : money(p).replace(".00", "")}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <input
            inputMode="decimal"
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder="Enter amount, e.g. 75"
            aria-label="Custom amount"
            className="mt-2 h-11 w-full rounded-xl border border-foreground/20 bg-card px-3 text-sm outline-none focus:border-primary"
          />
        )}
        <Panel className="mt-3 flex items-center gap-2 p-3 text-xs">
          <div className="flex-1">
            <p className="text-muted-foreground">From</p>
            <p className="font-semibold">Bank of America Savings</p>
          </div>
          <ArrowRight className="size-4 text-primary" />
          <div className="flex-1 text-right">
            <p className="text-muted-foreground">To</p>
            <p className="font-semibold">Robinhood Brokerage</p>
          </div>
        </Panel>

        <Title>How would you like to allocate it?</Title>
        <div className="space-y-2">
          {ALLOCATIONS.map(({ id, name, text, risk, Icon }) => (
            <button
              key={id}
              onClick={() => setAlloc(id)}
              aria-pressed={alloc === id}
              className={cn(
                "flex w-full items-start gap-3 rounded-[20px] border bg-card p-3.5 text-left",
                alloc === id ? "border-2 border-primary" : "border-foreground/10",
              )}
            >
              <div
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl",
                  alloc === id
                    ? "bg-primary text-primary-foreground"
                    : "border border-foreground/15",
                )}
              >
                <Icon className="size-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">{name}</p>
                <p className="text-xs text-muted-foreground">{text}</p>
                <span className="mt-1.5 inline-block rounded-full border border-foreground/30 px-2 py-0.5 text-[10px] font-bold">
                  {risk}
                </span>
              </div>
            </button>
          ))}
        </div>
        <button onClick={() => setLearn((l) => !l)} className="mt-3 text-xs font-bold text-primary">
          {learn ? "Hide details" : "Learn More"}
        </button>
        {learn && (
          <Panel className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <p>
              <b className="text-foreground">Cash</b> keeps your money available; it may lose buying
              power over time.
            </p>
            <p>
              <b className="text-foreground">Short-term Treasuries</b> are government debt with
              short maturities; prices can still move.
            </p>
            <p>
              <b className="text-foreground">Index portfolios</b> spread money across many
              companies; value can fall, especially short term.
            </p>
            <p>No option here is risk-free and returns are not guaranteed.</p>
          </Panel>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button onClick={onBack} className="h-12 rounded-2xl border border-primary font-bold">
            Go Back
          </button>
          <button
            disabled={!valid || !alloc}
            onClick={() => setConfirming(true)}
            className="h-12 rounded-2xl bg-primary px-2 text-sm font-bold text-primary-foreground shadow-glow disabled:opacity-35 disabled:shadow-none"
          >
            Review Allocation
          </button>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">{SIM_DISCLOSURE}</p>
      </div>

      {confirming && chosen && (
        <Sheet onClose={() => setConfirming(false)} label="Review allocation">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Your approval needed
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Confirm this allocation?</h2>
          <div className="mt-4 divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-background">
            <Row label="Selected amount" value={money(amount)} green />
            <Row label="Source account" value="Bank of America Savings" />
            <Row label="Destination account" value="Robinhood Brokerage" />
            <Row label="Selected allocation" value={chosen.name} />
            <Row label="Risk label" value={chosen.risk} />
          </div>
          <p className="mt-3 text-xs font-bold">Returns are not guaranteed.</p>
          <p className="mt-1 text-xs text-muted-foreground">{SIM_DISCLOSURE}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setConfirming(false)}
              className="h-12 rounded-2xl border border-primary font-bold"
            >
              Go Back
            </button>
            <button
              onClick={() => {
                onTransfer(amount);
                setConfirming(false);
                setDone(true);
              }}
              className="h-12 rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-glow"
            >
              Confirm Transfer
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
