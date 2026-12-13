// Supabase Edge Function: create-razorpay-order
// 1) Saves a PENDING order with prices/shipping computed in the database (create_pending_order)
// 2) Creates a Razorpay Order for that exact amount
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET  (SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are provided automatically)
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return json({ error: "Razorpay secrets are not configured on the server" }, 500);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  let body: { items?: unknown; customer?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  // Prices, stock and shipping are validated & computed inside Postgres
  const { data, error } = await admin.rpc("create_pending_order", { p_items: body.items, p_customer: body.customer });
  if (error) return json({ error: error.message }, 400);
  const order = (Array.isArray(data) ? data[0] : data) as { order_id: string; order_number: string; subtotal: number; shipping: number; total: number };

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${keySecret}`) },
    body: JSON.stringify({
      amount: order.total * 100,
      currency: "INR",
      receipt: order.order_number,
      notes: { order_number: order.order_number },
    }),
  });
  const rzp = await res.json();
  if (!res.ok) {
    console.error("Razorpay order error", rzp);
    await admin.from("orders").update({ payment_status: "failed", admin_notes: "Razorpay order creation failed" }).eq("id", order.order_id);
    return json({ error: rzp?.error?.description ?? "Could not create Razorpay order" }, 502);
  }

  await admin.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.order_id);

  return json({
    razorpayOrderId: rzp.id,
    orderNumber: order.order_number,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
  });
});
