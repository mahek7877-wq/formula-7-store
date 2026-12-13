import { discountPercent } from "@/lib/pricing";
import { cn, formatINR } from "@/lib/utils";
import { useI18n } from "@/i18n/I18nProvider";

export function Price({ price, mrp, size = "md" }: { price: number; mrp: number | null; size?: "md" | "lg" }) {
  const off = discountPercent(price, mrp);
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-extrabold tracking-tight", size === "lg" ? "text-3xl" : "text-2xl")}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <span className="text-sm text-muted-foreground line-through">{formatINR(mrp!)}</span>
          <span className="text-sm font-bold text-gold-ink">{t("percentOff", { n: off })}</span>
        </>
      )}
    </div>
  );
}
