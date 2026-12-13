import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "./I18nProvider";
import { LANGUAGES } from "./languages";

/** Flag + language dropdown. */
export function LanguageSwitcher({ className, compact = false, openUp = false }: { className?: string; compact?: boolean; openUp?: boolean }) {
  const { lang, language, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative text-foreground", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language")}
        className="flex h-9 items-center gap-1.5 rounded-full border bg-card px-2.5 text-sm font-semibold transition hover:border-primary/50"
      >
        <img src={language.flag} alt="" className="h-3.5 w-5 rounded-[2px] object-cover shadow-sm" />
        {!compact && <span className="max-w-[90px] truncate">{language.label}</span>}
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition", open && "rotate-180")} />
      </button>

      {open && (
        <ul role="listbox" className={cn("absolute end-0 z-50 w-60 animate-fade-up overflow-hidden rounded-xl border bg-popover p-1 shadow-lift [animation-duration:150ms]", openUp ? "bottom-11" : "top-11")}>
          <li className="flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Globe className="h-3.5 w-3.5" /> {t("language")}
          </li>
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                role="option"
                aria-selected={l.code === lang}
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm transition hover:bg-accent", l.code === lang && "bg-accent")}
              >
                <img src={l.flag} alt="" className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-sm" />
                <span className="flex-1">
                  <span className="block font-semibold" dir={l.dir}>
                    {l.label}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    {l.english} · {l.country}
                  </span>
                </span>
                {l.code === lang && <Check className="h-4 w-4 text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
