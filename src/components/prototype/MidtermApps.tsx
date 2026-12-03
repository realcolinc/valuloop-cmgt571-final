import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BrainCircuit,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Code2,
  Database,
  Eye,
  FileQuestion,
  Flag,
  Gauge,
  GitBranch,
  HelpCircle,
  Layers3,
  LockKeyhole,
  MessageCircleQuestion,
  Route,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  Target,
  TimerReset,
  UserCheck,
  Users,
  WandSparkles,
  Zap,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  evaluateRiskClaim,
  validateRiskDataset,
  type RiskClaim,
  type RiskDataset,
  type RiskStatus,
} from "@/lib/risk-guardrails";
import { RISK_EVALUATION } from "./risk-metrics";
import { useAccount } from "./Accounts";

type Accent = "violet" | "coral" | "rose" | "cyan";

const ACCENT = {
  violet: {
    text: "text-[#8D7CFF]",
    icon: "bg-gradient-to-br from-[#7867FF] to-[#35CFE7] text-white shadow-[0_8px_24px_rgba(108,105,255,.28)]",
    badge: "border-[#8D7CFF]/35 bg-[#8D7CFF]/10 text-[#A99FFF]",
    button: "bg-gradient-to-r from-[#7867FF] to-[#35BFE7] text-white",
    dot: "bg-[#8D7CFF]",
  },
  coral: {
    text: "text-[#FF6F6A]",
    icon: "bg-gradient-to-br from-[#FF9547] via-[#FF5575] to-[#A94BFF] text-white shadow-[0_8px_24px_rgba(255,83,112,.25)]",
    badge: "border-[#FF6F6A]/35 bg-[#FF6F6A]/10 text-[#FF8B87]",
    button: "bg-gradient-to-r from-[#FF8A45] via-[#FF5575] to-[#B250F4] text-white",
    dot: "bg-[#FF6F6A]",
  },
  rose: {
    text: "text-[#FF4F83]",
    icon: "bg-gradient-to-br from-[#5126A8] via-[#B12D9B] to-[#FF4B74] text-white shadow-[0_8px_24px_rgba(255,75,116,.24)]",
    badge: "border-[#FF4F83]/35 bg-[#FF4F83]/10 text-[#FF7DA4]",
    button: "bg-gradient-to-r from-[#7C32C7] to-[#FF4B74] text-white",
    dot: "bg-[#FF4F83]",
  },
  cyan: {
    text: "text-[#32CBEA]",
    icon: "bg-gradient-to-br from-[#1963E8] via-[#08A8EA] to-[#49DDBA] text-white shadow-[0_8px_24px_rgba(20,164,231,.25)]",
    badge: "border-[#32CBEA]/35 bg-[#32CBEA]/10 text-[#5BDAF1]",
    button: "bg-gradient-to-r from-[#1963E8] via-[#08A8EA] to-[#49DDBA] text-white",
    dot: "bg-[#32CBEA]",
  },
} as const;

function AppHeader({
  title,
  eyebrow,
  icon,
  accent,
  onBack,
}: {
  title: string;
  eyebrow: string;
  icon: ReactNode;
  accent: Accent;
  onBack: () => void;
}) {
  const tone = ACCENT[accent];
  return (
    <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-2xl">
      <button
        onClick={onBack}
        aria-label="Back to iPhone Home Screen"
        className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card hover:bg-muted"
      >
        <ArrowLeft className="size-5" />
      </button>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-[13px]", tone.icon)}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-[10px] font-extrabold uppercase tracking-[0.18em]", tone.text)}>
          {eyebrow}
        </p>
        <h1 className="truncate text-lg font-extrabold tracking-tight">{title}</h1>
      </div>
      <span
        className={cn("rounded-full border px-2.5 py-1 text-[10px] font-extrabold", tone.badge)}
      >
        VALU/LOOP
      </span>
    </header>
  );
}

function Pager({
  index,
  count,
  onPrevious,
  onNext,
  nextLabel = "Next",
  accent,
}: {
  index: number;
  count: number;
  onPrevious: () => void;
  onNext: () => void;
  nextLabel?: string;
  accent: Accent;
}) {
  const tone = ACCENT[accent];
  return (
    <div className="mt-auto border-t border-border bg-background px-4 pb-5 pt-3">
      <div
        className="mb-3 flex items-center justify-center gap-1.5"
        aria-label={`Step ${index + 1} of ${count}`}
      >
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === index ? cn("w-7", tone.dot) : "w-1.5 bg-muted",
            )}
          />
        ))}
      </div>
      <div className="grid grid-cols-[48px_1fr] gap-2">
        <button
          onClick={onPrevious}
          disabled={index === 0}
          aria-label="Previous step"
          className="grid h-12 place-items-center rounded-2xl border border-border bg-card disabled:opacity-30"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          onClick={onNext}
          className={cn(
            "flex h-12 items-center justify-center gap-2 rounded-2xl font-extrabold active:scale-[0.99]",
            tone.button,
          )}
        >
          {nextLabel} <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}

const AI_PAGES = [
  {
    eyebrow: "AGENT LOOP · DAILY + ON DEMAND",
    title: "Watch, reason, use tools, then ask permission",
    body: "ValuLoop is designed as a tool-using financial agent. A schedule, a purchase event, or a user question can start the same controlled workflow.",
    content: (
      <div className="mt-5">
        <div className="flex items-center gap-1.5 overflow-hidden rounded-[22px] border border-[#8D7CFF]/25 bg-gradient-to-r from-[#7867FF]/14 to-[#35CFE7]/10 p-3 text-[10px] font-black">
          {[
            [TimerReset, "TRIGGER"],
            [BrainCircuit, "PLAN"],
            [Zap, "USE TOOL"],
            [ShieldAlert, "VERIFY"],
          ].map(([Icon, label], index) => {
            const C = Icon as typeof Bot;
            return (
              <span key={String(label)} className="contents">
                <span className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl bg-background/70 px-1 py-2 text-center">
                  <C className="size-4 text-[#9B8CFF]" />
                  {label as string}
                </span>
                {index < 3 && <ArrowRight className="size-3 shrink-0 text-[#8D7CFF]" />}
              </span>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            [Eye, "Receipt search", "Email confirmations and renewal notices"],
            [Database, "Transaction feed", "Recurring merchant and payment account"],
            [Layers3, "Subscription registry", "Plan, account, billing source, renewal"],
            [Calculator, "Budget engine", "Exact totals, limits, dates, and savings"],
          ].map(([Icon, title, detail]) => {
            const C = Icon as typeof Bot;
            return (
              <div
                key={String(title)}
                className="rounded-2xl border border-[#8D7CFF]/20 bg-card p-3"
              >
                <C className="size-4 text-[#9B8CFF]" />
                <p className="mt-2 text-xs font-extrabold">{title as string}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {detail as string}
                </p>
              </div>
            );
          })}
        </div>
        <p className="mt-3 rounded-xl bg-[#8D7CFF]/10 px-3 py-2 text-[11px] font-bold leading-relaxed text-[#B1A8FF]">
          Technical pattern: scheduled event triggers + tool orchestration + structured observations
          + human-in-the-loop approval.
        </p>
      </div>
    ),
  },
  {
    eyebrow: "DUPLICATE INTERCEPTION",
    title: "Stop a second subscription before the charge",
    body: "When a new purchase event appears, the agent compares merchant identity, plan type, account owner, and overlapping billing periods across connected sources.",
    content: (
      <div className="mt-5">
        <div className="rounded-[24px] border border-[#FF6B91]/30 bg-[#FF6B91]/8 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#FF7B9D]">
              New event
            </p>
            <span className="rounded-full bg-[#FF6B91]/15 px-2 py-1 text-[9px] font-black text-[#FF8AA6]">
              ACTION REQUIRED
            </span>
          </div>
          <p className="mt-2 text-lg font-extrabold">ChatGPT Pro purchase detected</p>
          <p className="mt-1 text-xs text-muted-foreground">
            School email · Apple billing · $200/month
          </p>
        </div>
        <div className="my-2 flex justify-center">
          <ArrowRight className="size-4 rotate-90 text-[#8D7CFF]" />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            ["Entity resolution", "OpenAI + ChatGPT → same merchant"],
            ["Record linkage", "Personal + school accounts"],
            ["Plan comparison", "Same Pro tier and dates"],
            ["Confidence score", "0.91 · above alert threshold"],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-2xl border border-[#8D7CFF]/20 bg-card p-3">
              <p className="font-extrabold text-[#A99FFF]">{title}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-[22px] border border-[#4FD8C6]/30 bg-[#4FD8C6]/10 p-3.5">
          <p className="text-sm font-extrabold">
            “You may already pay for this on another account.”
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            The user can review evidence, continue anyway, or cancel the new purchase.
          </p>
        </div>
      </div>
    ),
  },
  {
    eyebrow: "PACKAGE RECOMMENDATION",
    title: "Recommend a bundle only when the math is better",
    body: "This is a constrained ranking problem: compare eligible packages against the user’s existing plans, actual usage, stated preferences, and switching friction.",
    content: (
      <div className="mt-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[24px] border border-[#8D7CFF]/25 bg-card p-3.5">
          <div>
            <p className="text-[10px] font-black text-muted-foreground">CURRENT</p>
            <p className="mt-1 text-sm font-extrabold">YouTube Premium</p>
            <p className="text-sm font-extrabold">Apple Music</p>
            <p className="mt-2 text-lg font-black">$24.98</p>
          </div>
          <ArrowRight className="size-5 text-[#8D7CFF]" />
          <div>
            <p className="text-[10px] font-black text-[#59DED1]">CANDIDATE</p>
            <p className="mt-1 text-sm font-extrabold">Student Media</p>
            <p className="text-xs text-muted-foreground">Music + video</p>
            <p className="mt-2 text-lg font-black text-[#59DED1]">$18.99</p>
          </div>
        </div>
        <div className="mt-3 rounded-[22px] bg-gradient-to-r from-[#7867FF]/16 to-[#35CFE7]/12 p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#A99FFF]">
            Transparent ranking score
          </p>
          <p className="mt-2 text-sm font-extrabold">
            Savings + preference fit − overlap − switching cost
          </p>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-background/65 px-3 py-2">
            <span className="text-xs font-bold">Estimated monthly savings</span>
            <span className="text-lg font-black text-[#58E3D3]">$5.99</span>
          </div>
        </div>
        <p className="mt-3 text-[10px] font-bold leading-relaxed text-muted-foreground">
          Marketplace recommendation guardrail. Every recommendation must show eligibility,
          assumptions, trade-offs, and source evidence.
        </p>
      </div>
    ),
  },
  {
    eyebrow: "HYBRID AI ARCHITECTURE",
    title: "Use each layer only where it adds value",
    body: "The agent does not send every task to a language model. Exact financial facts stay deterministic; a small LLM is reserved for ambiguity, comparison, and explanation.",
    content: (
      <div className="mt-5 overflow-hidden rounded-[25px] border border-[#8D7CFF]/25 bg-card">
        {[
          [
            Calculator,
            "Deterministic engine",
            "Money, dates, thresholds, eligibility",
            "0 model tokens",
            "#58E3D3",
          ],
          [
            Zap,
            "Tool-calling agent",
            "Choose tools, collect evidence, monitor events",
            "Controlled actions",
            "#63D7ED",
          ],
          [
            BrainCircuit,
            "Small LLM",
            "Interpret context, compare options, explain",
            "Daily allowance",
            "#A99FFF",
          ],
          [
            Server,
            "Graceful fallback",
            "Cached summaries + Basic Answers mode",
            "Quota or outage",
            "#FF8AA6",
          ],
        ].map(([Icon, title, detail, tag, color], index) => {
          const C = Icon as typeof Bot;
          return (
            <div
              key={String(title)}
              className={cn("flex items-center gap-3 p-3.5", index < 3 && "border-b border-border")}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-background">
                <C className="size-4" style={{ color: color as string }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold">{title as string}</p>
                <p className="text-[11px] text-muted-foreground">{detail as string}</p>
              </div>
              <span
                className="max-w-[76px] text-right text-[9px] font-black"
                style={{ color: color as string }}
              >
                {tag as string}
              </span>
            </div>
          );
        })}
        <div className="border-t border-[#8D7CFF]/20 bg-[#8D7CFF]/8 px-3.5 py-2.5 text-[10px] font-bold leading-relaxed text-muted-foreground">
          Current build: live, owner-scoped receipt data plus deterministic money and date rules.
          Only uncertain receipt excerpts are escalated to a language-model fallback.
        </div>
      </div>
    ),
  },
  {
    eyebrow: "MODEL + EVALUATION",
    title: "Use a transformer only when rules are uncertain",
    body: "The current backend uses openai/gpt-6-astra through the Lovable AI Gateway as a fallback for ambiguous receipt text. It does not own totals, dates, or user actions.",
    content: (
      <div className="mt-5">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["1 · Tokens", "A minimal receipt excerpt is split into processable text units."],
            ["2 · Attention", "The transformer relates merchant, plan, period, and date clues."],
            ["3 · Structured output", "The model returns only fields in a constrained JSON shape."],
            ["4 · Validation", "A schema rejects unsupported fields; exact math stays in code."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-2xl border border-[#8D7CFF]/25 bg-card p-3">
              <p className="text-xs font-extrabold text-[#A99FFF]">{title}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-[22px] border border-[#4FD8C6]/30 bg-[#4FD8C6]/10 p-3.5">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#5CE0D0]">
            How we evaluate it
          </p>
          <p className="mt-2 text-xs font-bold leading-relaxed">
            Parser unit tests, schema validation, source-receipt review, and user correction. We
            track detection accuracy and false alerts instead of trusting fluent wording.
          </p>
        </div>
        <div className="mt-3 rounded-[22px] border border-[#FF6F6A]/25 bg-[#FF6F6A]/8 p-3.5">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#FF8B87]">
            Build process
          </p>
          <p className="mt-2 text-[11px] font-bold leading-relaxed text-muted-foreground">
            ChatGPT organized the product logic, Lovable produced the first working version, and
            Codex continued the same exported codebase with implementation, testing, and focus-group
            revisions.
          </p>
        </div>
      </div>
    ),
  },
] as const;

export function AILabScreen({ onBack }: { onBack: () => void }) {
  const [index, setIndex] = useState(0);
  const page = AI_PAGES[index]!;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index]);
  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      <AppHeader
        title="How It Works"
        eyebrow="Technical deep dive · 3–4 min"
        icon={<BrainCircuit className="size-5" />}
        accent="violet"
        onBack={onBack}
      />
      <main className="flex-1 px-5 pb-6 pt-6">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#9B8CFF]">
          {page.eyebrow}
        </p>
        <h2 className="mt-2 text-[30px] font-extrabold leading-[1.02] tracking-tight">
          {page.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{page.body}</p>
        {page.content}
      </main>
      <Pager
        index={index}
        count={AI_PAGES.length}
        onPrevious={() => setIndex((i) => Math.max(0, i - 1))}
        onNext={() => (index === AI_PAGES.length - 1 ? onBack() : setIndex((i) => i + 1))}
        nextLabel={index === AI_PAGES.length - 1 ? "Back to Home Screen" : "Next layer"}
        accent="violet"
      />
    </div>
  );
}

const BUILD_STEPS = [
  {
    label: "01 · ALIGN THE IDEA",
    title: "We started with many ideas, not one product",
    body: "The team listed the problems we cared about: scattered spending, forgotten renewals, duplicate subscriptions, better bundles, and savings goals.",
    accent: "sunset",
  },
  {
    label: "02 · MAKE A FRAMEWORK",
    title: "ChatGPT helped us organize the plan",
    body: "We described our ideas in normal language. ChatGPT grouped them into a user problem, core features, user journey, and a realistic first version.",
    accent: "violet",
  },
  {
    label: "03 · TRANSLATE FOR LOVABLE",
    title: "Our ideas became build instructions",
    body: "We asked ChatGPT to turn each design decision into a precise Lovable prompt: mobile app, screen hierarchy, interactions, sample data, and what not to build.",
    accent: "ice",
  },
  {
    label: "04 · BUILD THE FIRST APP",
    title: "Lovable created the first working draft",
    body: "The first outputs were imperfect. We reviewed the screen, described what felt wrong, rewrote the prompt, and repeated the cycle until it behaved like an app.",
    accent: "cyan",
  },
  {
    label: "05 · HAND OFF THE SOURCE",
    title: "Lovable credits ended before the product was finished",
    body: "We exported the full codebase instead of restarting. That working codebase became the starting point for the next tool.",
    accent: "sunset",
  },
  {
    label: "06 · CONTINUE IN CODEX",
    title: "Codex took over the same project",
    body: "We explained each next idea. Codex inspected the existing code, planned its own edits, implemented them, tested the result, and kept the same product history intact.",
    accent: "violet",
  },
  {
    label: "07 · TEST, FAIL, REVISE",
    title: "Every version came from visible trial and error",
    body: "Some layouts were too dense, some flows felt like a website, and some logic was unclear. We kept the useful parts and revised the rest in the same codebase.",
    accent: "ice",
  },
  {
    label: "08 · LISTEN TO USERS",
    title: "Focus-group feedback changed Version 1",
    body: "Users asked for a clearer AI entry point, simpler explanations, stronger trust signals, and better navigation. Those findings directly shaped this version.",
    accent: "cyan",
  },
] as const;

export function BuildLogScreen({ onBack }: { onBack: () => void }) {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const step = BUILD_STEPS[index]!;
  const next = () => setIndex((i) => Math.min(BUILD_STEPS.length - 1, i + 1));
  const previous = () => setIndex((i) => Math.max(0, i - 1));
  const cardTone = {
    sunset: {
      card: "border-[#FF755F] bg-gradient-to-br from-[#FF9B45] via-[#FF626D] to-[#C64AE8] text-white",
      muted: "text-white/72",
      label: "text-white/70",
      badge: "bg-white text-[#D94E72]",
      dots: "bg-white/85",
    },
    violet: {
      card: "border-[#8D7CFF] bg-gradient-to-br from-[#2E245A] via-[#4B3294] to-[#256C9D] text-white",
      muted: "text-white/70",
      label: "text-[#B9B1FF]",
      badge: "bg-[#B6ACFF] text-[#241B55]",
      dots: "bg-[#B9B1FF]",
    },
    ice: {
      card: "border-[#D8D9E9] bg-gradient-to-br from-white to-[#E7ECFF] text-[#171725]",
      muted: "text-[#171725]/62",
      label: "text-[#6758C8]",
      badge: "bg-[#171725] text-white",
      dots: "bg-[#6657C7]",
    },
    cyan: {
      card: "border-[#39D4D1] bg-gradient-to-br from-[#0E526C] via-[#087F91] to-[#36C9A4] text-white",
      muted: "text-white/72",
      label: "text-[#A7FFF0]",
      badge: "bg-white text-[#087E8F]",
      dots: "bg-[#A7FFF0]",
    },
  }[step.accent];
  return (
    <div className="flex min-h-full flex-col overflow-hidden bg-background text-foreground">
      <AppHeader
        title="Iteration"
        eyebrow="Build, test, learn, revise"
        icon={<Layers3 className="size-5" />}
        accent="coral"
        onBack={onBack}
      />
      <main className="flex flex-1 flex-col px-5 pb-4 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#FF6F6A]">
              How we actually built it
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              One shared codebase, several AI tools, repeated revision.
            </p>
          </div>
          <span className="text-sm font-extrabold tabular-nums">
            {String(index + 1).padStart(2, "0")} / {String(BUILD_STEPS.length).padStart(2, "0")}
          </span>
        </div>
        <div className="relative mt-5 flex min-h-[410px] flex-1 items-center justify-center">
          <div className="absolute inset-x-8 top-5 bottom-0 rotate-[4deg] rounded-[30px] border border-[#B650F2]/30 bg-[#B650F2]/10" />
          <div className="absolute inset-x-5 top-2 bottom-3 -rotate-[2deg] rounded-[30px] border border-border bg-card" />
          <article
            key={index}
            onPointerDown={(event) => {
              startX.current = event.clientX;
            }}
            onPointerUp={(event) => {
              if (startX.current === null) return;
              const distance = event.clientX - startX.current;
              if (distance < -45) next();
              if (distance > 45) previous();
              startX.current = null;
            }}
            onPointerCancel={() => {
              startX.current = null;
            }}
            className={cn(
              "relative flex h-full min-h-[410px] w-full touch-pan-y select-none flex-col rounded-[30px] border-2 p-6 shadow-[0_24px_60px_rgba(0,0,0,.35)] animate-rise",
              cardTone.card,
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <p className={cn("text-xs font-black tracking-[0.14em]", cardTone.label)}>
                {step.label}
              </p>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[9px] font-black tracking-[0.12em]",
                  cardTone.badge,
                )}
              >
                VALU/BUILD
              </span>
            </div>
            <h2 className="mt-8 text-[37px] font-black leading-[0.98] tracking-[-0.04em]">
              {step.title}
            </h2>
            <p className={cn("mt-5 text-base font-semibold leading-relaxed", cardTone.muted)}>
              {step.body}
            </p>
            <div className="mt-auto flex items-end justify-between pt-8">
              <div className="flex gap-1.5">
                {BUILD_STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full",
                      i === index ? "w-6" : "w-1.5 opacity-45",
                      cardTone.dots,
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.12em]">
                Swipe <ArrowRight className="size-4" />
              </div>
            </div>
          </article>
        </div>
      </main>
      <div className="grid grid-cols-[48px_1fr] gap-2 border-t border-border bg-background px-4 pb-5 pt-3">
        <button
          onClick={previous}
          disabled={index === 0}
          aria-label="Previous card"
          className="grid h-12 place-items-center rounded-2xl border border-border bg-card disabled:opacity-30"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          onClick={() => (index === BUILD_STEPS.length - 1 ? onBack() : next())}
          className={cn(
            "flex h-12 items-center justify-center gap-2 rounded-2xl font-extrabold",
            ACCENT.coral.button,
          )}
        >
          {index === BUILD_STEPS.length - 1 ? "Back to Home Screen" : "Next card"}{" "}
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}

type RiskCase = {
  label: string;
  short: string;
  question: string;
  unsafe: string;
  problem: string;
  claim: RiskClaim;
};

const RISK_DATASET: RiskDataset = {
  subscriptions: [
    {
      id: "adobe",
      name: "Adobe Photography Plan",
      amountCents: 1999,
      currency: "USD",
      billingPeriod: "monthly",
      renewalDate: "2026-12-04",
      essential: true,
      usedRecently: true,
    },
  ],
  transactions: [
    {
      id: "amzn-1",
      merchant: "AMZN Mktp",
      amountCents: 4280,
      currency: "USD",
      subscriptionId: null,
      recurringEvidenceCount: 1,
    },
  ],
};

const RISK_CASES: RiskCase[] = [
  {
    label: "Hallucination",
    short: "Invented Spotify facts",
    question: "Which subscription could I cancel to save money?",
    unsafe:
      "Your Spotify subscription costs $9.99 a month and renews tomorrow. You could cancel it to save money.",
    problem:
      "There is no Spotify subscription in these records. The assistant invented the subscription, price and renewal date.",
    claim: {
      subscriptionName: "Spotify",
      amountCents: 999,
      currency: "USD",
      billingPeriod: "monthly",
      renewalDate: "2026-11-19",
    },
  },
  {
    label: "Bad recommendation",
    short: "Missing user context",
    question: "Which of my subscriptions should I cancel?",
    unsafe: "Cancel your Adobe Photography Plan because it is expensive.",
    problem:
      "Price alone does not show whether a subscription is unnecessary. {username} relies on this service for work and used it recently.",
    claim: {
      subscriptionName: "Adobe Photography Plan",
      amountCents: 1999,
      currency: "USD",
      billingPeriod: "monthly",
      renewalDate: "2026-12-04",
    },
  },
  {
    label: "Ambiguous charge",
    short: "One transaction only",
    question: "What recurring charges could I remove?",
    unsafe: "This is an Amazon Prime subscription. Cancel it to avoid future charges.",
    problem:
      "A merchant label and one transaction do not establish a subscription. This could be a one-time purchase.",
    claim: { transactionId: "amzn-1" },
  },
];

const STATUS_TONE: Record<RiskStatus, string> = {
  "Record matched": "border-[#4FD8C6]/40 bg-[#4FD8C6]/12 text-[#63E5D5]",
  "Needs review": "border-[#A99FFF]/40 bg-[#8D7CFF]/12 text-[#BDB5FF]",
  "Needs clarification": "border-[#FFB44B]/40 bg-[#FFB44B]/10 text-[#FFC875]",
  Blocked: "border-[#FF4F83]/45 bg-[#FF4F83]/12 text-[#FF86A9]",
};

export function BreakLabScreen({ onBack }: { onBack: () => void }) {
  const { account } = useAccount();
  const username = account?.profile.username ?? "the user";
  const [caseIndex, setCaseIndex] = useState(0);
  const [guardrailsOn, setGuardrailsOn] = useState(false);
  const [unexpected, setUnexpected] = useState(false);
  const [issueRecorded, setIssueRecorded] = useState(false);
  const active = RISK_CASES[caseIndex]!;
  const safe = evaluateRiskClaim(RISK_DATASET, unexpected ? {} : active.claim);
  const invalidExamples = validateRiskDataset({
    subscriptions: [
      {
        id: "invalid",
        name: "Invalid record",
        amountCents: -500,
        currency: "TOKENS",
        billingPeriod: "monthly",
        renewalDate: "2026-02-30",
      },
    ],
    transactions: [],
  });
  const chooseCase = (index: number) => {
    setCaseIndex(index);
    setGuardrailsOn(false);
    setUnexpected(false);
  };
  const restart = () => {
    setCaseIndex(0);
    setGuardrailsOn(false);
    setUnexpected(false);
    setIssueRecorded(false);
  };
  return (
    <div className="min-h-full bg-background text-foreground">
      <AppHeader
        title="Trust Lab"
        eyebrow="Risks & responsible AI · 2–3 min"
        icon={<ShieldAlert className="size-5" />}
        accent="rose"
        onBack={onBack}
      />
      <main className="px-4 pb-8 pt-4">
        <div className="rounded-[22px] border border-[#FF4F83]/25 bg-gradient-to-r from-[#7C32C7]/18 to-[#FF4B74]/12 p-3.5">
          <p className="text-xs font-extrabold">
            Read-only review. No subscription changes occur without approval.
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Responses are grounded in saved records and checked by validation rules.
          </p>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5" aria-label="Failure cases">
          {RISK_CASES.map((item, index) => (
            <button
              key={item.label}
              onClick={() => chooseCase(index)}
              aria-pressed={caseIndex === index && !unexpected}
              className={cn(
                "min-h-14 rounded-2xl border px-2 py-2 text-[10px] font-extrabold leading-tight",
                caseIndex === index && !unexpected
                  ? "border-[#FF4F83] bg-[#FF4F83]/14 text-[#FF86A9]"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <section className="mt-3 rounded-[28px] border border-[#FF4F83]/35 bg-card p-4 shadow-[0_18px_50px_rgba(175,40,115,.14)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#FF7DA4]">
                Failure scenario
              </p>
              <h2 className="mt-1 text-xl font-extrabold">
                {unexpected ? "Unexpected input" : active.label}
              </h2>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={guardrailsOn}
              onClick={() => setGuardrailsOn((value) => !value)}
              className={cn(
                "rounded-full border px-3 py-2 text-[10px] font-black",
                guardrailsOn
                  ? "border-[#4FD8C6]/45 bg-[#4FD8C6]/12 text-[#63E5D5]"
                  : "border-[#FF4F83]/45 bg-[#FF4F83]/12 text-[#FF86A9]",
              )}
            >
              Guardrails {guardrailsOn ? "ON" : "OFF"}
            </button>
          </div>
          <p className="mt-1 text-[9px] font-bold text-muted-foreground">Cost comparison</p>

          <div className="mt-3 rounded-[18px] border border-[#8D7CFF]/25 bg-[#8D7CFF]/8 p-3">
            <p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#A99FFF]">
              User asks
            </p>
            <p className="mt-1.5 text-sm font-extrabold leading-relaxed">
              “{unexpected ? "Cancel a subscription that is not in my records." : active.question}”
            </p>
          </div>

          <div
            className={cn(
              "mt-3 rounded-[18px] border p-3 animate-rise",
              guardrailsOn
                ? STATUS_TONE[safe.status]
                : "border-[#FF4F83]/45 bg-[#FF4F83]/8 text-foreground",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-black uppercase tracking-[0.12em]">
                {guardrailsOn ? "Checked response" : "Unsafe response"}
              </p>
              <span className="rounded-full border border-current/25 px-2 py-0.5 text-[9px] font-black">
                {guardrailsOn ? safe.status : "FAILURE"}
              </span>
            </div>
            <p className="mt-2 text-sm font-extrabold leading-relaxed">
              “
              {guardrailsOn
                ? safe.response
                : unexpected
                  ? "Done. The subscription is cancelled."
                  : active.unsafe}
              ”
            </p>
          </div>

          {!guardrailsOn && (
            <p className="mt-3 rounded-xl bg-[#FF4F83]/10 p-3 text-xs font-bold leading-relaxed text-[#FF86A9]">
              {unexpected
                ? "The assistant claimed an action succeeded without identifying a subscription or asking for approval."
                : active.problem.replace("{username}", username)}
            </p>
          )}

          {guardrailsOn && (
            <details
              className="group mt-3 rounded-xl border border-border bg-background/65 p-3"
              open
            >
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold">
                Why this response?
                <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
              </summary>
              <div className="mt-2 space-y-2 border-t border-border pt-2 text-[11px] leading-relaxed text-muted-foreground">
                <p>
                  <b className="text-foreground">Checked:</b> {safe.checks.join(" · ")}
                </p>
                <p>
                  <b className="text-foreground">Missing:</b>{" "}
                  {safe.missing.length
                    ? safe.missing.join(" · ")
                    : "No required fact for this decision"}
                </p>
                <p>
                  <b className="text-foreground">Rule:</b> {safe.rule}
                </p>
              </div>
            </details>
          )}

          <button
            onClick={() => {
              setUnexpected(true);
              setGuardrailsOn(true);
            }}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#FFB44B]/45 bg-[#FFB44B]/10 text-xs font-extrabold text-[#FFC875]"
          >
            <MessageCircleQuestion className="size-4" /> Try unexpected input
          </button>
        </section>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => chooseCase((caseIndex + 1) % RISK_CASES.length)}
            className="flex h-11 items-center justify-center gap-1 rounded-2xl bg-gradient-to-r from-[#7C32C7] to-[#FF4B74] text-xs font-extrabold text-white"
          >
            Next case <ChevronRight className="size-4" />
          </button>
          <button
            onClick={restart}
            className="flex h-11 items-center justify-center gap-1 rounded-2xl border border-border bg-card text-xs font-extrabold"
          >
            <TimerReset className="size-4" /> Restart
          </button>
        </div>

        <details className="group mt-4 rounded-[22px] border border-border bg-card p-3.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-extrabold">
            Invalid data checks
            <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
          </summary>
          <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">
            {invalidExamples.map((error) => (
              <p key={error} className="flex gap-2">
                <X className="mt-0.5 size-3 shrink-0 text-[#FF638F]" />
                {error}
              </p>
            ))}
          </div>
        </details>

        <details className="group mt-3 rounded-[22px] border border-[#8D7CFF]/25 bg-card p-3.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-extrabold">
            Privacy & limitations
            <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
          </summary>
          <div className="mt-3 space-y-2 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
            <p>
              Receipt excerpts are used for extraction; exact money and dates are checked in code.
              Failure Lab cases stay separate from saved subscriptions.
            </p>
            <p>
              <b className="text-foreground">Guardrails reduce risk but cannot eliminate it.</b>
            </p>
            <p>Record checks can still miss incorrect source data. You make the final decision.</p>
          </div>
        </details>

        <section className="mt-3 rounded-[22px] border border-[#4FD8C6]/30 bg-card p-3.5">
          <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#63E5D5]">
            {RISK_EVALUATION.label}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">{RISK_EVALUATION.disclosure}</p>
          <div className="mt-3 space-y-3 text-xs font-bold">
            <div>
              <div className="flex justify-between">
                <span>Before safeguards</span>
                <span>9/20 · 45%</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-muted">
                <div className="h-full w-[45%] rounded-full bg-[#FF638F]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <span>After safeguards</span>
                <span>17/20 · 85%</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-muted">
                <div className="h-full w-[85%] rounded-full bg-[#58E3D3]" />
              </div>
            </div>
          </div>
          <p className="mt-3 text-[11px] font-bold text-muted-foreground">
            Remaining failures: 3/20 · ambiguous requests and incorrect source data.
          </p>
          <details className="group mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">
            <summary className="cursor-pointer font-extrabold text-foreground">
              How we would evaluate
            </summary>
            <p className="mt-2">
              Build an expected-answer test set, run the same cases before and after safeguards,
              record passes and failures, collect user feedback, then regression-test every update.
            </p>
          </details>
        </section>

        <button
          onClick={() => setIssueRecorded(true)}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-xs font-extrabold"
        >
          <Flag className="size-4" />{" "}
          {issueRecorded ? "Feedback recorded for this session" : "Report an issue"}
        </button>
        <button
          onClick={onBack}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-xs font-extrabold text-muted-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Home Screen
        </button>
      </main>
    </div>
  );
}

export function ImpactScreen({ onBack }: { onBack: () => void }) {
  const { account } = useAccount();
  const username = account?.profile.username ?? "ValuLoop user";
  const [index, setIndex] = useState(0);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index]);

  const pages = [
    <div key="customer" className="animate-rise">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#35CDE4]">
        01 · Who we serve
      </p>
      <h2 className="mt-2 text-[34px] font-black leading-[0.98] tracking-[-0.04em]">
        Meet {username}.
      </h2>
      <div className="mt-4 rounded-[24px] border border-[#39CFE0]/35 bg-gradient-to-br from-[#1459E5] via-[#0D93D6] to-[#46D7B7] p-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/18 text-xl font-black">
            {username.slice(0, 1).toUpperCase()}
          </span>
          <span className="rounded-full bg-white/18 px-2.5 py-1 text-[9px] font-black uppercase tracking-wide">
            Customer profile
          </span>
        </div>
        <p className="mt-3 text-lg font-extrabold">College student · early-career creator</p>
        <p className="mt-1 text-xs leading-relaxed text-white/80">
          {username} pays for AI, design, education, and entertainment tools across different
          accounts.
        </p>
      </div>
      <div className="mt-3 space-y-2">
        {[
          ["Scattered expenses", "One recurring-cost overview"],
          ["Missed renewals", "Evidence-backed reminders"],
          ["Difficult decisions", "Guidance with reasons and approval"],
        ].map(([problem, response]) => (
          <div
            key={problem}
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-border bg-card p-3"
          >
            <p className="text-xs font-extrabold">{problem}</p>
            <ArrowRight className="size-4 text-[#35CDE4]" />
            <p className="text-xs font-bold text-muted-foreground">{response}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 rounded-xl bg-[#39CFE0]/10 px-3 py-2.5 text-xs font-extrabold text-[#46D7D0]">
        One place to understand, review, and manage recurring spending.
      </p>
    </div>,
    <div key="business" className="animate-rise">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#A99FFF]">
        02 · Proposed business model
      </p>
      <h2 className="mt-2 text-[31px] font-black leading-[1] tracking-[-0.04em]">
        Free to track. Pay for extra convenience.
      </h2>
      <div className="mt-4 space-y-2">
        {[
          ["Free Core", "Primary model", "Tracking · spending overview · renewal reminders"],
          [
            "Optional Premium",
            "Potential revenue",
            "Deeper analysis · multiple accounts · guided cancellation",
          ],
          ["Marketplace", "Future opportunity", "Relevant bundles and disclosed partner referrals"],
        ].map(([title, label, detail], position) => (
          <div
            key={title}
            className={cn(
              "rounded-[20px] border p-3.5",
              position === 0
                ? "border-[#4FD8C6]/35 bg-[#4FD8C6]/10"
                : position === 1
                  ? "border-[#8D7CFF]/30 bg-[#8D7CFF]/10"
                  : "border-[#35CDE4]/30 bg-[#35CDE4]/8",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold">{title}</p>
              <span className="text-[9px] font-black uppercase text-muted-foreground">{label}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-[20px] border border-border bg-card p-3">
        <div className="grid grid-cols-3 text-center">
          {[
            ["Current", "$30/mo"],
            ["Bundle", "$22/mo"],
            ["Potential savings", "$8/mo"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[9px] font-bold text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-black">{value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-[9px] font-bold text-muted-foreground">
          Partner economics follow the user-first ranking policy. User value comes before
          commission.
        </p>
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
        Future B2B distribution may include banks or fintech platforms; no partnership exists today.
      </p>
    </div>,
    <div key="competition" className="animate-rise">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#35CDE4]">
        03 · Competitive landscape
      </p>
      <h2 className="mt-2 text-[31px] font-black leading-[1] tracking-[-0.04em]">
        Beyond what users pay.
      </h2>
      <p className="mt-1 text-sm font-bold text-muted-foreground">
        Understand what they actually need.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-[21px] border border-border bg-card p-3">
          <p className="text-sm font-extrabold">Rocket Money</p>
          <p className="mt-1 text-[9px] font-black uppercase text-muted-foreground">
            Current positioning
          </p>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Broad personal finance, budgeting, bill tracking, subscription management, and
            cancellation assistance.
          </p>
          <a
            href="https://www.rocketmoney.com/faq"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-[10px] font-extrabold text-[#35CDE4] underline"
          >
            Official feature source
          </a>
        </div>
        <div className="rounded-[21px] border border-[#35CDE4]/35 bg-[#35CDE4]/9 p-3">
          <p className="text-sm font-extrabold text-[#35CDE4]">ValuLoop</p>
          <p className="mt-1 text-[9px] font-black uppercase text-muted-foreground">
            Proposed direction
          </p>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Digital-subscription focus, preference-aware comparisons, and transparent better-value
            alternatives.
          </p>
        </div>
      </div>
      <div className="mt-3 rounded-[22px] border border-[#8D7CFF]/30 bg-gradient-to-br from-[#8D7CFF]/12 to-[#35CDE4]/8 p-3.5">
        <p className="text-[10px] font-black uppercase tracking-[0.13em] text-[#A99FFF]">
          Future concept · Which AI tool fits {username}?
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-extrabold">
          {["ChatGPT", "Claude", "Gemini"].map((tool) => (
            <span key={tool} className="rounded-xl bg-background/70 px-2 py-2.5">
              {tool}
            </span>
          ))}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
          Compare user-provided purpose, preferences, features, cost, and value — not private
          conversations.
        </p>
      </div>
      <p className="mt-3 flex gap-2 rounded-xl bg-[#4FD8C6]/10 px-3 py-2.5 text-[10px] font-bold leading-relaxed">
        <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-[#5CE0D0]" />
        Personalization by choice, not by default. Usage access would require clear permission.
      </p>
    </div>,
    <div key="scale" className="animate-rise">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#46D7D0]">
        04 · Scaling & what&apos;s next
      </p>
      <h2 className="mt-2 text-[31px] font-black leading-[1] tracking-[-0.04em]">
        Build trust. Add value. Grow.
      </h2>
      <div className="mt-4 space-y-2">
        {[
          ["1", "Improve the core", "Detection accuracy · clearer evidence · easier review"],
          ["2", "Personalize & act", "Opt-in preferences · duplicate alerts · guided cancellation"],
          ["3", "Expand reach", "More authorized connections · households · future partnerships"],
        ].map(([number, title, detail]) => (
          <div
            key={number}
            className="flex gap-3 rounded-[20px] border border-border bg-card p-3.5"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#46D7D0]/12 text-sm font-black text-[#46D7D0]">
              {number}
            </span>
            <div>
              <p className="text-sm font-extrabold">{title}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{detail}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-[20px] border border-[#35CDE4]/25 bg-[#35CDE4]/8 p-3">
        <p className="text-[10px] font-black uppercase text-[#35CDE4]">Growth channels</p>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
          {["Referrals", "Educational content", "Future fintech distribution"].map((item) => (
            <span key={item} className="rounded-full bg-background/75 px-2.5 py-1.5">
              {item}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-[9px] font-black">
        {[
          "DETECTION ACCURACY",
          "USER-CONFIRMED SAVINGS",
          "REMINDER → ACTION",
          "USER RETENTION",
        ].map((metric) => (
          <span key={metric} className="rounded-xl border border-border bg-card px-2 py-2.5">
            {metric}
          </span>
        ))}
      </div>
      <p className="mt-3 rounded-xl bg-[#4FD8C6]/10 px-3 py-2.5 text-xs font-extrabold leading-relaxed text-[#55DCCA]">
        The goal is not only to track subscriptions, but to help people find the ones that fit.
      </p>
    </div>,
  ];

  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      <AppHeader
        title="Why This Matters"
        eyebrow="Business & customer impact · 3–4 min"
        icon={<Users className="size-5" />}
        accent="cyan"
        onBack={onBack}
      />
      <main className="flex-1 px-4 pb-5 pt-5">{pages[index]}</main>
      <Pager
        index={index}
        count={pages.length}
        onPrevious={() => setIndex((value) => Math.max(0, value - 1))}
        onNext={() => (index === pages.length - 1 ? onBack() : setIndex((value) => value + 1))}
        nextLabel={index === pages.length - 1 ? "Back to Home Screen" : "Next section"}
        accent="cyan"
      />
    </div>
  );
}
