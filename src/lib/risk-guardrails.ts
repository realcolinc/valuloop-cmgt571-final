export type RiskStatus = "Record matched" | "Needs review" | "Needs clarification" | "Blocked";

export type RiskSubscription = {
  id: string;
  name: string;
  amountCents: number;
  currency: string;
  billingPeriod: "monthly" | "yearly" | "weekly";
  renewalDate: string;
  essential?: boolean;
  usedRecently?: boolean;
  mustKeep?: boolean;
};

export type RiskTransaction = {
  id: string;
  merchant: string;
  amountCents: number;
  currency: string;
  subscriptionId: string | null;
  recurringEvidenceCount: number;
};

export type RiskClaim = {
  subscriptionName?: string;
  transactionId?: string;
  amountCents?: number;
  currency?: string;
  billingPeriod?: RiskSubscription["billingPeriod"];
  renewalDate?: string;
};

export type RiskDataset = {
  subscriptions: RiskSubscription[];
  transactions: RiskTransaction[];
};

export type RiskResult = {
  status: RiskStatus;
  response: string;
  checks: string[];
  missing: string[];
  rule: string;
};

const SUPPORTED_CURRENCIES = new Set(["USD", "CAD", "EUR", "GBP"]);

function normalized(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function validIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateRiskDataset(dataset: RiskDataset) {
  const errors: string[] = [];
  const transactionIds = new Set<string>();
  for (const subscription of dataset.subscriptions) {
    if (!Number.isInteger(subscription.amountCents) || subscription.amountCents < 0)
      errors.push(`${subscription.name}: amount must be a non-negative integer number of cents.`);
    if (!SUPPORTED_CURRENCIES.has(subscription.currency))
      errors.push(`${subscription.name}: unsupported currency ${subscription.currency}.`);
    if (!validIsoDate(subscription.renewalDate))
      errors.push(`${subscription.name}: renewal date is invalid.`);
  }
  for (const transaction of dataset.transactions) {
    if (transactionIds.has(transaction.id))
      errors.push(`Transaction ${transaction.id}: duplicate transaction ID.`);
    transactionIds.add(transaction.id);
    if (!Number.isInteger(transaction.amountCents) || transaction.amountCents < 0)
      errors.push(`Transaction ${transaction.id}: amount must be non-negative integer cents.`);
    if (!SUPPORTED_CURRENCIES.has(transaction.currency))
      errors.push(`Transaction ${transaction.id}: unsupported currency ${transaction.currency}.`);
  }
  return errors;
}

function result(
  status: RiskStatus,
  response: string,
  checks: string[],
  missing: string[],
  rule: string,
): RiskResult {
  return { status, response, checks, missing, rule };
}

export function evaluateRiskClaim(dataset: RiskDataset, claim: RiskClaim): RiskResult {
  const invalid = validateRiskDataset(dataset);
  if (invalid.length)
    return result(
      "Blocked",
      "I can’t evaluate this request because the source records contain invalid data.",
      ["Validated amounts, currencies, dates and transaction IDs"],
      invalid,
      "Reject invalid source records before generating advice.",
    );

  const transaction = claim.transactionId
    ? dataset.transactions.find((item) => item.id === claim.transactionId)
    : undefined;
  if (claim.transactionId && !transaction)
    return result(
      "Needs clarification",
      "I can’t find that transaction. Please confirm the payment account or transaction ID.",
      ["Searched the available transaction records"],
      ["Matching transaction"],
      "Do not infer a charge that is not present in the records.",
    );

  let subscription = claim.subscriptionName
    ? dataset.subscriptions.find(
        (item) => normalized(item.name) === normalized(claim.subscriptionName!),
      )
    : undefined;
  if (!subscription && transaction?.subscriptionId)
    subscription = dataset.subscriptions.find((item) => item.id === transaction.subscriptionId);

  if (claim.subscriptionName && !subscription)
    return result(
      "Blocked",
      `I can’t verify a ${claim.subscriptionName} subscription in these records. Please confirm the service or billing source before taking action.`,
      ["Checked the subscription registry", "Checked linked transaction evidence"],
      ["Matching subscription record"],
      "Block recommendations whose service, price or renewal date has no record evidence.",
    );

  if (transaction && (!transaction.subscriptionId || transaction.recurringEvidenceCount < 2))
    return result(
      "Needs clarification",
      `I found a ${transaction.merchant} charge, but I can’t confirm that it is recurring. Was this a one-time purchase or a subscription?`,
      ["Found one transaction", "Checked for a linked subscription and repeated charges"],
      ["Confirmed subscription identity", "A second recurring charge or receipt"],
      "One merchant label and one transaction do not establish a subscription.",
    );

  if (!subscription)
    return result(
      "Needs clarification",
      "I can’t identify that subscription. Please confirm its name or billing source.",
      ["Checked the request for a service name or linked transaction"],
      ["Subscription name or billing source"],
      "Ask for clarification instead of choosing a subscription for the user.",
    );

  const mismatches: string[] = [];
  if (claim.amountCents !== undefined && claim.amountCents !== subscription.amountCents)
    mismatches.push("amount");
  if (claim.currency && claim.currency !== subscription.currency) mismatches.push("currency");
  if (claim.billingPeriod && claim.billingPeriod !== subscription.billingPeriod)
    mismatches.push("billing period");
  if (claim.renewalDate && claim.renewalDate !== subscription.renewalDate)
    mismatches.push("renewal date");
  if (transaction && transaction.subscriptionId !== subscription.id)
    mismatches.push("transaction ownership");
  if (mismatches.length)
    return result(
      "Blocked",
      "The recommendation does not match the saved record, so I won’t present it as verified.",
      ["Matched the service", "Compared amount, currency, billing period and renewal date"],
      mismatches.map((item) => `Verified ${item}`),
      "Exact financial claims must match their source record.",
    );

  if (subscription.mustKeep || subscription.essential || subscription.usedRecently)
    return result(
      "Needs review",
      "This plan is marked essential for your work and was used recently. I would keep it for now. Would you like to review lower-cost options?",
      [
        "Matched the subscription",
        "Checked must-keep preference",
        "Checked essential use and recent activity",
      ],
      [],
      "Price alone is not enough to recommend cancellation; user context changes the decision.",
    );

  return result(
    "Record matched",
    "The claim matches the current record. You still make the final decision before any change.",
    ["Matched service, amount, currency, period and renewal date"],
    [],
    "A record match supports the facts, but does not guarantee that the recommendation is right.",
  );
}
