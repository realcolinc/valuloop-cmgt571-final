import type { DashboardData, DashboardSubscription } from "./dashboard-data";

// Mock data for the classroom pitch prototype. All money in integer cents.
// Merchants are real-world names used as fictional examples; prices are NOT claimed to be current official prices.
export type Action = "keep" | "downgrade" | "pause" | "cancel";
export type Tag =
  | "Low usage"
  | "Review recommended"
  | "Possible overlap"
  | "Renewing soon"
  | "Annual renewal"
  | "Usage declining"
  | "Good value";

export const DISCLOSURE =
  "Subscription records are synced from connected accounts using read-only access. Recommendations use the records and permissions you approve. ValuLoop is not affiliated with the companies shown.";

const guestSubscription = (
  id: string,
  merchant: string,
  planName: string,
  amount: number,
  nextRenewalDate: string,
  extra: Partial<DashboardSubscription> = {},
): DashboardSubscription => ({
  id,
  user_id: "guest-workspace",
  merchant,
  plan_name: planName,
  amount,
  currency: "USD",
  billing_period: "monthly",
  period_days: null,
  status: "active",
  record_kind: "subscription",
  must_keep: false,
  context_purposes: [],
  user_decision: null,
  decision_at: null,
  recommendation_updated_at: null,
  account_email: "guest@sample.valuloop",
  billing_source: "direct",
  category: null,
  charge_date: "2026-11-01",
  confidence: 0.96,
  duplicate_confidence: null,
  group_key: merchant.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  last_seen_at: "2026-11-18T18:00:00.000Z",
  merged_into: null,
  next_renewal_date: nextRenewalDate,
  payment_method: "Visa ••4821",
  pinned_to_home: false,
  possible_duplicate: false,
  previous_amount: null,
  receipt_number: null,
  remaining_balance: null,
  renewal_estimated: false,
  reviewed: true,
  ...extra,
});

const GUEST_SUBSCRIPTIONS = [
  guestSubscription(
    "00000000-0000-4000-8000-000000000001",
    "ChatGPT",
    "Plus",
    2_000,
    "2026-11-23",
    {
      category: "AI tools",
      possible_duplicate: true,
      duplicate_confidence: 0.88,
    },
  ),
  guestSubscription(
    "00000000-0000-4000-8000-000000000002",
    "Apple Music",
    "Individual",
    1_099,
    "2026-11-26",
    { billing_source: "apple", category: "Music" },
  ),
  guestSubscription(
    "00000000-0000-4000-8000-000000000003",
    "iCloud+",
    "200 GB",
    299,
    "2026-11-28",
    { billing_source: "apple", category: "Apps" },
  ),
  guestSubscription("00000000-0000-4000-8000-000000000004", "Canva", "Pro", 1_499, "2026-12-01", {
    category: "Productivity",
  }),
  guestSubscription(
    "00000000-0000-4000-8000-000000000005",
    "YouTube",
    "Premium",
    1_399,
    "2026-12-02",
    {
      billing_source: "google_play",
      category: "Streaming & music",
      possible_duplicate: true,
      duplicate_confidence: 0.82,
    },
  ),
  guestSubscription("00000000-0000-4000-8000-000000000006", "Claude", "Pro", 2_000, "2026-12-05", {
    category: "AI tools",
  }),
  guestSubscription(
    "00000000-0000-4000-8000-000000000007",
    "Spotify",
    "Premium",
    699,
    "2026-12-08",
    { category: "Streaming & music" },
  ),
];

export const GUEST_LIVE_DATA = {
  subscriptions: GUEST_SUBSCRIPTIONS,
  evidence: GUEST_SUBSCRIPTIONS.map((subscription, index) => ({
    id: `10000000-0000-4000-8000-00000000000${index + 1}`,
    subscription_id: subscription.id,
    message_id: `guest-receipt-${index + 1}`,
    email_subject: `${subscription.merchant} payment receipt`,
    email_date: `2026-11-${String(12 + index).padStart(2, "0")}T18:00:00.000Z`,
    receipt_date: `2026-11-${String(12 + index).padStart(2, "0")}`,
    snippet: `${subscription.plan_name} renewed for $${((subscription.amount ?? 0) / 100).toFixed(2)}.`,
    receipt_amount: subscription.amount,
    receipt_currency: subscription.currency,
    account_email: "guest@sample.valuloop",
    connector_id: "sample_receipt",
  })),
  prices: [
    {
      id: "20000000-0000-4000-8000-000000000001",
      merchant: "YouTube",
      plan_name: "Premium Individual",
      amount: 1_399,
      currency: "USD",
      billing_period: "monthly",
      region: "US",
      source_url: "https://www.youtube.com/premium",
      checked_at: "2026-11-18",
    },
  ],
  actions: [],
  cancellations: [],
  sync: null,
  syncs: [],
} satisfies DashboardData;

export type BillingKind = "apple" | "google" | "paypal" | "merchant";
export interface BillingSource {
  kind: BillingKind;
  label: string;
  merchant?: string;
}

export interface Sub {
  id: string;
  name: string;
  initials: string;
  category: string;
  /** Monthly (or monthly-equivalent for annual plans) price in cents. */
  priceCents: number;
  billing: "monthly" | "annual";
  annualCents: number | null;
  previousPriceCents: number | null;
  renewsInDays: number;
  renewalLabel: string;
  nextCharge: string;
  status: "Active" | "Free trial";
  tag: Tag;
  usage: string;
  valueScore: number;
  /** Billed through — null means unknown. */
  billedThrough: BillingSource | null;
  /** Detected from — the connected payment account. */
  detectedFrom: string | null;
  evidence: { source: string; detail: string }[];
  insight: { title: string; text: string; impact: string };
  losses: string[];
  rec: {
    action: Action;
    title: string;
    savingsCents: number;
    confidence: number;
    reason: string;
    upTo?: boolean;
  } | null;
  color: string;
}

export const ESTIMATE_CENTS = 9000;
const NEUTRAL = "bg-muted text-foreground";
const VISA = "Bank of America Visa ••4821";
const CHECKING = "Bank of America Checking ••0934";
const PAYPAL = "PayPal ••7812";

export const SUBS: Sub[] = [
  {
    id: "chatgpt",
    name: "ChatGPT Pro",
    initials: "CG",
    category: "AI assistant",
    priceCents: 20000,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 3,
    renewalLabel: "Oct 24",
    nextCharge: "October 24",
    status: "Active",
    tag: "Low usage",
    usage: "4 active days in last 30 · decreasing",
    valueScore: 38,
    color: "bg-primary-soft text-primary",
    billedThrough: { kind: "merchant", label: "OpenAI website", merchant: "OpenAI" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$200.00 recurring charge on ${VISA} (Sep 12)` },
      { source: "Receipt email", detail: "Monthly receipt for ChatGPT Pro (Sep 12)" },
      {
        source: "Usage signal",
        detail: "4 active days in the last 30 days, down from 11 the month before",
      },
      { source: "User importance", detail: "Not yet provided" },
    ],
    insight: {
      title: "ChatGPT Pro shows low usage",
      text: "4 active days last month for $200.00.",
      impact: "Up to $2,160.00/yr with a lower-cost plan",
    },
    losses: ["Pro-only features and higher usage limits", "Your chats and settings are kept"],
    rec: {
      action: "downgrade",
      title: "Explore a lower-cost plan",
      savingsCents: 216000,
      confidence: 82,
      upTo: true,
      reason:
        "ChatGPT Pro shows low observed usage this month. Review whether the current plan still matches your needs. A lower-cost plan may provide better value.",
    },
  },
  {
    id: "netflix",
    name: "Netflix",
    initials: "N",
    category: "Streaming",
    priceCents: 1799,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 7,
    renewalLabel: "Oct 28",
    nextCharge: "October 28",
    status: "Active",
    tag: "Renewing soon",
    usage: "Watched on 9 of last 30 days",
    valueScore: 66,
    color: NEUTRAL,
    billedThrough: { kind: "merchant", label: "Netflix website", merchant: "Netflix" },
    detectedFrom: CHECKING,
    evidence: [
      { source: "Bank transaction", detail: `$17.99 recurring charge on ${CHECKING} (Sep 16)` },
      { source: "Usage signal", detail: "9 viewing days in the last 30 days" },
    ],
    insight: {
      title: "Netflix renewal approaching",
      text: "$17.99 will be charged on October 28.",
      impact: "No savings estimated — review only",
    },
    losses: ["Access ends at the next billing date"],
    rec: null,
  },
  {
    id: "youtube",
    name: "YouTube Premium",
    initials: "YT",
    category: "Video & music",
    priceCents: 1399,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 9,
    renewalLabel: "Oct 30",
    nextCharge: "October 30",
    status: "Active",
    tag: "Possible overlap",
    usage: "Used 18 of last 30 days",
    valueScore: 64,
    color: NEUTRAL,
    billedThrough: { kind: "google", label: "Google Play" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$13.99 recurring charge on ${VISA} (Sep 18)` },
      { source: "Plan details", detail: "Includes access to YouTube Music" },
    ],
    insight: {
      title: "Possible music-service overlap",
      text: "YouTube Premium includes YouTube Music while Apple Music is also active.",
      impact: "See Apple Music review",
    },
    losses: ["Ad-free video and YouTube Music access end at the next billing date"],
    rec: null,
  },
  {
    id: "headspace",
    name: "Headspace",
    initials: "H",
    category: "Wellness",
    priceCents: 583,
    billing: "annual",
    annualCents: 6999,
    previousPriceCents: null,
    renewsInDays: 12,
    renewalLabel: "Nov 2 · annual",
    nextCharge: "November 2",
    status: "Active",
    tag: "Annual renewal",
    usage: "7 sessions in last 30 days",
    valueScore: 58,
    color: NEUTRAL,
    billedThrough: { kind: "apple", label: "Apple Subscriptions" },
    detectedFrom: VISA,
    evidence: [
      { source: "Receipt email", detail: "Annual plan receipt $69.99 (last November)" },
      { source: "Usage signal", detail: "7 sessions in the last 30 days" },
    ],
    insight: {
      title: "Headspace annual renewal approaching",
      text: "$69.99 annual charge on November 2.",
      impact: "One charge of $69.99 — decide before it renews",
    },
    losses: ["Access ends at the end of the annual term"],
    rec: null,
  },
  {
    id: "applemusic",
    name: "Apple Music",
    initials: "AM",
    category: "Music",
    priceCents: 1099,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 12,
    renewalLabel: "Nov 2",
    nextCharge: "November 2",
    status: "Active",
    tag: "Possible overlap",
    usage: "Used 6 of last 30 days",
    valueScore: 45,
    color: NEUTRAL,
    billedThrough: { kind: "apple", label: "Apple Subscriptions" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$10.99 recurring charge on ${VISA} (Sep 21)` },
      {
        source: "Overlap signal",
        detail: "YouTube Premium (includes YouTube Music) is also active",
      },
      { source: "Usage signal", detail: "6 listening days in the last 30 days" },
    ],
    insight: {
      title: "Possible music-service overlap",
      text: "Apple Music and YouTube Premium both include music streaming.",
      impact: "$131.88/yr if you stop Apple Music",
    },
    losses: ["Apple Music library and playlists may become unavailable"],
    rec: {
      action: "cancel",
      title: "Review Apple Music (overlap)",
      savingsCents: 13188,
      confidence: 71,
      reason:
        "YouTube Premium includes access to YouTube Music, while Apple Music is also active. Review whether both services provide enough value.",
    },
  },
  {
    id: "canva",
    name: "Canva Pro",
    initials: "C",
    category: "Design tools",
    priceCents: 1499,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 1,
    renewalLabel: "Oct 22",
    nextCharge: "October 22",
    status: "Active",
    tag: "Low usage",
    usage: "Opened 2 times in last 30 days",
    valueScore: 30,
    color: NEUTRAL,
    billedThrough: { kind: "merchant", label: "Canva website", merchant: "Canva" },
    detectedFrom: PAYPAL,
    evidence: [
      { source: "PayPal receipt", detail: `$14.99 recurring payment via ${PAYPAL} (Sep 10)` },
      { source: "Usage signal", detail: "Opened 2 times in the last 30 days" },
    ],
    insight: {
      title: "Canva Pro shows low usage",
      text: "Opened twice last month for $14.99.",
      impact: "$179.88/yr if cancelled",
    },
    losses: [
      "Pro templates, brand kit and premium assets",
      "Designs stay available on the free plan",
    ],
    rec: {
      action: "cancel",
      title: "Consider cancelling",
      savingsCents: 17988,
      confidence: 74,
      reason:
        "You opened Canva Pro only twice in the last 30 days. The free plan may cover occasional use.",
    },
  },
  {
    id: "icloud",
    name: "iCloud+",
    initials: "iC",
    category: "Cloud storage",
    priceCents: 299,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 29,
    renewalLabel: "Nov 19",
    nextCharge: "November 19",
    status: "Active",
    tag: "Possible overlap",
    usage: "Device backup on · 120 GB used",
    valueScore: 78,
    color: NEUTRAL,
    billedThrough: { kind: "apple", label: "Apple Subscriptions" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$2.99 recurring charge on ${VISA} (Sep 8)` },
      { source: "Overlap signal", detail: "Dropbox Plus is also active" },
    ],
    insight: {
      title: "Possible cloud-storage overlap",
      text: "You pay for both iCloud+ and Dropbox Plus.",
      impact: "Compare before changing either",
    },
    losses: ["Device backups may stop when storage runs out"],
    rec: null,
  },
  {
    id: "dropbox",
    name: "Dropbox Plus",
    initials: "DB",
    category: "Cloud storage",
    priceCents: 1199,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 15,
    renewalLabel: "Nov 5",
    nextCharge: "November 5",
    status: "Active",
    tag: "Possible overlap",
    usage: "Synced on 5 of last 30 days",
    valueScore: 48,
    color: NEUTRAL,
    billedThrough: { kind: "merchant", label: "Dropbox website", merchant: "Dropbox" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$11.99 recurring charge on ${VISA} (Sep 24)` },
      { source: "Overlap signal", detail: "iCloud+ is also active" },
      { source: "Usage signal", detail: "Synced on 5 of the last 30 days" },
    ],
    insight: {
      title: "Possible cloud-storage overlap",
      text: "You pay for both iCloud+ and Dropbox Plus.",
      impact: "$143.88/yr if you stop Dropbox Plus",
    },
    losses: ["Files above the free storage limit stop syncing"],
    rec: {
      action: "cancel",
      title: "Review Dropbox Plus",
      savingsCents: 14388,
      confidence: 64,
      reason:
        "You currently pay for both iCloud+ and Dropbox Plus. Compare storage usage and device needs before changing either service.",
    },
  },
  {
    id: "adobe",
    name: "Adobe Photography Plan",
    initials: "Ad",
    category: "Photo editing",
    priceCents: 1999,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 6,
    renewalLabel: "Oct 27",
    nextCharge: "October 27",
    status: "Active",
    tag: "Review recommended",
    usage: "Opened 3 times in last 30 days",
    valueScore: 55,
    color: NEUTRAL,
    billedThrough: { kind: "merchant", label: "Adobe website", merchant: "Adobe" },
    detectedFrom: PAYPAL,
    evidence: [
      { source: "PayPal receipt", detail: `$19.99 recurring payment via ${PAYPAL} (Sep 15)` },
      { source: "Usage signal", detail: "Opened 3 times in the last 30 days" },
    ],
    insight: {
      title: "Review Adobe Photography Plan usage",
      text: "Opened 3 times last month.",
      impact: "Unknown — depends on your photo projects",
    },
    losses: ["Lightroom and Photoshop access end at the next billing date"],
    rec: null,
  },
  {
    id: "notion",
    name: "Notion Plus",
    initials: "No",
    category: "Productivity",
    priceCents: 1000,
    billing: "monthly",
    annualCents: null,
    previousPriceCents: null,
    renewsInDays: 19,
    renewalLabel: "Nov 9",
    nextCharge: "November 9",
    status: "Active",
    tag: "Good value",
    usage: "Used 26 of last 30 days",
    valueScore: 90,
    color: NEUTRAL,
    billedThrough: { kind: "merchant", label: "Notion website", merchant: "Notion" },
    detectedFrom: VISA,
    evidence: [
      { source: "Card transaction", detail: `$10.00 recurring charge on ${VISA} (Sep 28)` },
      { source: "Usage signal", detail: "Used on 26 of the last 30 days" },
    ],
    insight: {
      title: "Notion Plus — keep",
      text: "Used on 26 of the last 30 days.",
      impact: "No change suggested",
    },
    losses: ["Plus features end at the next billing date"],
    rec: null,
  },
  {
    id: "duolingo",
    name: "Duolingo Super",
    initials: "Du",
    category: "Education",
    priceCents: 699,
    billing: "annual",
    annualCents: 8388,
    previousPriceCents: null,
    renewsInDays: 44,
    renewalLabel: "Dec 4 · annual",
    nextCharge: "December 4",
    status: "Active",
    tag: "Usage declining",
    usage: "Down from 25 to 8 active days a month",
    valueScore: 52,
    color: NEUTRAL,
    billedThrough: { kind: "google", label: "Google Play" },
    detectedFrom: VISA,
    evidence: [
      { source: "Receipt email", detail: "Annual plan receipt $83.88 (last December)" },
      { source: "Usage signal", detail: "Active days fell from 25 to 8 over the summer" },
    ],
    insight: {
      title: "Duolingo Super — seasonal usage decline",
      text: "Active days fell from 25 to 8 per month.",
      impact: "One charge of $83.88 on December 4",
    },
    losses: ["Super features end at the end of the annual term"],
    rec: null,
  },
];

export const subById = (id: string) => SUBS.find((s) => s.id === id)!;
export const monthlyTotal = (subs: Sub[]) => subs.reduce((a, s) => a + s.priceCents, 0);
export const savingsTotal = (subs: Sub[], approved: Record<string, Action>) =>
  subs.reduce((a, s) => (s.rec && !approved[s.id] ? a + s.rec.savingsCents : a), 0);
export const approvedSavings = (subs: Sub[], approved: Record<string, Action>) =>
  subs.reduce((a, s) => (s.rec && approved[s.id] === s.rec.action ? a + s.rec.savingsCents : a), 0);

export const money = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Billing-source helpers (deterministic). */
export const manageLabel = (b: BillingSource | null) =>
  !b
    ? "Find Billing Source"
    : b.kind === "apple"
      ? "Manage in Apple Subscriptions"
      : b.kind === "google"
        ? "Manage in Google Play"
        : b.kind === "paypal"
          ? "Manage in PayPal"
          : `Manage on ${b.merchant}`;
/** Deterministic billing-source answers for chat. */
export const managedBy = (kind: BillingKind) => SUBS.filter((s) => s.billedThrough?.kind === kind);
export const paidVia = (needle: string) => SUBS.filter((s) => s.detectedFrom?.includes(needle));
export const manageDestination = (b: BillingSource) =>
  b.kind === "apple"
    ? "Apple Subscriptions"
    : b.kind === "google"
      ? "Google Play subscriptions"
      : b.kind === "paypal"
        ? "PayPal automatic payments"
        : `the ${b.label}`;

export const SPEND_TREND = [
  { m: "May", v: 268 },
  { m: "Jun", v: 281 },
  { m: "Jul", v: 296 },
  { m: "Aug", v: 309 },
  { m: "Sep", v: 315.75 },
];

/* Mock monthly budget (October) — invented demo figures, integer cents. */
export const MONTH_BUDGET_CENTS = 150000;
export const CATEGORY_SPEND = [
  { name: "Groceries", cents: 41230, tone: "bg-primary" },
  { name: "Subscriptions", cents: monthlyTotal(SUBS), tone: "bg-primary" },
  { name: "Shopping", cents: 22810, tone: "bg-foreground" },
  { name: "Dining out", cents: 18640, tone: "bg-foreground" },
  { name: "Transport", cents: 14275, tone: "bg-foreground" },
];
export const monthSpent = () => CATEGORY_SPEND.reduce((a, c) => a + c.cents, 0);
