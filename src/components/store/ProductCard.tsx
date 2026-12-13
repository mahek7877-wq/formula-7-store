import { Info, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/types/store";
import { useCheckout } from "@/context/CheckoutContext";
import { ProductImage } from "./ProductImage";
import { Price } from "./Price";
import { useI18n } from "@/i18n/I18nProvider";

export function ProductCard({ product, onDetails, index = 0 }: { product: Product; onDetails: (p: Product) => void; index?: number }) {
  const { buyNow } = useCheckout();
  const { t } = useI18n();
  const soldOut = !product.in_stock;

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="group flex animate-fade-up flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift"
    >
      <button onClick={() => onDetails(product)} className="relative aspect-[4/3] overflow-hidden" aria-label={t("viewDetailsOf", { name: product.name })}>
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]">
          <ProductImage product={product} />
        </div>
        {product.badge && (
          <Badge variant="gold" className="absolute start-3 top-3 shadow-sm">
            {product.badge}
          </Badge>
        )}
        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-foreground/80 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-background">{t("outOfStock")}</span>}
        {product.images.length > 1 && (
          <span className="absolute bottom-3 end-3 rounded-full bg-card/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground backdrop-blur">{t("morePhotos", { n: product.images.length - 1 })}</span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-5">
        {product.hindi_tagline && (
          <p lang="hi" className="font-hindi text-sm font-semibold text-primary">
            {product.hindi_tagline}
          </p>
        )}
        <h3 className="mt-1 text-lg font-bold leading-snug tracking-tight">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{product.short_description}</p>

        <div className="mt-auto pt-4">
          <div className="mb-3">
            <Price price={product.price} mrp={product.mrp} />
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button onClick={() => buyNow(product.id)} disabled={soldOut}>
              <ShoppingBag /> {soldOut ? t("soldOut") : t("buyNow")}
            </Button>
            <Button variant="outline" onClick={() => onDetails(product)}>
              <Info /> {t("details")}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
