import { createFileRoute } from "@tanstack/react-router";
import { Prototype } from "@/components/prototype/Prototype";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ValuLoop — Your Email Subscription Copilot" },
      {
        name: "description",
        content:
          "Find subscriptions from Gmail and Outlook receipts, review evidence and track upcoming renewals with privacy-first controls.",
      },
      { property: "og:title", content: "ValuLoop — AI Subscription Copilot" },
      {
        property: "og:description",
        content:
          "Discover your subscriptions from Gmail and Outlook receipts, track renewal costs and approve every review.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Prototype,
});
