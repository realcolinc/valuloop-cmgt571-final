import { test, expect } from "bun:test";
import {
  cleanSubscriptionIdentity,
  receiptNumber,
  homeCharges,
  sortCharges,
  mayRefreshReceipt,
} from "./subscription-identity";
test("sync leaves cancelled and excluded records settled", () => {
  expect(mayRefreshReceipt("cancelled")).toBe(false);
  expect(mayRefreshReceipt("excluded")).toBe(false);
  expect(mayRefreshReceipt("active")).toBe(true);
  expect(mayRefreshReceipt("needs_review")).toBe(true);
});
test("Lovable receipt numbers collapse to one service identity", () => {
  expect(cleanSubscriptionIdentity("Lovable Labs Incorporated #2731-0742-2036", null)).toEqual({
    merchant: "Lovable",
    plan: null,
  });
  expect(cleanSubscriptionIdentity("Lovable Labs Incorporated #2611-6687-6651", null)).toEqual({
    merchant: "Lovable",
    plan: null,
  });
});
test("bilibili keeps the app identity and monthly plan", () => {
  expect(cleanSubscriptionIdentity("高档充电P9-2连续包月", null)).toEqual({
    merchant: "bilibili",
    plan: "高档充电 (Monthly)",
  });
});
test("receipt identifiers are extracted independently from names", () => {
  expect(receiptNumber("Invoice number: 2731-0742-2036")).toBe("2731-0742-2036");
  expect(cleanSubscriptionIdentity("Example #2731-0742-2036", null).merchant).toBe("Example");
});
const charges = [
  { id: "youtube", next_renewal_date: "2026-11-17", pinned_to_home: false },
  { id: "claude", next_renewal_date: "2026-11-27", pinned_to_home: false },
  { id: "lovable", next_renewal_date: "2026-11-29", pinned_to_home: false },
  { id: "spotify", next_renewal_date: "2026-12-09", pinned_to_home: true },
];
test("Home reserves a slot for pinned Spotify then sorts three rows by date", () => {
  expect(homeCharges(charges).map((s) => s.id)).toEqual(["youtube", "claude", "spotify"]);
});
test("View all retains every row in date order regardless of pins", () => {
  expect(sortCharges(charges).map((s) => s.id)).toEqual([
    "youtube",
    "claude",
    "lovable",
    "spotify",
  ]);
});
test("more than three pins select the earliest three without expanding Home", () => {
  expect(
    homeCharges(charges.map((s) => ({ ...s, pinned_to_home: true }))).map((s) => s.id),
  ).toEqual(["youtube", "claude", "lovable"]);
});
