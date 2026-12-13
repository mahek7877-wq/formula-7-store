import { Printer } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import type { Order, StoreSettings } from "@/types/store";

/**
 * Printable outer shipping label (NO product names) + inner packing slip / invoice.
 * Uses the #print-area CSS in index.css so only this content prints.
 */
export function PrintSlip({ order, settings, open, onOpenChange }: { order: Order; settings: StoreSettings; open: boolean; onOpenChange: (o: boolean) => void }) {
  const date = new Date(order.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader className="no-print">
          <DialogTitle>Shipping label & invoice</DialogTitle>
          <DialogDescription>The outer label shows no product names. The packing slip goes inside the box.</DialogDescription>
        </DialogHeader>
        <Button className="no-print" onClick={() => window.print()}>
          <Printer /> Print
        </Button>

        <div id="print-area" className="space-y-6 bg-white text-black">
          {/* ── Outer label ── */}
          <section className="rounded-lg border-2 border-dashed border-black p-5" style={{ breakInside: "avoid" }}>
            <div className="flex items-start justify-between gap-4 border-b border-black pb-3">
              <p className="text-xs font-bold uppercase tracking-widest">Shipping Label</p>
              <p className="font-mono text-sm font-bold">{order.order_number}</p>
            </div>
            <div className="grid gap-5 pt-4 sm:grid-cols-[1.4fr_1fr]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Deliver to</p>
                <p className="mt-1 text-xl font-bold leading-tight">{order.customer_name}</p>
                <p className="mt-1 text-sm leading-snug">
                  {order.address}
                  <br />
                  {order.city}, {order.state}
                  <br />
                  <strong className="text-lg">PIN {order.pincode}</strong>
                </p>
                <p className="mt-2 text-sm font-semibold">📞 +91 {order.phone}</p>
              </div>
              <div className="sm:border-l sm:border-black sm:pl-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">From</p>
                <p className="mt-1 text-sm font-bold">{settings.label_sender_name}</p>
                <p className="text-xs leading-snug">{settings.store_address}</p>
                <p className="mt-1 text-xs">{settings.phone_primary}</p>
                <div className="mt-3 space-y-1 text-xs">
                  <p>
                    <strong>Contents:</strong> {settings.label_contents_text}
                  </p>
                  <p>
                    <strong>Payment:</strong> {order.payment_status === "paid" || order.payment_status === "unverified" ? "PREPAID — do not collect cash" : "—"}
                  </p>
                  {order.courier_name && (
                    <p>
                      <strong>Courier:</strong> {order.courier_name} {order.tracking_number && `• ${order.tracking_number}`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ── Inner packing slip / invoice ── */}
          <section className="rounded-lg border border-neutral-300 p-5" style={{ breakInside: "avoid" }}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-lg font-extrabold">{settings.store_name}</p>
                <p className="max-w-xs text-xs text-neutral-600">{settings.store_address}</p>
                <p className="text-xs text-neutral-600">
                  {settings.support_email} • {settings.phone_primary}
                </p>
                {settings.gstin && <p className="text-xs text-neutral-600">GSTIN: {settings.gstin}</p>}
              </div>
              <div className="text-right text-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Invoice / Packing Slip</p>
                <p className="font-mono font-bold">{order.order_number}</p>
                <p className="text-xs">{date}</p>
                {order.razorpay_payment_id && <p className="font-mono text-[10px] text-neutral-500">{order.razorpay_payment_id}</p>}
              </div>
            </div>

            <p className="mt-4 text-sm">
              <strong>Bill / Ship to:</strong> {order.customer_name}, {order.address}, {order.city}, {order.state} - {order.pincode} • +91 {order.phone} • {order.email}
            </p>

            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="border-y border-neutral-300 text-left text-xs uppercase tracking-wider text-neutral-500">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((it) => (
                  <tr key={it.product_id} className="border-b border-neutral-200">
                    <td className="py-2">{it.name}</td>
                    <td className="py-2 text-center">{it.qty}</td>
                    <td className="py-2 text-right">{formatINR(it.price)}</td>
                    <td className="py-2 text-right">{formatINR(it.price * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="text-sm">
                <tr>
                  <td colSpan={3} className="pt-3 text-right text-neutral-600">Subtotal</td>
                  <td className="pt-3 text-right">{formatINR(order.subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="text-right text-neutral-600">Shipping</td>
                  <td className="text-right">{order.shipping === 0 ? "FREE" : formatINR(order.shipping)}</td>
                </tr>
                <tr className="font-bold">
                  <td colSpan={3} className="pt-1 text-right">Total (incl. taxes)</td>
                  <td className="pt-1 text-right">{formatINR(order.total)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="mt-5 text-center text-xs text-neutral-500">Thank you for choosing {settings.store_name}. For help: WhatsApp {settings.phone_primary}</p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
