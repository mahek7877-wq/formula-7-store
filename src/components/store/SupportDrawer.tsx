import { useState, type FormEvent } from "react";
import { CheckCircle2, Headset, Loader2, Mail, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { useStoreSettings } from "@/hooks/useStore";
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import { submitTicket } from "@/lib/api";
import { whatsappLink } from "@/utils/whatsapp";
import { useI18n } from "@/i18n/I18nProvider";
import type { TKey } from "@/i18n/locales/en";

// Values are stored in English (for the admin inbox); labels are translated.
const TOPICS: [string, TKey][] = [
  ["Product Guidance", "topic_guidance"],
  ["Request a Callback", "topic_callback"],
  ["Order / Delivery Help", "topic_order"],
  ["Payment Issue", "topic_payment"],
  ["Other", "topic_other"],
];
const TIMES: [string, TKey][] = [
  ["Anytime", "time_any"],
  ["Morning (9am–12pm)", "time_morning"],
  ["Afternoon (12–4pm)", "time_afternoon"],
  ["Evening (4–8pm)", "time_evening"],
];

export function SupportDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useStoreSettings();
  const { t } = useI18n();
  const [form, setForm] = useState({ name: "", phone: "", topic: TOPICS[0][0], preferred_time: TIMES[0][0], order_number: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error(t("errName"));
    if (!/^[6-9]\d{9}$/.test(form.phone)) return toast.error(t("errPhone"));

    if (!isSupabaseConfigured) {
      window.open(
        whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, I'm ${form.name}.\nTopic: ${form.topic}\nPreferred time: ${form.preferred_time}\n${form.message}`),
        "_blank",
      );
      return;
    }
    setSending(true);
    try {
      await submitTicket({ ...form, name: form.name.trim(), message: form.message.trim().slice(0, 1000) });
      setSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("sendFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setTimeout(() => setSent(false), 300);
      }}
    >
      <SheetContent className="overflow-y-auto p-0 sm:max-w-[440px]">
        <div className="border-b px-5 py-4 pe-12">
          <SheetTitle className="flex items-center gap-2">
            <Headset className="h-5 w-5 text-primary" /> {t("supportTitle")}
          </SheetTitle>
          <SheetDescription>{t("supportSub", { store: s.store_name })}</SheetDescription>
        </div>

        <div className="space-y-5 p-5">
          <Button variant="whatsapp" size="lg" className="w-full" asChild>
            <a href={whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, I need product guidance.`)} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> {t("chatWhatsAppNow")}
            </a>
          </Button>

          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Separator className="flex-1" /> {t("orRequestCallback")} <Separator className="flex-1" />
          </div>

          {sent ? (
            <div className="flex flex-col items-center rounded-2xl border bg-brand-soft/60 p-6 text-center">
              <CheckCircle2 className="h-10 w-10 text-primary" />
              <p className="mt-3 font-bold">{t("requestReceived")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("willCallYou", { phone: `+91 ${form.phone}` })}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sp-name">{t("name")}</Label>
                  <Input id="sp-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("yourName")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sp-phone">{t("mobile")}</Label>
                  <Input id="sp-phone" inputMode="numeric" value={form.phone} onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder={t("mobilePh")} dir="ltr" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sp-topic">{t("topic")}</Label>
                  <NativeSelect id="sp-topic" value={form.topic} onChange={(e) => set("topic", e.target.value)}>
                    {TOPICS.map(([value, key]) => (
                      <option key={value} value={value}>
                        {t(key)}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sp-time">{t("bestTime")}</Label>
                  <NativeSelect id="sp-time" value={form.preferred_time} onChange={(e) => set("preferred_time", e.target.value)}>
                    {TIMES.map(([value, key]) => (
                      <option key={value} value={value}>
                        {t(key)}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-order">{t("orderIdOptional")}</Label>
                <Input id="sp-order" value={form.order_number} onChange={(e) => set("order_number", e.target.value.toUpperCase().slice(0, 30))} placeholder="F7-XXXXXX-XXXXX" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-msg">{t("howCanWeHelp")}</Label>
                <Textarea id="sp-msg" rows={3} maxLength={1000} value={form.message} onChange={(e) => set("message", e.target.value)} placeholder={t("howCanWeHelpPh")} />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={sending}>
                {sending ? <Loader2 className="animate-spin" /> : <Phone />} {t("requestCallback")}
              </Button>
            </form>
          )}

          <div className="space-y-2 rounded-xl border p-4 text-sm text-muted-foreground">
            <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-foreground">
              <Phone className="h-4 w-4" /> {s.phone_primary}
              {s.phone_secondary && ` / ${s.phone_secondary}`}
            </a>
            <a href={`mailto:${s.support_email}`} className="flex items-center gap-2 hover:text-foreground">
              <Mail className="h-4 w-4" /> {s.support_email}
            </a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
