import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Clock3,
  ExternalLink,
  GraduationCap,
  Info,
  Layers3,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { BrandLogo } from "./Brand";
import { cn } from "@/lib/utils";
import { money } from "./data";
import { useAccount } from "./Accounts";

type SourceId = "apple" | "youtube" | "spotify";

type Offer = {
  id: string;
  serviceId: string;
  serviceName: string;
  planName: string;
  eyebrow: string;
  monthlyCents: number;
  billedPrice: string;
  comparisonMonthlyCents: number;
  annualSavingsCents: number;
  eligibility: string;
  sourceId: SourceId;
  sourceName: string;
  sourceUrl: string;
  verifiedAt: string;
  evidence: string;
};

type SourceCheck = {
  id: SourceId;
  status: "verified" | "reachable" | "unavailable";
  matchedPriceCount: number;
  expectedPriceCount: number;
};

type BundlePackage = {
  id: string;
  name: string;
  eyebrow: string;
  description: string;
  monthlyCents: number;
  standaloneCents: number;
  eligibility: string;
  services: { id: string; name: string; plan: string }[];
  reason: string;
};

const OFFERS: Offer[] = [
  {
    id: "youtube-annual",
    serviceId: "youtube",
    serviceName: "YouTube Premium",
    planName: "Annual plan",
    eyebrow: "Best solo value",
    monthlyCents: 1333,
    billedPrice: "$159.99 billed yearly",
    comparisonMonthlyCents: 1599,
    annualSavingsCents: 3189,
    eligibility: "New individual subscribers",
    sourceId: "youtube",
    sourceName: "YouTube",
    sourceUrl: "https://www.youtube.com/premium/annual",
    verifiedAt: "2026-11-18T19:30:00-08:00",
    evidence: "Official US annual and monthly prices were compared on the same plan page.",
  },
  {
    id: "apple-student",
    serviceId: "applemusic",
    serviceName: "Apple Music",
    planName: "Student",
    eyebrow: "Student price",
    monthlyCents: 699,
    billedPrice: "$6.99 billed monthly",
    comparisonMonthlyCents: 1199,
    annualSavingsCents: 6000,
    eligibility: "Verified college students",
    sourceId: "apple",
    sourceName: "Apple",
    sourceUrl: "https://www.apple.com/apple-music/",
    verifiedAt: "2026-11-18T19:30:00-08:00",
    evidence: "Official US Student and Individual prices were compared on Apple Music.",
  },
  {
    id: "spotify-student",
    serviceId: "spotify",
    serviceName: "Spotify Premium",
    planName: "Student",
    eyebrow: "Alternative music plan",
    monthlyCents: 699,
    billedPrice: "$6.99 billed monthly",
    comparisonMonthlyCents: 1299,
    annualSavingsCents: 7200,
    eligibility: "Eligible college students",
    sourceId: "spotify",
    sourceName: "Spotify",
    sourceUrl: "https://www.spotify.com/us/premium/",
    verifiedAt: "2026-11-18T19:30:00-08:00",
    evidence: "Official US Student and Individual prices were compared on Spotify Premium.",
  },
];

const PACKAGES: BundlePackage[] = [
  {
    id: "creator-essentials",
    name: "Creator Essentials",
    eyebrow: "Three tools, one membership",
    description: "AI support, design, and editing for a single monthly price.",
    monthlyCents: 4499,
    standaloneCents: 5498,
    eligibility: "ValuLoop members · US preview",
    services: [
      { id: "chatgpt", name: "ChatGPT Plus", plan: "Individual" },
      { id: "canva", name: "Canva Pro", plan: "Individual" },
      { id: "adobe", name: "Adobe Express", plan: "Premium" },
    ],
    reason: "Designed for people currently paying for separate AI, design, and editing tools.",
  },
  {
    id: "stream-and-store",
    name: "Stream & Store",
    eyebrow: "Entertainment package",
    description: "Video, music, and cloud storage without three separate bills.",
    monthlyCents: 2999,
    standaloneCents: 3697,
    eligibility: "New or returning subscribers · US preview",
    services: [
      { id: "youtube", name: "YouTube Premium", plan: "Individual" },
      { id: "netflix", name: "Netflix", plan: "Standard with ads" },
      { id: "icloud", name: "iCloud+", plan: "200 GB" },
    ],
    reason: "Combines three common household subscriptions while keeping each service separate.",
  },
  {
    id: "student-starter",
    name: "Student Starter",
    eyebrow: "Verified student package",
    description: "Music, organization, and learning tools in one student plan.",
    monthlyCents: 2299,
    standaloneCents: 2998,
    eligibility: "Current college students · annual verification",
    services: [
      { id: "spotify", name: "Spotify Premium", plan: "Student" },
      { id: "notion", name: "Notion Plus", plan: "Education" },
      { id: "duolingo", name: "Super Duolingo", plan: "Individual" },
    ],
    reason: "Ranks student eligibility and recurring savings ahead of promotional claims.",
  },
];

const SOURCE_COUNT = new Set(OFFERS.map((offer) => offer.sourceId)).size;

function shortTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function PhoneOverlay({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  useEffect(() => setElement(document.getElementById("vl-overlay")), []);
  return element ? createPortal(children, element) : null;
}

export function MarketplaceScreen() {
  const { account } = useAccount();
  const username = account?.profile.username ?? "you";
  const [active, setActive] = useState<Offer | null>(null);
  const [activePackage, setActivePackage] = useState<BundlePackage | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedPackages, setSavedPackages] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [checks, setChecks] = useState<SourceCheck[]>([]);
  const [checkFailed, setCheckFailed] = useState(false);

  const refreshSources = useCallback(async () => {
    setChecking(true);
    setCheckFailed(false);
    try {
      const response = await fetch("/api/public/marketplace/offers", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Source check failed");
      const result = (await response.json()) as { checkedAt: string; sources: SourceCheck[] };
      setChecks(result.sources);
      setCheckedAt(result.checkedAt);
    } catch {
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refreshSources();
  }, [refreshSources]);

  const verifiedCount = checks.filter((source) => source.status === "verified").length;
  const currentStatus = useMemo(() => {
    if (checking) return "Checking official sources…";
    if (checkFailed) return "Using last verified prices";
    if (checkedAt && verifiedCount === SOURCE_COUNT)
      return `${verifiedCount}/${SOURCE_COUNT} sources matched`;
    if (checkedAt) return `${verifiedCount}/${SOURCE_COUNT} prices matched`;
    return "Last verified Nov 18";
  }, [checkedAt, checkFailed, checking, verifiedCount]);

  const recommendationMonthly = OFFERS[0].monthlyCents + OFFERS[1].monthlyCents;
  const recommendationComparison =
    OFFERS[0].comparisonMonthlyCents + OFFERS[1].comparisonMonthlyCents;
  const recommendationSavings = (recommendationComparison - recommendationMonthly) * 12;

  const toggleSaved = (offerId: string) => {
    setSaved((current) =>
      current.includes(offerId)
        ? current.filter((candidate) => candidate !== offerId)
        : [...current, offerId],
    );
  };

  const toggleSavedPackage = (packageId: string) => {
    setSavedPackages((current) =>
      current.includes(packageId)
        ? current.filter((candidate) => candidate !== packageId)
        : [...current, packageId],
    );
  };

  return (
    <>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between px-4 backdrop-blur-md">
        <h1 className="text-base font-semibold">Marketplace</h1>
        <button
          onClick={() => void refreshSources()}
          disabled={checking}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/45 bg-card px-3 text-[11px] font-bold text-primary disabled:opacity-60"
        >
          <RefreshCw className={cn("size-3.5", checking && "animate-spin")} />
          Check prices
        </button>
      </header>

      <div className="px-4 pt-1">
        <section className="relative overflow-hidden rounded-[26px] border border-primary/50 bg-card p-5 shadow-glow">
          <div
            aria-hidden
            className="absolute -right-10 -top-10 size-40 rounded-full bg-primary/16 blur-3xl"
          />
          <span className="relative inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-[11px] font-extrabold text-primary-foreground">
            <SearchCheck className="size-3.5" /> Verified offer finder
          </span>
          <h2 className="relative mt-3 text-[26px] font-extrabold leading-[1.05]">
            Compare the price,
            <br />
            not the promise.
          </h2>
          <p className="relative mt-2 max-w-[300px] text-sm leading-relaxed text-muted-foreground">
            Official prices, eligibility rules, and annual savings in one clear view.
          </p>
          <div className="relative mt-4 flex items-center justify-between rounded-2xl border border-foreground/10 bg-background/75 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "size-2 rounded-full",
                  checkFailed ? "bg-foreground/40" : "bg-primary shadow-glow",
                )}
              />
              <div>
                <p className="text-xs font-bold">{currentStatus}</p>
                <p className="text-[10px] text-muted-foreground">
                  {checkedAt ? `Checked ${shortTime(checkedAt)}` : "US prices · official pages"}
                </p>
              </div>
            </div>
            <ShieldCheck className="size-4 text-primary" />
          </div>
        </section>

        <div className="mb-2 mt-5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Best for {username}</h2>
          <span className="text-[11px] font-bold text-primary">2 official sources</span>
        </div>

        <section className="rounded-[24px] border border-primary bg-primary p-4 text-primary-foreground shadow-glow">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide opacity-70">
                Student entertainment switch
              </p>
              <h3 className="mt-1 text-xl font-extrabold">Annual video + student music</h3>
            </div>
            <div className="flex -space-x-2">
              <span className="rounded-[11px] ring-2 ring-primary">
                <BrandLogo id="youtube" name="YouTube Premium" size={36} />
              </span>
              <span className="rounded-[11px] ring-2 ring-primary">
                <BrandLogo id="applemusic" name="Apple Music" size={36} />
              </span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-black/15 px-3 py-2.5">
              <p className="text-[10px] font-semibold opacity-65">Effective monthly</p>
              <p className="mt-0.5 text-xl font-extrabold tabular-nums">
                {money(recommendationMonthly)}
              </p>
            </div>
            <div className="rounded-2xl bg-black/15 px-3 py-2.5">
              <p className="text-[10px] font-semibold opacity-65">Estimated annual savings</p>
              <p className="mt-0.5 text-xl font-extrabold tabular-nums">
                {money(recommendationSavings)}
              </p>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold">
            <GraduationCap className="size-3.5" /> Student verification required for Apple Music
          </p>
        </section>

        <div className="mb-2 mt-6 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Verified offers</h2>
          <span className="text-[11px] font-semibold text-muted-foreground">US pricing</span>
        </div>

        <div className="space-y-3">
          {OFFERS.map((offer) => {
            const source = checks.find((item) => item.id === offer.sourceId);
            const isSaved = saved.includes(offer.id);
            return (
              <button
                key={offer.id}
                onClick={() => setActive(offer)}
                className="block w-full rounded-[23px] border border-foreground/10 bg-card p-4 text-left shadow-card transition-colors hover:border-primary/45 hover:bg-muted/40"
              >
                <div className="flex items-start gap-3">
                  <BrandLogo id={offer.serviceId} name={offer.serviceName} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wide text-primary">
                          {offer.eyebrow}
                        </p>
                        <h3 className="text-base font-extrabold">{offer.serviceName}</h3>
                        <p className="text-xs text-muted-foreground">{offer.planName}</p>
                      </div>
                      <ChevronRight className="mt-1 size-4 shrink-0 text-primary" />
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xl font-extrabold tabular-nums text-primary">
                          {money(offer.monthlyCents)}
                          <span className="text-[10px] font-semibold text-muted-foreground">
                            /mo
                          </span>
                        </p>
                        <p className="text-[10px] text-muted-foreground">{offer.billedPrice}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">Save up to</p>
                        <p className="text-sm font-extrabold tabular-nums">
                          {money(offer.annualSavingsCents)}/yr
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-primary-soft px-3 py-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 font-bold">
                    {source?.status === "verified" ? (
                      <BadgeCheck className="size-3.5 text-primary" />
                    ) : (
                      <Clock3 className="size-3.5 text-primary" />
                    )}
                    {source?.status === "verified"
                      ? "Price snapshot matched"
                      : `Verified by ${offer.sourceName}`}
                  </span>
                  <span className="font-semibold text-muted-foreground">
                    {isSaved ? "Saved" : shortTime(offer.verifiedAt)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mb-2 mt-7 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">
              Cross-platform membership
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold">ValuLoop Packages</h2>
          </div>
          <span className="shrink-0 rounded-full border border-primary/40 bg-primary-soft px-2.5 py-1 text-[10px] font-bold text-primary">
            Package preview
          </span>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          Bundle subscriptions from different providers under one lower member price. Stand-alone
          prices remain visible so the savings are easy to check.
        </p>

        <div className="space-y-3">
          {PACKAGES.map((bundle) => {
            const monthlySavings = bundle.standaloneCents - bundle.monthlyCents;
            const isSaved = savedPackages.includes(bundle.id);
            return (
              <button
                key={bundle.id}
                onClick={() => setActivePackage(bundle)}
                className="block w-full overflow-hidden rounded-[24px] border border-primary/40 bg-card text-left shadow-card transition-colors hover:border-primary"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-primary">
                        {bundle.eyebrow}
                      </p>
                      <h3 className="mt-0.5 text-lg font-extrabold">{bundle.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {bundle.description}
                      </p>
                    </div>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-primary" />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex -space-x-2">
                      {bundle.services.map((service) => (
                        <span key={service.name} className="rounded-xl ring-2 ring-card">
                          <BrandLogo id={service.id} name={service.name} size={36} />
                        </span>
                      ))}
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold tabular-nums text-primary">
                        {money(bundle.monthlyCents)}
                        <span className="text-[10px] font-semibold text-muted-foreground">/mo</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground line-through">
                        {money(bundle.standaloneCents)} separately
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-primary/20 bg-primary-soft px-4 py-2.5 text-[10px]">
                  <span className="inline-flex items-center gap-1 font-bold text-primary">
                    <Layers3 className="size-3.5" /> Save {money(monthlySavings * 12)}/year
                  </span>
                  <span className="font-semibold text-muted-foreground">
                    {isSaved ? "Saved" : `${bundle.services.length} subscriptions`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-2xl border border-foreground/10 bg-card p-3 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />
          Official offer cards are checked against provider pages. ValuLoop Packages are a member
          bundle preview; availability and final package pricing depend on provider participation.
        </p>
      </div>

      {active && (
        <PhoneOverlay>
          <div className="absolute inset-0 z-50 flex flex-col justify-end">
            <button
              aria-label="Close offer"
              onClick={() => setActive(null)}
              className="absolute inset-0 bg-background/75 backdrop-blur-sm"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${active.serviceName} ${active.planName}`}
              className="relative max-h-[88%] overflow-y-auto rounded-t-[30px] border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrandLogo id={active.serviceId} name={active.serviceName} size={46} />
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-primary">
                      Verified offer
                    </p>
                    <h2 className="text-xl font-extrabold">{active.serviceName}</h2>
                    <p className="text-xs text-muted-foreground">{active.planName}</p>
                  </div>
                </div>
                <button
                  onClick={() => setActive(null)}
                  aria-label="Close"
                  className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-4 rounded-[22px] border border-primary/45 bg-primary-soft p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Effective monthly price
                </p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-primary">
                  {money(active.monthlyCents)}
                  <span className="text-xs font-bold text-muted-foreground">/month</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{active.billedPrice}</p>
              </div>

              <div className="mt-3 divide-y divide-foreground/10 rounded-2xl border border-foreground/10 bg-background text-sm">
                <div className="flex justify-between gap-4 px-3.5 py-3">
                  <span className="text-muted-foreground">Compared with</span>
                  <span className="text-right font-semibold">
                    {money(active.comparisonMonthlyCents)}/mo standard plan
                  </span>
                </div>
                <div className="flex justify-between gap-4 px-3.5 py-3">
                  <span className="text-muted-foreground">Estimated savings</span>
                  <span className="font-extrabold text-primary">
                    {money(active.annualSavingsCents)}/year
                  </span>
                </div>
                <div className="flex justify-between gap-4 px-3.5 py-3">
                  <span className="text-muted-foreground">Eligibility</span>
                  <span className="text-right font-semibold">{active.eligibility}</span>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-foreground/10 bg-background p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  <BadgeCheck className="size-4 text-primary" /> Why this price?
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {active.evidence}
                </p>
                <p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock3 className="size-3" /> Last verified {shortTime(active.verifiedAt)}
                </p>
              </div>

              <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
                ValuLoop never completes a purchase. You review eligibility and finish directly with{" "}
                {active.sourceName}.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => toggleSaved(active.id)}
                  className="h-12 rounded-2xl border border-primary bg-card px-2 text-sm font-bold"
                >
                  {saved.includes(active.id) ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="size-4" /> Saved
                    </span>
                  ) : (
                    "Save to compare"
                  )}
                </button>
                <button
                  onClick={() => window.open(active.sourceUrl, "_blank", "noopener,noreferrer")}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-primary px-2 text-sm font-bold text-primary-foreground"
                >
                  Official offer <ExternalLink className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </PhoneOverlay>
      )}

      {activePackage && (
        <PhoneOverlay>
          <div className="absolute inset-0 z-50 flex flex-col justify-end">
            <button
              aria-label="Close package"
              onClick={() => setActivePackage(null)}
              className="absolute inset-0 bg-background/75 backdrop-blur-sm"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={activePackage.name}
              className="relative max-h-[90%] overflow-y-auto rounded-t-[30px] border-t border-primary/40 bg-card p-5 pb-7 shadow-glow animate-in slide-in-from-bottom duration-300"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">
                    <Sparkles className="size-3.5" /> ValuLoop package preview
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold">{activePackage.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {activePackage.description}
                  </p>
                </div>
                <button
                  onClick={() => setActivePackage(null)}
                  aria-label="Close"
                  className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-4 overflow-hidden rounded-[22px] border border-primary/35 bg-background">
                {activePackage.services.map((service, index) => (
                  <div
                    key={service.name}
                    className={cn(
                      "flex items-center gap-3 px-3.5 py-3",
                      index < activePackage.services.length - 1 && "border-b border-foreground/10",
                    )}
                  >
                    <BrandLogo id={service.id} name={service.name} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold">{service.name}</p>
                      <p className="text-xs text-muted-foreground">{service.plan}</p>
                    </div>
                    <Check className="size-4 text-primary" />
                  </div>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-foreground/10 bg-background p-3">
                  <p className="text-[10px] font-semibold text-muted-foreground">
                    Separate subscriptions
                  </p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums line-through">
                    {money(activePackage.standaloneCents)}/mo
                  </p>
                </div>
                <div className="rounded-2xl border border-primary/40 bg-primary-soft p-3">
                  <p className="text-[10px] font-semibold text-muted-foreground">Package price</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-primary">
                    {money(activePackage.monthlyCents)}/mo
                  </p>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-primary/25 bg-background p-3.5">
                <p className="text-xs font-bold">Why ValuLoop matched this package</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {activePackage.reason}
                </p>
                <p className="mt-2 text-[10px] font-semibold text-primary">
                  Eligibility: {activePackage.eligibility}
                </p>
              </div>

              <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />
                This is a proposed ValuLoop member package, not a current provider checkout offer.
                Final availability and price require participating providers.
              </p>

              <button
                onClick={() => toggleSavedPackage(activePackage.id)}
                className="mt-5 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-glow"
              >
                {savedPackages.includes(activePackage.id) ? (
                  <>
                    <Check className="size-4" /> Saved to compare
                  </>
                ) : (
                  "Save package"
                )}
              </button>
            </div>
          </div>
        </PhoneOverlay>
      )}
    </>
  );
}
