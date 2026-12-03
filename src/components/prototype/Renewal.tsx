import { BrandLogo } from "./Brand";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  Info,
  Layers,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { money, subById } from "./data";
import { BillingSourceBlock } from "./Insights";

/** ChatGPT Pro renewal facts (mock). Charge date fixed to Oct 24; review date = charge date + months. Subscription keeps billing monthly. */
export const RENEWAL_MONTHS = [1, 3, 6, 12] as const;
export type RenewalPlan = {
  months: number;
  reminderDays: number;
  quiet: boolean;
  earlyAlerts: boolean;
};
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const CHARGE_MONTH = 9; // October (0-based)
const CHARGE_DAY = 24;
const primarySub = () => subById("chatgpt");
export const reviewDate = (months: number) =>
  `${MONTHS[(CHARGE_MONTH + months) % 12]} ${CHARGE_DAY}`;
/** Estimated monthly charges until the review date (billed monthly, not prepaid). */
export const renewalTotal = (months: number) => primarySub().priceCents * months;
export const planLabel = (p: RenewalPlan) =>
  `Continuing monthly — review ${reviewDate(p.months)}, reminder ${p.reminderDays} day${p.reminderDays === 1 ? "" : "s"} before${p.quiet ? " · quiet until then" : ""}`;

function Sheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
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
        className="relative max-h-[90%] overflow-y-auto rounded-t-3xl border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
        {children}
      </div>
    </div>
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

export function BellButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={count ? `Notifications, ${count} new` : "Notifications"}
      className="relative grid size-10 place-items-center rounded-full border border-primary/30 bg-card hover:bg-primary-soft"
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-extrabold text-primary-foreground shadow-glow">
          {count}
        </span>
      )}
    </button>
  );
}

export function NotificationCenter({
  reviewed,
  plan,
  onClose,
  onReview,
}: {
  reviewed: boolean;
  plan: RenewalPlan | null;
  onClose: () => void;
  onReview: () => void;
}) {
  const s = primarySub();
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background animate-rise sm:pt-[47px]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <button
          onClick={onClose}
          aria-label="Back"
          className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted"
        >
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="flex-1 text-base font-bold">Notifications</h1>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <div
          className={cn(
            "rounded-[22px] bg-card bg-card-glow p-4 shadow-glow",
            reviewed ? "border border-primary/40" : "border-2 border-foreground",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <AlertTriangle className="size-4" />
              Renewal soon
            </span>
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
              {reviewed ? "Reviewed" : "New"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <BrandLogo id={s.id} name={s.name} size={36} />
            <h2 className="text-xl font-extrabold">{s.name} renews in 3 days</h2>
          </div>
          <p className="mt-1 text-sm">
            <span className="font-bold text-primary">{money(s.priceCents)}</span> will be charged on
            October 24. Review your usage and plan options.
          </p>
          <div className="mt-3 divide-y rounded-2xl border bg-background">
            <Row label="Current price" value={`${money(s.priceCents)}/mo`} green />
            <Row label="Observed usage" value="4 of last 30 days" />
            <Row label="Recent trend" value="Decreasing" />
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-sm">
            <Sparkles className="size-4 text-primary" />
            <span className="text-muted-foreground">AI recommendation:</span>
            <span className="font-bold">Review plan options</span>
          </p>
          {plan && <p className="mt-2 text-xs font-semibold text-primary">{planLabel(plan)}</p>}
          <button
            onClick={onReview}
            className="mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary font-bold text-primary-foreground hover:opacity-90"
          >
            Review Renewal <ChevronRight className="size-4" />
          </button>
        </div>
        <Notice
          icon={<BrandLogo id="canva" name="Canva Pro" size={34} />}
          title="Canva Pro renews tomorrow"
          text="$14.99 will be charged on October 22."
        />
        <Notice
          icon={<BrandLogo id="netflix" name="Netflix" size={34} />}
          title="Netflix renews in 7 days"
          text="$17.99 will be charged on October 28."
        />
        <Notice
          icon={<Layers />}
          title="Possible music-service overlap"
          text="YouTube Premium and Apple Music are both active."
        />
      </div>
    </div>
  );
}

function Notice({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[20px] border border-primary/25 bg-card p-3.5">
      <div className="grid min-w-9 shrink-0 place-items-center rounded-xl text-primary [&>svg]:size-4">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

type Choice = "keep" | "lower" | "review" | "cancel" | "later";

export function RenewalSheet({
  onClose,
  onContinue,
  onKeep,
  onLower,
  onCancel,
}: {
  onClose: () => void;
  onContinue: (plan: RenewalPlan) => void;
  onKeep: () => void;
  onLower: () => void;
  onCancel: () => void;
}) {
  const s = primarySub();
  const [months, setMonths] = useState(3);
  const [reminderDays, setReminderDays] = useState(3);
  const [customReminder, setCustomReminder] = useState("");
  const [quiet, setQuiet] = useState(true);
  const [earlyAlerts, setEarlyAlerts] = useState(true);
  const [choice, setChoice] = useState<Choice | null>(null);
  const approve = () => {
    if (choice === "review") onContinue({ months, reminderDays, quiet, earlyAlerts });
    else if (choice === "keep") onKeep();
    else if (choice === "lower") onLower();
    else if (choice === "cancel") onCancel();
    else onClose();
  };
  const choices: { id: Choice; label: string; wide?: boolean }[] = [
    { id: "keep", label: "Keep Current Plan" },
    { id: "lower", label: "Explore Lower-Cost Plan" },
    { id: "review", label: "Continue and Review Later", wide: true },
    { id: "cancel", label: "Cancel Subscription" },
    { id: "later", label: "Decide Later" },
  ];
  return (
    <Sheet label="Renewal decision" onClose={onClose}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {s.name} · Renewal decision
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Does this plan still fit your needs?</h2>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-4 divide-y rounded-2xl border bg-background">
        <Row label="Current price" value={`${money(s.priceCents)} per month`} green />
        <Row label="Renewal date" value="October 24" />
        <Row label="Observed usage" value="4 active days / last 30" />
        <Row label="Recent usage trend" value="Decreasing" />
        <Row label="User-rated importance" value="Not yet provided" />
      </div>

      <div className="mt-4">
        <BillingSourceBlock sub={s} />
      </div>

      <div className="mt-4 rounded-2xl border border-primary/40 bg-primary-soft/40 p-3 text-sm">
        <p className="flex items-center gap-1.5 font-bold text-primary">
          <Sparkles className="size-3.5" />
          AI recommendation
        </p>
        <p className="mt-1 leading-relaxed">
          Measured usage fell from 11 active days to 4. A{" "}
          <b className="text-primary">lower-cost plan is worth reviewing</b>, but your personal use
          case is missing, so low usage is not treated as proof that the subscription has low value.
        </p>
      </div>

      <p className="mt-4 text-sm font-semibold">Your decision</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {choices.map((c) => (
          <button
            key={c.id}
            onClick={() => setChoice(c.id)}
            aria-pressed={choice === c.id}
            className={cn(
              "relative min-h-12 rounded-xl px-2 text-sm font-bold transition-colors",
              c.wide && "col-span-2",
              choice === c.id
                ? "border-2 border-primary bg-primary text-primary-foreground"
                : c.id === "cancel"
                  ? "border-2 border-foreground bg-background"
                  : "border border-primary/40 bg-background hover:bg-primary-soft",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {choice === "review" && (
        <div className="mt-3 animate-rise">
          <p className="text-sm font-semibold">Review again in</p>
          <div
            className="mt-2 grid grid-cols-4 gap-2"
            role="radiogroup"
            aria-label="Review again in"
          >
            {RENEWAL_MONTHS.map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={months === m}
                aria-label={`Review again in ${m} month${m > 1 ? "s" : ""}`}
                onClick={() => setMonths(m)}
                className={cn(
                  "h-11 rounded-xl border text-sm font-bold transition-colors",
                  months === m
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-primary/40 bg-background hover:bg-primary-soft",
                )}
              >
                {m} mo
              </button>
            ))}
          </div>
          <div className="mt-3 divide-y rounded-2xl border bg-background" aria-live="polite">
            <Row label="Billing" value={`Monthly, ${money(s.priceCents)}`} />
            <Row label="Review again" value={reviewDate(months)} green />
            <Row label="Est. charges until review" value={money(renewalTotal(months))} />
          </div>
          <p className="mt-4 text-sm font-semibold">Remind me before the review</p>
          <div
            className="mt-2 grid grid-cols-4 gap-2"
            role="radiogroup"
            aria-label="Reminder timing"
          >
            {[7, 3, 1].map((days) => (
              <button
                key={days}
                role="radio"
                aria-checked={reminderDays === days && !customReminder}
                onClick={() => {
                  setReminderDays(days);
                  setCustomReminder("");
                }}
                className={cn(
                  "h-10 rounded-xl border text-xs font-bold",
                  reminderDays === days && !customReminder
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-primary/40 bg-background",
                )}
              >
                {days} day{days === 1 ? "" : "s"}
              </button>
            ))}
            <input
              aria-label="Custom reminder days"
              value={customReminder}
              onChange={(event) => {
                const value = event.target.value.replace(/\D/g, "").slice(0, 2);
                setCustomReminder(value);
                if (value) setReminderDays(Math.max(1, Number(value)));
              }}
              inputMode="numeric"
              placeholder="Custom"
              className={cn(
                "h-10 min-w-0 rounded-xl border bg-background px-2 text-center text-xs font-bold outline-none",
                customReminder ? "border-primary text-primary" : "border-primary/40",
              )}
            />
          </div>
          <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border bg-background">
            <button
              role="switch"
              aria-checked={quiet}
              onClick={() => setQuiet((value) => !value)}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-3 text-left text-xs"
            >
              <span>
                <b className="block">Quiet mode</b>
                <span className="text-muted-foreground">
                  No routine prompts during the keep period
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-1 font-bold",
                  quiet ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                {quiet ? "On" : "Off"}
              </span>
            </button>
            <button
              role="switch"
              aria-checked={earlyAlerts}
              onClick={() => setEarlyAlerts((value) => !value)}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-3 text-left text-xs"
            >
              <span>
                <b className="block">Important changes</b>
                <span className="text-muted-foreground">
                  Alert early for price or benefit changes
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-1 font-bold",
                  earlyAlerts ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                {earlyAlerts ? "On" : "Off"}
              </span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            The subscription keeps billing monthly. This only controls review timing and
            notifications — nothing is paid in advance.
          </p>
        </div>
      )}

      <button
        onClick={approve}
        disabled={!choice}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground hover:opacity-90 disabled:opacity-35"
      >
        {choice ? "Approve selection" : "Select an option"}
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        AI suggests. You decide. Nothing changes without your approval.
      </p>
    </Sheet>
  );
}

export function RenewalConfirmSheet({
  plan,
  onBack,
  onConfirm,
}: {
  plan: RenewalPlan;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const s = primarySub();
  return (
    <Sheet label="Confirm review reminder" onClose={onBack}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Your approval needed
      </p>
      <h2 className="mt-1 text-xl font-extrabold">Continue {s.name} and review later?</h2>
      <div className="mt-4 divide-y rounded-2xl border bg-background">
        <Row label="Subscription" value={s.name} />
        <Row label="Billing" value={`Continues monthly at ${money(s.priceCents)}`} />
        <Row label="Review again in" value={`${plan.months} month${plan.months > 1 ? "s" : ""}`} />
        <Row label="Next review date" value={reviewDate(plan.months)} green />
        <Row
          label="Reminder"
          value={`${plan.reminderDays} day${plan.reminderDays === 1 ? "" : "s"} before`}
        />
        <Row label="Quiet mode" value={plan.quiet ? "On" : "Off"} />
        <Row label="Price / benefit alerts" value={plan.earlyAlerts ? "On" : "Off"} />
        <Row label="Est. charges until review" value={money(renewalTotal(plan.months))} />
      </div>
      <div className="mt-3">
        <BillingSourceBlock sub={s} compact />
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        No payment is made until you review and confirm the final renewal details.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          onClick={onBack}
          className="h-12 rounded-2xl border border-primary bg-card font-bold hover:bg-primary-soft"
        >
          Go Back
        </button>
        <button
          onClick={onConfirm}
          className="h-12 rounded-2xl bg-primary font-bold text-primary-foreground hover:opacity-90"
        >
          Confirm
        </button>
      </div>
    </Sheet>
  );
}

export function RenewalSuccess({
  plan,
  onHome,
  onView,
  onAsk,
}: {
  plan: RenewalPlan;
  onHome: () => void;
  onView: () => void;
  onAsk: () => void;
}) {
  const s = primarySub();
  return (
    <div className="px-5 pt-14 text-center">
      <div className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow animate-pop">
        <Check className="size-10" strokeWidth={2.5} />
      </div>
      <h1 className="mt-5 text-2xl font-extrabold">Review reminder set</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {s.name} continues monthly. ValuLoop will remind you to review it in{" "}
        <b className="text-primary">
          {plan.months} month{plan.months > 1 ? "s" : ""}
        </b>
        .
      </p>
      <div className="mt-6 divide-y rounded-[22px] border bg-card text-left">
        <Row label="Review again" value={reviewDate(plan.months)} green />
        <Row
          label="Reminder"
          value={`${plan.reminderDays} day${plan.reminderDays === 1 ? "" : "s"} before`}
        />
        <Row label="Quiet mode" value={plan.quiet ? "On" : "Off"} />
        <Row label="Est. charges until review" value={money(renewalTotal(plan.months))} />
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-muted p-3 text-left text-xs text-muted-foreground">
        <CalendarClock className="mt-0.5 size-3.5 shrink-0" />
        Your renewal preference was saved. ValuLoop will notify you before the next charge.
      </p>
      <div className="mt-6 space-y-2.5">
        <button
          onClick={onHome}
          className="flex h-12 w-full items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground hover:opacity-90"
        >
          Return Home
        </button>
        <button
          onClick={onView}
          className="flex h-12 w-full items-center justify-center rounded-2xl border border-primary bg-card font-bold hover:bg-primary-soft"
        >
          View Subscription
        </button>
        <button
          onClick={onAsk}
          className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl border border-primary/40 bg-card font-bold hover:bg-primary-soft"
        >
          <Sparkles className="size-4 text-primary" />
          Ask AI About This Decision
        </button>
      </div>
    </div>
  );
}
