// Supabase Edge Function: razorpay-webhook
// Razorpay calls this URL directly (server to server) when a payment is captured,
// so the order is marked "paid" even if the customer's browser gets stuck on the Razorpay page.
//
// Razorpay Dashboard → Account & Settings → Webhooks → Add New Webhook
//   URL:     https://<project-ref>.supabase.co/functions/v1/razorpay-webhook
//   Secret:  any long random text — the SAME text saved as the RAZORPAY_WEBHOOK_SECRET secret in Supabase
//   Events:  payment.captured, order.paid, payment.failed
// Deploy with JWT verification OFF (Razorpay does not send a Supabase token); the HMAC signature protects it.
import { createClient } from "npm:@supabase/supabase-js@2";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

interface RzpPayment {
  id: string;
  order_id?: string | null;
  amount: number;
  currency: string;
  status: string;
  notes?: Record<string, string> | unknown[];
  error_description?: string | null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return reply({ error: "RAZORPAY_WEBHOOK_SECRET is not configured" }, 500);

  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const expected = await hmacSha256Hex(secret, raw);
  if (!signature || !safeEqual(expected, signature)) return reply({ error: "Invalid signature" }, 401);

  let event: { event?: string; payload?: { payment?: { entity?: RzpPayment }; order?: { entity?: { id: string; receipt?: string } } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return reply({ error: "Invalid JSON" }, 400);
  }

  const payment = event.payload?.payment?.entity;
  if (!payment) return reply({ ok: true, ignored: event.event ?? "unknown" });

  const notes = (payment.notes && !Array.isArray(payment.notes) ? payment.notes : {}) as Record<string, string>;
  const orderNumber = notes.order_number || event.payload?.order?.entity?.receipt || null;
  const rzpOrderId = payment.order_id || event.payload?.order?.entity?.id || null;

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // Find the order: by our order number (notes) first, then by Razorpay order id
  let q = db.from("orders").select("id, order_number, total, payment_status");
  if (orderNumber) q = q.eq("order_number", orderNumber);
  else if (rzpOrderId) q = q.eq("razorpay_order_id", rzpOrderId);
  else return reply({ ok: true, ignored: "no order reference" });
  const { data: order, error } = await q.maybeSingle();
  if (error || !order) {
    console.error("[webhook] order not found", orderNumber, rzpOrderId, error);
    return reply({ ok: true, ignored: "order not found" });
  }

  if (event.event === "payment.failed") {
    if (order.payment_status === "pending") {
      await db.from("orders").update({ payment_status: "failed", admin_notes: `Payment failed: ${payment.error_description ?? ""}`.trim() }).eq("id", order.id);
    }
    return reply({ ok: true });
  }

  if (event.event !== "payment.captured" && event.event !== "order.paid") return reply({ ok: true, ignored: event.event });
  if (order.payment_status === "paid") return reply({ ok: true, already: true });

  const amountOk = payment.currency === "INR" && payment.amount === Math.round(Number(order.total) * 100);
  const { error: upErr } = await db
    .from("orders")
    .update({
      payment_status: amountOk ? "paid" : "unverified",
      razorpay_payment_id: payment.id,
      ...(rzpOrderId ? { razorpay_order_id: rzpOrderId } : {}),
      paid_at: new Date().toISOString(),
      ...(amountOk ? {} : { admin_notes: `Amount mismatch: received ${payment.amount / 100} ${payment.currency}, order total ${order.total}` }),
    })
    .eq("id", order.id);
  if (upErr) {
    console.error("[webhook] update failed", upErr);
    return reply({ error: "update failed" }, 500); // Razorpay will retry
  }
  return reply({ ok: true, order_number: order.order_number, paid: amountOk });
});
