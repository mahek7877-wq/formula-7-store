import { useState, type FormEvent } from "react";
import { Check, ExternalLink, Loader2, MessageCircle, PackageSearch } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreSettings } from "@/hooks/useStore";
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import { trackOrder } from "@/lib/api";
import { cn, formatINR } from "@/lib/utils";
import { ORDER_STEPS, type TrackResult } from "@/types/store";
import { whatsappLink } from "@/utils/whatsapp";
import { useI18n } from "@/i18n/I18nProvider";

export function TrackOrderDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useStoreSettings();
  const { t } = useI18n();
  const [orderNo, setOrderNo] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      window.open(whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, please share the status of my order ${orderNo}.`), "_blank");
      return;
    }
    setLoading(true);
    setNotFound(false);
    setResult(null);
    try {
      const r = await trackOrder(orderNo, phone);
      if (r) setResult(r);
      else setNotFound(true);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = result ? ORDER_STEPS.findIndex((st) => st.key === result.status) : -1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-primary" /> {t("trackTitle")}
          </DialogTitle>
          <DialogDescription>{t("trackSub")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="trk-order">{t("orderId")}</Label>
            <Input id="trk-order" value={orderNo} onChange={(e) => setOrderNo(e.target.value.toUpperCase())} placeholder="F7-261213-12345" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trk-phone">{t("mobileNumber")}</Label>
            <Input
              id="trk-phone"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder={t("mobilePh")}
              dir="ltr"
              required={isSupabaseConfigured}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || !orderNo}>
            {loading ? <Loader2 className="animate-spin" /> : <PackageSearch />} {t("checkStatus")}
          </Button>
        </form>

        {notFound && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {t("trackNotFound")}
          </p>
        )}

        {result && (
          <div className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-mono font-semibold">{result.order_number}</span>
              <span className="text-muted-foreground">
                {t("itemCount", { n: result.item_count })} • {formatINR(result.total)}
              </span>
            </div>

            {result.status === "cancelled" ? (
              <p className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{t("orderCancelled")}</p>
            ) : (
              <ol className="relative space-y-4">
                {ORDER_STEPS.map((st, i) => {
                  const done = i <= stepIndex;
                  return (
                    <li key={st.key} className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition",
                          done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                          i === stepIndex && "ring-4 ring-primary/15",
                        )}
                      >
                        {done ? <Check className="h-4 w-4" /> : i + 1}
                      </span>
                      <span className={cn("text-sm", done ? "font-semibold" : "text-muted-foreground")}>{t(`step_${st.key}` as "step_new")}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            {(result.courier_name || result.tracking_number) && (
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                {result.courier_name && (
                  <p>
                    <span className="text-muted-foreground">{t("courier")}:</span> <strong>{result.courier_name}</strong>
                  </p>
                )}
                {result.tracking_number && (
                  <p>
                    <span className="text-muted-foreground">{t("trackingId")}:</span> <strong className="font-mono">{result.tracking_number}</strong>
                  </p>
                )}
                {result.tracking_url && (
                  <a href={result.tracking_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                    {t("trackOnCourier")} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <Button variant="outline" asChild>
          <a href={whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, I need help with my order ${orderNo}.`)} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> {t("needHelpWhatsApp")}
          </a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
