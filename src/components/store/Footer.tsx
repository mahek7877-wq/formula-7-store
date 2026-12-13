import { Headset, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { CATEGORIES, type CategoryFilter } from "@/types/store";
import { useStoreSettings } from "@/hooks/useStore";
import { whatsappLink } from "@/utils/whatsapp";
import { Logo } from "./Logo";
import { POLICY_KEYS, POLICY_TITLES, type PolicyKey } from "./PolicyDialog";
import { useI18n, categoryKey } from "@/i18n/I18nProvider";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";

interface FooterProps {
  onPolicy: (p: PolicyKey) => void;
  onCategory: (c: CategoryFilter) => void;
  onSupport: () => void;
}

export function Footer({ onPolicy, onCategory, onSupport }: FooterProps) {
  const s = useStoreSettings();
  const { t } = useI18n();
  return (
    <footer className="border-t-4 border-primary bg-[#1C1408] text-[#F5EBD0]">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm text-[#F5EBD0]/70">{s.hero_badge}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-[#F5EBD0]/80">
            {s.store_address && (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {s.store_address}
              </li>
            )}
            <li className="flex flex-wrap gap-x-2" dir="ltr">
              <Phone className="h-4 w-4 shrink-0" />
              <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="hover:text-[#D4AF37]">
                {s.phone_primary}
              </a>
              {s.phone_secondary && (
                <>
                  /
                  <a href={`tel:${s.phone_secondary.replace(/\s/g, "")}`} className="hover:text-[#D4AF37]">
                    {s.phone_secondary}
                  </a>
                </>
              )}
            </li>
            <li className="flex gap-2">
              <MessageCircle className="h-4 w-4 shrink-0" />
              <a href={whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}!`)} target="_blank" rel="noopener noreferrer" className="hover:text-[#D4AF37]">
                {t("chatOnWhatsApp")}
              </a>
            </li>
            <li className="flex gap-2">
              <Mail className="h-4 w-4 shrink-0" />
              <a href={`mailto:${s.support_email}`} className="hover:text-[#D4AF37]">
                {s.support_email}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#D4AF37]">{t("shop")}</h4>
          <ul className="mt-4 space-y-2 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <button
                  onClick={() => {
                    onCategory(c);
                    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-[#F5EBD0]/80 transition hover:text-[#D4AF37]"
                >
                  {c === "All" ? t("allProducts") : categoryKey(c) ? t(categoryKey(c)!) : c}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#D4AF37]">{t("helpPolicies")}</h4>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <button onClick={onSupport} className="inline-flex items-center gap-1.5 text-[#F5EBD0]/80 transition hover:text-[#D4AF37]">
                <Headset className="h-4 w-4" /> {t("freeConsultation")}
              </button>
            </li>
            {(Object.keys(POLICY_TITLES) as PolicyKey[]).map((key) => (
              <li key={key}>
                <button onClick={() => onPolicy(key)} className="text-[#F5EBD0]/80 transition hover:text-[#D4AF37]">
                  {t(POLICY_KEYS[key])}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/20 px-3 py-1 text-xs font-bold">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] text-gold-foreground">18+</span>
            {t("adultStore")}
          </div>
          <div className="mt-4">
            <LanguageSwitcher openUp />
          </div>
        </div>
      </div>

      <div className="border-t border-[#D4AF37]/10">
        <div className="container space-y-3 py-6 text-[11px] leading-relaxed text-[#F5EBD0]/55">
          <p>
            <strong className="text-[#F5EBD0]/75">{t("eighteenOnly")}</strong> <strong className="text-[#F5EBD0]/75">{t("nonReturnable")}</strong> {t("nonReturnableText")}
          </p>
          {s.footer_disclaimer && (
            <p>
              <strong className="text-[#F5EBD0]/75">{t("disclaimer")}</strong> {s.footer_disclaimer}
            </p>
          )}
          <p>
            © {new Date().getFullYear()} {s.store_name}. {t("rightsReserved")}
            {s.gstin && ` GSTIN: ${s.gstin}`}
          </p>
        </div>
      </div>
    </footer>
  );
}
