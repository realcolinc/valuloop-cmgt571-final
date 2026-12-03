import { parseHTML } from "linkedom";
export type GmailPart = {
  mimeType?: string | undefined;
  body?: { data?: string | undefined } | undefined;
  headers?: { name: string; value: string }[] | undefined;
  parts?: GmailPart[] | undefined;
};
function decode(value: string) {
  return new TextDecoder().decode(
    Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)),
  );
}
function parts(part: GmailPart, mime: string): string[] {
  return [
    ...(part.mimeType === mime && part.body?.data ? [decode(part.body.data)] : []),
    ...(part.parts ?? []).flatMap((p) => parts(p, mime)),
  ];
}
export function receiptText(part: GmailPart) {
  const plain = parts(part, "text/plain").join("\n");
  if (plain.trim()) return plain;
  const html = parts(part, "text/html").join("\n");
  if (!html) return "";
  const { document } = parseHTML(`<html><body>${html}</body></html>`);
  document.querySelectorAll("script,style,head,svg").forEach((e) => e.remove());
  document.querySelectorAll("td,th").forEach((e) => e.appendChild(document.createTextNode(" ")));
  document
    .querySelectorAll("br,p,div,tr,h1,h2,h3,li")
    .forEach((e) => e.appendChild(document.createTextNode("\n")));
  return document.body.textContent ?? "";
}
// Forwarded receipts retain their original sender as evidence, never as an auth identity.
export function forwardedSender(from: string, body: string) {
  if (
    !/(?:forwarded message|begin forwarded message|转发邮件|转寄邮件|^-{2,}\s*forwarded)/im.test(
      body,
    )
  )
    return from;
  return /^\s*(?:From|发件人|寄件者):?\s*[:：]?\s*(.+)$/im.exec(body)?.[1] ?? from;
}

const serviceNamePattern =
  "AppleCare\\+?|Apple Music|iCloud\\+?|TP-Link Tapo|Tapo Care|Claude|Anthropic|Duolingo|Headspace|ChatGPT|OpenAI|Netflix|Spotify|YouTube|Canva|Adobe|Amazon|Hulu|Disney\\+";

function serviceName(value: string) {
  const match = new RegExp(serviceNamePattern, "i").exec(value)?.[0];
  if (!match) return null;
  if (/^AppleCare/i.test(match)) return "AppleCare+";
  if (/^iCloud/i.test(match)) return "iCloud+";
  if (/^(?:TP-Link Tapo|Tapo Care)$/i.test(match)) return "TP-Link Tapo";
  return match;
}

// Split explicitly named recurring line items only when every item has its own unambiguous amount.
export function receiptItems(subject: string, body: string) {
  const lines = body
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const appleAnchors = lines.flatMap((line, i) =>
    /\((?:Monthly|Yearly|Annual|Weekly)\)|\b(?:Monthly|Yearly|Annual|Weekly)\s+Plan\b/i.test(line)
      ? [i]
      : [],
  );
  if (appleAnchors.length) {
    const appleItems = appleAnchors.flatMap((anchor, i) => {
      const previousAnchor = appleAnchors[i - 1] ?? -1;
      let start = anchor;
      for (
        let candidate = anchor;
        candidate > previousAnchor && candidate >= anchor - 5;
        candidate--
      ) {
        if (serviceName(lines[candidate] ?? "")) start = candidate;
      }
      const nextAnchor = appleAnchors[i + 1];
      let end = nextAnchor ?? lines.length;
      if (nextAnchor !== undefined) {
        for (
          let candidate = nextAnchor;
          candidate > anchor && candidate >= nextAnchor - 5;
          candidate--
        ) {
          if (serviceName(lines[candidate] ?? "")) end = candidate;
        }
      }
      const amountLine = lines.findIndex(
        (line, index) => index >= anchor && index < end && /(?:[$€£]|USD|EUR|GBP)\s*\d/.test(line),
      );
      if (amountLine >= 0) end = amountLine + 1;
      const itemBody = lines.slice(start, end).join("\n");
      const name = serviceName(itemBody);
      return name && /(?:[$€£]|USD|EUR|GBP)\s*\d/.test(itemBody)
        ? [{ subject: `${name} subscription receipt`, body: itemBody }]
        : [];
    });
    const distinct = new Set(appleItems.map((item) => serviceName(item.body)?.toLowerCase()));
    if (appleItems.length && distinct.size === appleItems.length) return appleItems;
  }
  const blocks = lines.map((line, i) =>
    /(?:monthly|yearly|annual|weekly|subscription|每月|年度)/i.test(line) &&
    !/(?:[$€£]|USD|EUR|GBP)\s*\d/.test(line)
      ? [lines[i - 1], line, lines[i + 1]].filter(Boolean).join(" ")
      : line,
  );
  const items = blocks.filter(
    (line) =>
      new RegExp(`(?:${serviceNamePattern})`, "i").test(line) &&
      /\b(monthly|yearly|annual|weekly|subscription)\b/i.test(line) &&
      /(?:[$€£]|USD|EUR|GBP)\s*\d/.test(line),
  );
  const distinct = new Set(items.map((line) => serviceName(line)?.toLowerCase()));
  return items.length > 1 && distinct.size === items.length
    ? items.map((line) => ({
        subject,
        body:
          line +
          "\n" +
          lines
            .filter((l) =>
              /^(?:charge date|payment date|paid on|next renewal|renewal date|renews|next charge):/i.test(
                l,
              ),
            )
            .join("\n"),
      }))
    : [{ subject, body }];
}
