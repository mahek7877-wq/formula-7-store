import { formatINR } from "@/lib/utils";
import type { Order, OrderItem, Product, StoreSettings } from "@/types/store";

/** Normalises an Indian number to wa.me format (91XXXXXXXXXX). */
export const toWaNumber = (n: string) => {
  const d = n.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
};

export const whatsappLink = (number: string, text: string) => `https://wa.me/${toWaNumber(number)}?text=${encodeURIComponent(text)}`;

const itemLines = (items: OrderItem[]) => items.map((l) => `• ${l.name} × ${l.qty} — ${formatINR(l.price * l.qty)}`).join("\n");

type OrderLike = Pick<Order, "order_number" | "customer_name" | "phone" | "email" | "address" | "city" | "state" | "pincode" | "items" | "subtotal" | "shipping" | "total"> & {
  razorpay_payment_id?: string | null;
};

/** Customer → store: sent from the receipt screen. */
export function customerOrderMessage(o: OrderLike, s: StoreSettings) {
  return [
    `Hello ${s.store_name} 👋, I just placed an order.`,
    ``,
    `*Order ID:* ${o.order_number}`,
    o.razorpay_payment_id ? `*Payment ID:* ${o.razorpay_payment_id}` : "",
    ``,
    `*Items:*`,
    itemLines(o.items),
    ``,
    `Shipping: ${o.shipping === 0 ? "FREE" : formatINR(o.shipping)}`,
    `*Total Paid: ${formatINR(o.total)}*`,
    ``,
    `*Deliver to:* ${o.customer_name}, ${o.address}, ${o.city}, ${o.state} - ${o.pincode}`,
    `📞 +91 ${o.phone}`,
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
}

/* ---------- Store → customer templates (Admin CRM) ---------- */
const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

export function msgOrderConfirmed(o: Order, s: StoreSettings) {
  return [
    `Namaste ${first(o.customer_name)} 🙏`,
    ``,
    `Thank you for shopping with *${s.store_name}*! Your order *${o.order_number}* is confirmed ✅`,
    ``,
    itemLines(o.items),
    `*Total: ${formatINR(o.total)}*`,
    ``,
    `📦 It will be packed in 100% discreet, unbranded packaging and delivered in ${s.delivery_estimate}.`,
    `We'll share your tracking details as soon as it ships.`,
    ``,
    `— Team ${s.store_name}`,
  ].join("\n");
}

export function msgTracking(o: Order, s: StoreSettings) {
  return [
    `Hi ${first(o.customer_name)} 👋`,
    ``,
    `Good news — your ${s.store_name} order *${o.order_number}* has been shipped 🚚`,
    ``,
    o.courier_name ? `*Courier:* ${o.courier_name}` : "",
    o.tracking_number ? `*Tracking No.:* ${o.tracking_number}` : "",
    o.tracking_url ? `*Track here:* ${o.tracking_url}` : "",
    ``,
    `Expected delivery: ${s.delivery_estimate}. The parcel is in a plain, discreet box.`,
    `Any questions? Just reply here.`,
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
}

export function msgUsage(o: Order, products: Product[], s: StoreSettings) {
  const blocks = o.items.map((it) => {
    const p = products.find((x) => x.id === it.product_id);
    const how = p?.how_to_use?.trim() || "Please use as directed on the pack.";
    return `*${it.name}*\n${how}`;
  });
  return [
    `Hi ${first(o.customer_name)} 🌿`,
    ``,
    `Here's how to use your ${s.store_name} products for the best experience:`,
    ``,
    blocks.join("\n\n"),
    ``,
    `💡 Use consistently, stay hydrated and follow a balanced diet. If you have any medical condition or take regular medicines, please consult your doctor before use.`,
    ``,
    `Need guidance? Reply here anytime.`,
  ].join("\n");
}

export function msgTicketReply(name: string, s: StoreSettings) {
  return `Namaste ${first(name)} 🙏, this is ${s.store_name} customer care. Thank you for reaching out — how can we help you today?`;
}
