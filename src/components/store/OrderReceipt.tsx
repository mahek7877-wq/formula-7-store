import { CheckCircle2, Copy, MapPin, MessageCircle, PackageCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useStoreSettings } from "@/hooks/useStore";
import { formatINR } from "@/lib/utils";
import { useCheckout } from "@/context/CheckoutContext";
import { customerOrderMessage, whatsappLink } from "@/utils/whatsapp";
import { useI18n } from "@/i18n/I18nProvider";
import { DEFAULT_SETTINGS } from "@/data/defaults";

export function OrderReceipt() {
  const { completedOrder: o, setCompletedOrder } = useCheckout();
  const s = useStoreSettings();
  const { t } = useI18n();
  const days = s.delivery_estimate === DEFAULT_SETTINGS.delivery_estimate ? t("deliveryDefault") : s.delivery_estimate;

  const copy = (text: string, label: string) =>
    navigator.clipboard?.writeText(text).then(
      () => toast.success(t("copied", { label })),
      () => toast.error("Could not copy"),
    );

  return (
    <Dialog open={!!o} onOpenChange={(open) => !open && setCompletedOrder(null)}>
      <DialogContent className="max-w-md">
        {o && (
          <>
            <DialogHeader className="items-center text-center">
              <span className="mb-2 grid h-16 w-16 animate-pop-in place-items-center rounded-full bg-brand-soft text-primary">
                <CheckCircle2 className="h-9 w-9" />
              </span>
              <DialogTitle className="text-2xl">{t("orderConfirmed")}</DialogTitle>
              <DialogDescription>{t("thankYouSave", { name: o.customer.name.split(" ")[0] })}</DialogDescription>
            </DialogHeader>

            <div className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
              <IdRow label={t("orderId")} value={o.orderNumber} onCopy={copy} />
              <IdRow label={t("paymentId")} value={o.razorpayPaymentId} onCopy={copy} />
              {o.razorpayPaymentId.startsWith("pay_DEMO") && <p className="text-xs font-semibold text-gold-ink">Demo preview — no real payment was made.</p>}
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-brand-soft p-3 text-sm">
              <PackageCheck className="h-6 w-6 shrink-0 text-primary" />
              <span>
                <strong className="block">{t("discreetGuaranteed")}</strong>
                <span className="text-muted-foreground">{t("discreetGuaranteedSub")}</span>
              </span>
            </div>

            <ul className="space-y-1.5 text-sm">
              {o.items.map((l) => (
                <li key={l.product_id} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">
                    {l.name} <span className="text-foreground">× {l.qty}</span>
                  </span>
                  <span className="tabular-nums">{formatINR(l.price * l.qty)}</span>
                </li>
              ))}
              <li className="flex justify-between text-muted-foreground">
                <span>{t("shipping")}</span>
                <span>{o.shipping === 0 ? t("free") : formatINR(o.shipping)}</span>
              </li>
              <Separator className="my-2" />
              <li className="flex justify-between font-extrabold">
                <span>{t("totalPaid")}</span>
                <span className="tabular-nums">{formatINR(o.total)}</span>
              </li>
            </ul>

            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  {o.customer.address}, {o.customer.city}, {o.customer.state} – {o.customer.pincode}
                </span>
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Truck className="h-4 w-4 text-primary" /> {t("expectedDelivery", { days })}
              </p>
            </div>

            <Button variant="whatsapp" size="lg" asChild>
              <a
                href={whatsappLink(
                  s.whatsapp_primary,
                  customerOrderMessage(
                    {
                      order_number: o.orderNumber,
                      razorpay_payment_id: o.razorpayPaymentId,
                      customer_name: o.customer.name,
                      phone: o.customer.phone,
                      email: o.customer.email,
                      address: o.customer.address,
                      city: o.customer.city,
                      state: o.customer.state,
                      pincode: o.customer.pincode,
                      items: o.items,
                      subtotal: o.subtotal,
                      shipping: o.shipping,
                      total: o.total,
                    },
                    s,
                  ),
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle /> {t("sendConfirmationWhatsApp")}
              </a>
            </Button>
            <Button variant="ghost" onClick={() => setCompletedOrder(null)}>
              {t("continueShopping")}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function IdRow({ label, value, onCopy }: { label: string; value: string; onCopy: (v: string, l: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <button onClick={() => onCopy(value, label)} className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold hover:text-primary" title="Copy">
        <span className="truncate">{value}</span>
        <Copy className="h-3.5 w-3.5 shrink-0" />
      </button>
    </div>
  );
}
