import { createPortal } from "react-dom";
import { useAccount } from "./Accounts";
import { ReceiptChat, type ReceiptReply } from "./ReceiptChat";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  ArrowUp,
  Plus,
  CalendarDays,
  ChevronRight,
  Lock,
  Mail,
  PiggyBank,
  Phone,
  Sparkles,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BellButton } from "./Renewal";
import { ValuLoopMark } from "./Brand";
import { WhySheet } from "./Insights";
import { ACCOUNTS, DISCLAIMER, totalAssets, type Balances } from "./Money";
import {
  CATEGORY_SPEND,
  MONTH_BUDGET_CENTS,
  SUBS,
  subById,
  managedBy,
  paidVia,
  monthSpent,
  monthlyTotal,
  money,
  savingsTotal,
  type Action,
} from "./data";

export type ChatMsg = {
  id: number;
  role: "user" | "ai";
  text: string;
  subId?: string;
  ids?: string[];
  receiptReply?: ReceiptReply;
  kind?:
    | "status"
    | "review"
    | "spend"
    | "save"
    | "renewals"
    | "note"
    | "saved"
    | "assets"
    | "accounts"
    | "invest"
    | "billing"
    | "chatgpt"
    | "overlap"
    | "compare"
    | "subspend";
};

const HOME_CHIPS: [string, string][] = [
  ["Subscription status", "How much do I spend on subscriptions?"],
  ["Renewing soon", "What subscriptions are renewing soon?"],
  ["How much have I saved?", "How much has ValuLoop saved me?"],
];
const EXPLORE: [string, string[]][] = [
  [
    "Subscriptions",
    [
      "Is ChatGPT Pro worth keeping?",
      "Compare YouTube Premium and Apple Music",
      "What subscriptions could I downgrade?",
      "Am I paying for overlapping services?",
    ],
  ],
  [
    "Billing",
    [
      "Where is ChatGPT Pro billed?",
      "Which subscriptions are managed through Apple?",
      "Which subscriptions use PayPal?",
    ],
  ],
  [
    "Money",
    ["What are my total assets?", "Where is my money held?", "What could I do with my savings?"],
  ],
];
function ExploreSheet({ onClose, onPick }: { onClose: () => void; onPick: (q: string) => void }) {
  const el = typeof document !== "undefined" ? document.getElementById("vl-overlay") : null;
  if (!el) return null;
  return createPortal(
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Explore questions"
        className="relative max-h-[80%] overflow-y-auto rounded-t-3xl border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
        <h2 className="text-lg font-extrabold">Explore questions</h2>
        {EXPLORE.map(([title, qs]) => (
          <div key={title} className="mt-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">{title}</p>
            <div className="flex flex-wrap gap-2">
              {qs.map((q) => (
                <button
                  key={q}
                  onClick={() => onPick(q)}
                  className="min-h-9 rounded-full border border-foreground/15 bg-background px-3.5 py-1.5 text-left text-[13px] font-semibold hover:border-primary"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>,
    el,
  );
}
export const SUGGESTIONS = [
  "What subscriptions are renewing soon?",
  "Is ChatGPT Pro worth keeping?",
  "Am I paying for overlapping services?",
  "Compare YouTube Premium and Apple Music",
  "What subscriptions could I downgrade?",
  "How much do I spend on subscriptions?",
] as const;
export const MONEY_QUESTIONS = [
  "How much has ValuLoop saved me?",
  "What are my total assets?",
  "Where is my money held?",
  "What could I do with my savings?",
  "Which accounts are connected?",
] as const;
export const BILLING_QUESTIONS = [
  "Where is ChatGPT Pro billed?",
  "Which subscriptions are managed through Apple?",
  "Which card pays for YouTube Premium?",
  "Where do I cancel Apple Music?",
  "Which subscriptions use PayPal?",
] as const;
export type MoneyCtx = {
  savedCents: number;
  balances: Balances;
  potentialCents: number;
  onSavings: () => void;
  onInvest: () => void;
  onManage: () => void;
};

function stats(approved: Record<string, Action>) {
  return {
    total: monthlyTotal(SUBS),
    renewals: SUBS.filter((s) => s.status === "Active" && s.renewsInDays <= 7).length,
    overlaps: 2,
    savings: savingsTotal(SUBS, approved),
  };
}

/** Deterministic mock assistant: picks a scripted answer from keywords. Numbers come from data.ts. */
export function answer(
  q: string,
  approved: Record<string, Action>,
  m: MoneyCtx,
): Omit<ChatMsg, "id" | "role"> {
  const t = q.toLowerCase();
  const st = stats(approved);
  const yt = subById("youtube"),
    am = subById("applemusic"),
    gpt = subById("chatgpt");
  if (
    t.includes("billed") ||
    t.includes("managed through") ||
    t.includes("which card") ||
    t.includes("where do i cancel") ||
    t.includes("paypal")
  ) {
    const names = (l: { name: string }[]) =>
      l
        .map((x) => x.name)
        .join(", ")
        .replace(/, ([^,]*)$/, ", and $1");
    if (t.includes("apple") && t.includes("managed")) {
      const l = managedBy("apple");
      return {
        kind: "billing",
        ids: l.map((x) => x.id),
        text: `${names(l)} are currently shown as managed through Apple Subscriptions.`,
      };
    }
    if (t.includes("paypal")) {
      const l = paidVia("PayPal");
      return {
        kind: "billing",
        ids: l.map((x) => x.id),
        text: `${names(l)} are paid through PayPal ••7812. PayPal is only a payment channel here — any PayPal balance is not counted in your Total Assets.`,
      };
    }
    if (t.includes("youtube")) {
      const y = subById("youtube");
      return {
        kind: "billing",
        subId: y.id,
        text: `YouTube Premium's ${money(y.priceCents)} recurring charge was detected on your ${y.detectedFrom}. It is managed through ${y.billedThrough?.label}, with the next charge on ${y.nextCharge}.`,
      };
    }
    if (t.includes("apple music")) {
      const a = subById("applemusic");
      return {
        kind: "billing",
        subId: a.id,
        text: `Apple Music is managed through Apple Subscriptions, so you would cancel it there rather than with your bank. The charge appears on your ${a.detectedFrom}; next charge ${a.nextCharge}. ValuLoop won't change anything without your approval.`,
      };
    }
    const g = subById("chatgpt");
    return {
      kind: "billing",
      subId: g.id,
      text: `ChatGPT Pro is managed through the OpenAI website. The recurring $200 charge was detected on your Bank of America Visa ending in 4821. The next expected charge is ${g.nextCharge}.`,
    };
  }
  if (t.includes("saved me") || t.includes("saved")) {
    return {
      kind: "saved",
      text: `You have saved ${money(m.savedCents)} through confirmed subscription actions. I also found up to ${money(m.potentialCents)} in potential annual savings — potential, not guaranteed.`,
    };
  }
  if (t.includes("asset") || t.includes("net worth")) {
    return {
      kind: "assets",
      text: `Your total assets are ${money(totalAssets(m.balances))} across ${ACCOUNTS.length} connected accounts. Savings don’t add to this automatically; they show up as money you didn’t spend.`,
    };
  }
  if (t.includes("held") || t.includes("where is my money")) {
    return {
      kind: "accounts",
      text: `Your money is held in three connected accounts: ${ACCOUNTS.map((a) => `${a.name} (${money(m.balances[a.id])})`).join(", ")}.`,
    };
  }
  if (t.includes("do with my savings") || t.includes("invest")) {
    return {
      kind: "invest",
      text: `You have ${money(m.savedCents)} in confirmed savings. First make sure your emergency savings cover unexpected expenses. After that, you could keep it as cash, consider short-term Treasuries, or explore a diversified index portfolio. None of these are risk-free, and this isn’t financial advice.`,
    };
  }
  if (t.includes("connected") || t.includes("account")) {
    return {
      kind: "accounts",
      text: `Three accounts are connected with read-only access: Bank of America Checking, Bank of America Savings and Robinhood Brokerage. ${DISCLAIMER}`,
    };
  }
  if (t.includes("compare") || (t.includes("youtube") && t.includes("apple"))) {
    return {
      kind: "compare",
      text: `YouTube Premium (${money(yt.priceCents)}/mo) includes YouTube Music and you used it on 18 of the last 30 days. Apple Music (${money(am.priceCents)}/mo) was used on 6 days. Together they cost ${money(yt.priceCents + am.priceCents)} a month. If you stopped Apple Music, you could save ${money(am.priceCents * 12)} a year — but only you know whether its library matters to you.`,
    };
  }
  if (t.includes("overlap")) {
    return {
      kind: "overlap",
      text: "I found two possible overlaps. YouTube Premium includes YouTube Music while Apple Music is also active, and you pay for both iCloud+ and Dropbox Plus. Storage services aren't always interchangeable, so compare your usage before changing either.",
    };
  }
  if (t.includes("chatgpt") || t.includes("worth")) {
    return {
      kind: "chatgpt",
      text: `ChatGPT Pro costs ${money(gpt.priceCents)} a month. Measured usage shows 4 active days in the last 30, down from 11 the month before. That makes a lower-cost plan worth reviewing, but your personal use case and importance are still missing. I am not recommending cancellation, and you can mark it “Must keep” if it is essential.`,
    };
  }
  if (t.includes("renew")) {
    return {
      kind: "renewals",
      text: "ChatGPT Pro renews in 3 days: $200.00 will be charged on October 24. Canva Pro (Oct 22), Adobe Photography Plan (Oct 27) and Netflix (Oct 28) also renew within the next week.",
    };
  }
  if (t.includes("downgrade") || t.includes("review") || t.includes("cancel")) {
    return {
      kind: "review",
      text: "These are worth a closer look: ChatGPT Pro could move to a lower-cost plan, Canva Pro had only 2 opens last month, Apple Music overlaps with YouTube Premium, and Dropbox Plus overlaps with iCloud+.",
    };
  }
  if (t.includes("subscription") && (t.includes("spend") || t.includes("much"))) {
    return {
      kind: "subspend",
      text: `You currently spend approximately ${money(st.total)} per month across ${SUBS.length} subscriptions. ChatGPT Pro represents the largest share of your subscription spending.`,
    };
  }
  if (t.includes("spend") || t.includes("spent") || t.includes("budget")) {
    return {
      kind: "spend",
      text: `You’ve spent ${money(monthSpent())} of your ${money(MONTH_BUDGET_CENTS)} budget this month. Subscriptions make up ${money(st.total)} of that.`,
    };
  }
  if (t.includes("save")) {
    return {
      kind: "save",
      text: `Acting on my recommendations could save up to ${money(st.savings)} a year — potential, not guaranteed. Reviewing the ChatGPT Pro plan is the biggest opportunity.`,
    };
  }
  return {
    kind: "status",
    text: `You currently have ${SUBS.length} active subscriptions costing ${money(st.total)} per month. ${st.renewals} renew in the next seven days, I spotted two possible overlaps, and I found up to ${money(st.savings)} in potential annual savings.`,
  };
}

/* ---------------- Sign in ---------------- */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path
        fill="currentColor"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

export function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  const lg = size === "lg";
  return (
    <div className={cn("flex items-center", lg ? "flex-col gap-3" : "gap-2")}>
      <div
        className={cn(
          "grid place-items-center overflow-hidden bg-black shadow-glow",
          lg ? "size-16 rounded-[20px]" : "size-8 rounded-[10px]",
        )}
      >
        <ValuLoopMark className="size-full" />
      </div>
      <span className={cn("font-extrabold tracking-tight", lg ? "text-3xl" : "text-lg")}>
        Valu<span className="text-primary">Loop</span>
      </span>
    </div>
  );
}

export function SignInScreen({ onSignIn }: { onSignIn: () => void }) {
  const btn =
    "flex h-12 w-full items-center justify-center gap-2.5 rounded-[12px] text-[15px] font-bold transition-all active:scale-[0.98]";
  return (
    <div className="flex h-full flex-col items-center overflow-y-auto px-6 pb-8">
      <div className="relative flex min-h-[40%] w-full flex-col items-center justify-end pb-4 pt-16">
        <div className="relative animate-pop">
          <Logo />
        </div>
        <p className="relative mt-2 text-center text-sm font-semibold text-primary">
          Subscriptions, handled. Your money, understood.
        </p>
      </div>
      <div className="mt-auto w-full max-w-[320px]">
        <h1 className="text-center text-xl font-extrabold">Welcome to ValuLoop</h1>
        <p className="mt-2 text-center text-[13px] leading-relaxed text-muted-foreground">
          Understand your spending, manage subscriptions, and make smarter financial decisions with
          AI.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            onClick={onSignIn}
            className={cn(
              btn,
              "border border-primary-foreground bg-foreground text-primary-foreground hover:opacity-90",
            )}
          >
            <GoogleIcon />
            Continue with Google
          </button>
          <button
            onClick={onSignIn}
            className={cn(
              btn,
              "border border-primary bg-background text-foreground hover:bg-primary-soft",
            )}
          >
            <Mail className="size-[18px] text-primary" />
            Continue with Email
          </button>
          <button
            onClick={onSignIn}
            className={cn(
              btn,
              "border border-primary bg-background text-foreground hover:bg-primary-soft",
            )}
          >
            <Phone className="size-[18px] text-primary" />
            Continue with Phone Number
          </button>
        </div>
        <p className="mt-5 flex items-start justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
          <Lock className="mt-0.5 size-3 shrink-0" />
          Protected by read-only access. ValuLoop never makes changes without your approval.
        </p>
      </div>
    </div>
  );
}

/* ---------------- Chat home ---------------- */

export function ChatHome({
  messages,
  setMessages,
  approved,
  onReview,
  openSub,
  bellCount,
  onBell,
  onRenewal,
  moneyCtx,
  onReceiptSend,
  onReceiptOpen,
  onReceiptList,
  onReceiptSelect,
}: {
  onReceiptSend?: (text: string) => void;
  onReceiptOpen?: (id: string) => void;
  onReceiptList?: () => void;
  onReceiptSelect?: (messageId: number, id: string) => void;
  moneyCtx: MoneyCtx;
  bellCount: number;
  onBell: () => void;
  onRenewal: () => void;
  messages: ChatMsg[];
  setMessages: Dispatch<SetStateAction<ChatMsg[]>>;
  approved: Record<string, Action>;
  onReview: () => void;
  openSub: (id: string) => void;
}) {
  const { account } = useAccount();
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [explore, setExplore] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const send = (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    setInput("");
    if (onReceiptSend) {
      onReceiptSend(q);
      return;
    }
    setMessages((m) => [...m, { id: Date.now(), role: "user", text: q }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        { id: Date.now() + 1, role: "ai", ...answer(q, approved, moneyCtx) },
      ]);
      setTyping(false);
      inputRef.current?.focus();
    }, 700);
  };

  const empty = messages.length === 0;
  const composer = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(input);
      }}
      className={cn(
        "flex items-center gap-2 rounded-[20px] border border-primary bg-card p-2 pl-3 shadow-glow transition-shadow",
        empty && "min-h-16 py-3",
      )}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary animate-glow">
        <Sparkles className="size-4" />
      </span>
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Ask ValuLoop anything…"
        aria-label="Ask ValuLoop"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        aria-label="Send"
        disabled={!input.trim() || typing}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-35"
      >
        <ArrowUp className="size-5" />
      </button>
    </form>
  );

  return (
    <>
      <header className="shrink-0 px-5 pb-3 pt-5">
        <div className="flex items-center justify-between gap-2">
          <Logo size="sm" />
          <div className="flex items-center gap-2">
            {!empty && (
              <button
                onClick={() => {
                  setMessages([]);
                  setInput("");
                }}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-foreground/20 px-3 text-xs font-bold hover:border-primary"
              >
                <Plus className="size-3.5" />
                New Chat
              </button>
            )}
            <BellButton count={bellCount} onClick={onBell} />
          </div>
        </div>
      </header>

      {empty ? (
        <div className="flex flex-1 flex-col justify-center overflow-hidden px-5 pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Hi, {account?.profile.username ?? "there"}
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">
            What would you like to know about your money?
          </p>
          {composer}
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Try asking, “What is my current subscription status?”
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {HOME_CHIPS.map(([label, q]) => (
              <button
                key={label}
                onClick={() => send(q)}
                className="h-9 shrink-0 whitespace-nowrap rounded-full border border-primary/50 bg-background px-3.5 text-[13px] font-semibold hover:bg-primary hover:text-primary-foreground"
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setExplore(true)}
            className="mx-auto mt-3 min-h-9 text-xs font-semibold text-primary underline-offset-2 hover:underline"
          >
            Explore questions
          </button>
          {explore && (
            <ExploreSheet
              onClose={() => setExplore(false)}
              onPick={(q) => {
                setExplore(false);
                send(q);
              }}
            />
          )}
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="ml-auto max-w-[80%] rounded-[20px] rounded-br-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground animate-rise"
                >
                  {m.text}
                </div>
              ) : m.receiptReply && onReceiptOpen && onReceiptList && onReceiptSelect ? (
                <ReceiptChat
                  key={m.id}
                  reply={m.receiptReply}
                  onOpen={onReceiptOpen}
                  onList={onReceiptList}
                  onSelect={(id) => onReceiptSelect(m.id, id)}
                />
              ) : (
                <AiMessage
                  key={m.id}
                  msg={m}
                  approved={approved}
                  onReview={onReview}
                  openSub={openSub}
                  onRenewal={onRenewal}
                  moneyCtx={moneyCtx}
                />
              ),
            )}
            {typing && (
              <div
                className="flex items-center gap-2 text-xs text-muted-foreground"
                aria-live="polite"
              >
                <AiAvatar />
                <span className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-1.5 animate-bounce rounded-full bg-primary"
                      style={{ animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </span>
              </div>
            )}
            <div ref={endRef} />
          </div>
          <div className="shrink-0 px-4 pb-3">{composer}</div>
        </>
      )}
    </>
  );
}

function BillingActions({
  msg,
  openSub,
  onRenewal,
}: {
  msg: ChatMsg;
  openSub: (id: string) => void;
  onRenewal: () => void;
}) {
  const [why, setWhy] = useState(false);
  if (msg.ids) {
    return (
      <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-background text-xs">
        {msg.ids.map((id) => {
          const s = subById(id);
          return (
            <button
              key={id}
              onClick={() => openSub(id)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
            >
              <span className="min-w-0">
                <b>{s.name}</b>
                <span className="block text-muted-foreground">
                  {s.billedThrough?.label ?? "Not confirmed"} · {s.detectedFrom}
                </span>
              </span>
              <ChevronRight className="size-3.5 shrink-0" />
            </button>
          );
        })}
      </div>
    );
  }
  const s = subById(msg.subId!);
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button
        onClick={() => openSub(s.id)}
        className="min-h-11 rounded-2xl bg-primary px-2 text-[13px] font-bold text-primary-foreground shadow-glow"
      >
        View Subscription
      </button>
      {s.id === "chatgpt" ? (
        <button
          onClick={onRenewal}
          className="min-h-11 rounded-2xl border border-primary px-2 text-[13px] font-bold"
        >
          Review Renewal
        </button>
      ) : (
        <button
          onClick={() => setWhy(true)}
          className="min-h-11 rounded-2xl border border-primary px-2 text-[13px] font-bold"
        >
          Why This Source?
        </button>
      )}
      {s.id === "chatgpt" && (
        <button
          onClick={() => setWhy(true)}
          className="col-span-2 min-h-11 rounded-2xl border border-primary/40 px-2 text-[13px] font-bold"
        >
          Why This Source?
        </button>
      )}
      {why && <WhySheet sub={s} onClose={() => setWhy(false)} />}
    </div>
  );
}

function AiAvatar() {
  return (
    <div className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow">
      <Sparkles className="size-3.5" />
    </div>
  );
}

function MiniCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-primary/25 bg-background p-3">
      <div className={cn("grid size-7 place-items-center rounded-lg [&_svg]:size-3.5", tone)}>
        {icon}
      </div>
      <p className="mt-1.5 text-lg font-extrabold tabular-nums text-primary">{value}</p>
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

function AiMessage({
  msg,
  approved,
  onReview,
  openSub,
  onRenewal,
  moneyCtx: m,
}: {
  msg: ChatMsg;
  approved: Record<string, Action>;
  onReview: () => void;
  openSub: (id: string) => void;
  onRenewal: () => void;
  moneyCtx: MoneyCtx;
}) {
  const st = stats(approved);
  return (
    <div className="flex gap-2 animate-rise">
      <AiAvatar />
      <div className="min-w-0 flex-1 rounded-[20px] rounded-tl-md border border-foreground/10 bg-card p-3.5 shadow-card">
        <p className="text-sm leading-relaxed">{msg.text}</p>
        {msg.kind === "status" && (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniCard
                icon={<WalletCards />}
                label="Monthly subscription cost"
                value={money(st.total)}
                tone="bg-primary-soft text-primary"
              />
              <MiniCard
                icon={<CalendarDays />}
                label="Upcoming renewals"
                value={String(st.renewals)}
                tone="bg-warning-soft text-warning-foreground"
              />
              <MiniCard
                icon={<TrendingUp />}
                label="Possible overlaps"
                value={String(st.overlaps)}
                tone="bg-destructive-soft text-destructive"
              />
              <MiniCard
                icon={<PiggyBank />}
                label="Potential annual savings"
                value={`Up to ${money(st.savings)}`}
                tone="bg-primary-soft text-success"
              />
            </div>
            <button
              onClick={onReview}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground hover:opacity-90"
            >
              Review My Recommendations <ChevronRight className="size-4" />
            </button>
          </>
        )}
        {msg.kind === "review" && (
          <div className="mt-3 divide-y rounded-2xl border bg-card">
            {["chatgpt", "canva", "applemusic", "dropbox"].map((id) => {
              const s = SUBS.find((x) => x.id === id)!;
              return (
                <button
                  key={id}
                  onClick={() => openSub(id)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-primary-soft/60"
                >
                  <span className="font-semibold">{s.name}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {money(s.priceCents)}/mo
                    <ChevronRight className="size-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {msg.kind === "saved" && (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniCard
                icon={<PiggyBank />}
                label="Confirmed savings"
                value={money(m.savedCents)}
                tone="bg-primary text-primary-foreground"
              />
              <MiniCard
                icon={<Sparkles />}
                label="Potential annual savings"
                value={money(m.potentialCents)}
                tone="border border-foreground/30 text-foreground"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={m.onSavings}
                className="h-11 rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-glow"
              >
                View Savings
              </button>
              <button
                onClick={m.onInvest}
                className="h-11 rounded-2xl border border-primary px-2 text-[13px] font-bold"
              >
                Explore Investment Options
              </button>
            </div>
          </>
        )}
        {(msg.kind === "assets" || msg.kind === "accounts") && (
          <>
            <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-background">
              {ACCOUNTS.map((a) => (
                <div key={a.id} className="flex justify-between px-3.5 py-2 text-xs">
                  <span>{a.name}</span>
                  <span className="font-bold tabular-nums">{money(m.balances[a.id])}</span>
                </div>
              ))}
              <div className="flex justify-between px-3.5 py-2 text-xs">
                <span className="font-bold">Total assets</span>
                <span className="font-extrabold tabular-nums text-primary">
                  {money(totalAssets(m.balances))}
                </span>
              </div>
            </div>
            <button
              onClick={m.onManage}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-primary text-sm font-bold"
            >
              Manage Connections <ChevronRight className="size-4" />
            </button>
          </>
        )}
        {msg.kind === "invest" && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={m.onInvest}
              className="h-11 rounded-2xl bg-primary px-2 text-[13px] font-bold text-primary-foreground shadow-glow"
            >
              Explore Investment Options
            </button>
            <button
              onClick={m.onSavings}
              className="h-11 rounded-2xl border border-primary text-sm font-bold"
            >
              View Savings
            </button>
          </div>
        )}
        {msg.kind === "renewals" && (
          <button
            onClick={onRenewal}
            className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground hover:opacity-90"
          >
            Review Renewal <ChevronRight className="size-4" />
          </button>
        )}
        {msg.kind === "spend" && (
          <div className="mt-3">
            <BudgetBars />
          </div>
        )}
        {msg.kind === "save" && (
          <button
            onClick={() => openSub("chatgpt")}
            className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border bg-card text-sm font-bold text-success hover:bg-primary-soft"
          >
            Open ChatGPT Pro brief <ChevronRight className="size-4" />
          </button>
        )}
        {msg.kind === "billing" && (
          <BillingActions msg={msg} openSub={openSub} onRenewal={onRenewal} />
        )}
        {msg.kind === "chatgpt" && (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniCard
                icon={<WalletCards />}
                label="Current price / month"
                value={money(20000)}
                tone="bg-primary-soft text-primary"
              />
              <MiniCard
                icon={<CalendarDays />}
                label="Active days, last 30"
                value="4"
                tone="bg-primary-soft text-primary"
              />
            </div>
            <button
              onClick={onRenewal}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground"
            >
              Review Renewal <ChevronRight className="size-4" />
            </button>
          </>
        )}
        {(msg.kind === "overlap" || msg.kind === "compare") && (
          <>
            <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-background text-xs">
              {(msg.kind === "compare"
                ? ["youtube", "applemusic"]
                : ["youtube", "applemusic", "icloud", "dropbox"]
              ).map((id) => {
                const s = subById(id);
                return (
                  <button
                    key={id}
                    onClick={() => openSub(id)}
                    className="flex w-full justify-between px-3.5 py-2 text-left"
                  >
                    <span>{s.name}</span>
                    <span className="font-bold tabular-nums">{money(s.priceCents)}/mo</span>
                  </button>
                );
              })}
              <div className="flex justify-between px-3.5 py-2">
                <span className="font-bold">Music combined</span>
                <span className="font-extrabold tabular-nums text-primary">
                  {money(subById("youtube").priceCents + subById("applemusic").priceCents)}/mo
                </span>
              </div>
            </div>
            <button
              onClick={onReview}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground"
            >
              Review Recommendations <ChevronRight className="size-4" />
            </button>
          </>
        )}
        {msg.kind === "subspend" && (
          <>
            <div className="mt-3 space-y-1.5 rounded-2xl border border-foreground/10 bg-background p-3">
              {[...SUBS]
                .sort((a, b) => b.priceCents - a.priceCents)
                .slice(0, 5)
                .map((s) => (
                  <div
                    key={s.id}
                    className="grid grid-cols-[minmax(0,1fr)_64px_56px] items-center gap-2 text-xs"
                  >
                    <span className="truncate">{s.name}</span>
                    <div className="h-1.5 rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(s.priceCents / 20000) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-semibold tabular-nums">
                      {money(s.priceCents)}
                    </span>
                  </div>
                ))}
              <div className="flex justify-between border-t border-foreground/10 pt-1.5 text-xs">
                <span>{SUBS.length - 5} others</span>
                <span className="font-semibold tabular-nums">
                  {money(
                    SUBS.slice()
                      .sort((a, b) => b.priceCents - a.priceCents)
                      .slice(5)
                      .reduce((a, s) => a + s.priceCents, 0),
                  )}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-bold">Total / month</span>
                <span className="font-extrabold tabular-nums text-primary">{money(st.total)}</span>
              </div>
            </div>
            <button
              onClick={onReview}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground"
            >
              Review Recommendations <ChevronRight className="size-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- Budget (shared with Dashboard) ---------------- */

function BudgetBars() {
  const spent = monthSpent();
  const max = Math.max(...CATEGORY_SPEND.map((c) => c.cents));
  return (
    <div className="rounded-2xl border bg-card p-3.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{money(spent)} spent</span>
        <span className="text-xs text-muted-foreground">of {money(MONTH_BUDGET_CENTS)}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.round((spent / MONTH_BUDGET_CENTS) * 100)}%` }}
        />
      </div>
      <div className="mt-3 space-y-2">
        {CATEGORY_SPEND.map((c) => (
          <div key={c.name} className="grid grid-cols-[88px_1fr_64px] items-center gap-2 text-xs">
            <span className="text-muted-foreground">{c.name}</span>
            <div className="h-1.5 rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", c.tone)}
                style={{ width: `${(c.cents / max) * 100}%` }}
              />
            </div>
            <span className="text-right font-semibold tabular-nums">{money(c.cents)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BudgetBlock() {
  const left = MONTH_BUDGET_CENTS - monthSpent();
  return (
    <>
      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">
          Budget & spending categories
        </h2>
        <span className="text-xs font-semibold text-success">{money(left)} left</span>
      </div>
      <BudgetBars />
    </>
  );
}
