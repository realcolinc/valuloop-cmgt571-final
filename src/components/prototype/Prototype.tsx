import { BrandLogo } from "./Brand";
import {
  DashboardMoneyPanels,
  DashboardOverlap,
  DashboardReceiptMark,
  DashboardState,
} from "./DashboardPanels";
import { dashboardTotals, dashboardMoney, dashboardSummary } from "./dashboard-data";
import { dashboardPresentation } from "./dashboard-presentation";
import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { answer, ChatHome, BudgetBlock, Logo, type ChatMsg } from "./Assistant";
import { AccountProvider, AccountsScreen, GmailAccountSection, useAccount } from "./Accounts";
import { LiveHome, LiveSubscriptionsProvider, useLiveSubscriptions } from "./LiveSubscriptions";
import { receiptChatIntent, resolveReceipt } from "@/lib/receipt-chat";
import {
  confirmedSavings,
  actionProjectsRenewal,
  currentAction,
  projectedSubscription,
} from "@/lib/action-rules";
import {
  PhoneHome,
  type DisplayTheme,
  type PhoneRenewal,
  type PhoneWidgetData,
  type PhoneWidgetKind,
} from "./PhoneHome";
import { DuplicateReview } from "./DuplicateReview";
import { MarketplaceScreen } from "./Marketplace";
import { AILabScreen, BreakLabScreen, BuildLogScreen, ImpactScreen } from "./MidtermApps";
import {
  ConnectionsScreen,
  InvestFlow,
  MoneyOverview,
  SavingsScreen,
  START_BALANCES,
  totalAssets,
  type Balances,
  type SavingsItem,
} from "./Money";
import { BillingSourceBlock, OTHER_INSIGHT_IDS, OverlapInsights } from "./Insights";
import { ASSET_TOTALS, GUEST_ASSET_TOTALS, assetMoney } from "./personal-assets";
import {
  BellButton,
  NotificationCenter,
  RenewalConfirmSheet,
  RenewalSheet,
  RenewalSuccess,
  planLabel,
  reviewDate,
  renewalTotal,
  type RenewalPlan,
} from "./Renewal";
import {
  ArrowLeft,
  ArrowUp,
  Bell,
  Check,
  ChevronRight,
  FileText,
  Home,
  Inbox,
  Info,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Pause,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  RotateCcw,
  RefreshCw,
  User,
  WalletCards,
  X,
  Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DISCLOSURE,
  ESTIMATE_CENTS,
  SUBS,
  money,
  monthlyTotal,
  savingsTotal,
  type Action,
  type Sub,
} from "./data";

type Screen =
  | "signin"
  | "home"
  | "assistant"
  | "dashboard"
  | "subs"
  | "dashboard-subs"
  | "money"
  | "insights"
  | "marketplace"
  | "duplicate"
  | "detail"
  | "result"
  | "profile"
  | "renewed"
  | "phone"
  | "savings"
  | "invest"
  | "connections"
  | "ailab"
  | "buildlog"
  | "breaklab"
  | "impact";
type Tab = "home" | "dashboard" | "marketplace" | "profile";

type AddedSubscription = {
  id: string;
  name: string;
  priceCents: number;
  nextCharge: string;
  source: "Manual entry" | "Confirmed receipt";
};

type SubscriptionPreference = {
  mustKeep: boolean;
  purpose: string | null;
};

type PhonePreferences = {
  widgetVersion: 2;
  notificationsEnabled: boolean;
  widgetAvailable: boolean;
  widgetKind: PhoneWidgetKind | null;
  reminderDays: 7 | 3 | 1;
  notificationOptions: {
    renewals: boolean;
    changes: boolean;
    monthly: boolean;
    quiet: boolean;
  };
};

const DEFAULT_PHONE_PREFERENCES: PhonePreferences = {
  widgetVersion: 2,
  notificationsEnabled: false,
  widgetAvailable: false,
  widgetKind: null,
  reminderDays: 3,
  notificationOptions: {
    renewals: true,
    changes: true,
    monthly: false,
    quiet: true,
  },
};

const ACTION_LABEL: Record<Action, string> = {
  keep: "Keep",
  downgrade: "Downgrade",
  pause: "Pause",
  cancel: "Cancel",
};

export function Prototype() {
  const [guest, setGuest] = useState(false);
  return (
    <AccountProvider>
      <LiveSubscriptionsProvider guest={guest}>
        <AccountPrototype guest={guest} setGuest={setGuest} />
      </LiveSubscriptionsProvider>
    </AccountProvider>
  );
}
function AccountPrototype({
  guest,
  setGuest,
}: {
  guest: boolean;
  setGuest: Dispatch<SetStateAction<boolean>>;
}) {
  const { account, email, logout } = useAccount();
  const live = useLiveSubscriptions();
  const [receiptDetailId, setReceiptDetailId] = useState<string | null>(null);
  const [receiptContext, setReceiptContext] = useState<string[]>([]);
  const recoveryAttempt = live.recovery?.attempt;
  const recoverySubscription = live.recovery?.subscription;
  useEffect(() => {
    if (!recoverySubscription) return;
    setReceiptDetailId(recoverySubscription);
    setScreen("home");
  }, [recoveryAttempt, recoverySubscription]);
  useEffect(() => {
    setReceiptContext([]);
    setReceiptDetailId(null);
    setMessages([]);
  }, [email]);
  function openReceipt(id: string) {
    setReceiptDetailId(id);
    setScreen("home");
  }
  function sendReceipt(text: string) {
    const subs = (live.data?.subscriptions ?? []).map((s) =>
      projectedSubscription(s, live.data?.actions ?? []),
    );
    const intent = receiptChatIntent(text);
    let ids: string[] = [];
    let card = false;
    let reply = "Ask about renewals or a receipt, or view your saved subscriptions.";
    if (live.loading && !live.data)
      reply = "Loading saved subscriptions. Please try again in a moment.";
    else if (!live.data)
      reply = "Could not load saved subscriptions. Please try again or view subscriptions.";
    else if (intent === "spending" || intent === "status") {
      const summary = dashboardSummary(live.data);
      ids = summary.active.map((subscription) => subscription.id);
      reply = `You currently have ${summary.active.length} active subscriptions costing ${dashboardTotals(summary.totals)} per month${summary.unknown ? `, plus ${summary.unknown} with an unknown monthly cost` : ""}. ${summary.renewing.length} renew in the next seven days.`;
      setReceiptContext(ids);
    } else if (intent === "renewals") {
      ids = subs
        .filter(
          (s) =>
            s.status === "active" &&
            s.next_renewal_date &&
            s.next_renewal_date >= new Date().toISOString().slice(0, 10) &&
            actionProjectsRenewal(currentAction(live.data?.actions ?? [], s.id)),
        )
        .sort((a, b) => (a.next_renewal_date ?? "").localeCompare(b.next_renewal_date ?? ""))
        .slice(0, 3)
        .map((s) => s.id);
      reply = ids.length
        ? "These are the next renewals found in your saved receipts."
        : "No upcoming renewal date is available in saved receipts.";
      setReceiptContext(ids);
    } else if (intent === "evidence") {
      ids = resolveReceipt(text, subs, receiptContext);
      card = ids.length === 1;
      reply = card
        ? "This is listed because of saved receipt evidence—not a known reason you bought it."
        : ids.length
          ? "Select the receipt subscription you mean."
          : "No matching subscription was found in your saved receipts.";
      if (card) setReceiptContext(ids);
    }
    const now = Date.now();
    setMessages((m) => [
      ...m,
      { id: now, role: "user", text },
      { id: now + 1, role: "ai", text: reply, receiptReply: { text: reply, ids, card } },
    ]);
  }
  function selectReceipt(messageId: number, id: string) {
    setReceiptContext([id]);
    setMessages((m) =>
      m.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              receiptReply: {
                text: "This is listed because of saved receipt evidence—not a known reason you bought it.",
                ids: [id],
                card: true,
              },
            }
          : msg,
      ),
    );
  }
  const [theme, setTheme] = useState<DisplayTheme>("dark");
  const [screen, setScreen] = useState<Screen>("phone");
  const [launchOrigin, setLaunchOrigin] = useState<string | null>(null);
  const [subId, setSubId] = useState("chatgpt");
  const [from, setFrom] = useState<Screen>("dashboard");
  const [sheet, setSheet] = useState<Action | null>(null);
  const [approved, setApproved] = useState<Record<string, Action>>({});
  const [last, setLast] = useState<{ subId: string; action: Action } | null>(null);
  const [filter, setFilter] = useState("All");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [renewalOpen, setRenewalOpen] = useState(false);
  const [pendingPlan, setPendingPlan] = useState<RenewalPlan | null>(null);
  const [plan, setPlan] = useState<RenewalPlan | null>(null);
  const [notifReviewed, setNotifReviewed] = useState(false);
  const [addedSubs, setAddedSubs] = useState<AddedSubscription[]>([]);
  const [preferences, setPreferences] = useState<Record<string, SubscriptionPreference>>({});
  const [phonePreferences, setPhonePreferences] =
    useState<PhonePreferences>(DEFAULT_PHONE_PREFERENCES);
  const [phonePreferencesReady, setPhonePreferencesReady] = useState(false);
  const [widgetSetupRequested, setWidgetSetupRequested] = useState(false);
  const [notificationReplayToken, setNotificationReplayToken] = useState(0);
  useEffect(() => {
    if (sessionStorage.getItem("valuloop-mail-return") === "profile") {
      sessionStorage.removeItem("valuloop-mail-return");
      setScreen("profile");
      return;
    }
    if (sessionStorage.getItem("valuloop-login-return") === "app-home") {
      setScreen((current) => (current === "phone" ? "signin" : current));
    }
  }, []);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const preview = new URLSearchParams(window.location.search).get("preview");
    if (preview === "marketplace") setScreen("marketplace");
  }, []);
  useEffect(() => {
    const owner = guest ? "guest-workspace" : account?.profile.id;
    if (!owner) return;
    setPhonePreferencesReady(false);
    try {
      const saved = window.localStorage.getItem(`valuloop-phone-preferences:${owner}`);
      const parsed = saved ? (JSON.parse(saved) as Partial<PhonePreferences>) : {};
      setPhonePreferences({
        ...DEFAULT_PHONE_PREFERENCES,
        ...parsed,
        // The earlier single-card widget is intentionally not migrated. The new gallery starts
        // empty so a presenter explicitly chooses a size and destination.
        widgetVersion: 2,
        widgetKind: parsed.widgetVersion === 2 ? (parsed.widgetKind ?? null) : null,
        notificationOptions: {
          ...DEFAULT_PHONE_PREFERENCES.notificationOptions,
          ...(parsed.notificationOptions ?? {}),
        },
      });
    } catch {
      setPhonePreferences(DEFAULT_PHONE_PREFERENCES);
    }
    setPhonePreferencesReady(true);
  }, [account?.profile.id, guest]);
  useEffect(() => {
    const owner = guest ? "guest-workspace" : account?.profile.id;
    if (!owner || !phonePreferencesReady) return;
    window.localStorage.setItem(
      `valuloop-phone-preferences:${owner}`,
      JSON.stringify(phonePreferences),
    );
  }, [account?.profile.id, guest, phonePreferences, phonePreferencesReady]);
  useEffect(() => {
    if (account?.profile.completed && screen === "signin") {
      setGuest(false);
      sessionStorage.removeItem("valuloop-login-return");
      sessionStorage.removeItem("valuloop-registration");
      setScreen("home");
    }
  }, [account?.profile.completed, email, screen]);
  useEffect(() => {
    if (!launchOrigin) return;
    const id = window.setTimeout(() => setLaunchOrigin(null), 620);
    return () => window.clearTimeout(id);
  }, [launchOrigin]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  const launchFromPhone = (next: Screen, origin: string, after?: () => void) => {
    setLaunchOrigin(origin);
    setScreen(next);
    after?.();
  };
  const openRenewal = () => setRenewalOpen(true);
  const confirmRenewal = () => {
    if (!pendingPlan) return;
    setPlan(pendingPlan);
    setPendingPlan(null);
    setNotifReviewed(true);
    setNotifOpen(false);
    setScreen("renewed");
  };
  const askAboutDecision = () => {
    if (!plan) return;
    const m = plan.months;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), role: "user", text: "Why did I choose to continue ChatGPT Pro?" },
      {
        id: Date.now() + 1,
        role: "ai",
        kind: "note",
        text: `You chose to keep ChatGPT Pro on its monthly plan and review it again on ${reviewDate(m)} — about ${money(renewalTotal(m))} in monthly charges until then. I suggested exploring a lower-cost plan because you were active on only 4 of the last 30 days and usage is decreasing. Your importance rating is still not provided, so I didn't assume anything about it.`,
      },
    ]);
    setScreen("assistant");
  };

  const sub = SUBS.find((s) => s.id === subId)!;
  const openSub = (id: string) => {
    setFrom(screen === "detail" ? from : screen);
    setSubId(id);
    setScreen("detail");
  };
  const [phoneKey, setPhoneKey] = useState(0);
  const [balances, setBalances] = useState<Balances>(START_BALANCES);
  const realSavings = confirmedSavings(live.data?.actions ?? []);
  const savingsItems: SavingsItem[] = realSavings.items.map((i) => ({
    ...i,
    label:
      live.data?.subscriptions.find((s) => s.id === i.subscription_id)?.merchant ?? "Subscription",
    kind: i.kind === "cancel" ? "Cancelled" : i.kind === "pause" ? "Paused" : "Downgraded",
  }));
  const savedCents = realSavings.totals.get("USD") ?? 0;
  const moneyCtx = {
    savedCents,
    balances,
    potentialCents: savingsTotal(SUBS, approved),
    onSavings: () => setScreen("savings"),
    onInvest: () => setScreen("invest"),
    onManage: () => {
      setFrom(screen);
      setScreen("connections");
    },
  };
  const phoneSummary = dashboardSummary(live.data);
  const phoneWidgetData: PhoneWidgetData = {
    monthlySpend: dashboardTotals(phoneSummary.totals),
    subscriptionCount: phoneSummary.active.length,
  };
  const phoneRenewal: PhoneRenewal | null = (() => {
    if (!live.data) return null;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate(),
    ).padStart(2, "0")}`;
    const projected = live.data.subscriptions.map((subscription) =>
      projectedSubscription(subscription, live.data?.actions ?? [], today),
    );
    const next = projected
      .filter(
        (subscription) =>
          subscription.status === "active" &&
          actionProjectsRenewal(currentAction(live.data?.actions ?? [], subscription.id), today) &&
          subscription.record_kind !== "payment_plan" &&
          Boolean(subscription.next_renewal_date && subscription.next_renewal_date >= today),
      )
      .sort(
        (a, b) =>
          (a.next_renewal_date ?? "").localeCompare(b.next_renewal_date ?? "") ||
          a.merchant.localeCompare(b.merchant),
      )[0];
    if (!next?.next_renewal_date) return null;
    const [year, month, day] = next.next_renewal_date.split("-").map(Number);
    if (!year || !month || !day) return null;
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const renewalUtc = Date.UTC(year, month - 1, day);
    const days = Math.round((renewalUtc - todayUtc) / 86_400_000);
    if (days < 0) return null;
    const relative = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
    const planName = next.plan_name?.trim();
    const name = planName
      ? planName.toLowerCase().includes(next.merchant.toLowerCase())
        ? planName
        : `${next.merchant} ${planName}`
      : next.merchant;
    const chargeDate = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    return {
      id: next.id,
      name,
      amount: dashboardMoney(next.amount, next.currency),
      chargeDate,
      relative,
      moreInsights: Math.max(0, dashboardPresentation(live.data).recommendations - 1),
    };
  })();
  const resetData = () => {
    setBalances(START_BALANCES);
    setNotifOpen(false);
    setRenewalOpen(false);
    setPendingPlan(null);
    setPlan(null);
    setNotifReviewed(false);
    setApproved({});
    setLast(null);
    setSheet(null);
    setFilter("All");
    setMessages([]);
    setSubId("chatgpt");
    setAddedSubs([]);
    setPreferences({});
  };
  const signOut = () => {
    resetData();
    setGuest(false);
    setScreen("signin");
    if (account?.profile.completed) void logout();
  };
  const resetDemo = () => {
    resetData();
    setReceiptDetailId(null);
    setReceiptContext([]);
    setTheme("dark");
    setLaunchOrigin(null);
    setFrom("dashboard");
    setPhonePreferences(DEFAULT_PHONE_PREFERENCES);
    setWidgetSetupRequested(false);
    setNotificationReplayToken(0);
    setGuest(false);
    setPhoneKey((k) => k + 1);
    setScreen("phone");
  };
  const replayPhoneNotification = () => {
    if (!phonePreferences.notificationsEnabled || !phonePreferences.notificationOptions.renewals) {
      setScreen("profile");
      return;
    }
    setWidgetSetupRequested(false);
    setNotificationReplayToken((token) => token + 1);
    setScreen("phone");
  };
  const confirm = () => {
    if (!sheet) return;
    setApproved((a) => ({ ...a, [subId]: sheet }));
    setLast({ subId, action: sheet });
    setSheet(null);
    if (subId === "chatgpt") {
      setNotifReviewed(true);
      setNotifOpen(false);
    }
    setScreen("result");
  };

  const isPresentationApp =
    screen === "ailab" || screen === "buildlog" || screen === "breaklab" || screen === "impact";
  const tab: Tab | null =
    screen === "signin" || screen === "phone" || isPresentationApp
      ? null
      : screen === "home" || screen === "profile" || screen === "marketplace"
        ? screen
        : screen === "assistant"
          ? "home"
          : screen === "duplicate"
            ? "home"
            : screen === "connections" && from === "profile"
              ? "profile"
              : screen === "detail" &&
                  (from === "home" || from === "assistant" || from === "duplicate")
                ? "home"
                : "dashboard";

  return (
    <div
      className={cn(
        "min-h-screen bg-canvas transition-colors duration-500 sm:py-6",
        theme === "light" && "vl-theme-light",
      )}
    >
      <button
        onClick={resetDemo}
        className="fixed bottom-5 right-5 z-[100] flex min-h-14 items-center gap-3 rounded-2xl border border-primary/60 bg-background/95 px-4 py-3 text-left shadow-[0_14px_45px_rgba(0,0,0,.38)] backdrop-blur-xl transition-transform hover:scale-[1.03] active:scale-95 sm:bottom-auto sm:right-7 sm:top-1/2 sm:-translate-y-1/2"
        aria-label="Restart the entire experience"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-glow">
          <RotateCcw className="size-5" strokeWidth={2.6} />
        </span>
        <span className="hidden sm:block">
          <span className="block text-sm font-extrabold text-foreground">Restart Experience</span>
          <span className="block text-[10px] font-semibold text-muted-foreground">
            Restart from iPhone Home
          </span>
        </span>
      </button>
      <div
        className="mx-auto mb-2.5 hidden max-w-[420px] justify-center gap-1.5 opacity-60 transition-opacity hover:opacity-100 sm:flex"
        aria-label="Presenter controls"
      >
        {(account?.profile.completed || guest) && (
          <button
            onClick={replayPhoneNotification}
            className="rounded-full border border-foreground/15 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            Replay Notification
          </button>
        )}
        <button
          onClick={resetDemo}
          className="rounded-full border border-foreground/15 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          Start Over
        </button>
        <button
          onClick={() => (account?.profile.completed || guest ? signOut() : setScreen("signin"))}
          className="rounded-full border border-foreground/15 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          {account?.profile.completed || guest ? "Show Sign-In" : "Open Sign-In"}
        </button>
        <button
          onClick={() => setTheme((value) => (value === "dark" ? "light" : "dark"))}
          className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          aria-label={`Switch to ${theme === "dark" ? "day" : "night"} mode`}
        >
          {theme === "dark" ? <Sun className="size-3" /> : <Moon className="size-3" />}
          {theme === "dark" ? "Day Mode" : "Night Mode"}
        </button>
      </div>
      <div className="mx-auto w-full sm:w-fit sm:rounded-[52px] sm:bg-background sm:p-[9px] sm:shadow-[0_0_0_1.5px_rgba(255,255,255,0.14),0_0_0_4px_#000,0_30px_80px_rgba(0,0,0,0.6)]">
        <div className="relative mx-auto flex h-[100dvh] w-full max-w-[420px] flex-col overflow-hidden bg-background sm:h-[852px] sm:w-[393px] sm:rounded-[44px] sm:pt-[47px]">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 left-1/2 size-[340px] -translate-x-1/2 rounded-full bg-primary opacity-[0.10] blur-[150px]" />
            <div className="absolute bottom-24 left-1/2 size-[300px] -translate-x-1/2 rounded-full bg-primary opacity-[0.06] blur-[170px]" />
          </div>
          <div id="vl-overlay" className="contents" />
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[11px] z-[60] hidden h-[36px] w-[126px] -translate-x-1/2 rounded-full bg-[#000] sm:block"
          />
          <div
            key={screen}
            className={cn(
              "relative flex-1",
              launchOrigin ? "ios-app-open" : "animate-rise",
              screen === "assistant"
                ? "flex min-h-0 flex-col pb-24"
                : screen === "ailab" || screen === "buildlog"
                  ? "flex min-h-0 flex-col overflow-hidden"
                  : isPresentationApp
                    ? "overflow-y-auto"
                    : "overflow-y-auto pb-28",
            )}
            style={launchOrigin ? { transformOrigin: launchOrigin } : undefined}
          >
            {screen === "signin" && (
              <div className="min-h-full">
                <div className="sticky top-0 z-30 border-b border-border/70 bg-background/90 px-4 py-2 backdrop-blur-xl">
                  <button
                    onClick={() => setScreen("phone")}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-bold"
                  >
                    <ArrowLeft className="size-4" /> Presentation Home
                  </button>
                </div>
                <AccountsScreen
                  onContinueAsGuest={() => {
                    setGuest(true);
                    setScreen("home");
                  }}
                />
              </div>
            )}
            {screen === "home" && (
              <LiveHome
                requestedDetail={receiptDetailId}
                onDetailOpened={() => setReceiptDetailId(null)}
                onViewAll={() => setScreen("subs")}
                onAsk={(question) => {
                  const prompt = question.trim();
                  if (prompt) {
                    sendReceipt(prompt);
                  }
                  setScreen("assistant");
                }}
              />
            )}
            {screen === "assistant" && (
              <ChatHome
                onReceiptSend={sendReceipt}
                onReceiptOpen={openReceipt}
                onReceiptList={() => setScreen("subs")}
                onReceiptSelect={selectReceipt}
                messages={messages}
                setMessages={setMessages}
                approved={approved}
                onReview={() => setScreen("insights")}
                openSub={openSub}
                bellCount={notifReviewed ? 0 : 1}
                onBell={() => setNotifOpen(true)}
                onRenewal={openRenewal}
                moneyCtx={moneyCtx}
              />
            )}
            {screen === "dashboard" && (
              <DashboardHub
                approved={approved}
                balances={balances}
                savedCents={savedCents}
                guest={guest}
                go={setScreen}
              />
            )}
            {screen === "marketplace" && <MarketplaceScreen />}
            {screen === "ailab" && <AILabScreen onBack={() => setScreen("phone")} />}
            {screen === "buildlog" && <BuildLogScreen onBack={() => setScreen("phone")} />}
            {screen === "breaklab" && <BreakLabScreen onBack={() => setScreen("phone")} />}
            {screen === "impact" && <ImpactScreen onBack={() => setScreen("phone")} />}
            {screen === "duplicate" && (
              <DuplicateReview
                onBack={() => setScreen("home")}
                onViewExisting={() => {
                  setFrom("duplicate");
                  setSubId("chatgpt");
                  setScreen("detail");
                }}
              />
            )}
            {screen === "money" && (
              <MoneyScreen
                balances={balances}
                savedCents={savedCents}
                guest={guest}
                onBack={() => setScreen("dashboard")}
                onSaved={() => setScreen("savings")}
                onManage={() => {
                  setFrom("money");
                  setScreen("connections");
                }}
              />
            )}
            {screen === "insights" && (
              <InsightsScreen
                approved={approved}
                openSub={openReceipt}
                plan={plan}
                onBack={() => setScreen("dashboard")}
              />
            )}
            {screen === "savings" && (
              <SavingsScreen
                items={savingsItems}
                onBack={() => setScreen("money")}
                onInvest={() => setScreen("invest")}
              />
            )}
            {screen === "invest" && (
              <InvestFlow
                savedCents={savedCents}
                balances={balances}
                onBack={() => setScreen("savings")}
                onTransfer={(c) =>
                  setBalances((b) => ({ ...b, savings: b.savings - c, brokerage: b.brokerage + c }))
                }
                onDone={() => setScreen("money")}
              />
            )}
            {screen === "connections" && (
              <ConnectionsScreen
                onBack={() => setScreen(from === "profile" ? "profile" : "money")}
              />
            )}
            {screen === "renewed" && plan && (
              <RenewalSuccess
                plan={plan}
                onHome={() => setScreen("home")}
                onView={() => {
                  setFrom("dashboard");
                  setSubId("chatgpt");
                  setScreen("detail");
                }}
                onAsk={askAboutDecision}
              />
            )}
            {screen === "subs" && <LiveHome all onBack={() => setScreen("home")} />}
            {screen === "dashboard-subs" && (
              <LiveHome all filter="dashboard" onBack={() => setScreen("dashboard")} />
            )}
            {screen === "detail" && (
              <DetailScreen
                sub={sub}
                approved={approved[sub.id]}
                plan={sub.id === "chatgpt" ? plan : null}
                onBack={() => setScreen(from)}
                onAction={setSheet}
                preference={preferences[sub.id] ?? { mustKeep: false, purpose: null }}
                onPreference={(value) =>
                  setPreferences((current) => ({ ...current, [sub.id]: value }))
                }
              />
            )}
            {screen === "result" && last && (
              <ResultScreen
                last={last}
                approved={approved}
                onOthers={() => setScreen("insights")}
                onReset={resetDemo}
              />
            )}
            {screen === "profile" && (
              <ProfileScreen
                guest={guest}
                theme={theme}
                renewal={phoneRenewal}
                phonePreferences={phonePreferences}
                onPhonePreferences={setPhonePreferences}
                onTheme={() => setTheme((value) => (value === "dark" ? "light" : "dark"))}
                onSignOut={signOut}
                onSignIn={() => {
                  setGuest(false);
                  setScreen("signin");
                }}
                onResetDemo={resetDemo}
                onPreviewNotification={() => {
                  setWidgetSetupRequested(false);
                  setNotificationReplayToken((token) => token + 1);
                  setScreen("phone");
                }}
                onSetUpWidget={() => {
                  setWidgetSetupRequested(true);
                  setScreen("phone");
                }}
                onManage={() => {
                  setFrom("profile");
                  setScreen("connections");
                }}
              />
            )}
          </div>

          {screen === "phone" && (
            <PhoneHome
              key={phoneKey}
              theme={theme}
              renewal={phoneRenewal}
              widgetData={phoneWidgetData}
              notificationsEnabled={
                phonePreferences.notificationsEnabled &&
                phonePreferences.notificationOptions.renewals
              }
              widgetAvailable={phonePreferences.widgetAvailable}
              widgetKind={phonePreferences.widgetKind}
              widgetSetupRequested={widgetSetupRequested}
              notificationReplayToken={notificationReplayToken}
              onWidgetAdded={(widgetKind) =>
                setPhonePreferences((current) => ({ ...current, widgetKind }))
              }
              onTheme={() => setTheme((value) => (value === "dark" ? "light" : "dark"))}
              onOpenApp={() =>
                launchFromPhone(account?.profile.completed || guest ? "home" : "signin", "82% 63%")
              }
              onRenewalNotification={() => {
                if (!phoneRenewal) return;
                setReceiptDetailId(phoneRenewal.id);
                launchFromPhone("home", "50% 12%");
              }}
              onDuplicateNotification={() => launchFromPhone("duplicate", "50% 12%")}
              onOpenRenewal={() => {
                if (!phoneRenewal) return;
                setReceiptDetailId(phoneRenewal.id);
                launchFromPhone("home", "50% 22%");
              }}
              onOpenSpending={() => launchFromPhone("dashboard", "25% 22%")}
              onOpenSubscriptions={() => launchFromPhone("subs", "75% 22%")}
              onOpenAILab={() => launchFromPhone("ailab", "13% 78%")}
              onOpenBuildLog={() => launchFromPhone("buildlog", "87% 78%")}
              onOpenBreakLab={() => launchFromPhone("breaklab", "63% 78%")}
              onOpenImpact={() => launchFromPhone("impact", "38% 78%")}
            />
          )}
          {screen !== "phone" && screen !== "signin" && !isPresentationApp && (
            <button
              onClick={() => {
                setWidgetSetupRequested(false);
                setScreen("phone");
              }}
              className="absolute bottom-[86px] left-1/2 z-40 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full border border-primary/45 bg-background/90 px-3 text-[10px] font-extrabold text-primary shadow-soft backdrop-blur-xl"
              aria-label="Back to iPhone Home Screen"
            >
              <Home className="size-3.5" /> Home Screen
            </button>
          )}
          {tab && <BottomNav tab={tab} go={(t) => setScreen(t)} />}
          {notifOpen && (
            <NotificationCenter
              reviewed={notifReviewed}
              plan={plan}
              onClose={() => setNotifOpen(false)}
              onReview={openRenewal}
            />
          )}
          {renewalOpen && (
            <RenewalSheet
              onClose={() => setRenewalOpen(false)}
              onContinue={(nextPlan) => {
                setRenewalOpen(false);
                setPendingPlan(nextPlan);
              }}
              onKeep={() => {
                setRenewalOpen(false);
                setSubId("chatgpt");
                setSheet("keep");
              }}
              onLower={() => {
                setRenewalOpen(false);
                setSubId("chatgpt");
                setSheet("downgrade");
              }}
              onCancel={() => {
                setRenewalOpen(false);
                setSubId("chatgpt");
                setSheet("cancel");
              }}
            />
          )}
          {pendingPlan && (
            <RenewalConfirmSheet
              plan={pendingPlan}
              onBack={() => {
                setPendingPlan(null);
                setRenewalOpen(true);
              }}
              onConfirm={confirmRenewal}
            />
          )}
          {sheet && (
            <ApprovalSheet
              sub={sub}
              action={sheet}
              onBack={() => setSheet(null)}
              onConfirm={confirm}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- building blocks ---------- */

function Header({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-2 px-4 backdrop-blur-md">
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Back"
          className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted"
        >
          <ArrowLeft className="size-5" />
        </button>
      )}
      <h1 className="flex-1 truncate text-base font-semibold">{title}</h1>
      {right}
    </header>
  );
}

function Card({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "block w-full rounded-[22px] border border-foreground/10 bg-card p-4 text-left shadow-card",
        onClick && "transition-colors hover:bg-muted/50",
        className,
      )}
    >
      {children}
    </Comp>
  );
}

function Mark({ sub, size = 40 }: { sub: Sub; size?: number }) {
  return <BrandLogo id={sub.id} name={sub.name} size={size} />;
}

function TagPill({ tag }: { tag: Sub["tag"] }) {
  const tone =
    tag === "Low usage"
      ? "border-2 border-foreground bg-card text-foreground"
      : tag === "Good value"
        ? "bg-success-soft text-success"
        : "border border-foreground bg-card text-foreground";
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", tone)}>{tag}</span>
  );
}

function PrimaryButton({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-primary-foreground shadow-glow transition-opacity hover:opacity-90",
        className,
      )}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-primary bg-card font-bold text-foreground hover:bg-primary-soft"
    >
      {children}
    </button>
  );
}

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between">
      <h2 className="text-sm font-semibold text-muted-foreground">{children}</h2>
      {action}
    </div>
  );
}

function SubRow({
  sub,
  onClick,
  approvedAction,
}: {
  sub: Sub;
  onClick: () => void;
  approvedAction?: Action | undefined;
}) {
  return (
    <Card onClick={onClick} className="p-3.5">
      <div className="flex items-center gap-3">
        <Mark sub={sub} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-semibold">{sub.name}</p>
            <p className="shrink-0 font-semibold tabular-nums">
              {sub.status === "Free trial" ? "Free" : money(sub.priceCents)}
            </p>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">
              {sub.status} · {sub.renewalLabel}
            </span>
            <span className="shrink-0">
              {sub.status === "Free trial"
                ? `then ${money(sub.priceCents)}`
                : sub.billing === "annual"
                  ? "/mo equiv."
                  : "/mo"}
            </span>
          </div>
          <div className="mt-2">
            {approvedAction ? (
              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                {ACTION_LABEL[approvedAction]} approved
              </span>
            ) : (
              <TagPill tag={sub.tag} />
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ---------- screens ---------- */

function OverviewScreen({
  addedSubs,
  approved,
  bellCount,
  onBell,
  onAsk,
  onAdd,
  onViewAll,
  openSub,
}: {
  addedSubs: AddedSubscription[];
  approved: Record<string, Action>;
  bellCount: number;
  onBell: () => void;
  onAsk: (question: string) => void;
  onAdd: (item: AddedSubscription) => void;
  onViewAll: () => void;
  openSub: (id: string) => void;
}) {
  const { account } = useAccount();
  const [dateLabel, setDateLabel] = useState("");
  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
    );
  }, []);
  const [addOpen, setAddOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const total = monthlyTotal(SUBS) + addedSubs.reduce((sum, item) => sum + item.priceCents, 0);
  const upcoming = [...SUBS]
    .filter((item) => item.status === "Active")
    .sort((a, b) => a.renewsInDays - b.renewsInDays)
    .slice(0, 3);
  const nextCharge = upcoming[0]!;
  const potential = savingsTotal(SUBS, approved);

  return (
    <>
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        <Logo size="sm" />
        <BellButton count={bellCount} onClick={onBell} />
      </header>
      <div className="px-4 pb-4">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="break-words text-2xl font-extrabold">
              Hi, {account?.profile.username ?? "there"}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{dateLabel}</p>
          </div>
          <button
            onClick={() => setAddOpen(true)}
            className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary bg-card text-primary shadow-soft"
            aria-label="Add a subscription"
          >
            <Plus className="size-5" />
          </button>
        </div>

        <Card className="relative overflow-hidden border-primary bg-primary p-4 text-primary-foreground shadow-glow">
          <div
            aria-hidden
            className="absolute -right-12 -top-16 size-36 rounded-full bg-background/10 blur-3xl"
          />
          <div className="relative flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em]">
              <Sparkles className="size-4" /> AI daily briefing
            </p>
            <span className="rounded-full bg-background/15 px-2.5 py-1 text-[10px] font-extrabold">
              Priority
            </span>
          </div>
          <h2 className="relative mt-4 max-w-[280px] text-[28px] font-extrabold leading-[1.02] tracking-tight">
            Canva Pro renews tomorrow
          </h2>
          <p className="relative mt-2 text-sm font-bold">$14.99 will be charged on October 22</p>
          <div className="relative mt-4 flex items-center gap-2">
            <button
              onClick={() => openSub(nextCharge.id)}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-background px-4 text-sm font-extrabold text-foreground shadow-soft"
            >
              Review renewal <ChevronRight className="size-4" />
            </button>
            <button
              onClick={() => onAsk("What else should I review?")}
              className="min-h-11 rounded-2xl border border-background/25 px-3 text-xs font-extrabold"
            >
              2 more insights
            </button>
          </div>
        </Card>

        <section className="mt-3 rounded-[24px] border border-primary/65 bg-[#080a08] p-3.5 text-white shadow-[0_0_30px_-15px_rgba(24,227,110,0.55)]">
          <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
                Ask ValuLoop AI
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold">What do you want to know?</h2>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!question.trim()) return;
              onAsk(question);
              setQuestion("");
            }}
            className="flex items-center gap-2 rounded-[18px] border-2 border-primary bg-[#151715] p-2 pl-3 text-white shadow-glow"
          >
            <Sparkles className="size-4 shrink-0 text-primary" />
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              aria-label="Ask ValuLoop from your briefing"
              placeholder="Ask about spending or subscriptions…"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-bold text-white outline-none placeholder:text-white/45"
            />
            <button
              type="submit"
              disabled={!question.trim()}
              aria-label="Ask ValuLoop"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-35"
            >
              <ArrowUp className="size-4" />
            </button>
          </form>
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {["What should I review?", "What renews next?"].map((prompt) => (
              <button
                key={prompt}
                onClick={() => onAsk(prompt)}
                className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-extrabold text-white hover:border-primary hover:text-primary"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>

        <Card className="mt-3 border-foreground/15 p-3.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
                Monthly total
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{money(total)}</p>
            </div>
            <div className="h-9 w-px bg-foreground/10" />
            <div className="flex-1 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Savings found
              </p>
              <p className="mt-1 text-base font-extrabold text-primary">{money(potential)}/yr</p>
            </div>
          </div>
        </Card>

        <SectionTitle
          action={
            <button onClick={onViewAll} className="text-xs font-bold text-primary">
              View all
            </button>
          }
        >
          Upcoming charges
        </SectionTitle>
        <div className="overflow-hidden rounded-[22px] border border-foreground/10 bg-card shadow-card">
          {upcoming.map((item, index) => (
            <button
              key={item.id}
              onClick={() => openSub(item.id)}
              className={cn(
                "flex w-full items-center gap-3 px-3.5 py-3 text-left",
                index > 0 && "border-t border-foreground/10",
              )}
            >
              <Mark sub={item} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{item.name}</span>
                <span className="block text-xs text-muted-foreground">{item.renewalLabel}</span>
              </span>
              <span className="text-sm font-extrabold tabular-nums">{money(item.priceCents)}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
          {addedSubs.slice(-1).map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 border-t border-foreground/10 px-3.5 py-3"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-xs font-extrabold text-primary">
                {item.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{item.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.nextCharge} · {item.source}
                </span>
              </span>
              <span className="text-sm font-extrabold tabular-nums">{money(item.priceCents)}</span>
            </div>
          ))}
        </div>
      </div>
      {addOpen && <AddSubscriptionSheet onClose={() => setAddOpen(false)} onAdd={onAdd} />}
    </>
  );
}

function AddSubscriptionSheet({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (item: AddedSubscription) => void;
}) {
  const [method, setMethod] = useState<"choose" | "manual" | "receipt" | "email">("choose");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const add = (item: Omit<AddedSubscription, "id">) => {
    onAdd({ ...item, id: `added-${Date.now()}` });
    onClose();
  };
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-background/75 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add a subscription"
        className="relative max-h-[88%] overflow-y-auto rounded-t-3xl border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">
              You control the data
            </p>
            <h2 className="mt-1 text-xl font-extrabold">Add a subscription</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {method === "choose" && (
          <div className="mt-5 space-y-2.5">
            <button
              onClick={() => setMethod("manual")}
              className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-primary/45 bg-background px-4 text-left"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Plus className="size-5" />
              </span>
              <span className="flex-1">
                <b className="block text-sm">Add manually</b>
                <span className="text-xs text-muted-foreground">No account access required</span>
              </span>
              <ChevronRight className="size-4 text-primary" />
            </button>
            <button
              onClick={() => setMethod("receipt")}
              className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-foreground/15 bg-background px-4 text-left"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                <FileText className="size-5" />
              </span>
              <span className="flex-1">
                <b className="block text-sm">Import one receipt</b>
                <span className="text-xs text-muted-foreground">Review details before saving</span>
              </span>
              <ChevronRight className="size-4 text-primary" />
            </button>
            <button
              onClick={() => setMethod("email")}
              className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-foreground/15 bg-background px-4 text-left"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-muted text-foreground">
                <Inbox className="size-5" />
              </span>
              <span className="flex-1">
                <b className="block text-sm">Connect receipt email</b>
                <span className="text-xs text-muted-foreground">
                  Optional · receipt messages only
                </span>
              </span>
              <ChevronRight className="size-4 text-primary" />
            </button>
          </div>
        )}

        {method === "manual" && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs font-bold">
              Subscription name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fitness Plus"
                className="mt-1.5 h-12 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm font-medium outline-none focus:border-primary"
              />
            </label>
            <label className="block text-xs font-bold">
              Monthly price
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="$0.00"
                className="mt-1.5 h-12 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm font-medium outline-none focus:border-primary"
              />
            </label>
            <label className="block text-xs font-bold">
              Next charge date
              <input
                value={date}
                onChange={(e) => setDate(e.target.value)}
                type="date"
                className="mt-1.5 h-12 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm font-medium outline-none focus:border-primary"
              />
            </label>
            <button
              disabled={!name.trim() || !price || !date}
              onClick={() =>
                add({
                  name: name.trim(),
                  priceCents: Math.round(Number(price.replace(/[^0-9.]/g, "")) * 100),
                  nextCharge: date,
                  source: "Manual entry",
                })
              }
              className="h-12 w-full rounded-2xl bg-primary font-extrabold text-primary-foreground disabled:opacity-35"
            >
              Save subscription
            </button>
            <button
              onClick={() => setMethod("choose")}
              className="h-10 w-full text-sm font-bold text-muted-foreground"
            >
              Back
            </button>
          </div>
        )}

        {method === "receipt" && (
          <div className="mt-5">
            <p className="text-sm text-muted-foreground">
              Receipt found. Confirm every field before it appears in your overview.
            </p>
            <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border border-foreground/15 bg-background text-sm">
              <SheetRow label="Service" value="Apple TV+" />
              <SheetRow label="Monthly price" value="$9.99" />
              <SheetRow label="Next charge" value="October 25" />
              <SheetRow label="Source" value="Apple receipt" />
            </div>
            <button
              onClick={() =>
                add({
                  name: "Apple TV+",
                  priceCents: 999,
                  nextCharge: "October 25",
                  source: "Confirmed receipt",
                })
              }
              className="mt-4 h-12 w-full rounded-2xl bg-primary font-extrabold text-primary-foreground"
            >
              Confirm and add
            </button>
            <button
              onClick={() => setMethod("choose")}
              className="mt-1 h-10 w-full text-sm font-bold text-muted-foreground"
            >
              Choose another method
            </button>
          </div>
        )}

        {method === "email" && (
          <div className="mt-5">
            <div className="rounded-2xl border border-primary/35 bg-background p-4">
              <p className="font-extrabold">Optional email connection</p>
              <p className="mt-2 text-sm text-muted-foreground">
                ValuLoop requests read-only access only to receipt messages. You can disconnect
                email access at any time.
              </p>
              <p className="mt-3 flex gap-2 text-xs">
                <ShieldCheck className="size-4 shrink-0 text-primary" />
                Disconnect controls would remain available in Profile.
              </p>
            </div>
            <button
              onClick={() => setMethod("manual")}
              className="mt-4 h-12 w-full rounded-2xl bg-primary font-extrabold text-primary-foreground"
            >
              Continue without email
            </button>
            <button
              onClick={() => setMethod("choose")}
              className="mt-1 h-10 w-full text-sm font-bold text-muted-foreground"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardHub({
  approved,
  balances,
  savedCents,
  guest,
  go,
}: {
  approved: Record<string, Action>;
  balances: Balances;
  savedCents: number;
  guest: boolean;
  go: (s: Screen) => void;
}) {
  const live = useLiveSubscriptions();
  const summary = dashboardPresentation(live.data);
  const total = dashboardTotals(summary.totals);
  const upcoming = summary.renewing.length;
  const recommendations = summary.recommendations;
  const potential = dashboardTotals(summary.potential);
  if (live.loading || !live.data || live.data.subscriptions.length === 0)
    return (
      <>
        <Header title="Dashboard" />
        <DashboardState loading={live.loading} error={live.error} empty />
      </>
    );
  return (
    <>
      <Header
        title="Dashboard"
        right={
          <button
            onClick={() => void live.sync(true)}
            disabled={live.busy}
            aria-label="Refresh dashboard"
            className="grid size-9 place-items-center rounded-full border border-primary/40 text-primary disabled:opacity-40"
          >
            <RefreshCw className={cn("size-4", live.busy && "animate-spin")} />
          </button>
        }
      />
      <div className="px-4 pt-1">
        <p className="mb-4 text-sm text-muted-foreground">Choose what you want to review.</p>
        <div className="space-y-3">
          <Card
            onClick={() => go("dashboard-subs")}
            className="relative overflow-hidden border-primary/35 p-4"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <WalletCards className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold">Subscriptions</h2>
                  <ChevronRight className="size-4 text-primary" />
                </div>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">
                  {total}
                  {summary.unknown ? " + Unknown" : ""}
                  <span className="text-xs font-semibold text-muted-foreground"> / month</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {summary.active.length} upcoming · {upcoming} renewing in the next 7 days
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex -space-x-2">
                {[...summary.active]
                  .sort((a, b) =>
                    (a.next_renewal_date ?? "9999").localeCompare(b.next_renewal_date ?? "9999"),
                  )
                  .slice(0, 4)
                  .map((s) => (
                    <span key={s.id} className="rounded-[10px] ring-2 ring-card">
                      <DashboardReceiptMark name={s.merchant} size={30} />
                    </span>
                  ))}
              </div>
              <span className="text-xs font-bold text-primary">View subscriptions</span>
            </div>
          </Card>

          <Card
            onClick={() => go("money")}
            className="relative overflow-hidden border-foreground/15 p-4"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary/40 bg-primary-soft text-primary">
                <PiggyBank className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold">Money</h2>
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-full border border-primary/35 bg-primary-soft px-2 py-0.5 text-[9px] font-extrabold text-primary">
                      Personal snapshot
                    </span>
                    <ChevronRight className="size-4 text-primary" />
                  </span>
                </div>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">
                  {assetMoney((guest ? GUEST_ASSET_TOTALS : ASSET_TOTALS).usdNetCents)}
                </p>
                <p className="text-xs text-muted-foreground">
                  USD net assets · plus{" "}
                  {assetMoney((guest ? GUEST_ASSET_TOTALS : ASSET_TOTALS).hkdCashCents, "HKD")}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 divide-x divide-primary-foreground/20 rounded-xl bg-primary px-3 py-2 text-primary-foreground">
              <div className="pr-2">
                <p className="text-[9px] font-semibold opacity-75">Subscriptions this month</p>
                <p className="text-sm font-extrabold tabular-nums">
                  {dashboardTotals(summary.totals)}
                </p>
              </div>
              <div className="pl-2 text-right">
                <p className="text-[9px] font-semibold opacity-75">Saved with ValuLoop</p>
                <p className="text-sm font-extrabold tabular-nums">
                  {dashboardTotals(summary.saved)}
                </p>
              </div>
            </div>
          </Card>

          <Card
            onClick={() => go("insights")}
            className="relative overflow-hidden border-primary/45 p-4 shadow-glow"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <Sparkles className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold">AI Insights</h2>
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-full border border-primary/35 bg-primary-soft px-2 py-0.5 text-[9px] font-extrabold text-primary">
                      AI reviewed
                    </span>
                    <ChevronRight className="size-4 text-primary" />
                  </span>
                </div>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">
                  {recommendations} recommendations
                </p>
                <p className="text-xs text-muted-foreground">
                  {summary.overlaps} overlap {summary.overlaps === 1 ? "alert" : "alerts"} ·{" "}
                  {upcoming} renewals in 7 days
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-primary px-3 py-2 text-primary-foreground">
              <span className="text-xs font-semibold">Potential annual savings</span>
              <span className="text-sm font-extrabold tabular-nums">Up to {potential}</span>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function MoneyScreen({
  balances,
  savedCents,
  guest,
  onBack,
  onSaved,
  onManage,
}: {
  balances: Balances;
  savedCents: number;
  guest: boolean;
  onBack: () => void;
  onSaved: () => void;
  onManage: () => void;
}) {
  const live = useLiveSubscriptions();
  const summary = dashboardPresentation(live.data);
  return (
    <>
      <Header title="Money" onBack={onBack} />
      {live.loading || !live.data || live.data.subscriptions.length === 0 ? (
        <DashboardState loading={live.loading} error={live.error} empty />
      ) : (
        <div className="px-4 pt-1">
          <DashboardMoneyPanels summary={summary} guest={guest} />
        </div>
      )}
    </>
  );
}

function InsightsScreen({
  approved,
  openSub,
  plan,
  onBack,
}: {
  approved: Record<string, Action>;
  openSub: (id: string) => void;
  plan: RenewalPlan | null;
  onBack: () => void;
}) {
  const live = useLiveSubscriptions();
  const summary = dashboardPresentation(live.data);
  const potential = dashboardTotals(summary.potential);
  const recommendations = summary.recommendations;
  const insights = summary.insights.filter((i) => !i.overlap);
  if (live.loading || !live.data || live.data.subscriptions.length === 0)
    return (
      <>
        <Header title="AI Insights" onBack={onBack} />
        <DashboardState loading={live.loading} error={live.error} empty />
      </>
    );
  return (
    <>
      <Header title="AI Insights" onBack={onBack} />
      <div className="px-4 pt-2">
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-primary/25 bg-primary-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <span>
            <b className="text-foreground">AI-assisted analysis.</b> Generated from saved
            subscription records and verified account activity.
          </span>
        </div>
        <div className="rounded-[24px] bg-primary p-5 text-primary-foreground shadow-glow">
          <p className="text-xs font-bold opacity-70">Potential annual savings</p>
          <p className="text-3xl font-extrabold tracking-tight tabular-nums">Up to {potential}</p>
          <p className="mt-1 text-xs font-semibold opacity-70">
            {recommendations} actionable recommendations
          </p>
        </div>

        <SectionTitle
          action={
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" />
              Evidence based
            </span>
          }
        >
          Overlap reviews
        </SectionTitle>
        <DashboardOverlap insights={summary.insights.filter((i) => i.overlap)} openSub={openSub} />

        <SectionTitle>Other insights</SectionTitle>
        <div className="space-y-2.5">
          {insights.map((item) => (
            <Card key={item.id} onClick={() => openSub(item.subscription.id)} className="p-3.5">
              <div className="flex items-center gap-3">
                <DashboardReceiptMark name={item.subscription.merchant} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.text}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-primary">
                    {dashboardMoney(item.impact, item.currency ?? "USD")}/yr ·{" "}
                    {item.subscription.must_keep ? "Must keep" : "potential, not guaranteed"}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </div>
            </Card>
          ))}
          {!summary.insights.length && (
            <p className="text-sm text-muted-foreground">
              No new insights from your saved receipts.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

const FILTERS = ["All", "Renewing Soon", "Price Increase", "Low Usage"] as const;

function SubsScreen({
  addedSubs,
  filter,
  setFilter,
  openSub,
  approved,
  onBack,
}: {
  addedSubs: AddedSubscription[];
  filter: string;
  setFilter: (f: string) => void;
  openSub: (id: string) => void;
  approved: Record<string, Action>;
  onBack: () => void;
}) {
  const list = SUBS.filter((s) =>
    filter === "Renewing Soon"
      ? s.renewsInDays <= 7
      : filter === "Price Increase"
        ? s.previousPriceCents !== null
        : filter === "Low Usage"
          ? s.valueScore < 40
          : true,
  );
  return (
    <>
      <Header
        title="Subscriptions"
        onBack={onBack}
        right={
          <span className="text-sm font-semibold tabular-nums text-muted-foreground">
            {money(monthlyTotal(SUBS) + addedSubs.reduce((sum, item) => sum + item.priceCents, 0))}
            /mo
          </span>
        }
      />
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-3">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium",
              filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "border-primary/40 bg-card text-foreground",
            )}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-2.5 px-4 pt-3">
        {list.map((s) => (
          <SubRow
            key={s.id}
            sub={s}
            onClick={() => openSub(s.id)}
            approvedAction={approved[s.id]}
          />
        ))}
        {filter === "All" &&
          addedSubs.map((item) => (
            <Card key={item.id} className="p-3.5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-xs font-extrabold text-primary">
                  {item.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="shrink-0 font-semibold tabular-nums">{money(item.priceCents)}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Next charge {item.nextCharge} · {item.source}
                  </p>
                  <span className="mt-2 inline-block rounded-full border border-primary/40 px-2 py-0.5 text-[11px] font-semibold">
                    User confirmed
                  </span>
                </div>
              </div>
            </Card>
          ))}
      </div>
    </>
  );
}

function DetailScreen({
  sub,
  approved,
  plan,
  onBack,
  onAction,
  preference,
  onPreference,
}: {
  sub: Sub;
  approved?: Action | undefined;
  plan: RenewalPlan | null;
  onBack: () => void;
  onAction: (a: Action) => void;
  preference: SubscriptionPreference;
  onPreference: (value: SubscriptionPreference) => void;
}) {
  const isStream = sub.id === "chatgpt";
  const rec = sub.rec;
  const recommendationTitle = preference.mustKeep
    ? "Keep current plan"
    : (rec?.title ?? "Keep — no change suggested");
  const recommendationReason = preference.mustKeep
    ? `You marked ${sub.name} as essential${preference.purpose ? ` for ${preference.purpose.toLowerCase()}` : ""}. ValuLoop will not recommend cancelling or downgrading it unless you change this preference.`
    : (rec?.reason ?? "Current cost and usage signals do not indicate that a change is needed.");
  const recommendationOutcome = preference.mustKeep || !rec ? "Keep" : "Review a change";
  const scoreTone =
    sub.valueScore < 40
      ? "text-destructive"
      : sub.valueScore < 70
        ? "text-warning-foreground"
        : "text-success";
  return (
    <>
      <Header title={isStream ? "Renewal Decision Brief" : sub.name} onBack={onBack} />
      <div className="px-4 pt-4">
        <div className="flex items-center gap-3">
          <Mark sub={sub} size={54} />
          <div className="flex-1">
            <p className="text-lg font-bold">{sub.name}</p>
            <p className="text-xs text-muted-foreground">
              {sub.category} · {sub.status}
            </p>
          </div>
          <TagPill tag={sub.tag} />
        </div>

        <SectionTitle>Known facts</SectionTitle>
        <Card className="grid grid-cols-2 gap-y-3 p-4 text-sm">
          <Fact label="Renews" value={sub.renewalLabel} />
          <Fact
            label="Current price"
            value={`${money(sub.priceCents)}/mo${sub.billing === "annual" ? " equiv." : ""}`}
          />
          <Fact
            label="Previous price"
            value={sub.previousPriceCents ? money(sub.previousPriceCents) : "Unknown"}
          />
          <Fact label="Measured usage" value={sub.usage} />
          {isStream && <Fact label="User-rated importance" value="Not yet provided" />}
          {isStream && <Fact label="Usage trend" value="Decreasing" />}
          {sub.billing === "annual" && sub.annualCents && (
            <div className="col-span-2 text-xs text-muted-foreground">
              Billed annually at {money(sub.annualCents)} — shown as a monthly equivalent.
            </div>
          )}
        </Card>
        <div className="mt-3">
          <BillingSourceBlock sub={sub} />
        </div>

        <SectionTitle>Your context</SectionTitle>
        <Card className="p-3.5">
          <button
            role="switch"
            aria-checked={preference.mustKeep}
            onClick={() => onPreference({ ...preference, mustKeep: !preference.mustKeep })}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <span>
              <span className="block text-sm font-extrabold">Must keep</span>
              <span className="block text-xs text-muted-foreground">
                Protect this subscription from change recommendations.
              </span>
            </span>
            <span
              className={cn(
                "relative h-7 w-12 shrink-0 rounded-full transition-colors",
                preference.mustKeep ? "bg-primary" : "bg-muted",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 size-5 rounded-full bg-card shadow-soft transition-all",
                  preference.mustKeep ? "left-6" : "left-1",
                )}
              />
            </span>
          </button>
          <p className="mt-4 text-xs font-bold">What is it important for?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["Work", "Family sharing", "Storage", "Occasional essential use"].map((purpose) => (
              <button
                key={purpose}
                onClick={() =>
                  onPreference({
                    ...preference,
                    purpose: preference.purpose === purpose ? null : purpose,
                  })
                }
                aria-pressed={preference.purpose === purpose}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-xs font-bold",
                  preference.purpose === purpose
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-foreground/15 bg-background",
                )}
              >
                {purpose}
              </button>
            ))}
          </div>
        </Card>

        <SectionTitle>Estimates</SectionTitle>
        <Card className="flex items-center gap-4">
          <div className="relative grid size-16 shrink-0 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="var(--muted)"
                strokeWidth="3.5"
              />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={`${sub.valueScore * 0.974} 100`}
                className={scoreTone}
              />
            </svg>
            <span className={cn("text-lg font-bold", scoreTone)}>{sub.valueScore}</span>
          </div>
          <div>
            <p className="text-sm font-semibold">Value Score {sub.valueScore}/100</p>
            <p className="text-xs text-muted-foreground">
              Based on cost, usage, and overlap with your other services.
            </p>
          </div>
        </Card>

        {rec ? (
          <>
            <SectionTitle
              action={
                <span className="text-xs font-medium text-muted-foreground">Updated Oct 21</span>
              }
            >
              <span className="inline-flex items-center gap-1 text-ai">
                <Sparkles className="size-3.5" />
                AI recommendation
              </span>
            </SectionTitle>
            <Card className="border-ai/30 bg-ai-soft/60">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ai">
                  Review outcome
                </p>
                <span className="rounded-full border border-primary/50 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                  {recommendationOutcome}
                </span>
              </div>
              <p className="mt-1 text-lg font-bold">{recommendationTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{recommendationReason}</p>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-card p-3">
                <span className="text-sm">Estimated future impact</span>
                <span className="font-bold text-success">
                  {preference.mustKeep
                    ? "$0.00 — protected"
                    : `${rec.upTo ? "Up to " : ""}${money(rec.savingsCents)}/yr`}
                </span>
              </div>
              {
                <div className="mt-3">
                  <p className="text-xs font-semibold">What you may lose</p>
                  <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                    {sub.losses.map((l) => (
                      <li key={l} className="flex gap-1.5">
                        <Info className="mt-0.5 size-3 shrink-0" />
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              }
              <details className="mt-3 rounded-xl border border-foreground/10 bg-card p-3 text-xs">
                <summary className="cursor-pointer font-extrabold text-primary">
                  Why this suggestion?
                </summary>
                <div className="mt-2 space-y-1.5 text-muted-foreground">
                  <p>
                    <b className="text-foreground">Sources:</b> transaction history, receipt
                    records, plan details and measured usage.
                  </p>
                  <p>
                    <b className="text-foreground">Missing information:</b>{" "}
                    {preference.purpose
                      ? "No major gap after your context update."
                      : "Your personal use case and importance were not provided."}
                  </p>
                  <p>
                    <b className="text-foreground">Savings status:</b> Estimate only. It becomes
                    realized savings only after a provider-confirmed change.
                  </p>
                </div>
              </details>
            </Card>
          </>
        ) : (
          <Card className="mt-6 flex items-center gap-3 bg-success-soft/60">
            <ShieldCheck className="size-5 shrink-0 text-success" />
            <div>
              <p className="text-sm font-semibold">{sub.insight.title}</p>
              <p className="text-xs text-muted-foreground">
                {sub.insight.text} · {sub.insight.impact}
              </p>
            </div>
          </Card>
        )}

        {
          <>
            <SectionTitle>Evidence used</SectionTitle>
            <Card className="divide-y p-0">
              {sub.evidence.map((e) => (
                <div key={e.source} className="px-4 py-2.5">
                  <p className="text-xs font-semibold">{e.source}</p>
                  <p className="text-xs text-muted-foreground">{e.detail}</p>
                </div>
              ))}
            </Card>
          </>
        }

        <SectionTitle>Your decision</SectionTitle>
        {plan && !approved ? (
          <Card className="flex items-center gap-3 border-primary/50">
            <Check className="size-5 text-primary" />
            <p className="text-sm font-semibold">{planLabel(plan)}</p>
          </Card>
        ) : approved ? (
          <Card className="flex items-center gap-3 bg-success-soft/60">
            <Check className="size-5 text-success" />
            <p className="text-sm font-medium">{ACTION_LABEL[approved]} approved by you</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {(["keep", "downgrade", "pause", "cancel"] as Action[]).map((a) => {
              const recommended = preference.mustKeep ? a === "keep" : rec?.action === a;
              return (
                <button
                  key={a}
                  onClick={() => onAction(a)}
                  className={cn(
                    "relative h-12 rounded-xl border font-semibold transition-colors",
                    recommended
                      ? "border-primary bg-primary text-primary-foreground"
                      : a === "cancel"
                        ? "bg-card text-destructive hover:bg-destructive-soft"
                        : "bg-card hover:bg-muted",
                  )}
                >
                  {ACTION_LABEL[a]}
                  {recommended && (
                    <span className="absolute -top-2 right-2 rounded-full bg-success px-1.5 text-[10px] text-primary-foreground">
                      Recommended
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-center text-xs text-muted-foreground">
          AI suggests. You decide. Nothing happens without your approval.
        </p>
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-muted p-3 text-[11px] text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {DISCLOSURE}
        </p>
      </div>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function ApprovalSheet({
  sub,
  action,
  onBack,
  onConfirm,
}: {
  sub: Sub;
  action: Action;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const matches = sub.rec?.action === action;
  const savings = matches
    ? sub.rec!.savingsCents
    : action === "cancel"
      ? sub.priceCents * 12
      : action === "pause"
        ? sub.priceCents * 3
        : 0;
  const isStreamPause = false;
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button aria-label="Close" onClick={onBack} className="absolute inset-0 bg-foreground/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Approve action"
        className="relative max-h-[85%] overflow-y-auto rounded-t-3xl bg-card p-5 pb-7 animate-in slide-in-from-bottom duration-300"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Your approval needed
            </p>
            <h2 className="mt-1 text-xl font-bold">
              {ACTION_LABEL[action]} {sub.name}?
            </h2>
          </div>
          <button
            onClick={onBack}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-full hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-4 divide-y rounded-2xl border text-sm">
          <SheetRow
            label="Selected action"
            value={isStreamPause ? "Pause subscription" : ACTION_LABEL[action]}
          />
          <SheetRow
            label="Estimated savings"
            value={savings ? `${matches && sub.rec?.upTo ? "Up to " : ""}${money(savings)}` : "—"}
            tone="success"
          />
          {action === "pause" && <SheetRow label="Length of pause" value="3 months (Oct – Dec)" />}
        </div>
        {(action === "pause" || action === "cancel" || action === "downgrade") && (
          <div className="mt-4">
            <p className="text-sm font-semibold">Benefits you may lose</p>
            <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
              {sub.losses.map((l) => (
                <li key={l} className="flex gap-2">
                  <Pause className="mt-1 size-3 shrink-0" />
                  {l}
                </li>
              ))}
            </ul>
          </div>
        )}
        {sub.rec && (
          <div className="mt-4 rounded-2xl bg-ai-soft/70 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-ai">
              <Sparkles className="size-3.5" />
              Why the AI suggested {ACTION_LABEL[sub.rec.action].toLowerCase()}
            </p>
            <p className="mt-1 text-muted-foreground">{sub.rec.reason}</p>
          </div>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          AI recommends actions, but consequential decisions always require your approval.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <SecondaryButton onClick={onBack}>Go Back</SecondaryButton>
          <button
            onClick={onConfirm}
            className={cn(
              "h-12 rounded-2xl font-bold",
              action === "cancel"
                ? "bg-destructive text-destructive-foreground"
                : "bg-primary text-primary-foreground",
            )}
          >
            Confirm {ACTION_LABEL[action]}
          </button>
        </div>
      </div>
    </div>
  );
}

function SheetRow({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-semibold", tone === "success" && "text-success")}>{value}</span>
    </div>
  );
}

function ResultScreen({
  last,
  approved,
  onOthers,
  onReset,
}: {
  last: { subId: string; action: Action };
  approved: Record<string, Action>;
  onOthers: () => void;
  onReset: () => void;
}) {
  const sub = SUBS.find((s) => s.id === last.subId)!;
  const matches = sub.rec?.action === last.action;
  const saved = matches
    ? sub.rec!.savingsCents
    : last.action === "cancel"
      ? sub.priceCents * 12
      : last.action === "pause"
        ? sub.priceCents * 3
        : 0;
  return (
    <div className="px-5 pt-14 text-center">
      <Confetti />
      <div className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow animate-pop">
        <Check className="size-10" strokeWidth={2.5} />
      </div>
      <h1 className="mt-5 text-2xl font-bold">{ACTION_LABEL[last.action]} approved</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {sub.name}
        {last.action === "pause" ? " · 3 months" : ""}
      </p>
      <Card className="mt-6 divide-y p-0 text-left text-sm">
        <SheetRow label="Estimated savings" value={money(saved)} tone="success" />
        <SheetRow
          label="Remaining potential savings"
          value={`${money(savingsTotal(SUBS, approved))}/yr`}
        />
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-muted-foreground">Status</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
            <Check className="size-3" />
            User approved
          </span>
        </div>
      </Card>
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-muted p-3 text-left text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Your preference was saved. ValuLoop will not change a subscription without your approval.
      </p>
      <div className="mt-6 space-y-2.5">
        <PrimaryButton onClick={onOthers}>View Other Recommendations</PrimaryButton>
        <SecondaryButton onClick={onReset}>Start Over</SecondaryButton>
      </div>
    </div>
  );
}

function PhoneSettingSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={onChange}
      className={cn(
        "relative h-7 w-12 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-muted",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-6 rounded-full bg-card shadow-soft transition-all",
          checked ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  );
}

function ProfileScreen({
  guest,
  theme,
  renewal,
  phonePreferences,
  onPhonePreferences,
  onTheme,
  onSignOut,
  onSignIn,
  onResetDemo,
  onManage,
  onPreviewNotification,
  onSetUpWidget,
}: {
  guest: boolean;
  theme: DisplayTheme;
  renewal: PhoneRenewal | null;
  phonePreferences: PhonePreferences;
  onPhonePreferences: Dispatch<SetStateAction<PhonePreferences>>;
  onTheme: () => void;
  onSignOut: () => void;
  onSignIn: () => void;
  onResetDemo: () => void;
  onManage: () => void;
  onPreviewNotification: () => void;
  onSetUpWidget: () => void;
}) {
  const { account } = useAccount();
  const rows: [keyof PhonePreferences["notificationOptions"], string][] = [
    ["renewals", "Renewal and trial reminders"],
    ["changes", "Price or benefit change alerts"],
    ["monthly", "Optional monthly check-in"],
    ["quiet", "Quiet mode during keep periods"],
  ];
  return (
    <>
      <Header title="Profile" />
      <div className="px-4 pt-4">
        <Card className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-primary-soft text-lg font-bold text-success ring-2 ring-accent">
            <User className="size-6" />
          </div>
          <div>
            <p className="break-words font-semibold">
              {guest ? "Guest workspace" : account?.profile.username}
            </p>
            <p className="break-all text-xs text-muted-foreground">
              {guest ? "Private sample data · no account connected" : account?.profile.email}
            </p>
          </div>
        </Card>
        <SectionTitle
          action={
            <button onClick={onManage} className="text-xs font-semibold text-primary">
              Manage
            </button>
          }
        >
          Connected accounts
        </SectionTitle>
        {guest ? (
          <Card className="space-y-3 text-sm">
            <p className="font-semibold">No personal accounts connected</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Guest mode uses an isolated sample workspace. Sign in only if you want to connect your
              own email and replace the sample records.
            </p>
            <button
              onClick={onSignIn}
              className="h-10 w-full rounded-xl bg-primary text-xs font-extrabold text-primary-foreground"
            >
              Sign in to connect accounts
            </button>
          </Card>
        ) : (
          <>
            <Card className="divide-y p-0 text-sm">
              {[["Bank of America", "Read-only"]].map(([n, st]) => (
                <div key={n} className="flex items-center justify-between px-4 py-3">
                  <span>{n}</span>
                  <span className="text-xs font-bold text-foreground">{st}</span>
                </div>
              ))}
            </Card>
            <GmailAccountSection />
          </>
        )}
        <SectionTitle>Display</SectionTitle>
        <Card className="p-1.5">
          <button
            onClick={onTheme}
            className="flex w-full items-center justify-between rounded-[18px] px-3 py-2.5 text-left"
          >
            <span className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary">
                {theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  {theme === "dark" ? "Night appearance" : "Day appearance"}
                </span>
                <span className="block text-xs text-muted-foreground">
                  Tap to switch to {theme === "dark" ? "day" : "night"} mode
                </span>
              </span>
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              {theme}
            </span>
          </button>
        </Card>
        <SectionTitle
          action={
            <PhoneSettingSwitch
              label="Allow ValuLoop notifications"
              checked={phonePreferences.notificationsEnabled}
              onChange={() =>
                onPhonePreferences((current) => ({
                  ...current,
                  notificationsEnabled: !current.notificationsEnabled,
                }))
              }
            />
          }
        >
          Notifications
        </SectionTitle>
        {!phonePreferences.notificationsEnabled ? (
          <Card className="flex items-start gap-3 text-sm">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <Bell className="size-5" />
            </span>
            <div>
              <p className="font-semibold">Renewal alerts are off</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Turn them on to preview an iOS-style alert generated from your saved subscription
                receipt data.
              </p>
            </div>
          </Card>
        ) : (
          <>
            <Card className="mb-2.5 p-3.5">
              <p className="text-xs font-bold">Default reminder before a charge</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([7, 3, 1] as const).map((days) => (
                  <button
                    key={days}
                    onClick={() =>
                      onPhonePreferences((current) => ({ ...current, reminderDays: days }))
                    }
                    aria-pressed={phonePreferences.reminderDays === days}
                    className={cn(
                      "h-10 rounded-xl border text-xs font-bold",
                      phonePreferences.reminderDays === days
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-primary/30 bg-background",
                    )}
                  >
                    {days} day{days === 1 ? "" : "s"}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Individual subscriptions can use a different schedule.
              </p>
            </Card>
            <Card className="divide-y p-0 text-sm">
              {rows.map(([key, label]) => (
                <div key={key} className="flex w-full items-center justify-between px-4 py-3">
                  <span>{label}</span>
                  <PhoneSettingSwitch
                    label={label}
                    checked={phonePreferences.notificationOptions[key]}
                    onChange={() =>
                      onPhonePreferences((current) => ({
                        ...current,
                        notificationOptions: {
                          ...current.notificationOptions,
                          [key]: !current.notificationOptions[key],
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </Card>
            <button
              onClick={onPreviewNotification}
              disabled={!renewal || !phonePreferences.notificationOptions.renewals}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-primary bg-card text-sm font-bold text-primary disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Bell className="size-4" /> Preview on Home Screen
            </button>
          </>
        )}
        <SectionTitle
          action={
            <PhoneSettingSwitch
              label="Make the ValuLoop Home Screen widget available"
              checked={phonePreferences.widgetAvailable}
              onChange={() =>
                onPhonePreferences((current) => ({
                  ...current,
                  widgetAvailable: !current.widgetAvailable,
                  widgetKind: current.widgetAvailable ? null : current.widgetKind,
                }))
              }
            />
          }
        >
          Home Screen Widget
        </SectionTitle>
        <Card className="flex items-start gap-3 text-sm">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <LayoutGrid className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {phonePreferences.widgetAvailable
                ? phonePreferences.widgetKind
                  ? "ValuLoop widget added"
                  : "ValuLoop widget is available"
                : "Home Screen widget is off"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {phonePreferences.widgetAvailable
                ? renewal
                  ? "Choose a small or medium ValuLoop widget. Every option reads your saved subscriptions and opens the matching app screen."
                  : "Sync a receipt with an upcoming renewal date before adding the widget. ValuLoop will only display verified amount and date information."
                : "Turn this on first. The widget will not appear automatically; iOS requires adding it from Home Screen edit mode."}
            </p>
            {phonePreferences.widgetAvailable && (
              <button
                onClick={onSetUpWidget}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground"
              >
                <LayoutGrid className="size-4" />
                {phonePreferences.widgetKind ? "View on Home Screen" : "Choose a Widget"}
              </button>
            )}
          </div>
        </Card>
        <SectionTitle>Privacy & data</SectionTitle>
        <Card className="space-y-2 text-sm">
          <p className="flex gap-2">
            <Lock className="mt-0.5 size-4 shrink-0 text-primary" />
            No bank passwords stored
          </p>
          <p className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            Every action needs your approval
          </p>
          <p className="flex gap-2">
            <Inbox className="mt-0.5 size-4 shrink-0 text-primary" />
            Receipt-only email sync · Full bodies never stored
          </p>
        </Card>
        <SectionTitle>About ValuLoop</SectionTitle>
        <Card className="flex gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          {DISCLOSURE}
        </Card>
        <Card className="mt-2.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Reset Home Screen experience</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Remove the Home Screen widget, turn off ValuLoop notifications, and return to the
              iPhone Home Screen. Saved subscription records are not deleted.
            </p>
          </div>
          <button
            onClick={onResetDemo}
            className="shrink-0 rounded-xl border border-primary px-3 py-2 text-xs font-bold text-primary"
          >
            Reset
          </button>
        </Card>
        <SectionTitle>Help</SectionTitle>
        <Card className="flex items-center gap-2 text-sm">
          <Info className="size-4 text-primary" />
          Help center & contact support
        </Card>
        <div className="mt-6">
          <SecondaryButton onClick={guest ? onSignIn : onSignOut}>
            <LogOut className="size-4" />
            {guest ? "Exit Guest Mode" : "Log out"}
          </SecondaryButton>
        </div>
      </div>
    </>
  );
}

function BottomNav({ tab, go }: { tab: Tab; go: (t: Tab) => void }) {
  const items: { id: Tab; label: string; icon: typeof Home }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "marketplace", label: "Marketplace", icon: Store },
    { id: "profile", label: "Profile", icon: User },
  ];
  return (
    <nav className="absolute inset-x-3 bottom-4 z-30 grid grid-cols-4 gap-1 rounded-[24px] border border-primary/40 bg-background/90 p-1.5 shadow-soft backdrop-blur">
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => go(id)}
          aria-current={tab === id ? "page" : undefined}
          className={cn(
            "flex h-12 flex-col items-center justify-center gap-0.5 rounded-[18px] text-[9px] font-bold transition-all",
            tab === id
              ? "bg-primary text-primary-foreground shadow-glow"
              : "text-foreground/55 hover:text-foreground",
          )}
        >
          <Icon className="size-[18px]" strokeWidth={tab === id ? 2.4 : 1.8} />
          {label}
        </button>
      ))}
    </nav>
  );
}

function Confetti() {
  const colors = ["bg-primary", "bg-foreground", "bg-primary"];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-6 h-40 overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "absolute top-0 size-2 rounded-sm animate-confetti",
            colors[i % colors.length],
          )}
          style={{ left: `${8 + ((i * 53) % 84)}%`, animationDelay: `${(i % 6) * 90}ms` }}
        />
      ))}
    </div>
  );
}
