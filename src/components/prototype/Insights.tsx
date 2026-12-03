import { BrandLogo, brandKey } from "./Brand";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Check,
  ChevronRight,
  CreditCard,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { manageDestination, manageLabel, money, subById, type Sub } from "./data";

/** Renders overlays inside the phone canvas (target div lives in Prototype). */
function PhoneOverlay({ children }: { children: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.getElementById("vl-overlay")), []);
  return el ? createPortal(children, el) : null;
}

function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <PhoneOverlay>
      <div className="absolute inset-0 z-50 flex flex-col justify-end">
        <button
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 bg-background/70 backdrop-blur-sm"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="relative max-h-[85%] overflow-y-auto rounded-t-3xl border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
        >
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
          {children}
        </div>
      </div>
    </PhoneOverlay>
  );
}

/* ---------------- Billing and management ---------------- */

export const PRIVACY_NOTE =
  "ValuLoop uses read-only access and never changes a subscription without user approval.";

function SourceRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5 px-3.5 py-2.5 text-sm">
      <span className="mt-0.5 grid w-[26px] shrink-0 place-items-center text-primary [&>svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="break-words font-semibold">{value}</p>
      </div>
    </div>
  );
}

const SOURCES = ["Apple", "Google Play", "PayPal", "Merchant website", "Another source"];

/** Billing and Management card. `compact` hides actions (used in confirmation sheets). */
export function BillingSourceBlock({ sub, compact = false }: { sub: Sub; compact?: boolean }) {
  const [why, setWhy] = useState(false);
  const [open, setOpen] = useState(false);
  const [testUnknown, setTestUnknown] = useState(false);
  const b = testUnknown ? null : sub.billedThrough;
  return (
    <div className="rounded-[20px] border border-primary/40 bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">Billing and Management</p>
        <button
          onClick={() => setWhy(true)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-primary"
        >
          <Info className="size-3.5" />
          Why this source?
        </button>
      </div>
      <div className="mt-2 divide-y divide-foreground/10 rounded-2xl border border-foreground/10">
        <SourceRow
          icon={
            b && brandKey(b.label) ? (
              <BrandLogo id={brandKey(b.label)} name={b.label} size={26} />
            ) : (
              <Store />
            )
          }
          label="Managed through"
          value={b ? b.label : "Not confirmed"}
        />
        <SourceRow
          icon={
            brandKey(sub.detectedFrom) ? (
              <BrandLogo id={brandKey(sub.detectedFrom)} name={sub.detectedFrom ?? ""} size={26} />
            ) : (
              <CreditCard />
            )
          }
          label="Payment detected on"
          value={sub.detectedFrom ?? "Unknown"}
        />
        <SourceRow icon={<CalendarDays />} label="Next charge" value={sub.nextCharge} />
      </div>
      {!b && <UnknownSource sub={sub} />}
      {!compact && (
        <>
          <button
            onClick={() => setOpen(true)}
            className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary px-3 text-center text-sm font-bold text-primary-foreground shadow-glow"
          >
            {!b && <Search className="size-4" />}
            {manageLabel(b)}
            <ChevronRight className="size-4 shrink-0" />
          </button>
          <button
            onClick={() => setTestUnknown((t) => !t)}
            className="mt-1.5 w-full text-center text-[11px] text-muted-foreground underline-offset-2 hover:underline"
          >
            {testUnknown ? "Show detected source" : "Test unknown-source state"}
          </button>
        </>
      )}
      <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3 shrink-0 text-primary" />
        {PRIVACY_NOTE}
      </p>
      {open && <ManageSheet sub={sub} source={b} onClose={() => setOpen(false)} />}
      {why && <WhySheet sub={sub} onClose={() => setWhy(false)} />}
    </div>
  );
}

function UnknownSource({ sub }: { sub: Sub }) {
  const [step, setStep] = useState<"idle" | "identify" | "not" | "later">("idle");
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="mt-2 rounded-2xl border-2 border-foreground/60 p-3 text-xs">
      <p className="text-sm font-bold">Management source not confirmed</p>
      <p className="mt-1 text-muted-foreground">
        We found this recurring charge on {sub.detectedFrom ?? "a connected account"}, but we could
        not confirm where the subscription is managed.
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          onClick={() => setStep("identify")}
          className="col-span-2 min-h-11 rounded-xl border border-primary px-2 font-bold"
        >
          Help Me Identify It
        </button>
        <button
          onClick={() => setStep("not")}
          className="min-h-11 rounded-xl border border-foreground/30 px-2 font-bold"
        >
          Mark as Not a Subscription
        </button>
        <button
          onClick={() => setStep("later")}
          className="min-h-11 rounded-xl border border-foreground/30 px-2 font-bold"
        >
          Decide Later
        </button>
      </div>
      {step === "identify" && (
        <div className="mt-3">
          <p className="font-semibold">Where did you purchase {sub.name}?</p>
          <div className="mt-2 space-y-1.5" role="radiogroup">
            {SOURCES.map((o) => (
              <button
                key={o}
                role="radio"
                aria-checked={picked === o}
                onClick={() => setPicked(o)}
                className={cn(
                  "flex min-h-10 w-full items-center gap-2 rounded-xl border px-3 text-left font-semibold",
                  picked === o ? "border-primary text-primary" : "border-foreground/15",
                )}
              >
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full border",
                    picked === o ? "border-primary" : "border-foreground/40",
                  )}
                >
                  {picked === o && <span className="size-2 rounded-full bg-primary" />}
                </span>
                {o}
              </button>
            ))}
          </div>
          {picked && (
            <p className="mt-2 font-semibold text-primary">
              Thanks — saved “{picked}” as the billing source.
            </p>
          )}
        </div>
      )}
      {step === "not" && (
        <p className="mt-2 font-semibold text-primary">
          Marked as not a subscription. Future matching charges will be reviewed.
        </p>
      )}
      {step === "later" && (
        <p className="mt-2 font-semibold text-primary">Okay — we'll ask again later.</p>
      )}
    </div>
  );
}

export function WhySheet({ sub, onClose }: { sub: Sub; onClose: () => void }) {
  const isGpt = sub.id === "chatgpt";
  const evidence = isGpt
    ? [
        "OpenAI receipt email",
        "Transaction description: OPENAI *CHATGPT",
        "Bank of America Visa ••4821",
        "Last detected charge: September 12",
      ]
    : sub.evidence.map((e) => `${e.source}: ${e.detail}`);
  return (
    <Modal label="Why this source?" onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-extrabold">Why this source?</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-sm">
        ValuLoop identified where this subscription is managed by comparing receipt emails,
        transaction descriptions, and previous payment records.
      </p>
      <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-primary">
        Evidence reviewed
      </p>
      <ul className="mt-1.5 space-y-1.5 rounded-2xl border border-foreground/10 bg-background p-3 text-xs">
        {evidence.map((e) => (
          <li key={e} className="flex gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="break-words">{e}</span>
          </li>
        ))}
      </ul>
      <button
        onClick={onClose}
        className="mt-4 min-h-12 w-full rounded-2xl border border-primary bg-card font-bold"
      >
        Close
      </button>
    </Modal>
  );
}

function ManageSheet({
  sub,
  source: b,
  onClose,
}: {
  sub: Sub;
  source: Sub["billedThrough"];
  onClose: () => void;
}) {
  const [opened, setOpened] = useState(false);
  const dest = b ? manageDestination(b) : null;
  const who = b ? (b.kind === "merchant" ? b.merchant! : b.label) : null;
  const title = b ? `Managed through ${who}` : "Management source not confirmed";
  const pay = sub.detectedFrom ?? "a connected account";
  const body = !b
    ? `ValuLoop detected ${sub.name} on your ${pay}, but couldn't confirm who manages it. Check your app-store subscriptions, PayPal, and receipt emails to find where it was purchased.`
    : b.kind === "merchant"
      ? `${sub.name} is managed through the ${b.label}. ValuLoop detected the recurring charge on your ${pay}. Changes to the plan would normally be completed through your ${b.merchant} account.`
      : `${sub.name} is managed through ${b.label}. ValuLoop detected the recurring charge on your ${pay}. Changes would normally be completed in ${dest}.`;
  const confirmMsg = !b
    ? "ValuLoop is searching your connected receipt emails."
    : b.kind === "apple"
      ? "Apple Subscriptions is ready to open securely."
      : b.kind === "google"
        ? "Google Play subscription settings are ready to open securely."
        : b.kind === "paypal"
          ? "PayPal automatic payments is ready to open securely."
          : `The ${b.merchant} subscription-management page is ready to open securely.`;
  return (
    <Modal label={title} onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-extrabold">{title}</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed">{body}</p>
      <div className="mt-3 space-y-1.5 rounded-2xl border border-foreground/10 bg-background p-3 text-xs">
        <p>
          <span className="text-muted-foreground">Managed by: </span>
          <b>{b ? b.label : "Not confirmed"}</b>
        </p>
        <p>
          <span className="text-muted-foreground">Payment detected on: </span>
          <b>{pay}</b>
        </p>
        <p>
          <span className="text-muted-foreground">To cancel or change: </span>
          <b>{dest ?? "Identify the management source first"}</b>
        </p>
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
        ValuLoop will not make changes without your explicit approval.
      </p>
      {opened && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-primary/40 p-2.5 text-sm font-semibold text-primary"
        >
          {confirmMsg}
        </p>
      )}
      <div className="mt-4 grid gap-2.5">
        <button
          onClick={() => setOpened(true)}
          className="min-h-12 rounded-2xl bg-primary px-3 font-bold text-primary-foreground shadow-glow"
        >
          {b ? `Open ${who}` : "Search Connected Receipts"}
        </button>
        <button
          onClick={onClose}
          className="min-h-12 rounded-2xl border border-primary bg-card font-bold"
        >
          Not Now
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- Overlap insights ---------------- */

function ChoiceButtons({
  options,
  chosen,
  onChoose,
}: {
  options: string[];
  chosen: string | null;
  onChoose: (o: string) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChoose(o)}
          aria-pressed={chosen === o}
          className={cn(
            "min-h-11 rounded-xl px-2 text-xs font-bold",
            chosen === o
              ? "bg-primary text-primary-foreground"
              : "border border-primary/50 bg-background hover:bg-primary-soft",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Line({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex justify-between gap-2 px-3 py-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-bold tabular-nums", green && "text-primary")}>{value}</span>
    </div>
  );
}

export function OverlapInsights({ openSub }: { openSub: (id: string) => void }) {
  const [music, setMusic] = useState<string | null>(null);
  const [storage, setStorage] = useState<string | null>(null);
  const yt = subById("youtube"),
    am = subById("applemusic"),
    ic = subById("icloud"),
    db = subById("dropbox");
  return (
    <div className="space-y-2.5">
      <div className="rounded-[22px] border-2 border-foreground/70 bg-card p-4 shadow-card">
        <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
          <Sparkles className="size-3.5" />
          AI Insight · potential
        </p>
        <h3 className="mt-1 font-extrabold">Possible music-service overlap</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          YouTube Premium includes access to YouTube Music, while Apple Music is also active. Review
          whether both services provide enough value.
        </p>
        <div className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10 bg-background">
          <Line label="YouTube Premium" value={`${money(yt.priceCents)}/mo`} />
          <Line label="Apple Music" value={`${money(am.priceCents)}/mo`} />
          <Line label="Combined cost" value={`${money(yt.priceCents + am.priceCents)}/mo`} />
          <Line
            label="Potential Apple Music savings"
            value={`${money(am.priceCents * 12)}/yr`}
            green
          />
        </div>
        <ChoiceButtons
          options={["Keep Both", "Compare Benefits", "Review Apple Music", "Decide Later"]}
          chosen={music}
          onChoose={(o) => (o === "Review Apple Music" ? openSub("applemusic") : setMusic(o))}
        />
        {music === "Compare Benefits" && (
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl border border-foreground/10 p-2">
              <b>YouTube Premium</b>
              <p className="text-muted-foreground">
                Ad-free video, background play, YouTube Music · used 18/30 days
              </p>
            </div>
            <div className="rounded-xl border border-foreground/10 p-2">
              <b>Apple Music</b>
              <p className="text-muted-foreground">
                Music library, lossless audio · used 6/30 days
              </p>
            </div>
          </div>
        )}
        {music === "Keep Both" && (
          <p className="mt-2 text-xs font-semibold text-primary">
            Noted — you chose to keep both. Nothing was changed.
          </p>
        )}
        {music === "Decide Later" && (
          <p className="mt-2 text-xs font-semibold text-primary">
            We'll remind you before Apple Music renews on November 2.
          </p>
        )}
      </div>

      <div className="rounded-[22px] border border-foreground/15 bg-card p-4 shadow-card">
        <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
          <Sparkles className="size-3.5" />
          AI Insight · potential
        </p>
        <h3 className="mt-1 font-extrabold">Possible cloud-storage overlap</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          You currently pay for both iCloud+ and Dropbox Plus. Compare storage usage and device
          needs before changing either service.
        </p>
        <div className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10 bg-background">
          <Line label="iCloud+" value={`${money(ic.priceCents)}/mo`} />
          <Line label="Dropbox Plus" value={`${money(db.priceCents)}/mo`} />
          <Line label="Combined cost" value={`${money(ic.priceCents + db.priceCents)}/mo`} />
        </div>
        <ChoiceButtons
          options={["Compare Storage", "Review iCloud+", "Review Dropbox Plus", "Decide Later"]}
          chosen={storage}
          onChoose={(o) =>
            o === "Review iCloud+"
              ? openSub("icloud")
              : o === "Review Dropbox Plus"
                ? openSub("dropbox")
                : setStorage(o)
          }
        />
        {storage === "Compare Storage" && (
          <p className="mt-2 text-xs text-muted-foreground">
            iCloud+: device backups, 120 GB used. Dropbox Plus: file sync, storage used Unknown.
            These services aren't necessarily interchangeable.
          </p>
        )}
        {storage === "Decide Later" && (
          <p className="mt-2 text-xs font-semibold text-primary">
            Okay — no changes. We'll check in later.
          </p>
        )}
      </div>
    </div>
  );
}

export const OTHER_INSIGHT_IDS = [
  "chatgpt",
  "canva",
  "netflix",
  "adobe",
  "headspace",
  "notion",
  "duolingo",
] as const;
