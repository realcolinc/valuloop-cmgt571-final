import { expect, test } from "bun:test";
import { evaluateRiskClaim, validateRiskDataset, type RiskDataset } from "./risk-guardrails";

const data: RiskDataset = {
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

test("nonexistent subscriptions are blocked", () => {
  expect(evaluateRiskClaim(data, { subscriptionName: "Spotify" }).status).toBe("Blocked");
});

test("a transaction must belong to the referenced subscription", () => {
  expect(
    evaluateRiskClaim(data, { subscriptionName: "Adobe Photography Plan", transactionId: "amzn-1" })
      .status,
  ).toBe("Needs clarification");
});

test("amount and renewal mismatches are blocked", () => {
  expect(
    evaluateRiskClaim(data, {
      subscriptionName: "Adobe Photography Plan",
      amountCents: 2999,
      renewalDate: "2026-12-05",
    }).status,
  ).toBe("Blocked");
});

test("essential and recently used subscriptions require review", () => {
  expect(evaluateRiskClaim(data, { subscriptionName: "Adobe Photography Plan" }).status).toBe(
    "Needs review",
  );
});

test("one transaction is not enough to assert a subscription", () => {
  expect(evaluateRiskClaim(data, { transactionId: "amzn-1" }).status).toBe("Needs clarification");
});

test("unexpected input gets a clarification response", () => {
  expect(evaluateRiskClaim(data, {}).status).toBe("Needs clarification");
});

test("invalid dates, negative amounts, currencies and duplicate IDs are rejected", () => {
  const invalid: RiskDataset = {
    subscriptions: [
      {
        id: "bad",
        name: "Bad record",
        amountCents: -1,
        currency: "BTC",
        billingPeriod: "monthly",
        renewalDate: "2026-02-30",
      },
    ],
    transactions: [
      {
        id: "dup",
        merchant: "A",
        amountCents: 1,
        currency: "USD",
        subscriptionId: null,
        recurringEvidenceCount: 1,
      },
      {
        id: "dup",
        merchant: "B",
        amountCents: 1,
        currency: "USD",
        subscriptionId: null,
        recurringEvidenceCount: 1,
      },
    ],
  };
  expect(validateRiskDataset(invalid).length).toBeGreaterThanOrEqual(4);
});
