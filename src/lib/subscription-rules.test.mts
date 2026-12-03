import { test, expect } from "bun:test";
import {
  parseReceipt,
  parseAmount,
  parseDate,
  estimateRenewal,
  monthlyCents,
  normalizeMerchant,
  groupKey,
  overlaps,
  MAX_MESSAGES,
  REVIEW_THRESHOLD,
  detectSource,
} from "./subscription-rules";
import { includedInMonthlyTotal, renewalInsight } from "./subscription-rules";
test("monthly totals exclude payment plans and inactive subscriptions", () => {
  expect(includedInMonthlyTotal({ status: "active", record_kind: "payment_plan" })).toBe(false);
  expect(includedInMonthlyTotal({ status: "active", record_kind: "subscription" })).toBe(true);
  expect(includedInMonthlyTotal({ status: "needs_review", record_kind: "subscription" })).toBe(
    false,
  );
});
test("renewal insights include fourteen days but not fifteen", () => {
  expect(renewalInsight("2026-12-01", "2026-11-17")).toBe(true);
  expect(renewalInsight("2026-12-02", "2026-11-17")).toBe(false);
});
import {
  advanceRenewal,
  receiptPaymentMethod,
  safeReceiptSnippet,
  managementDestination,
} from "./subscription-rules";
test("custom charge intervals use price times thirty divided by days", () => {
  expect(monthlyCents(2000, "unknown", 20)).toBe(3000);
});
test("PayPal known service receipt infers monthly subscription", () => {
  const r = parseReceipt(
    "receipt@paypal.com",
    "You paid",
    "You paid $20.00 USD to Anthropic",
    "2026-10-27",
    "2026-11-17",
  );
  expect(r.merchant).toBe("Claude");
  expect(r.amount).toBe(2000);
  expect(r.billing_period).toBe("monthly");
  expect(r.next_renewal_date).toBe("2026-11-27");
  expect(r.renewal_estimated).toBe(true);
});
test("PayPal plan payments retain balance separately from amount", () => {
  const r = parseReceipt(
    "receipt@paypal.com",
    "Payment receipt",
    "You paid $25.00 USD to Merchant\nPayment type: Plan payment\nCurrent balance: $125.00",
    "2026-11-01",
  );
  expect(r.record_kind).toBe("payment_plan");
  expect(r.remaining_balance).toBe(12500);
  expect(r.amount).toBe(2500);
});
test("Stripe monthly line item has explicit period end", () => {
  const r = parseReceipt(
    "receipt@stripe.com",
    "Receipt from Anthropic",
    "Claude Pro\nAmount paid $20.00\nOct 27–Nov 27",
    "2026-10-27",
    "2026-11-17",
  );
  expect(r.plan_name).toBe("Claude Pro");
  expect(r.billing_period).toBe("monthly");
  expect(r.next_renewal_date).toBe("2026-11-27");
  expect(r.renewal_estimated).toBe(false);
});
test("Anthropic annual receipt becomes an active yearly Claude Pro subscription", () => {
  const r = parseReceipt(
    '"Anthropic, PBC" <invoice+statements@mail.anthropic.com>',
    "Your receipt from Anthropic, PBC #2967-0542-7358",
    "Receipt from Anthropic, PBC $200.00 Paid August 27, 2026\nAug 27, 2026–Aug 27, 2027 Claude Pro Qty 1 $200.00 Total $200.00 Amount paid $200.00",
    "2026-08-27",
    "2026-11-18",
  );
  expect(r.merchant).toBe("Claude");
  expect(r.plan_name).toBe("Claude Pro");
  expect(r.amount).toBe(20000);
  expect(r.billing_period).toBe("yearly");
  expect(r.next_renewal_date).toBe("2027-08-27");
  expect(r.renewal_estimated).toBe(false);
  expect(r.recurring).toBe(true);
});
test("Apple past renewal rolls forward and becomes estimated", () => {
  const r = parseReceipt(
    "receipt@apple.com",
    "Receipt",
    "Apple Music (Monthly) $10.99\nRenews: October 2, 2026",
    "2026-10-01",
    "2026-11-17",
  );
  expect(r.next_renewal_date).toBe("2026-12-02");
  expect(r.renewal_estimated).toBe(true);
});
test("custom intervals preserve explicit next charge date", () => {
  const r = parseReceipt(
    "bill@canva.com",
    "Receipt",
    "Paid $20.00\nCharges every 20 days\nNext charge on November 27, 2026",
    "2026-11-07",
    "2026-11-17",
  );
  expect(r.period_days).toBe(20);
  expect(r.next_renewal_date).toBe("2026-11-27");
  expect(r.renewal_estimated).toBe(false);
});
test("Chinese receipts support recurring periods and dates", () => {
  const r = parseReceipt(
    "bill@netflix.com",
    "订阅收据",
    "每月 USD 20.00\n下次扣费：2026年11月27日",
    "2026-10-27",
    "2026-11-17",
  );
  expect(r.billing_period).toBe("monthly");
  expect(r.next_renewal_date).toBe("2026-11-27");
});
test("only card brand and last four are stored and long numbers redacted", () => {
  expect(receiptPaymentMethod("Visa ending in 8901")).toBe("Visa ••8901");
  expect(receiptPaymentMethod("4111111111111111")).toBeNull();
  expect(safeReceiptSnippet("Card 4111111111111111")).not.toContain("4111111111111111");
});
test("management links use fixed service destinations, never email URLs", () => {
  expect(managementDestination("apple", "Canva").url).toBe(
    "https://apps.apple.com/account/subscriptions",
  );
  expect(managementDestination("google_play", "Canva").url).toBe(
    "https://play.google.com/store/account/subscriptions",
  );
  expect(managementDestination("paypal", "Canva").url).toBe(
    "https://www.paypal.com/myaccount/autopay/",
  );
  expect(managementDestination("direct", "unknown service").url).toBeNull();
});
test("unknown periods are never rolled forward", () => {
  expect(advanceRenewal("2026-10-01", "unknown", null, "2026-11-17")).toBe("2026-10-01");
});
test("bounded 600 receipt search and confidence 0.7 review threshold", () => {
  expect(MAX_MESSAGES).toBe(600);
  expect(REVIEW_THRESHOLD).toBe(0.7);
});
test("money uses integer cents and annual divided by twelve", () => {
  expect(parseAmount("Paid $18.00")).toEqual({ amount: 1800, currency: "USD" });
  expect(monthlyCents(12000, "yearly")).toBe(1000);
  expect(monthlyCents(null, "monthly")).toBeNull();
  expect(parseAmount("$10.00 and $20.00")).toBeNull();
});
test("dates are never invented and estimated months clamp", () => {
  expect(parseDate("Feb 30, 2026")).toBeNull();
  expect(parseDate("Nov 17, 2026")).toBe("2026-11-17");
  expect(estimateRenewal("2026-01-31", "monthly")).toBe("2026-02-28");
  expect(estimateRenewal(null, "yearly")).toBeNull();
});
test("one time purchases excluded and confirmed cancellations recognized", () => {
  expect(parseReceipt("shop@amazon.com", "Order receipt", "Paid $19.00 for a book").recurring).toBe(
    false,
  );
  expect(
    parseReceipt(
      "bill@netflix.com",
      "Subscription cancelled",
      "Your subscription has been cancelled",
    ).is_cancellation,
  ).toBe(true);
});
test("aliases merge only identical plan source and account", () => {
  expect(normalizeMerchant("OpenAI")).toBe("ChatGPT");
  expect(normalizeMerchant("YouTube Premium")).toBe("YouTube");
  expect(groupKey("OpenAI", "Pro", "direct", "a@gmail.com")).toBe(
    groupKey("ChatGPT", "Pro", "direct", "a@gmail.com"),
  );
  expect(groupKey("ChatGPT", "Pro", "apple", "a@gmail.com")).not.toBe(
    groupKey("ChatGPT", "Pro", "direct", "a@gmail.com"),
  );
});
test("source matching rejects lookalike domains", () => {
  expect(detectSource("x@apple.com", "receipt")).toBe("apple");
  expect(detectSource("x@notapple.com", "receipt")).toBe("unknown");
  expect(detectSource("x@google.com", "Google Play subscription")).toBe("google_play");
  expect(detectSource("x@paypal.com", "receipt")).toBe("paypal");
});
test("duplicates require evidence of overlapping periods", () => {
  expect(
    overlaps(
      { charge_date: "2026-11-01", next_renewal_date: "2026-12-01" },
      { charge_date: "2026-11-10", next_renewal_date: "2026-12-10" },
    ),
  ).toBe(true);
  expect(
    overlaps(
      { charge_date: null, next_renewal_date: null },
      { charge_date: "2026-11-10", next_renewal_date: "2026-12-10" },
    ),
  ).toBe(false);
});
