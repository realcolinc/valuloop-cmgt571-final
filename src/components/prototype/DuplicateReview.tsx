import { useState } from "react";
import { BrandLogo } from "./Brand";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Choice = "block" | "allow";

export function DuplicateReview({
  onBack,
  onViewExisting,
}: {
  onBack: () => void;
  onViewExisting: () => void;
}) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [confirmed, setConfirmed] = useState<Choice | null>(null);

  if (confirmed) {
    const blocked = confirmed === "block";
    return (
      <div className="px-5 pt-14 text-center">
        <div
          className={cn(
            "mx-auto grid size-20 place-items-center rounded-full shadow-glow",
            blocked ? "bg-primary text-primary-foreground" : "border-2 border-foreground bg-card",
          )}
        >
          {blocked ? (
            <ShieldCheck className="size-10" strokeWidth={2.4} />
          ) : (
            <Check className="size-10" />
          )}
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wide text-primary">
          Duplicate protection
        </p>
        <h1 className="mt-1 text-2xl font-extrabold">
          {blocked ? "Purchase paused" : "Duplicate allowed"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {blocked
            ? "The second ChatGPT subscription was stopped before the charge. Your existing plan remains active."
            : "You approved keeping both subscriptions. ValuLoop recorded your decision and will monitor future charges."}
        </p>
        <div className="mt-6 rounded-[22px] border border-primary/35 bg-card p-4 text-left">
          <div className="flex items-center gap-3">
            <BrandLogo id="chatgpt" name="ChatGPT" size={42} />
            <div>
              <p className="font-extrabold">ChatGPT</p>
              <p className="text-xs text-muted-foreground">
                2 accounts detected · decision recorded
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={onBack}
          className="mt-6 h-12 w-full rounded-2xl bg-primary font-bold text-primary-foreground"
        >
          Return Home
        </button>
        <button
          onClick={onViewExisting}
          className="mt-2.5 h-12 w-full rounded-2xl border border-primary bg-card font-bold"
        >
          View Existing Subscription
        </button>
        <p className="mt-4 text-[11px] text-muted-foreground">
          No subscription or payment is changed without your approval.
        </p>
      </div>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex h-14 items-center gap-2 px-4 backdrop-blur-md">
        <button
          onClick={onBack}
          aria-label="Back"
          className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted"
        >
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="flex-1 text-base font-semibold">Duplicate Protection</h1>
        <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">
          Action Required
        </span>
      </header>
      <div className="px-4 pt-2">
        <div className="rounded-[24px] border border-primary/55 bg-card p-4 shadow-glow">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <AlertTriangle className="size-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-primary">
                Possible duplicate detected
              </p>
              <h2 className="mt-1 text-xl font-extrabold leading-tight">
                A second ChatGPT plan may be starting
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            ValuLoop found the same service across two different accounts before the new purchase
            was completed.
          </p>
        </div>

        <div className="mb-2 mt-5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Accounts compared</h2>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
            <Sparkles className="size-3" />
            High confidence
          </span>
        </div>
        <div className="space-y-2.5">
          <div className="rounded-[21px] border border-primary/35 bg-card p-3.5">
            <div className="flex items-center gap-3">
              <BrandLogo id="chatgpt" name="ChatGPT Pro" size={40} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">Existing subscription</p>
                <p className="text-xs text-muted-foreground">Personal OpenAI account · Active</p>
              </div>
              <span className="rounded-full bg-primary-soft px-2 py-1 text-[10px] font-bold text-primary">
                Already paid
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <p className="rounded-xl bg-background p-2.5">
                <span className="block text-muted-foreground">Managed through</span>
                <b>OpenAI website</b>
              </p>
              <p className="rounded-xl bg-background p-2.5">
                <span className="block text-muted-foreground">Detected on</span>
                <b>Visa ••4821</b>
              </p>
            </div>
          </div>
          <div className="rounded-[21px] border-2 border-foreground bg-card p-3.5">
            <div className="flex items-center gap-3">
              <BrandLogo id="chatgpt" name="ChatGPT" size={40} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">New subscription attempt</p>
                <p className="text-xs text-muted-foreground">Second Apple ID · Waiting</p>
              </div>
              <span className="rounded-full border border-foreground/40 px-2 py-1 text-[10px] font-bold">
                Paused
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <p className="rounded-xl bg-background p-2.5">
                <span className="block text-muted-foreground">Would be managed through</span>
                <b>Apple Subscriptions</b>
              </p>
              <p className="rounded-xl bg-background p-2.5">
                <span className="block text-muted-foreground">Payment method</span>
                <b>Visa ••4821</b>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-foreground/10 bg-card p-3.5 text-xs">
          <p className="flex gap-2">
            <UserRound className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <b>Different accounts:</b> Personal OpenAI account and Second Apple ID.
            </span>
          </p>
          <p className="mt-2 flex gap-2">
            <CreditCard className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <b>Same payment signal:</b> both connect to Visa ••4821.
            </span>
          </p>
        </div>

        <p className="mb-2 mt-5 text-sm font-semibold">
          Should ValuLoop allow the second subscription?
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => setChoice("block")}
            aria-pressed={choice === "block"}
            className={cn(
              "min-h-14 rounded-2xl px-2 text-sm font-bold",
              choice === "block"
                ? "bg-primary text-primary-foreground shadow-glow"
                : "border border-primary bg-card",
            )}
          >
            Block Duplicate
            <span className="block text-[10px] font-semibold opacity-70">Recommended</span>
          </button>
          <button
            onClick={() => setChoice("allow")}
            aria-pressed={choice === "allow"}
            className={cn(
              "min-h-14 rounded-2xl px-2 text-sm font-bold",
              choice === "allow"
                ? "border-2 border-foreground bg-foreground text-background"
                : "border border-foreground/25 bg-card",
            )}
          >
            Allow Anyway
            <span className="block text-[10px] font-semibold opacity-70">Keep both</span>
          </button>
        </div>
        <button
          onClick={() => choice && setConfirmed(choice)}
          disabled={!choice}
          className="mt-3 h-12 w-full rounded-2xl bg-primary font-bold text-primary-foreground disabled:opacity-35"
        >
          {choice ? "Confirm My Decision" : "Choose an option"}
        </button>
        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
          ValuLoop checks for duplicate coverage before purchase and asks for confirmation before
          approving or blocking a charge.
        </p>
      </div>
    </>
  );
}
