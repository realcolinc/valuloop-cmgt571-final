import { test, expect } from "bun:test";
import { receiptText } from "./gmail-content.server";
test("HTML receipts become text without scripts or styles", () => {
  const data = btoa(
    "<style>bad</style><p>Subscription</p><p>Paid $18.00</p><script>bad()</script>",
  );
  expect(receiptText({ mimeType: "text/html", body: { data } })).toContain("Paid $18.00");
  expect(receiptText({ mimeType: "text/html", body: { data } })).not.toContain("bad");
});
test("plain alternative wins to avoid duplicate receipt amounts", () => {
  expect(
    receiptText({
      parts: [
        { mimeType: "text/plain", body: { data: btoa("Paid $18.00") } },
        { mimeType: "text/html", body: { data: btoa("<p>Paid $20.00</p>") } },
      ],
    }),
  ).toBe("Paid $18.00");
});
import { forwardedSender, receiptItems } from "./gmail-content.server";
test("Apple receipts split every explicitly recurring named item", () => {
  const items = receiptItems(
    "Apple receipt",
    "Weather Pro (Monthly)\n$4.99\nRenews: November 27, 2026\nFocus Timer (Yearly)\n$19.99\nRenews: November 27, 2027",
  );
  expect(items).toHaveLength(2);
  expect(items[0]?.body).toContain("$4.99");
  expect(items[0]?.body).not.toContain("$19.99");
});
test("Chinese HTML table cells remain readable", () => {
  const html = "<table><tr><td>每月</td><td>USD 20.00</td></tr></table>";
  const bytes = new TextEncoder().encode(html);
  const data = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  expect(receiptText({ mimeType: "text/html", body: { data } })).toContain("每月 USD 20.00");
});
test("forwarded mail uses original sender only with a forwarded marker", () => {
  expect(
    forwardedSender(
      "me@example.com",
      "Forwarded message\nFrom: billing@netflix.com\nSubscription receipt",
    ),
  ).toBe("billing@netflix.com");
  expect(forwardedSender("me@example.com", "From: billing@netflix.com")).toBe("me@example.com");
});
test("multi-item receipts preserve each explicitly priced recurring line", () => {
  const items = receiptItems(
    "Receipt",
    "Netflix monthly $19.00\nSpotify monthly $10.00\nCharge date: Nov 1, 2026",
  );
  expect(items).toHaveLength(2);
  expect(items[0]?.body).toContain("Netflix monthly $19.00");
  expect(items[1]?.body).toContain("Spotify monthly $10.00");
  expect(receiptItems("Receipt", "Total $29.00\nNetflix\nSpotify")).toHaveLength(1);
});
