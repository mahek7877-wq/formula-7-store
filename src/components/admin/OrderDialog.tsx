import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, ExternalLink, Leaf, Loader2, MessageCircle, Phone, Printer, Save, Truck } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { requireDb } from "@/integrations/supabase/client";
import { qk } from "@/hooks/useStore";
import { formatINR } from "@/lib/utils";
import type { Order, OrderStatus, PaymentStatus, Product, StoreSettings } from "@/types/store";
import { msgOrderConfirmed, msgTracking, msgUsage, whatsappLink } from "@/utils/whatsapp";
import { Field, fmtDate } from "./shared";
import { PAYMENT_OPTIONS, PaymentBadge, STATUS_OPTIONS, StatusBadge } from "./statusBadges";
import { PrintSlip } from "./PrintSlip";

const COURIERS = ["Delhivery", "Blue Dart", "DTDC", "India Post", "Ekart", "XpressBees", "Shadowfax", "Ecom Express", "Shiprocket"];

export function OrderDialog({ order, settings, products, onOpenChange }: { order: Order | null; settings: StoreSettings; products: Product[]; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState({ status: "new" as OrderStatus, payment_status: "pending" as PaymentStatus, courier_name: "", tracking_number: "", tracking_url: "", admin_notes: "" });
  const [printOpen, setPrintOpen] = useState(false);

  useEffect(() => {
    if (order)
      setDraft({
        status: order.status,
        payment_status: order.payment_status,
        courier_name: order.courier_name,
        tracking_number: order.tracking_number,
        tracking_url: order.tracking_url,
        admin_notes: order.admin_notes,
      });
  }, [order]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await requireDb().from("orders").update(draft).eq("id", order!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.orders });
      toast.success("Order updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!order) return <Dialog open={false} onOpenChange={onOpenChange} />;
  const live: Order = { ...order, ...draft };
  const dirty = (Object.keys(draft) as (keyof typeof draft)[]).some((k) => draft[k] !== order[k]);
  const set = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const wa = (text: string) => whatsappLink(order.phone, text);

  return (
    <Dialog open={!!order} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 pr-8">
            <span className="font-mono">{order.order_number}</span>
            <PaymentBadge s={order.payment_status} />
            <StatusBadge s={order.status} />
          </DialogTitle>
          <DialogDescription>Placed {fmtDate(order.created_at)}</DialogDescription>
        </DialogHeader>

        {order.payment_status === "unverified" && (
          <p className="rounded-lg border border-gold/40 bg-gold-soft p-3 text-xs text-gold-ink">
            Paid in client mode. Confirm payment <strong className="font-mono">{order.razorpay_payment_id}</strong> of {formatINR(order.total)} in your Razorpay Dashboard, then set Payment to “Paid ✓”.
          </p>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          {/* Customer & items */}
          <div className="space-y-4">
            <div className="rounded-xl border p-4 text-sm">
              <p className="font-bold">{order.customer_name}</p>
              <p className="mt-1 text-muted-foreground">
                {order.address}, {order.city}, {order.state} – {order.pincode}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                <a href={`tel:+91${order.phone}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  <Phone className="h-3.5 w-3.5" /> +91 {order.phone}
                </a>
                <a href={`mailto:${order.email}`} className="text-muted-foreground hover:underline">
                  {order.email}
                </a>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 h-7 px-2 text-xs"
                onClick={() =>
                  navigator.clipboard
                    .writeText(`${order.customer_name}\n${order.address}\n${order.city}, ${order.state} - ${order.pincode}\n+91 ${order.phone}`)
                    .then(() => toast.success("Address copied"))
                }
              >
                <Copy /> Copy address
              </Button>
            </div>

            <ul className="space-y-1.5 rounded-xl border p-4 text-sm">
              {order.items.map((it) => (
                <li key={it.product_id} className="flex justify-between gap-3">
                  <span>
                    {it.name} <span className="text-muted-foreground">× {it.qty}</span>
                  </span>
                  <span className="tabular-nums">{formatINR(it.price * it.qty)}</span>
                </li>
              ))}
              <Separator className="my-2" />
              <li className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>{order.shipping ? formatINR(order.shipping) : "FREE"}</span>
              </li>
              <li className="flex justify-between font-bold">
                <span>Total</span>
                <span>{formatINR(order.total)}</span>
              </li>
              {order.razorpay_payment_id && <li className="pt-1 font-mono text-xs text-muted-foreground">{order.razorpay_payment_id}</li>}
            </ul>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">1-click WhatsApp</p>
              <div className="grid gap-2">
                <Button variant="whatsapp" size="sm" asChild>
                  <a href={wa(msgOrderConfirmed(live, settings))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle /> Send Order Confirmed
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={wa(msgTracking(live, settings))} target="_blank" rel="noopener noreferrer" onClick={() => !live.tracking_number && toast.warning("Add a tracking number first for a complete message")}>
                    <Truck /> Send Tracking Link
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={wa(msgUsage(live, products, settings))} target="_blank" rel="noopener noreferrer">
                    <Leaf /> Send Dosage / Usage Instructions
                  </a>
                </Button>
              </div>
            </div>
          </div>

          {/* Fulfilment */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Order status">
                <NativeSelect value={draft.status} onChange={(e) => set("status", e.target.value as OrderStatus)}>
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Payment">
                <NativeSelect value={draft.payment_status} onChange={(e) => set("payment_status", e.target.value as PaymentStatus)}>
                  {PAYMENT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Field label="Courier partner">
              <Input list="couriers" value={draft.courier_name} onChange={(e) => set("courier_name", e.target.value)} placeholder="e.g. Delhivery" />
              <datalist id="couriers">
                {COURIERS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field label="Tracking number">
              <Input value={draft.tracking_number} onChange={(e) => set("tracking_number", e.target.value.trim())} placeholder="AWB / consignment no." />
            </Field>
            <Field label="Tracking link (optional)">
              <div className="flex gap-2">
                <Input value={draft.tracking_url} onChange={(e) => set("tracking_url", e.target.value.trim())} placeholder="https://…" />
                {draft.tracking_url && (
                  <Button variant="outline" size="icon" asChild>
                    <a href={draft.tracking_url} target="_blank" rel="noopener noreferrer" aria-label="Open tracking link">
                      <ExternalLink />
                    </a>
                  </Button>
                )}
              </div>
            </Field>
            <Field label="Internal notes" hint="Only visible to admins">
              <Textarea rows={3} value={draft.admin_notes} onChange={(e) => set("admin_notes", e.target.value)} />
            </Field>

            <div className="flex flex-wrap gap-2">
              <Button onClick={() => save.mutate()} disabled={!dirty || save.isPending} className="flex-1">
                {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save changes
              </Button>
              <Button variant="outline" onClick={() => setPrintOpen(true)}>
                <Printer /> Label & Invoice
              </Button>
            </div>
          </div>
        </div>

        <PrintSlip order={live} settings={settings} open={printOpen} onOpenChange={setPrintOpen} />
      </DialogContent>
    </Dialog>
  );
}
