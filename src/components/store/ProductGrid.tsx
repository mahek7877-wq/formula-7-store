import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CategoryFilter, Product } from "@/types/store";
import { useStoreSettings } from "@/hooks/useStore";
import { formatINR } from "@/lib/utils";
import { ProductCard } from "./ProductCard";
import { useI18n, categoryKey } from "@/i18n/I18nProvider";

interface Props {
  products: Product[];
  loading: boolean;
  category: CategoryFilter;
  query: string;
  onReset: () => void;
  onDetails: (p: Product) => void;
}

export function ProductGrid({ products, loading, category, query, onReset, onDetails }: Props) {
  const s = useStoreSettings();
  const { t } = useI18n();
  const heading = query ? t("resultsFor", { q: query }) : category === "All" ? t("shopBestsellers") : categoryKey(category) ? t(categoryKey(category)!) : category;

  return (
    <section id="shop" className="container scroll-mt-40 py-14 md:py-20">
      <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">{t("storeLabel", { store: s.store_name })}</p>
          <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{heading}</h2>
          <span className="mt-3 block h-1 w-20 rounded-full bg-gold-gradient" />
        </div>
        <p className="text-sm text-muted-foreground">
          {t("productsCount", { n: products.length })} • {t("freeDeliveryAbove", { amount: formatINR(s.free_shipping_threshold) })}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[420px] animate-pulse rounded-2xl border bg-card" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card py-16 text-center">
          <SearchX className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">{t("noProducts")}</p>
          <p className="text-sm text-muted-foreground">{t("tryDifferent")}</p>
          <Button variant="outline" className="mt-5" onClick={onReset}>
            {t("showAll")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} onDetails={onDetails} />
          ))}
        </div>
      )}
    </section>
  );
}
