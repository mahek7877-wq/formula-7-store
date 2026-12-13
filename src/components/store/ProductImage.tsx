import { useState } from "react";
import { Activity, Droplets, Leaf, Zap } from "lucide-react";
import type { Product } from "@/types/store";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Zap> = { "Stamina & Vitality": Zap, "Herbal Oils": Droplets, "Wellness Devices": Activity, "Joint Care": Leaf };

/** Shows the given image (or the product's first image), with a branded placeholder fallback. */
export function ProductImage({ product, src, className }: { product: Product; src?: string; className?: string }) {
  const url = src ?? product.images[0];
  const [failed, setFailed] = useState<string | null>(null);
  const Icon = ICONS[product.category] ?? Leaf;

  if (url && failed !== url) {
    return <img src={url} alt={product.name} loading="lazy" onError={() => setFailed(url)} className={cn("h-full w-full object-cover", className)} />;
  }
  return (
    <div className={cn("relative grid h-full w-full place-items-center overflow-hidden bg-gradient-to-br from-brand-soft via-card to-gold-soft", className)}>
      <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
      <div className="relative flex flex-col items-center gap-2 text-primary">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-primary/15 bg-card/80 shadow-soft">
          <Icon className="h-6 w-6" />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary/70">Formula 7</span>
      </div>
    </div>
  );
}
