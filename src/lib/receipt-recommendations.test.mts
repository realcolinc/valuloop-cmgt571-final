import { test, expect } from "bun:test";
import { recommendation, decisionIsApproved, type ReceiptSubscription } from "./receipt-recommendations";
test("changing decisions require approval but Keep does not",()=>{
  for(const d of ["downgrade","pause","cancel"] as const){expect(decisionIsApproved(d,false)).toBe(false);expect(decisionIsApproved(d,true)).toBe(true);}
  expect(decisionIsApproved("keep",false)).toBe(true);
});
const base: ReceiptSubscription = {
  id: "a",
  merchant: "YouTube",
  plan_name: "YouTube Premium",
  amount: 1899,
  currency: "USD",
  billing_period: "monthly",
  period_days: null,
  category: "Streaming",
  status: "active",
  must_keep: false,
  context_purposes: [],
};
const prices = [
  {
    merchant: "YouTube",
    plan_name: "Individual",
    amount: 1599,
    currency: "USD",
    billing_period: "monthly",
    source_url: "https://www.youtube.com/premium",
  },
  {
    merchant: "Claude",
    plan_name: "Pro",
    amount: 2000,
    currency: "USD",
    billing_period: "monthly",
    source_url: "https://claude.com/pricing",
  },
  {
    merchant: "Spotify",
    plan_name: "Individual",
    amount: 1299,
    currency: "USD",
    billing_period: "monthly",
    source_url: "https://www.spotify.com/us/premium/",
  },
];
test("YouTube 18.99 vs 15.99 estimates up to 36 dollars yearly", () => {
  const r = recommendation(base, [base], prices);
  expect(r.impact).toBe(3600);
  expect(r.decision).toBe("downgrade");
});
test("Claude 20 dollars suggests Keep and zero savings", () => {
  const r = recommendation({ ...base, merchant: "Claude", amount: 2000 }, [], prices);
  expect(r.impact).toBe(0);
  expect(r.decision).toBe("keep");
});
test("Spotify 6.99 below standard suggests Keep and zero savings", () => {
  const r = recommendation({ ...base, merchant: "Spotify", amount: 699 }, [], prices);
  expect(r.impact).toBe(0);
  expect(r.decision).toBe("keep");
});
test("Must keep overrides a price change recommendation", () => {
  const r = recommendation({ ...base, must_keep: true }, [], prices);
  expect(r.decision).toBe("keep");
  expect(r.impact).toBe(0);
});
test("context raises score and same category overlap lowers it", () => {
  const plain = recommendation(base, [base], prices).score;
  expect(recommendation({ ...base, context_purposes: ["Work", "School"] }, [], prices).score).toBe(
    plain + 8,
  );
  expect(recommendation(base, [base, { ...base, id: "b" }], prices).score).toBe(plain - 10);
});
test("unknown price never produces invented savings", () => {
  expect(recommendation({ ...base, amount: null }, [], prices).impact).toBe(0);
});
