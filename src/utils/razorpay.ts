/**
 * Razorpay Checkout + order saving for Formula 7.
 *
 * Flow (picked automatically):
 *  • SERVER mode  (VITE_RAZORPAY_USE_SERVER="true" + Supabase connected) — recommended for production
 *      Edge Function create-razorpay-order → saves a pending order with DB prices and creates a Razorpay Order
 *      → Checkout → Edge Function verify-razorpay-payment checks the HMAC-SHA256 signature and marks it "paid".
 *  • CLIENT mode  (Supabase connected, no Edge Functions)
 *      RPC create_pending_order (DB prices) → Checkout → RPC confirm_client_payment marks it "unverified"
 *      (admin confirms the payment in the Razorpay Dashboard).
 *  • DEMO mode    (no Supabase) — Checkout only; the order is NOT saved anywhere. For local testing.
 *
 * The Key ID comes from Admin → Store Settings first, then VITE_RAZORPAY_KEY_ID.
 * RAZORPAY_KEY_SECRET is only ever read inside the Edge Functions.
 */
import { supabase } from "@/integrations/supabase/client";
import { calcShipping } from "@/lib/pricing";
import type { OrderItem, StoreSettings } from "@/types/store";

const ENV_KEY_ID = (import.meta.env.VITE_RAZORPAY_KEY_ID ?? "").trim();
export const USE_SERVER_ORDERS = import.meta.env.VITE_RAZORPAY_USE_SERVER === "true";
const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

export const getRazorpayKey = (s: Pick<StoreSettings, "razorpay_key_id">) => (s.razorpay_key_id || ENV_KEY_ID).trim();
export const isValidRazorpayKey = (k: string) => /^rzp_(test|live)_[A-Za-z0-9]{8,}$/.test(k) && !/^rzp_(test|live)_x+$/i.test(k);

export type CheckoutMode = "server" | "client" | "demo";
export const checkoutMode = (): CheckoutMode => (!supabase ? "demo" : USE_SERVER_ORDERS ? "server" : "client");

/* ---------- Types ---------- */
export interface CustomerDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface PaymentResult {
  orderNumber: string;
  razorpayPaymentId: string;
  /** true when the signature was verified by the Edge Function */
  verified: boolean;
  /** true when the order was stored in Supabase */
  saved: boolean;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
}

interface RzpSuccess {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}
interface RzpInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (resp: { error: { description: string } }) => void) => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RzpInstance;
  }
}

/* ---------- Script loader ---------- */
let scriptPromise: Promise<boolean> | null = null;
export function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<boolean>((resolve) => {
    const s = document.createElement("script");
    s.src = CHECKOUT_SRC;
    s.async = true;
    s.onload = () => resolve(Boolean(window.Razorpay));
    s.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
}

const demoOrderNumber = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `F7-${ymd}-${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
};

const PAYMENT_DISPLAY = {
  display: {
    blocks: {
      upi: { name: "UPI — GPay / PhonePe / Paytm / BHIM", instruments: [{ method: "upi" }] },
      cards: { name: "Debit & Credit Cards", instruments: [{ method: "card" }] },
      netbanking: { name: "Net Banking", instruments: [{ method: "netbanking" }] },
      wallets: { name: "Wallets", instruments: [{ method: "wallet" }] },
    },
    sequence: ["block.upi", "block.cards", "block.netbanking", "block.wallets"],
    preferences: { show_default_blocks: true },
  },
};

async function invokeFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.functions.invoke(name, { body });
  if (error) {
    // Try to surface the function's own error message
    const ctx = (error as { context?: Response }).context;
    const msg = ctx ? await ctx.json().then((j: { error?: string }) => j.error).catch(() => null) : null;
    throw new Error(msg || error.message);
  }
  return data as T;
}

/* ---------- Main entry ---------- */
export interface StartCheckoutParams {
  lines: { id: string; name: string; price: number; qty: number }[];
  customer: CustomerDetails;
  settings: StoreSettings;
}

/**
 * Prepares the order, opens Razorpay, and resolves after a successful payment.
 * Rejects with Error("dismissed") if the shopper closes the popup.
 */
export async function startRazorpayCheckout({ lines, customer, settings }: StartCheckoutParams): Promise<PaymentResult> {
  const key = getRazorpayKey(settings);
  if (!isValidRazorpayKey(key)) throw new Error("Payments are not configured yet. Please contact us on WhatsApp to order.");
  if (!(await loadRazorpayScript()) || !window.Razorpay) throw new Error("Could not load Razorpay. Check your internet connection and try again.");

  const mode = checkoutMode();
  const items: OrderItem[] = lines.map((l) => ({ product_id: l.id, name: l.name, price: l.price, qty: l.qty }));
  const cartPayload = lines.map(({ id, qty }) => ({ id, qty }));

  // 1) Prepare the order and get a trusted amount
  let orderNumber: string;
  let razorpayOrderId: string | undefined;
  let subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  let shipping = calcShipping(subtotal, settings);
  let total = subtotal + shipping;

  if (mode === "server") {
    const r = await invokeFn<{ razorpayOrderId: string; orderNumber: string; subtotal: number; shipping: number; total: number }>(
      "create-razorpay-order",
      { items: cartPayload, customer },
    );
    ({ orderNumber, razorpayOrderId, subtotal, shipping, total } = r);
  } else if (mode === "client") {
    const { data, error } = await supabase!.rpc("create_pending_order", { p_items: cartPayload, p_customer: customer });
    if (error) {
      if (/could not find the function|does not exist|PGRST202/i.test(`${error.code} ${error.message}`))
        throw new Error("Database setup incomplete — run the SQL file from supabase/migrations in Supabase → SQL Editor.");
      throw new Error(error.message);
    }
    const row = (Array.isArray(data) ? data[0] : data) as { order_number: string; subtotal: number; shipping: number; total: number };
    ({ order_number: orderNumber, subtotal, shipping, total } = row);
  } else {
    orderNumber = demoOrderNumber();
  }

  // 2) Open Razorpay Checkout
  return new Promise<PaymentResult>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key,
      amount: total * 100,
      currency: "INR",
      name: settings.store_name,
      description: `Order ${orderNumber}`,
      image: settings.logo_url || `${window.location.origin}/favicon.svg`,
      ...(razorpayOrderId ? { order_id: razorpayOrderId } : {}),
      prefill: { name: customer.name, email: customer.email, contact: `+91${customer.phone}` },
      notes: { order_number: orderNumber },
      theme: { color: settings.primary_color },
      config: PAYMENT_DISPLAY,
      retry: { enabled: true, max_count: 3 },
      modal: { confirm_close: true, ondismiss: () => reject(new Error("dismissed")) },
      handler: async (resp: RzpSuccess) => {
        const base: PaymentResult = { orderNumber, razorpayPaymentId: resp.razorpay_payment_id, verified: false, saved: mode !== "demo", items, subtotal, shipping, total };
        try {
          if (mode === "server") {
            const v = await invokeFn<{ verified: boolean }>("verify-razorpay-payment", {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            if (!v.verified) throw new Error("Payment received but could not be verified. Please WhatsApp us your Payment ID.");
            return resolve({ ...base, verified: true });
          }
          if (mode === "client") {
            const { error } = await supabase!.rpc("confirm_client_payment", { p_order_number: orderNumber, p_payment_id: resp.razorpay_payment_id });
            if (error) console.error("[orders] confirm_client_payment failed", error);
          }
          resolve(base);
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Payment verification failed"));
        }
      },
    });
    rzp.on("payment.failed", (r) => console.warn("[Razorpay] payment.failed", r.error?.description));
    rzp.open();
  });
}
