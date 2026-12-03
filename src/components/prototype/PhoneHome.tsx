import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Check,
  Image,
  Mail,
  MessageCircle,
  Music,
  Phone,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { BrandLogo, ValuLoopMark } from "./Brand";
import { cn } from "@/lib/utils";

type Notice = "renewal" | "duplicate" | null;
type Mode = "home" | "chatgpt";
export type DisplayTheme = "dark" | "light";
export type PhoneRenewal = {
  id: string;
  name: string;
  amount: string;
  chargeDate: string;
  relative: string;
  moreInsights: number;
};
export type PhoneWidgetKind =
  "renewal-small" | "spending-small" | "renewal-wide" | "subscriptions-wide";
export type PhoneWidgetData = {
  monthlySpend: string;
  subscriptionCount: number;
};
type SystemApp = { name: string; Icon: typeof Phone; bg: string; glyph?: string };

const SYS_FONT: CSSProperties = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif',
};
const gradient = (a: string, b: string) => `linear-gradient(180deg, ${a}, ${b})`;
const SYSTEM_APPS: SystemApp[] = [
  { name: "Photos", Icon: Image, bg: gradient("#FFFFFF", "#ECECEC"), glyph: "#F28B30" },
  { name: "Calendar", Icon: CalendarDays, bg: gradient("#FFFFFF", "#ECECEC"), glyph: "#FF3B30" },
  { name: "Camera", Icon: Camera, bg: gradient("#A7A7AC", "#5B5B60") },
  { name: "Wallet", Icon: Wallet, bg: gradient("#343438", "#050505") },
  { name: "App Store", Icon: ShoppingBag, bg: gradient("#38A9FF", "#0877E8") },
  { name: "Settings", Icon: Settings, bg: gradient("#A1A1A6", "#66666B") },
];
const DOCK: SystemApp[] = [
  { name: "Phone", Icon: Phone, bg: gradient("#5EEA7D", "#20B945") },
  { name: "Messages", Icon: MessageCircle, bg: gradient("#5EEA7D", "#20B945") },
  { name: "Mail", Icon: Mail, bg: gradient("#4DB2FF", "#176EF1") },
  { name: "Music", Icon: Music, bg: gradient("#FF6679", "#EF2144") },
];

function useClock() {
  const [time, setTime] = useState("9:41");
  useEffect(() => {
    const update = () => {
      const d = new Date();
      setTime(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`);
    };
    update();
    const id = setInterval(update, 15000);
    return () => clearInterval(id);
  }, []);
  return time;
}

function StatusIcons({ theme }: { theme: DisplayTheme }) {
  return (
    <span
      className={cn("flex items-center gap-[5px]", theme === "dark" ? "text-white" : "text-black")}
    >
      <svg width="18" height="11" viewBox="0 0 18 11" aria-hidden>
        <g fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="6" rx="1" />
          <rect x="10" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="15" y="0" width="3" height="11" rx="1" />
        </g>
      </svg>
      <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden>
        <path
          fill="currentColor"
          d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8 .5C5.2.5 2.6 1.6.8 3.4L2 4.6a8.5 8.5 0 0 1 6-2.4Zm0 3.3c1.4 0 2.6.5 3.6 1.4l1.2-1.2A6.8 6.8 0 0 0 8 3.8c-1.9 0-3.6.7-4.8 1.9l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c-.5 0-1 .2-1.3.5L8 10.6l1.3-1.3c-.3-.3-.8-.5-1.3-.5Z"
        />
      </svg>
      <svg width="27" height="13" viewBox="0 0 27 13" aria-hidden>
        <rect
          x="0.5"
          y="0.5"
          width="23"
          height="12"
          rx="3.8"
          fill="rgba(255,255,255,.28)"
          stroke="currentColor"
        />
        <rect x="2" y="2" width="17" height="9" rx="2.5" fill="currentColor" />
        <path
          d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z"
          fill="currentColor"
          fillOpacity=".55"
        />
      </svg>
    </span>
  );
}

function StatusBar({ time, theme }: { time: string; theme: DisplayTheme }) {
  return (
    <div
      className={cn(
        "relative z-20 flex h-[54px] shrink-0 items-center justify-between px-8 pt-1 text-[15px] font-semibold tracking-tight",
        theme === "dark" ? "text-white" : "text-black",
      )}
    >
      <span className="w-[54px] text-center tabular-nums">{time}</span>
      <div
        aria-hidden
        className="absolute left-1/2 top-[8px] h-[29px] w-[112px] -translate-x-1/2 rounded-full bg-black sm:hidden"
      />
      <StatusIcons theme={theme} />
    </div>
  );
}

function VLIcon({ size = 56, radius = 14 }: { size?: number; radius?: number }) {
  return (
    <div
      className="grid place-items-center overflow-hidden bg-black shadow-[0_2px_9px_rgba(0,0,0,.28)]"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <ValuLoopMark className="size-full" />
    </div>
  );
}

function SystemIcon({ app, size = 56 }: { app: SystemApp; size?: number }) {
  const { Icon } = app;
  return (
    <div
      className="grid place-items-center shadow-[0_2px_8px_rgba(0,0,0,.35)]"
      style={{ width: size, height: size, borderRadius: size * 0.23, background: app.bg }}
    >
      <Icon
        className="size-[52%]"
        strokeWidth={2.1}
        style={{ color: app.glyph ?? "#fff" }}
        fill={app.glyph ? "none" : "rgba(255,255,255,.12)"}
      />
    </div>
  );
}

function PresentationIcon({
  kind,
  size = 56,
  badge,
}: {
  kind: "technical" | "iteration" | "trust" | "impact";
  size?: number;
  badge?: string;
}) {
  const backgrounds = {
    technical: "linear-gradient(145deg,#7367FF 0%,#4E8BFF 46%,#36D7EA 100%)",
    iteration: "linear-gradient(145deg,#FF8A45 0%,#FF4F72 52%,#B84CFF 100%)",
    trust: "linear-gradient(145deg,#17172B 0%,#6320A9 50%,#FF3D70 100%)",
    impact: "linear-gradient(145deg,#1058E8 0%,#00A7E8 52%,#54E5C0 100%)",
  } as const;
  const art =
    kind === "technical" ? (
      <>
        <path
          d="M18 31c0-7.2 5.8-13 13-13s13 5.8 13 13-5.8 13-13 13-13-5.8-13-13Z"
          fill="none"
          stroke="white"
          strokeWidth="3.1"
        />
        <path
          d="M22 33c5-8 12-10 20-4M21 27c6 1 12 5 16 12"
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeWidth="2.5"
          opacity=".9"
        />
        <circle cx="23" cy="25" r="2.4" fill="white" />
        <circle cx="39" cy="27" r="2.4" fill="white" />
        <circle cx="31" cy="40" r="2.4" fill="white" />
      </>
    ) : kind === "iteration" ? (
      <>
        <rect
          x="16"
          y="18"
          width="28"
          height="23"
          rx="6"
          fill="white"
          opacity=".35"
          transform="rotate(-9 30 30)"
        />
        <rect x="18" y="16" width="28" height="25" rx="6" fill="white" />
        <path
          d="M24 24h16M24 29h11M24 34h7"
          stroke="#E34B65"
          strokeLinecap="round"
          strokeWidth="2.6"
        />
        <path
          d="m40 11 1.2 3.3 3.3 1.2-3.3 1.2L40 20l-1.2-3.3-3.3-1.2 3.3-1.2L40 11Z"
          fill="white"
        />
      </>
    ) : kind === "trust" ? (
      <>
        <path
          d="M31 13 45 19v10c0 9-5.8 15.8-14 19-8.2-3.2-14-10-14-19V19l14-6Z"
          fill="white"
          opacity=".94"
        />
        <path d="m31 20-4 9h5l-3 11 8-13h-5l3-7h-4Z" fill="#7C23B8" />
        <path d="M18 43 44 17" stroke="#FF4A73" strokeLinecap="round" strokeWidth="3" />
      </>
    ) : (
      <>
        <path
          d="M17 39c4-12 8-17 15-17 6 0 7 6 13 6"
          fill="none"
          stroke="white"
          strokeDasharray="2 4"
          strokeLinecap="round"
          strokeWidth="3"
        />
        <circle cx="17" cy="39" r="4" fill="white" />
        <path
          d="M45 14c-5 0-9 3.8-9 8.5 0 6.1 9 14.5 9 14.5s9-8.4 9-14.5c0-4.7-4-8.5-9-8.5Z"
          fill="white"
        />
        <circle cx="45" cy="22.5" r="3.2" fill="#0F78E7" />
      </>
    );
  return (
    <div
      className="relative grid place-items-center overflow-hidden border border-white/25 shadow-[0_5px_16px_rgba(0,0,0,.35),inset_0_1px_0_rgba(255,255,255,.45)]"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.235,
        background: backgrounds[kind],
      }}
    >
      <svg viewBox="0 0 60 60" aria-hidden className="size-full">
        {art}
      </svg>
      <span className="pointer-events-none absolute inset-x-1.5 top-1 h-[42%] rounded-[45%] bg-gradient-to-b from-white/30 to-transparent blur-[1px]" />
      {badge && (
        <span className="absolute right-1.5 top-1.5 grid size-[18px] place-items-center rounded-full bg-black/85 text-[10px] font-black text-white ring-1 ring-white/70 shadow-md">
          {badge}
        </span>
      )}
    </div>
  );
}

function AppButton({
  name,
  icon,
  onClick,
  theme,
}: {
  name: string;
  icon: ReactNode;
  onClick?: (() => void) | undefined;
  theme: DisplayTheme;
}) {
  const C = onClick ? "button" : "div";
  return (
    <C
      onClick={onClick}
      className={cn(
        "flex w-[72px] flex-col items-center gap-[5px] transition-transform active:scale-90",
        theme === "dark" ? "text-white" : "text-black",
      )}
    >
      {icon}
      <span
        className={cn(
          "max-w-[76px] truncate text-[11.5px] font-medium leading-none",
          theme === "dark"
            ? "[text-shadow:0_1px_3px_rgba(0,0,0,.75)]"
            : "[text-shadow:0_1px_3px_rgba(255,255,255,.9)]",
        )}
      >
        {name}
      </span>
    </C>
  );
}

function IOSBanner({
  kind,
  onOpen,
  onClose,
  theme,
  renewal,
}: {
  kind: Exclude<Notice, null>;
  onOpen: () => void;
  onClose: () => void;
  theme: DisplayTheme;
  renewal?: PhoneRenewal | null;
}) {
  const duplicate = kind === "duplicate";
  return (
    <div className="absolute inset-x-3 top-[61px] z-50 ios-banner-in">
      <button
        onClick={onOpen}
        className={cn(
          "relative flex w-full items-start gap-2.5 rounded-[21px] px-3 py-[11px] text-left shadow-[0_12px_35px_rgba(0,0,0,.3)] backdrop-blur-2xl",
          theme === "dark"
            ? "border border-white/15 bg-[#181818]/95 text-white"
            : "border border-black/10 bg-white/95 text-black",
        )}
      >
        <span
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className={cn(
            "absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full text-xs font-bold",
            theme === "dark" ? "bg-[#262626] text-white/70" : "bg-[#E7E7E7] text-black/60",
          )}
        >
          ×
        </span>
        <VLIcon size={35} radius={9} />
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "flex items-center justify-between text-[11px]",
              theme === "dark" ? "text-white/55" : "text-black/50",
            )}
          >
            <b className="tracking-wide">VALULOOP</b>
            <span>now</span>
          </span>
          <span className="mt-0.5 block truncate text-[15px] font-semibold">
            {duplicate
              ? "Action Required"
              : renewal
                ? `${renewal.name} renews ${renewal.relative}`
                : "Renewal details unavailable"}
          </span>
          <span
            className={cn(
              "block text-[13px] leading-[1.25]",
              theme === "dark" ? "text-white/80" : "text-black/75",
            )}
          >
            {duplicate
              ? "Possible duplicate ChatGPT subscription. Tap to review before purchase."
              : renewal
                ? `${renewal.amount} will be charged on ${renewal.chargeDate}. Tap to review.`
                : "Open ValuLoop to sync your latest subscription receipts."}
          </span>
        </span>
      </button>
    </div>
  );
}

function Wallpaper({ theme }: { theme: DisplayTheme }) {
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 overflow-hidden transition-colors duration-500",
        theme === "dark" ? "bg-[#050706]" : "bg-[#EEF1EF]",
      )}
    >
      <div
        className={cn(
          "absolute -right-28 -top-24 h-[430px] w-[300px] rotate-[24deg] rounded-[48%]",
          theme === "dark"
            ? "border border-white/10 bg-gradient-to-br from-[#1b4b31] via-[#0c1a12] to-transparent shadow-[inset_20px_20px_70px_rgba(72,255,145,.12)]"
            : "border border-white/80 bg-gradient-to-br from-white via-[#DDE5DF] to-transparent shadow-[inset_20px_20px_70px_rgba(255,255,255,.9)]",
        )}
      />
      <div
        className={cn(
          "absolute -left-40 top-[310px] h-[480px] w-[410px] -rotate-[20deg] rounded-[48%]",
          theme === "dark"
            ? "border border-[#18E36E]/20 bg-gradient-to-br from-[#123521] via-[#07110b] to-[#020403] shadow-[inset_-10px_20px_80px_rgba(24,227,110,.12)]"
            : "border border-[#18E36E]/30 bg-gradient-to-br from-[#D7F4E1] via-[#F5F7F5] to-white shadow-[inset_-10px_20px_80px_rgba(24,227,110,.12)]",
        )}
      />
      <div
        className={cn(
          "absolute -right-44 bottom-[-120px] h-[500px] w-[430px] rotate-[18deg] rounded-[50%]",
          theme === "dark"
            ? "border border-white/10 bg-gradient-to-tl from-[#183d29] via-[#07110b] to-transparent"
            : "border border-black/5 bg-gradient-to-tl from-[#C8D1CB] via-[#F8FAF8] to-transparent",
        )}
      />
    </div>
  );
}

function ValuLoopWidget({
  kind,
  renewal,
  data,
  editing,
  onOpen,
  onRemove,
  preview = false,
}: {
  kind: PhoneWidgetKind;
  renewal: PhoneRenewal | null;
  data: PhoneWidgetData;
  editing?: boolean;
  onOpen: () => void;
  onRemove?: () => void;
  preview?: boolean;
}) {
  const small = kind.endsWith("small");
  const green = kind === "renewal-small" || kind === "renewal-wide";
  const openLabel = kind.includes("renewal")
    ? "Open next renewal in ValuLoop"
    : kind === "spending-small"
      ? "Open monthly subscription spending in ValuLoop"
      : "Open all subscriptions in ValuLoop";
  return (
    <div
      role={preview ? undefined : "button"}
      tabIndex={preview ? undefined : 0}
      aria-label={preview ? undefined : openLabel}
      onClick={preview ? undefined : onOpen}
      onKeyDown={
        preview
          ? undefined
          : (event) => {
              if (event.key === "Enter" || event.key === " ") onOpen();
            }
      }
      className={cn(
        "relative overflow-hidden rounded-[25px] p-3.5 text-left shadow-[0_12px_30px_rgba(0,0,0,.22)]",
        small ? "col-span-2 aspect-square" : "col-span-4 h-[148px]",
        green
          ? "bg-[#66E376] text-black"
          : "border border-white/15 bg-gradient-to-br from-[#171717] to-[#062511] text-white",
        preview && small && "w-full",
        editing && "ios-widget-jiggle",
      )}
    >
      <div
        aria-hidden
        className="absolute -right-12 -top-16 size-36 rounded-full bg-white/20 blur-2xl"
      />
      {editing && onRemove && (
        <button
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          aria-label="Remove ValuLoop widget"
          className="absolute left-2 top-2 z-20 grid size-6 place-items-center rounded-full bg-[#D7D7DC] text-lg font-medium text-black shadow-md"
        >
          −
        </button>
      )}
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em]">
          <ValuLoopMark className="size-4 rounded-[5px]" /> ValuLoop
        </span>
        {!small && (
          <span
            className={cn(
              "rounded-full px-2 py-1 text-[9px] font-extrabold",
              green ? "bg-black/10" : "bg-white/10",
            )}
          >
            Live from the app
          </span>
        )}
      </div>
      {kind === "spending-small" ? (
        <div className="relative mt-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55">
            Monthly subscriptions
          </p>
          <p className="mt-1 text-[27px] font-black leading-none tracking-tight">
            {data.monthlySpend}
          </p>
          <p className="mt-3 text-[11px] font-semibold text-white/65">
            {data.subscriptionCount} active · Tap for breakdown
          </p>
        </div>
      ) : kind === "subscriptions-wide" ? (
        <div className="relative mt-3 grid grid-cols-[1fr_auto] items-end gap-4">
          <div>
            <p className="text-[11px] font-bold text-white/55">Active subscriptions</p>
            <p className="mt-1 text-[28px] font-black leading-none">{data.subscriptionCount}</p>
            <p className="mt-2 text-[11px] font-semibold text-white/65">Tap to review every plan</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-white/55">Monthly total</p>
            <p className="mt-1 text-xl font-black text-[#66E376]">{data.monthlySpend}</p>
            {renewal && <p className="mt-2 text-[10px] text-white/55">Next: {renewal.name}</p>}
          </div>
        </div>
      ) : renewal ? (
        <>
          <p
            className={cn(
              "relative font-extrabold leading-[1.02] tracking-tight",
              small ? "mt-4 text-[17px]" : "mt-2 text-[21px]",
            )}
          >
            {small ? renewal.name : `${renewal.name} renews ${renewal.relative}`}
          </p>
          <p className={cn("relative mt-1 font-bold", small ? "text-[10px]" : "text-[11px]")}>
            {small
              ? `${renewal.relative} · ${renewal.amount}`
              : `${renewal.amount} will be charged on ${renewal.chargeDate}`}
          </p>
          <p
            className={cn(
              "relative font-extrabold",
              small
                ? "mt-4 text-[10px]"
                : "mt-3 inline-flex rounded-xl bg-black px-3 py-2 text-[11px] text-white",
            )}
          >
            Review renewal ›
          </p>
        </>
      ) : (
        <div className="relative mt-4">
          <p className="text-lg font-extrabold">Sync your subscriptions</p>
          <p className="mt-1 text-xs font-semibold text-black/65">
            ValuLoop needs a saved receipt with an upcoming renewal date.
          </p>
        </div>
      )}
    </div>
  );
}

function WidgetGallery({
  theme,
  renewal,
  data,
  onClose,
  onAdd,
}: {
  theme: DisplayTheme;
  renewal: PhoneRenewal | null;
  data: PhoneWidgetData;
  onClose: () => void;
  onAdd: (kind: PhoneWidgetKind) => void;
}) {
  const [selected, setSelected] = useState<PhoneWidgetKind>("renewal-small");
  const options: { kind: PhoneWidgetKind; label: string; size: string }[] = [
    { kind: "renewal-small", label: "Next Renewal", size: "Small" },
    { kind: "spending-small", label: "Monthly Spend", size: "Small" },
    { kind: "renewal-wide", label: "Renewal Details", size: "Medium" },
    { kind: "subscriptions-wide", label: "Subscription Summary", size: "Medium" },
  ];
  return (
    <div className="absolute inset-0 z-[90] flex items-end bg-black/35 backdrop-blur-md">
      <div
        className={cn(
          "w-full rounded-t-[34px] border-t px-4 pb-7 pt-3 shadow-[0_-20px_55px_rgba(0,0,0,.28)]",
          theme === "dark"
            ? "border-white/15 bg-[#171717] text-white"
            : "border-black/10 bg-[#F4F4F6] text-black",
        )}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-current opacity-20" />
        <div className="flex items-center justify-between">
          <button onClick={onClose} className="text-sm font-semibold text-[#18E36E]">
            Cancel
          </button>
          <h2 className="text-[17px] font-bold">Widget Gallery</h2>
          <span className="w-12" />
        </div>
        <div
          className={cn(
            "mt-3 flex h-10 items-center gap-2 rounded-xl px-3 text-sm",
            theme === "dark" ? "bg-white/10 text-white/55" : "bg-black/5 text-black/45",
          )}
        >
          <Search className="size-4" /> Search Widgets
        </div>
        <div className="mt-5 flex items-center gap-3">
          <VLIcon size={46} radius={12} />
          <div>
            <p className="font-bold">ValuLoop</p>
            <p className={cn("text-xs", theme === "dark" ? "text-white/50" : "text-black/50")}>
              Your next subscription decision at a glance
            </p>
          </div>
        </div>
        <div className="mt-4 max-h-[390px] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3">
            {options.map((option) => {
              const small = option.kind.endsWith("small");
              const active = selected === option.kind;
              return (
                <button
                  key={option.kind}
                  onClick={() => setSelected(option.kind)}
                  className={cn(
                    "relative rounded-[28px] border-2 p-2 text-left",
                    small ? "col-span-1" : "col-span-2",
                    active ? "border-[#18E36E]" : "border-transparent",
                  )}
                >
                  {active && (
                    <span className="absolute right-0 top-0 z-20 grid size-6 place-items-center rounded-full bg-[#18E36E] text-black shadow-lg">
                      <Check className="size-4" strokeWidth={3} />
                    </span>
                  )}
                  <ValuLoopWidget
                    kind={option.kind}
                    renewal={renewal}
                    data={data}
                    preview
                    onOpen={() => {}}
                  />
                  <span className="mt-2 block px-1 text-xs font-bold">{option.label}</span>
                  <span
                    className={cn(
                      "block px-1 text-[10px]",
                      theme === "dark" ? "text-white/45" : "text-black/45",
                    )}
                  >
                    {option.size}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <button
          onClick={() => onAdd(selected)}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#18E36E] font-bold text-black active:scale-[0.99]"
        >
          <Plus className="size-5" /> Add Widget
        </button>
      </div>
    </div>
  );
}

function HomeScreen({
  time,
  theme,
  notice,
  setNotice,
  renewal,
  widgetData,
  widgetAvailable,
  widgetKind,
  widgetSetupRequested,
  onWidgetAdded,
  onTheme,
  onOpenApp,
  onRenewalWidget,
  onRenewalNotice,
  onOpenSpending,
  onOpenSubscriptions,
  onDuplicate,
  onOpenChatGPT,
  onOpenAILab,
  onOpenBuildLog,
  onOpenBreakLab,
  onOpenImpact,
}: {
  time: string;
  theme: DisplayTheme;
  notice: Notice;
  setNotice: (n: Notice) => void;
  renewal: PhoneRenewal | null;
  widgetData: PhoneWidgetData;
  widgetAvailable: boolean;
  widgetKind: PhoneWidgetKind | null;
  widgetSetupRequested: boolean;
  onWidgetAdded: (kind: PhoneWidgetKind | null) => void;
  onTheme: () => void;
  onOpenApp: () => void;
  onRenewalWidget: () => void;
  onRenewalNotice: () => void;
  onOpenSpending: () => void;
  onOpenSubscriptions: () => void;
  onDuplicate: () => void;
  onOpenChatGPT: () => void;
  onOpenAILab: () => void;
  onOpenBuildLog: () => void;
  onOpenBreakLab: () => void;
  onOpenImpact: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const clearHold = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  useEffect(() => clearHold, []);
  const beginHold = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (editing || (event.target as HTMLElement).closest("button")) return;
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      setEditing(true);
      holdTimer.current = null;
    }, 650);
  };
  return (
    <>
      <Wallpaper theme={theme} />
      <div
        className="relative flex h-full flex-col"
        onPointerDown={beginHold}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        onPointerLeave={clearHold}
      >
        <StatusBar time={time} theme={theme} />
        {editing && (
          <div className="absolute inset-x-4 top-[57px] z-40 flex items-center justify-between">
            <button
              onClick={() => setGalleryOpen(true)}
              disabled={!widgetAvailable}
              className={cn(
                "flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold shadow-lg backdrop-blur-xl",
                theme === "dark" ? "bg-white/20 text-white" : "bg-white/80 text-black",
                !widgetAvailable && "opacity-45",
              )}
            >
              <Plus className="size-4" /> Add Widget
            </button>
            <button
              onClick={() => setEditing(false)}
              className="h-9 rounded-full bg-[#18E36E] px-4 text-xs font-bold text-black shadow-lg"
            >
              Done
            </button>
          </div>
        )}
        {widgetSetupRequested && widgetAvailable && !widgetKind && !editing && (
          <div className="pointer-events-none absolute inset-x-10 top-[62px] z-30 rounded-2xl bg-black/75 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xl backdrop-blur-xl">
            Touch and hold an empty area to edit the Home Screen.
          </div>
        )}
        {widgetKind && widgetAvailable && (
          <div className="grid grid-cols-4 gap-3 px-4 pt-3">
            <ValuLoopWidget
              kind={widgetKind}
              renewal={renewal}
              data={widgetData}
              editing={editing}
              onOpen={
                widgetKind.includes("renewal")
                  ? onRenewalWidget
                  : widgetKind === "spending-small"
                    ? onOpenSpending
                    : onOpenSubscriptions
              }
              onRemove={() => onWidgetAdded(null)}
            />
          </div>
        )}
        <div
          className={cn(
            "grid grid-cols-4 justify-items-center gap-y-4 px-4",
            widgetKind && widgetAvailable ? "mt-4" : "mt-3 pt-2",
            editing && "ios-icon-jiggle",
          )}
        >
          {SYSTEM_APPS.slice(0, 4).map((app) => (
            <AppButton
              key={app.name}
              name={app.name}
              icon={<SystemIcon app={app} />}
              theme={theme}
            />
          ))}
          <AppButton
            name="ChatGPT"
            onClick={onOpenChatGPT}
            theme={theme}
            icon={
              <span className="relative">
                <BrandLogo id="chatgpt" name="ChatGPT" size={56} />
                <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-[#FF3B30] text-[12px] font-bold text-white ring-2 ring-black/20">
                  1
                </span>
              </span>
            }
          />
          <AppButton name="ValuLoop" onClick={onOpenApp} icon={<VLIcon />} theme={theme} />
          <AppButton name="App Store" icon={<SystemIcon app={SYSTEM_APPS[4]!} />} theme={theme} />
          <AppButton
            name="Settings"
            onClick={onTheme}
            icon={<SystemIcon app={SYSTEM_APPS[5]!} />}
            theme={theme}
          />
          <AppButton
            name="How It Works"
            onClick={onOpenAILab}
            icon={<PresentationIcon kind="technical" badge="2" />}
            theme={theme}
          />
          <AppButton
            name="Why It Matters"
            onClick={onOpenImpact}
            icon={<PresentationIcon kind="impact" badge="3" />}
            theme={theme}
          />
          <AppButton
            name="Trust Lab"
            onClick={onOpenBreakLab}
            icon={<PresentationIcon kind="trust" badge="4" />}
            theme={theme}
          />
          <AppButton
            name="Build Story"
            onClick={onOpenBuildLog}
            icon={<PresentationIcon kind="iteration" />}
            theme={theme}
          />
        </div>
        <div className="mt-auto px-3 pb-[10px]">
          <div
            className={cn(
              "mx-auto mb-2 flex w-fit gap-1.5 rounded-full px-2.5 py-1.5 backdrop-blur",
              theme === "dark" ? "bg-black/25" : "bg-white/50",
            )}
          >
            <span
              className={cn("size-1.5 rounded-full", theme === "dark" ? "bg-white" : "bg-black")}
            />
            <span
              className={cn(
                "size-1.5 rounded-full",
                theme === "dark" ? "bg-white/35" : "bg-black/25",
              )}
            />
          </div>
          <div
            className={cn(
              "flex justify-around rounded-[31px] px-3 py-3 shadow-[0_10px_30px_rgba(0,0,0,.12)] backdrop-blur-2xl",
              theme === "dark"
                ? "border border-white/15 bg-white/[0.15]"
                : "border border-white/80 bg-white/55",
            )}
          >
            {DOCK.map((app) => (
              <SystemIcon key={app.name} app={app} size={54} />
            ))}
          </div>
          <div
            className={cn(
              "mx-auto mt-2 h-[5px] w-[134px] rounded-full",
              theme === "dark" ? "bg-white" : "bg-black",
            )}
          />
        </div>
      </div>
      {notice && (
        <IOSBanner
          kind={notice}
          theme={theme}
          renewal={renewal}
          onClose={() => setNotice(null)}
          onOpen={notice === "duplicate" ? onDuplicate : onRenewalNotice}
        />
      )}
      {galleryOpen && (
        <WidgetGallery
          theme={theme}
          renewal={renewal}
          data={widgetData}
          onClose={() => setGalleryOpen(false)}
          onAdd={(kind) => {
            onWidgetAdded(kind);
            setGalleryOpen(false);
            setEditing(false);
          }}
        />
      )}
    </>
  );
}

function ChatGPTPurchase({
  time,
  theme,
  notice,
  setNotice,
  onBack,
  onDuplicate,
}: {
  time: string;
  theme: DisplayTheme;
  notice: Notice;
  setNotice: (n: Notice) => void;
  onBack: () => void;
  onDuplicate: () => void;
}) {
  const [requested, setRequested] = useState(false);
  const subscribe = () => {
    setRequested(true);
    setNotice("duplicate");
  };
  return (
    <div
      className={cn(
        "ios-app-open relative flex h-full flex-col overflow-hidden transition-colors duration-500",
        theme === "dark" ? "bg-[#0D0D0D] text-white" : "bg-[#F6F7F6] text-black",
      )}
      style={{ transformOrigin: "17% 62%" }}
    >
      <div
        aria-hidden
        className={cn(
          "absolute -top-24 left-1/2 size-[340px] -translate-x-1/2 rounded-full blur-[110px]",
          theme === "dark" ? "bg-white/10" : "bg-black/5",
        )}
      />
      <StatusBar time={time} theme={theme} />
      <header
        className={cn(
          "relative flex h-12 items-center border-b px-3",
          theme === "dark" ? "border-white/10" : "border-black/10",
        )}
      >
        <button
          onClick={onBack}
          className={cn(
            "flex items-center gap-1 text-sm",
            theme === "dark" ? "text-white/75" : "text-black/65",
          )}
        >
          <ArrowLeft className="size-4" />
          Home
        </button>
        <p className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">ChatGPT</p>
      </header>
      <div className="relative flex flex-1 flex-col px-5 pb-5 pt-8">
        <BrandLogo id="chatgpt" name="ChatGPT" size={68} />
        <p
          className={cn(
            "mt-5 text-xs font-semibold uppercase tracking-[0.18em]",
            theme === "dark" ? "text-white/45" : "text-black/45",
          )}
        >
          Upgrade your plan
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">ChatGPT Pro</h1>
        <p
          className={cn(
            "mt-2 text-sm leading-relaxed",
            theme === "dark" ? "text-white/60" : "text-black/60",
          )}
        >
          Expanded access, higher limits, and advanced tools for demanding work.
        </p>
        <div
          className={cn(
            "mt-6 space-y-3 rounded-[24px] border p-4 text-sm shadow-[0_12px_30px_rgba(0,0,0,.08)]",
            theme === "dark" ? "border-white/10 bg-white/[0.05]" : "border-black/10 bg-white",
          )}
        >
          {[
            "Higher usage limits",
            "Access to advanced models",
            "Priority access during busy periods",
          ].map((item) => (
            <p key={item} className="flex items-center gap-2">
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-full text-xs font-bold",
                  theme === "dark" ? "bg-white text-black" : "bg-black text-white",
                )}
              >
                ✓
              </span>
              {item}
            </p>
          ))}
        </div>
        <div className="mt-auto">
          <div className="mb-3 flex items-baseline justify-between">
            <span className={cn("text-sm", theme === "dark" ? "text-white/55" : "text-black/55")}>
              Monthly subscription
            </span>
            <span className="text-2xl font-bold">
              $200.00
              <span
                className={cn(
                  "text-xs font-medium",
                  theme === "dark" ? "text-white/45" : "text-black/45",
                )}
              >
                /mo
              </span>
            </span>
          </div>
          <button
            onClick={subscribe}
            className={cn(
              "h-12 w-full rounded-2xl font-bold active:scale-[0.99]",
              theme === "dark" ? "bg-white text-black" : "bg-black text-white",
            )}
          >
            {requested ? "Waiting for ValuLoop review…" : "Subscribe with Apple"}
          </button>
          <p
            className={cn(
              "mt-3 text-center text-[10px] leading-relaxed",
              theme === "dark" ? "text-white/35" : "text-black/35",
            )}
          >
            You will review the final price and terms before confirming your purchase.
          </p>
        </div>
      </div>
      {notice === "duplicate" && (
        <IOSBanner
          theme={theme}
          kind="duplicate"
          onClose={() => setNotice(null)}
          onOpen={onDuplicate}
        />
      )}
    </div>
  );
}

export function PhoneHome({
  theme,
  renewal,
  widgetData,
  notificationsEnabled,
  widgetAvailable,
  widgetKind,
  widgetSetupRequested,
  notificationReplayToken,
  onWidgetAdded,
  onTheme,
  onRenewalNotification,
  onDuplicateNotification,
  onOpenApp,
  onOpenRenewal,
  onOpenSpending,
  onOpenSubscriptions,
  onOpenAILab,
  onOpenBuildLog,
  onOpenBreakLab,
  onOpenImpact,
}: {
  theme: DisplayTheme;
  renewal: PhoneRenewal | null;
  widgetData: PhoneWidgetData;
  notificationsEnabled: boolean;
  widgetAvailable: boolean;
  widgetKind: PhoneWidgetKind | null;
  widgetSetupRequested: boolean;
  notificationReplayToken: number;
  onWidgetAdded: (kind: PhoneWidgetKind | null) => void;
  onTheme: () => void;
  onRenewalNotification: () => void;
  onDuplicateNotification: () => void;
  onOpenApp: () => void;
  onOpenRenewal: () => void;
  onOpenSpending: () => void;
  onOpenSubscriptions: () => void;
  onOpenAILab: () => void;
  onOpenBuildLog: () => void;
  onOpenBreakLab: () => void;
  onOpenImpact: () => void;
}) {
  const time = useClock();
  const [mode, setMode] = useState<Mode>("home");
  const [notice, setNotice] = useState<Notice>(null);
  const hasRenewal = Boolean(renewal?.id);
  useEffect(() => {
    if (!notificationsEnabled || !hasRenewal) {
      setNotice((current) => (current === "renewal" ? null : current));
      return;
    }
    const id = window.setTimeout(() => setNotice("renewal"), 900);
    return () => clearTimeout(id);
  }, [hasRenewal, notificationsEnabled, notificationReplayToken]);
  return (
    <div
      className={cn(
        "absolute inset-0 z-50 overflow-hidden transition-colors duration-500",
        theme === "dark" ? "bg-black" : "bg-white",
      )}
      style={SYS_FONT}
    >
      {mode === "home" ? (
        <HomeScreen
          time={time}
          theme={theme}
          notice={notice}
          setNotice={setNotice}
          renewal={renewal}
          widgetData={widgetData}
          widgetAvailable={widgetAvailable}
          widgetKind={widgetKind}
          widgetSetupRequested={widgetSetupRequested}
          onWidgetAdded={onWidgetAdded}
          onTheme={onTheme}
          onOpenApp={onOpenApp}
          onRenewalWidget={onOpenRenewal}
          onRenewalNotice={onRenewalNotification}
          onOpenSpending={onOpenSpending}
          onOpenSubscriptions={onOpenSubscriptions}
          onOpenAILab={onOpenAILab}
          onOpenBuildLog={onOpenBuildLog}
          onOpenBreakLab={onOpenBreakLab}
          onOpenImpact={onOpenImpact}
          onDuplicate={onDuplicateNotification}
          onOpenChatGPT={() => {
            setNotice(null);
            setMode("chatgpt");
          }}
        />
      ) : (
        <ChatGPTPurchase
          time={time}
          theme={theme}
          notice={notice}
          setNotice={setNotice}
          onBack={() => {
            setNotice(null);
            setMode("home");
          }}
          onDuplicate={onDuplicateNotification}
        />
      )}
    </div>
  );
}
