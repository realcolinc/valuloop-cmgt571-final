import { z } from "zod";

export const RECEIPT_QUERY =
  'newer_than:13m -category:promotions -category:social (subject:(receipt OR invoice OR subscription OR renewal OR renews OR paid OR 收据 OR 付款 OR 订阅 OR 发票 OR "your plan" OR "payment confirmation" OR "payment received" OR "order confirmation") OR (from:(apple.com OR google.com OR openai.com OR anthropic.com OR claude.com OR claude.ai OR netflix.com OR spotify.com OR youtube.com OR canva.com OR adobe.com OR amazon.com OR hulu.com OR disneyplus.com OR stripe.com OR paypal.com) (receipt OR invoice OR subscription OR renewal OR payment)))';
export const PRIORITY_RECEIPT_QUERIES = [
  "newer_than:13m -category:promotions -category:social (from:anthropic.com OR from:claude.com OR from:claude.ai) (subject:receipt OR subject:invoice OR subject:payment OR subject:subscription OR subject:renewal)",
  'newer_than:13m -category:promotions -category:social from:amazon.com ("Amazon Prime" OR "Prime membership") (subject:renewal OR subject:membership OR subject:payment OR subject:receipt)',
] as const;
export const periodSchema = z.enum(["monthly", "yearly", "weekly", "unknown"]);
export const sourceSchema = z.enum(["apple", "google_play", "direct", "paypal", "unknown"]);
export const MAX_MESSAGES = 600;
export const REVIEW_THRESHOLD = 0.7;
export function normalizeMerchant(value: string) {
  const v = value.trim();
  if (/^applecare(?:\+|\b)/i.test(v)) return "AppleCare+";
  if (/^apple music(?:\b|$)/i.test(v)) return "Apple Music";
  if (/^icloud(?:\+|\b)/i.test(v)) return "iCloud+";
  if (/^(?:tp-link tapo|tapo care|tapo)(?:\b|$)/i.test(v)) return "TP-Link Tapo";
  if (/^(openai|chatgpt)(\b|$)/i.test(v)) return "ChatGPT";
  if (/^(anthropic|claude)(\b|$)/i.test(v)) return "Claude";
  if (/^youtube(\b|$)/i.test(v)) return "YouTube";
  return v;
}
export function senderDomain(from: string) {
  return /@([a-z0-9.-]+)/i.exec(from)?.[1]?.toLowerCase() ?? "";
}
export function domainMatches(domain: string, expected: string) {
  return domain === expected || domain.endsWith(`.${expected}`);
}
const MERCHANTS = [
  ["anthropic.com", "Claude"],
  ["claude.ai", "Claude"],
  ["openai.com", "ChatGPT"],
  ["netflix.com", "Netflix"],
  ["spotify.com", "Spotify"],
  ["youtube.com", "YouTube"],
  ["canva.com", "Canva"],
  ["adobe.com", "Adobe"],
  ["amazon.com", "Amazon"],
  ["hulu.com", "Hulu"],
  ["disneyplus.com", "Disney+"],
] as const;
export function detectSource(from: string, text: string) {
  const d = senderDomain(from);
  if (domainMatches(d, "apple.com")) return "apple" as const;
  if (domainMatches(d, "paypal.com")) return "paypal" as const;
  if (domainMatches(d, "google.com") && /google play/i.test(text)) return "google_play" as const;
  if (domainMatches(d, "stripe.com") || MERCHANTS.some(([domain]) => domainMatches(d, domain)))
    return "direct" as const;
  return "unknown" as const;
}
export function parseAmount(text: string) {
  const matches = [
    ...text.matchAll(/(?:\b(USD|CAD|AUD|EUR|GBP)\s*|([$€£]))(\d{1,6}(?:,\d{3})*)(?:\.(\d{2}))?\b/g),
  ];
  const values = matches.map((m) => ({
    amount: Number(m[3]?.replace(/,/g, "")) * 100 + Number(m[4] ?? 0),
    currency: m[1] ?? (m[2] === "$" ? "USD" : m[2] === "€" ? "EUR" : "GBP"),
  }));
  const unique = values.filter(
    (x, i) => values.findIndex((y) => y.amount === x.amount && y.currency === x.currency) === i,
  );
  return unique.length === 1 ? unique[0] : null;
}
export function parseDate(value: string) {
  const clean = value.trim();
  let parts: number[] | null = null;
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(clean);
  const us = /\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/.exec(clean);
  const named =
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2}),?\s+(20\d{2})\b/i.exec(
      clean,
    );
  if (iso) parts = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (us) parts = [Number(us[3]), Number(us[1]), Number(us[2])];
  else if (named)
    parts = [
      Number(named[3]),
      ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(
        named[1]?.slice(0, 3).toLowerCase() ?? "",
      ) + 1,
      Number(named[2]),
    ];
  if (!parts) return null;
  const [y, m, d] = parts;
  if (y === undefined || m === undefined || d === undefined) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
    ? date.toISOString().slice(0, 10)
    : null;
}
export function estimateRenewal(charge: string | null, period: string) {
  if (!charge || period === "unknown") return null;
  const date = new Date(`${charge}T00:00:00Z`);
  if (!Number.isFinite(date.getTime())) return null;
  if (period === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  else {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + (period === "yearly" ? 12 : 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, last));
  }
  return date.toISOString().slice(0, 10);
}
export function monthlyCents(amount: number | null, period: string, days: number | null = null) {
  if (amount !== null && days !== null && days > 0) return Math.round((amount * 30) / days);
  if (amount === null || period === "unknown") return null;
  if (period === "yearly") return Math.round(amount / 12);
  if (period === "weekly") return Math.round((amount * 52) / 12);
  return amount;
}
export function overlaps(
  a: { charge_date: string | null; next_renewal_date: string | null },
  b: { charge_date: string | null; next_renewal_date: string | null },
) {
  return Boolean(
    a.charge_date &&
    a.next_renewal_date &&
    b.charge_date &&
    b.next_renewal_date &&
    a.charge_date < b.next_renewal_date &&
    b.charge_date < a.next_renewal_date,
  );
}
export function groupKey(merchant: string, plan: string | null, source: string, email: string) {
  return JSON.stringify([
    normalizeMerchant(merchant).toLowerCase(),
    plan?.trim().toLowerCase() ?? "",
    source,
    email.toLowerCase(),
  ]);
}
function baseReceipt(from: string, subject: string, body: string) {
  const text = `${subject}\n${body}`;
  const recurring =
    /\b(subscription|renew(?:al|s|ed)?|monthly|annually|annual|yearly|weekly|per month|per year|billing cycle|recurring|next billing date)\b/i.test(
      text,
    );
  const cancellation =
    /\b(?:subscription|plan|membership).{0,45}(?:cancelled|canceled|terminated)|(?:cancellation|cancelation) (?:confirmed|confirmation)|(?:cancelled|canceled).{0,45}(?:subscription|plan|membership)/i.test(
      text,
    );
  const marketing =
    /\b(?:limited time offer|save up to|shop now|exclusive offer|subscribe now)\b/i.test(text) &&
    !/\b(?:paid|charged|receipt|invoice|payment received)\b/i.test(text);
  const d = senderDomain(from);
  const merchant = MERCHANTS.find(([domain]) => domainMatches(d, domain))?.[1] ?? null;
  const billing_period = /\b(monthly|per month|every month)\b/i.test(text)
    ? "monthly"
    : /\b(yearly|annually|annual|per year)\b/i.test(text)
      ? "yearly"
      : /\b(weekly|per week)\b/i.test(text)
        ? "weekly"
        : "unknown";
  const chargeLine =
    /(?:charge date|payment date|paid on|charged on|invoice date)\s*[:-]?\s*([^\n]+)/i.exec(
      text,
    )?.[1] ?? "";
  const nextLine =
    /(?:next (?:renewal|payment|charge|billing)(?: date)?|renews on|renewal date)\s*[:-]?\s*([^\n]+)/i.exec(
      text,
    )?.[1] ?? "";
  return {
    recurring: recurring || cancellation,
    marketing,
    is_cancellation: cancellation,
    merchant,
    plan_name: null as string | null,
    ...(parseAmount(text) ?? { amount: null, currency: null }),
    billing_period: periodSchema.parse(billing_period),
    charge_date: parseDate(chargeLine),
    next_renewal_date: parseDate(nextLine),
    billing_source: detectSource(from, text),
  };
}

/** Parse dates without a printed year only relative to the receipt's known date. */
export function receiptDate(value: string, reference: string | null) {
  const explicit = parseDate(value);
  if (explicit) return explicit;
  const chinese = /(20\d{2})年\s*(\d{1,2})月\s*(\d{1,2})日/.exec(value);
  if (chinese)
    return parseDate(
      `${chinese[1]}-${chinese[2]?.padStart(2, "0")}-${chinese[3]?.padStart(2, "0")}`,
    );
  if (!reference || /20\d{2}/.test(value)) return null;
  const year = Number(reference.slice(0, 4));
  const candidate = parseDate(`${value.trim()}, ${year}`);
  if (!candidate) return null;
  // December receipts can explicitly refer to a January renewal in the next year.
  if (Number(reference.slice(5, 7)) >= 11 && Number(candidate.slice(5, 7)) <= 2)
    return parseDate(`${value.trim()}, ${year + 1}`);
  return candidate;
}
export function advanceRenewal(
  date: string | null,
  period: string,
  days: number | null,
  today: string,
) {
  let next = date;
  if (!next || (period === "unknown" && !days)) return next;
  for (let i = 0; next && next < today && i < 1000; i++) {
    next = days
      ? new Date(Date.parse(`${next}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)
      : estimateRenewal(next, period);
  }
  return next;
}
export function safeReceiptSnippet(text: string) {
  return text
    .replace(/\b(?:\d[ -]?){12,19}\b/g, "[redacted card number]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}
export function receiptPaymentMethod(text: string) {
  const match =
    /\b(Visa|Mastercard|Master Card|American Express|Amex|Discover|UnionPay)\b[^\n]{0,35}?(?:ending(?: in)?|last (?:four|4)|[•*xX]{2,}|尾号)\s*(\d{4})\b/i.exec(
      text,
    );
  return match ? `${match[1]} ••${match[2]}` : null;
}
export function parseReceipt(
  from: string,
  subject: string,
  body: string,
  receiptDateValue: string | null = null,
  today = new Date().toISOString().slice(0, 10),
) {
  const parsed = baseReceipt(from, subject, body);
  const text = `${subject}\n${body}`;
  const reference = receiptDateValue?.slice(0, 10) ?? parsed.charge_date;
  const source = parsed.billing_source;
  const paid =
    /(?:You paid|您(?:已)?(?:支付|付款)|你(?:已)?(?:支付|付款))\s*((?:USD\s*|[$€£])\s*\d[\d,.]*(?:\s*USD)?)\s*(?:to|给|向)\s*([^\n]+)/i.exec(
      text,
    );
  const paypalMerchant = paid?.[2]?.trim().replace(/[.!。]$/, "") ?? null;
  const named =
    /\b(AppleCare\+?|Apple Music|iCloud\+?|TP-Link Tapo|Tapo Care|ChatGPT(?:\s+(?:Pro|Plus))?|OpenAI|Claude(?:\s+(?:Pro|Max))?|Anthropic|Netflix|Spotify(?:\s+Premium)?|YouTube(?:\s+Premium)?|Apple|Canva(?:\s+Pro)?|Adobe|Amazon|Hulu|Disney\+)\b/i.exec(
      paypalMerchant ?? text,
    )?.[0];
  const stripeMerchant = /Receipt from\s+([^\n]+)/i.exec(text)?.[1]?.trim();
  const namedPlan =
    /\b((?:Claude|ChatGPT|Canva|YouTube|Spotify)\s+(?:Pro|Plus|Premium|Max)|Amazon\s+Prime)\b/i.exec(
      text,
    )?.[1] ?? null;
  const appleItem =
    source === "apple"
      ? (/^([^\n]+?)\s*\((?:Monthly|Yearly|Annual|Weekly)\)/im.exec(body)?.[1]?.trim() ?? null)
      : null;
  const merchant =
    parsed.merchant ??
    (source === "paypal"
      ? named
        ? normalizeMerchant(named)
        : paypalMerchant
      : named
        ? normalizeMerchant(named)
        : (appleItem ?? stripeMerchant ?? null));
  const isPlan =
    /Payment type\s*:\s*Plan payment|付款类型\s*[:：]\s*(?:计划付款|分期付款)/i.test(text) &&
    /Current balance|当前余额|剩余余额/i.test(text);
  const amountLine =
    paid?.[1] ??
    /(?:amount paid|total paid|total charged|实付|支付金额)\s*[:：]?\s*([^\n]+)/i.exec(text)?.[1];
  const amount = amountLine ? parseAmount(amountLine.replace(/\s*USD$/, "")) : null;
  const balance = /(?:Current balance|当前余额|剩余余额)\s*[:：]?\s*([^\n]+)/i.exec(text)?.[1];
  const interval = /(?:charges? every|every)\s+(\d{1,4})\s+days|每\s*(\d{1,4})\s*天/i.exec(text);
  const periodDays = interval ? Number(interval[1] ?? interval[2]) || null : null;
  const range =
    /\b([A-Z][a-z]{2,8}\s+\d{1,2}(?:,?\s+20\d{2})?)\s*[–—-]\s*([A-Z][a-z]{2,8}\s+\d{1,2}(?:,?\s+20\d{2})?)/.exec(
      text,
    );
  const rangeStart = range?.[1] ? receiptDate(range[1], reference) : null;
  const rangeEnd = range?.[2] ? receiptDate(range[2], rangeStart ?? reference) : null;
  const rangeDays =
    rangeStart && rangeEnd
      ? Math.round((Date.parse(rangeEnd) - Date.parse(rangeStart)) / 86400000)
      : null;
  const monthlyRange = rangeDays !== null && rangeDays >= 27 && rangeDays <= 32;
  const yearlyRange = rangeDays !== null && rangeDays >= 360 && rangeDays <= 370;
  const monthly =
    parsed.billing_period === "monthly" ||
    monthlyRange ||
    (source === "paypal" && Boolean(paid && named)) ||
    /每月|月度|月付/.test(text);
  const period = periodDays
    ? "unknown"
    : monthly
      ? "monthly"
      : yearlyRange || /每年|年度|年付/.test(text)
        ? "yearly"
        : parsed.billing_period;
  const nextLine =
    /(?:next (?:renewal|payment|charge|billing)(?: date)?(?: on)?|renews(?: on)?|renewal date|下次扣费|续订日期)\s*[:：-]?\s*([^\n]+)/i.exec(
      text,
    )?.[1];
  const chargeLine =
    /(?:charge date|payment date|paid on|charged on|invoice date|付款日期)\s*[:：-]?\s*([^\n]+)/i.exec(
      text,
    )?.[1];
  const charge =
    parsed.charge_date ??
    (chargeLine ? receiptDate(chargeLine, reference) : null) ??
    rangeStart ??
    reference;
  const explicit =
    parsed.next_renewal_date ??
    (nextLine ? receiptDate(nextLine, reference) : null) ??
    (monthlyRange || yearlyRange ? rangeEnd : null);
  const estimated =
    explicit ??
    (periodDays && charge
      ? new Date(Date.parse(`${charge}T00:00:00Z`) + periodDays * 86400000)
          .toISOString()
          .slice(0, 10)
      : estimateRenewal(charge, period));
  const next =
    explicit && periodDays ? explicit : advanceRenewal(estimated, period, periodDays, today);
  const recurring =
    parsed.recurring ||
    Boolean(
      periodDays ||
      monthlyRange ||
      yearlyRange ||
      (source === "paypal" && paid && named) ||
      /订阅|续订|每月|每年/.test(text),
    );
  const category = isPlan
    ? "Payment plan"
    : merchant && /Claude|ChatGPT/i.test(merchant)
      ? "AI assistant"
      : merchant && /Netflix|YouTube|Hulu|Disney/i.test(merchant)
        ? "Streaming"
        : merchant && /Spotify|Apple Music/i.test(merchant)
          ? "Music"
          : merchant && /iCloud/i.test(merchant)
            ? "Cloud storage"
            : merchant && /AppleCare/i.test(merchant)
              ? "Device protection"
              : merchant && /Tapo/i.test(merchant)
                ? "Home security"
                : merchant && /Canva/i.test(merchant)
                  ? "Design tools"
                  : null;
  return {
    ...parsed,
    merchant,
    plan_name: namedPlan,
    recurring: recurring || isPlan,
    ...(amount ?? {}),
    billing_period: periodSchema.parse(period),
    charge_date: charge,
    next_renewal_date: next,
    renewal_estimated: Boolean(next && (!explicit || explicit !== next)),
    period_days: periodDays,
    record_kind: isPlan ? ("payment_plan" as const) : ("subscription" as const),
    remaining_balance: balance ? (parseAmount(balance)?.amount ?? null) : null,
    payment_method: receiptPaymentMethod(text),
    category,
    paypal_payment: Boolean(source === "paypal" && paid),
  };
}
export function managementDestination(source: string, merchant: string) {
  if (source === "apple")
    return { place: "Apple App Store", url: "https://apps.apple.com/account/subscriptions" };
  if (source === "google_play")
    return { place: "Google Play", url: "https://play.google.com/store/account/subscriptions" };
  if (source === "paypal")
    return { place: "PayPal", url: "https://www.paypal.com/myaccount/autopay/" };
  const destinations: Record<string, string> = {
    chatgpt: "https://chatgpt.com/#settings/Account",
    claude: "https://claude.ai/settings/billing",
    netflix: "https://www.netflix.com/youraccount",
    spotify: "https://www.spotify.com/account/subscription/",
    youtube: "https://www.youtube.com/paid_memberships",
    canva: "https://www.canva.com/settings/billing-and-plans",
    adobe: "https://account.adobe.com/plans",
    notion: "https://www.notion.so/settings",
    dropbox: "https://www.dropbox.com/account/billing",
    amazon: "https://www.amazon.com/mc",
    hulu: "https://secure.hulu.com/account",
    "disney+": "https://www.disneyplus.com/account",
  };
  if (source === "direct")
    return {
      place: `${merchant} website`,
      url: destinations[normalizeMerchant(merchant).toLowerCase()] ?? null,
    };
  return { place: "Unknown", url: null };
}

export function includedInMonthlyTotal(sub: { status: string; record_kind: string }) {
  return sub.status === "active" && sub.record_kind !== "payment_plan";
}
export function renewalInsight(date: string | null, today: string) {
  return Boolean(
    date &&
    date >= today &&
    date <= new Date(Date.parse(`${today}T00:00:00Z`) + 14 * 86400000).toISOString().slice(0, 10),
  );
}
