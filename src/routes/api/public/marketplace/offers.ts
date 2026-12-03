import { createFileRoute } from "@tanstack/react-router";

type Source = {
  id: "apple" | "youtube" | "spotify";
  url: string;
  expectedPrices: string[];
};

const SOURCES: Source[] = [
  {
    id: "apple",
    url: "https://www.apple.com/apple-music/",
    expectedPrices: ["$6.99", "$11.99", "$19.99"],
  },
  {
    id: "youtube",
    url: "https://www.youtube.com/premium/annual",
    expectedPrices: ["$8.99", "$15.99", "$159.99", "$26.99"],
  },
  {
    id: "spotify",
    url: "https://www.spotify.com/us/premium/",
    expectedPrices: ["$6.99", "$12.99", "$18.99", "$21.99"],
  },
];

async function checkSource(source: Source) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6_000);
  try {
    const response = await fetch(source.url, {
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "ValuLoop-OfferVerifier/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        id: source.id,
        status: "unavailable" as const,
        matchedPriceCount: 0,
        expectedPriceCount: source.expectedPrices.length,
      };
    }
    const html = await response.text();
    const matchedPriceCount = source.expectedPrices.filter((price) => html.includes(price)).length;
    return {
      id: source.id,
      status:
        matchedPriceCount === source.expectedPrices.length
          ? ("verified" as const)
          : ("reachable" as const),
      matchedPriceCount,
      expectedPriceCount: source.expectedPrices.length,
    };
  } catch {
    return {
      id: source.id,
      status: "unavailable" as const,
      matchedPriceCount: 0,
      expectedPriceCount: source.expectedPrices.length,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const Route = createFileRoute("/api/public/marketplace/offers")({
  server: {
    handlers: {
      GET: async () => {
        const sources = await Promise.all(SOURCES.map(checkSource));
        return Response.json(
          { checkedAt: new Date().toISOString(), sources },
          {
            headers: {
              "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
            },
          },
        );
      },
    },
  },
});
