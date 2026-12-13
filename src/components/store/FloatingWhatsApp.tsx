import { MessageCircle } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStore";
import { whatsappLink } from "@/utils/whatsapp";
import { useI18n } from "@/i18n/I18nProvider";

export function FloatingWhatsApp() {
  const s = useStoreSettings();
  const { t } = useI18n();
  return (
    <a
      href={whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, I have a question about your products.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("chatOnWhatsApp")}
      className="group fixed bottom-5 end-5 z-30 flex items-center gap-2 rounded-full bg-[#25D366] p-4 text-white shadow-lift transition-all hover:scale-105"
    >
      <MessageCircle className="h-6 w-6" />
      <span className="hidden pe-1 text-sm font-semibold sm:group-hover:inline">{t("chatWithUs")}</span>
    </a>
  );
}
