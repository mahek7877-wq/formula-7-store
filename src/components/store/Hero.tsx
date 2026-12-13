import { ArrowDown, Headset, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStoreSettings } from "@/hooks/useStore";
import { useI18n } from "@/i18n/I18nProvider";

export function Hero({ onSupport }: { onSupport: () => void }) {
  const s = useStoreSettings();
  const { t } = useI18n();
  if (!s.hero_enabled) return null;
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden />
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" aria-hidden />
      <div className="absolute -left-24 top-32 h-72 w-72 rounded-full bg-primary/15 blur-3xl" aria-hidden />

      <div className="container relative grid gap-10 py-12 md:py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
        <div className="animate-fade-up">
          {s.hero_badge && (
            <Badge variant="brand" className="mb-5 max-w-full whitespace-normal px-3 py-1 text-start leading-snug">
              <Leaf className="h-3.5 w-3.5 shrink-0" /> {s.hero_badge}
            </Badge>
          )}
          <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {s.hero_headline}
            {s.hero_highlight && (
              <>
                <br />
                <span className="text-gold-gradient">{s.hero_highlight}</span>
              </>
            )}
          </h1>
          {s.hero_subheadline && <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">{s.hero_subheadline}</p>}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" })}>
              {t("shopBestsellers")} <ArrowDown className="animate-bounce" />
            </Button>
            <Button size="lg" variant="outline" onClick={onSupport}>
              <Headset /> {t("freeGuidance")}
            </Button>
          </div>

          {s.hero_stats.length > 0 && (
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {s.hero_stats.map((st, i) => (
                <div key={i} className="rounded-2xl border bg-card/80 p-3 text-center shadow-soft backdrop-blur sm:p-4">
                  <dt className="sr-only">{st.label}</dt>
                  <dd className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">{st.value}</dd>
                  <dd className="mt-0.5 text-[11px] font-medium leading-tight text-muted-foreground sm:text-xs">{st.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="relative animate-fade-up [animation-delay:150ms]">
          {s.hero_image_url ? (
            <img src={s.hero_image_url} alt={`${s.store_name} products`} className="aspect-[4/3] w-full rounded-3xl border object-cover shadow-lift" />
          ) : (
            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl border bg-gradient-to-br from-brand-soft via-card to-gold-soft shadow-lift">
              <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
              <div className="relative text-center">
                <span className="mx-auto grid h-24 w-24 place-items-center rounded-3xl bg-[#1C1408] font-display text-4xl font-extrabold shadow-lift"><span className="text-gold-gradient">F7</span></span>
                <p className="mt-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary/80">{s.store_name}</p>
                <p className="mt-1 text-xs text-muted-foreground">Upload a hero image in Admin → Brand</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
