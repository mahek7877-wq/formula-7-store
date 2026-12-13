import { useEffect, useState } from "react";
import { BadgeCheck, Clock, Leaf, PackageCheck, ShoppingBag, Truck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { Product } from "@/types/store";
import { useStoreSettings } from "@/hooks/useStore";
import { cn, formatINR } from "@/lib/utils";
import { useCheckout } from "@/context/CheckoutContext";
import { ProductImage } from "./ProductImage";
import { Price } from "./Price";
import { BadgesCompact } from "./BadgeShowcase";
import { useI18n, categoryKey } from "@/i18n/I18nProvider";
import { DEFAULT_SETTINGS } from "@/data/defaults";

export function ProductDetailsDialog({ product, onOpenChange }: { product: Product | null; onOpenChange: (open: boolean) => void }) {
  const { buyNow } = useCheckout();
  const s = useStoreSettings();
  const { t } = useI18n();
  const days = s.delivery_estimate === DEFAULT_SETTINGS.delivery_estimate ? t("deliveryDefault") : s.delivery_estimate;
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [product?.id]);

  return (
    <Dialog open={!!product} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 p-0">
        {product && (
          <div className="grid md:grid-cols-[1fr_1.1fr]">
            {/* Gallery */}
            <div className="border-b p-4 md:border-b-0 md:border-e">
              <div className="relative aspect-square overflow-hidden rounded-xl border">
                <ProductImage product={product} src={product.images[active]} />
                {product.badge && (
                  <Badge variant="gold" className="absolute start-3 top-3 shadow-sm">
                    {product.badge}
                  </Badge>
                )}
              </div>
              {product.images.length > 1 && (
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                  {product.images.map((img, i) => (
                    <button
                      key={img + i}
                      onClick={() => setActive(i)}
                      className={cn("h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition", i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}
                      aria-label={`Photo ${i + 1}`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-5 p-6">
              <DialogHeader>
                {product.hindi_tagline && (
                  <p lang="hi" className="font-hindi text-base font-semibold text-primary">
                    {product.hindi_tagline}
                  </p>
                )}
                <DialogTitle className="pe-6 text-2xl">{product.name}</DialogTitle>
                <DialogDescription className="text-[15px] leading-relaxed">{product.description || product.short_description}</DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap gap-2">
                <Badge variant="brand">{categoryKey(product.category) ? t(categoryKey(product.category)!) : product.category}</Badge>
                {product.net_quantity && <Badge variant="outline">{t("net", { q: product.net_quantity })}</Badge>}
                {!product.in_stock && <Badge variant="destructive">{t("outOfStock")}</Badge>}
              </div>

              {product.ingredients.length > 0 && (
                <section>
                  <h4 className="mb-2 flex items-center gap-2 text-sm font-bold">
                    <Leaf className="h-4 w-4 text-primary" /> {t("keyIngredients")}
                  </h4>
                  <ul className="flex flex-wrap gap-1.5">
                    {product.ingredients.map((ing) => (
                      <li key={ing} className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium">
                        {ing}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h4 className="mb-2 flex items-center gap-2 text-sm font-bold">
                  <Clock className="h-4 w-4 text-primary" /> {t("howToUse")}
                </h4>
                <p className="text-sm leading-relaxed text-muted-foreground">{product.how_to_use || t("howToUseFallback")}</p>
              </section>

              <section className="rounded-xl border bg-brand-soft/60 p-4">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <BadgeCheck className="h-4 w-4 text-primary" /> {t("qualityTrust")}
                </h4>
                <BadgesCompact />
              </section>

              <div className="grid gap-1.5 text-sm">
                <p className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-primary" /> {t("deliveryIn", { days })}
                </p>
                <p className="flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-primary" /> {t("discreetFreeAbove", { amount: formatINR(s.free_shipping_threshold) })}
                </p>
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-4">
                <Price price={product.price} mrp={product.mrp} size="lg" />
                <Button
                  size="lg"
                  disabled={!product.in_stock}
                  onClick={() => {
                    onOpenChange(false);
                    buyNow(product.id);
                  }}
                >
                  <ShoppingBag /> {product.in_stock ? t("buyNow") : t("soldOut")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
