import { test, expect } from "bun:test";
import { MICROSOFT_SCOPES, possibleDuplicate, OUTLOOK_RECEIPT_SEARCH } from "./mail-providers";
test("Outlook consent is read-only with refresh access", () => {
  expect(MICROSOFT_SCOPES).toContain("Mail.Read");
  expect(MICROSOFT_SCOPES).toContain("offline_access");
  expect(MICROSOFT_SCOPES).not.toContain("Mail.ReadWrite");
  expect(MICROSOFT_SCOPES).not.toContain("Mail.Send");
});
test("same merchant in different accounts with overlapping charges flags a possible duplicate", () => {
  const a = {
    id: "a",
    merchant: "Netflix",
    status: "active",
    billing_source: "direct",
    account_email: "a@gmail.com",
    charge_date: "2026-11-01",
    next_renewal_date: "2026-12-01",
  };
  expect(possibleDuplicate(a, { ...a, id: "b", account_email: "a@outlook.com" })).toBe(true);
  expect(possibleDuplicate(a, { ...a, id: "b" })).toBe(false);
  expect(
    possibleDuplicate(a, { ...a, id: "b", account_email: "a@outlook.com", charge_date: null }),
  ).toBe(false);
});
test("Outlook receipt search includes the requested subject keywords", () => {
  for (const word of [
    "receipt",
    "invoice",
    "subscription",
    "renewal",
    "renews",
    "your plan",
    "payment confirmation",
    "payment received",
    "order confirmation",
  ])
    expect(OUTLOOK_RECEIPT_SEARCH.includes(`subject:${word}`)).toBe(true);
});
