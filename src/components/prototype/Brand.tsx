import { Store, type LucideIcon } from "lucide-react";
import {
  siApple,
  siApplemusic,
  siBankofamerica,
  siDropbox,
  siDuolingo,
  siGoogleplay,
  siHeadspace,
  siIcloud,
  siNetflix,
  siNotion,
  siPaypal,
  siRobinhood,
  siSpotify,
  siYoutube,
  type SimpleIcon,
} from "simple-icons";
import { cn } from "@/lib/utils";

/** The user-supplied ValuLoop artwork, displayed directly without redrawing its mark. */
export function ValuLoopMark({ className }: { className?: string }) {
  return (
    <img
      src="/valuloop-logo.png"
      alt=""
      aria-hidden
      draggable={false}
      className={cn("select-none object-cover object-center", className)}
    />
  );
}

/** Brand logos (bundled locally from Simple Icons). Brands without an official SVG get a neutral category icon. */
type BrandIcon = Pick<SimpleIcon, "title" | "path" | "hex">;
type Brand = { icon: BrandIcon; dark?: boolean } | { fallback: LucideIcon };
const LOCAL_BRANDS: Record<"openai" | "canva" | "adobe", BrandIcon> = {
  openai: {
    title: "OpenAI",
    hex: "412991",
    path: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
  },
  canva: {
    title: "Canva",
    hex: "00C4CC",
    path: "M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zM6.962 7.68c.754 0 1.337.549 1.405 1.2.069.583-.171 1.097-.822 1.406-.343.171-.48.172-.549.069-.034-.069 0-.137.069-.206.617-.514.617-.926.548-1.508-.034-.378-.308-.618-.583-.618-1.2 0-2.914 2.674-2.674 4.629.103.754.549 1.646 1.509 1.646.308 0 .65-.103.96-.24.5-.264.799-.47 1.097-.8-.073-.885.704-2.046 1.851-2.046.515 0 .926.205.96.583.068.514-.377.582-.514.582s-.378-.034-.378-.17c-.034-.138.309-.07.275-.378-.035-.206-.24-.274-.446-.274-.72 0-1.131.994-1.029 1.611.035.275.172.549.447.549.205 0 .514-.31.617-.755.068-.308.343-.514.583-.514.102 0 .17.034.205.171v.138c-.034.137-.137.548-.102.651 0 .069.034.171.17.171.092 0 .436-.18.777-.459.117-.59.253-1.298.253-1.357.034-.24.137-.48.617-.48.103 0 .171.034.205.171v.138l-.136.617c.445-.583 1.097-.994 1.508-.994.172 0 .309.102.309.274 0 .103 0 .274-.069.446-.137.377-.309.96-.412 1.474 0 .137.035.274.207.274.171 0 .685-.206 1.096-.754l.007-.004c-.002-.068-.007-.134-.007-.202 0-.411.035-.754.104-.994.068-.274.411-.514.617-.514.103 0 .205.069.205.171 0 .035 0 .103-.034.137-.137.446-.24.857-.24 1.269 0 .24.034.582.102.788 0 .034.035.069.07.069.068 0 .548-.445.89-1.028-.308-.206-.48-.549-.48-.96 0-.72.446-1.097.858-1.097.343 0 .617.24.617.72 0 .308-.103.65-.274.96h.102a.77.77 0 0 0 .584-.24.293.293 0 0 1 .134-.117c.335-.425.83-.74 1.41-.74.48 0 .924.205.959.582.068.515-.378.618-.515.618l-.002-.002c-.138 0-.377-.035-.377-.172 0-.137.309-.068.274-.376-.034-.206-.24-.275-.446-.275-.686 0-1.13.891-1.028 1.611.034.275.171.583.445.583.206 0 .515-.308.652-.754.068-.274.343-.514.583-.514.103 0 .17.034.205.171 0 .069 0 .206-.137.652-.17.308-.171.48-.137.617.034.274.171.48.309.583.034.034.068.102.068.102 0 .069-.034.138-.137.138-.034 0-.068 0-.103-.035-.514-.205-.72-.548-.789-.891-.205.24-.445.377-.72.377-.445 0-.89-.411-.96-.926a1.609 1.609 0 0 1 .075-.649c-.203.13-.422.203-.623.203h-.17c-.447.652-.927 1.098-1.27 1.303a.896.896 0 0 1-.377.104c-.068 0-.171-.035-.205-.104-.095-.152-.156-.392-.193-.667-.481.527-1.145.805-1.453.805-.343 0-.548-.206-.582-.55v-.376c.102-.754.377-1.2.377-1.337a.074.074 0 0 0-.069-.07c-.24 0-1.028.824-1.166 1.373l-.103.445c-.068.309-.377.515-.582.515-.103 0-.172-.035-.206-.172v-.137l.046-.233c-.435.31-.87.508-1.075.508-.308 0-.48-.172-.514-.412-.206.274-.445.412-.754.412-.352 0-.696-.24-.862-.593-.244.275-.523.553-.852.764-.48.309-1.028.549-1.68.549-.582 0-1.097-.309-1.371-.583-.412-.377-.651-.96-.686-1.509-.205-1.68.823-3.84 2.4-4.8.378-.205.755-.343 1.132-.343zm9.77 3.291c-.104 0-.172.172-.172.343 0 .274.137.583.309.755a1.74 1.74 0 0 0 .102-.583c0-.343-.137-.515-.24-.515z",
  },
  adobe: {
    title: "Adobe",
    hex: "FF0000",
    path: "M13.966 22.624l-1.69-4.281H8.122l3.892-9.144 5.662 13.425zM8.884 1.376H0v21.248zm15.116 0h-8.884L24 22.624Z",
  },
};
const BRANDS: Record<string, Brand> = {
  chatgpt: { icon: LOCAL_BRANDS.openai },
  openai: { icon: LOCAL_BRANDS.openai },
  youtube: { icon: siYoutube },
  applemusic: { icon: siApplemusic },
  netflix: { icon: siNetflix },
  icloud: { icon: siIcloud },
  canva: { icon: LOCAL_BRANDS.canva },
  dropbox: { icon: siDropbox },
  notion: { icon: siNotion },
  adobe: { icon: LOCAL_BRANDS.adobe },
  headspace: { icon: siHeadspace },
  duolingo: { icon: siDuolingo },
  apple: { icon: siApple },
  googleplay: { icon: siGoogleplay },
  paypal: { icon: siPaypal },
  bankofamerica: { icon: siBankofamerica },
  robinhood: { icon: siRobinhood, dark: true },
  spotify: { icon: siSpotify },
};

/** Map a free-text source/account label to a brand key. */
export function brandKey(label: string | null | undefined): string | null {
  if (!label) return null;
  const l = label.toLowerCase();
  if (l.includes("apple")) return "apple";
  if (l.includes("google play")) return "googleplay";
  if (l.includes("paypal")) return "paypal";
  if (l.includes("bank of america")) return "bankofamerica";
  if (l.includes("robinhood")) return "robinhood";
  if (l.includes("openai")) return "openai";
  for (const k of ["netflix", "canva", "dropbox", "adobe", "notion"]) if (l.includes(k)) return k;
  return null;
}

export function BrandLogo({
  id,
  name,
  size = 40,
  className,
}: {
  id: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const b = id ? BRANDS[id] : undefined;
  const radius = Math.round(size * 0.28);
  const style = { width: size, height: size, borderRadius: radius };
  if (!b || "fallback" in b) {
    const Icon = b && "fallback" in b ? b.fallback : Store;
    return (
      <span
        role="img"
        aria-label={`${name} icon`}
        style={style}
        className={cn(
          "grid shrink-0 place-items-center border border-foreground/15 bg-card text-foreground",
          className,
        )}
      >
        <Icon style={{ width: size * 0.5, height: size * 0.5 }} />
      </span>
    );
  }
  return (
    <span
      style={style}
      className={cn(
        "grid shrink-0 place-items-center",
        b.dark ? "border border-foreground/15 bg-background" : "bg-foreground",
        className,
      )}
    >
      <svg
        role="img"
        aria-label={`${b.icon.title} logo`}
        viewBox="0 0 24 24"
        style={{ width: size * 0.6, height: size * 0.6 }}
      >
        <path d={b.icon.path} fill={`#${b.icon.hex}`} />
      </svg>
    </span>
  );
}
