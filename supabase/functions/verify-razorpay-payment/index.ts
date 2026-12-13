// Supabase Edge Function: verify-razorpay-payment
// Verifies razorpay_signature = HMAC_SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
// and marks the matching order as "paid".
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!secret) return json({ error: "RAZORPAY_KEY_SECRET is not configured" }, 500);

  let body: { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return json({ verified: false, error: "Missing payment fields" }, 400);

  const expected = await hmacSha256Hex(secret, `${razorpay_order_id}|${razorpay_payment_id}`);
  if (!safeEqual(expected, razorpay_signature)) return json({ verified: false, error: "Invalid signature" }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await admin
    .from("orders")
    .update({ payment_status: "paid", razorpay_payment_id, razorpay_signature, paid_at: new Date().toISOString() })
    .eq("razorpay_order_id", razorpay_order_id)
    .select("order_number")
    .maybeSingle();

  if (error || !data) {
    console.error("Order update failed", error, razorpay_order_id);
    return json({ verified: true, saved: false, error: "Payment verified but order not found" }, 200);
  }
  return json({ verified: true, saved: true, order_number: data.order_number });
});
