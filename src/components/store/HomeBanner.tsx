import { Sparkles } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStore";

/** Full-width promo banner (desktop + optional mobile image), linked to banner_link. */
export function HomeBanner() {
  const s = useStoreSettings();
  if (!s.banner_enabled) return null;

  if (!s.banner_image_url) {
    // Show a hint only while developing; nothing on the live site
    if (!import.meta.env.DEV) return null;
    return (
      <div className="grid aspect-[21/9] max-h-[520px] w-full place-items-center bg-[#1C1408] bg-[radial-gradient(ellipse_at_70%_40%,rgba(212,175,55,.35),transparent_60%)] text-center">
        <div className="px-6">
          <p className="font-display text-3xl font-extrabold text-gold-gradient sm:text-5xl">Your Big Banner Here</p>
          <p className="mt-3 text-sm text-[#F3D27A]/80">Upload it in Admin → Homepage (recommended 1920×820, plus 1080×1350 for mobile)</p>
        </div>
      </div>
    );
  }

  const img = (
    <picture>
      {s.banner_mobile_image_url && <source media="(max-width: 767px)" srcSet={s.banner_mobile_image_url} />}
      <img src={s.banner_image_url} alt={s.store_name} className="block h-auto w-full" fetchPriority="high" />
    </picture>
  );

  const link = s.banner_link.trim();
  if (!link) return <div className="bg-[#1C1408]">{img}</div>;

  const isHash = link.startsWith("#");
  return (
    <a
      href={link}
      onClick={(e) => {
        if (!isHash) return;
        e.preventDefault();
        document.getElementById(link.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }}
      target={isHash ? undefined : "_blank"}
      rel={isHash ? undefined : "noopener noreferrer"}
      className="block bg-[#1C1408]"
      aria-label={s.store_name}
    >
      {img}
    </a>
  );
}

/** Scrolling gold strip under the banner. */
export function Ticker() {
  const s = useStoreSettings();
  const items = s.ticker_items.filter((x) => x.trim());
  if (!items.length) return null;
  const row = [...items, ...items, ...items];
  return (
    <div className="overflow-hidden border-y border-primary/30 bg-gold-gradient py-2.5 text-primary-foreground" aria-label="Highlights">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap hover:[animation-play-state:paused]" dir="ltr">
        {[row, row].map((r, k) => (
          <div key={k} className="flex gap-8" aria-hidden={k === 1}>
            {r.map((it, i) => (
              <span key={i} className="flex items-center gap-8 text-xs font-semibold uppercase tracking-wider sm:text-sm">
                {it}
                <Sparkles className="h-4 w-4 text-[#FFF3C4]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
