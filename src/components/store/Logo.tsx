import { Link } from "react-router-dom";
import { useStoreSettings } from "@/hooks/useStore";
import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false, to = "/" }: { className?: string; inverted?: boolean; to?: string }) {
  const s = useStoreSettings();
  return (
    <Link to={to} className={cn("group flex items-center gap-2", className)} aria-label={`${s.store_name} home`}>
      {s.logo_url ? (
        <img src={s.logo_url} alt={s.store_name} className="h-10 w-auto max-w-[160px] object-contain" />
      ) : (
        <>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1C1408] font-display text-base font-extrabold shadow-sm ring-1 ring-[#D4AF37]/60 transition-transform group-hover:rotate-[-6deg]">
            <span className="text-gold-gradient">F7</span>
          </span>
          <span className="leading-none">
            <span className={cn("block font-display text-[18px] font-extrabold tracking-tight", inverted && "text-gold-gradient")}>{s.store_name}</span>
            <span className={cn("block text-[10px] font-medium uppercase tracking-[0.14em]", inverted ? "text-[#F3D27A]/70" : "text-primary")}>Herbal Wellness</span>
          </span>
        </>
      )}
    </Link>
  );
}
