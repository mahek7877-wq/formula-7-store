import { Headset, PackageSearch, Search, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type CategoryFilter } from "@/types/store";
import { useCheckout } from "@/context/CheckoutContext";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { useI18n, categoryKey } from "@/i18n/I18nProvider";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";

interface HeaderProps {
  query: string;
  onQueryChange: (q: string) => void;
  category: CategoryFilter;
  onCategoryChange: (c: CategoryFilter) => void;
  onTrackOrder: () => void;
  onSupport: () => void;
}

const scrollToShop = () => document.getElementById("shop")?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Header({ query, onQueryChange, category, onCategoryChange, onTrackOrder, onSupport }: HeaderProps) {
  const { itemCount, setOpen } = useCheckout();
  const { t } = useI18n();

  return (
    <header className="glass sticky top-0 z-40 border-b">
      <div className="container flex h-16 items-center gap-3">
        <Logo className="shrink-0" />

        <div className="relative ms-auto hidden max-w-sm flex-1 md:block">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              onQueryChange(e.target.value);
              if (e.target.value) scrollToShop();
            }}
            placeholder={t("searchPlaceholder")}
            className="h-10 rounded-full bg-muted/60 ps-9 pe-9"
            aria-label={t("searchShort")}
          />
          {query && (
            <button onClick={() => onQueryChange("")} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={t("clearSearch")}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <LanguageSwitcher compact className="sm:hidden" />
          <LanguageSwitcher className="hidden sm:block" />
          <Button variant="ghost" size="sm" onClick={onSupport} className="hidden lg:inline-flex">
            <Headset /> {t("freeConsultation")}
          </Button>
          <Button variant="ghost" size="sm" onClick={onTrackOrder} className="hidden sm:inline-flex">
            <PackageSearch /> {t("trackOrder")}
          </Button>
          <Button variant="ghost" size="icon" onClick={onTrackOrder} className="sm:hidden" aria-label={t("trackOrder")}>
            <PackageSearch />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="relative rounded-full" aria-label={`Cart, ${itemCount} items`}>
            <ShoppingBag />
            <span className="hidden sm:inline">{t("cart")}</span>
            {itemCount > 0 && (
              <span key={itemCount} className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 animate-pop-in place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-gold-foreground">
                {itemCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      <div className="container pb-2 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder={t("searchShort")} className="h-10 rounded-full bg-muted/60 ps-9" aria-label={t("searchShort")} />
        </div>
      </div>

      <nav className="container no-scrollbar flex gap-2 overflow-x-auto pb-3" aria-label="Product categories">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => {
              onCategoryChange(c);
              scrollToShop();
            }}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm",
              category === c ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
            aria-pressed={category === c}
          >
            {categoryKey(c) ? t(categoryKey(c)!) : c}
          </button>
        ))}
      </nav>
    </header>
  );
}
