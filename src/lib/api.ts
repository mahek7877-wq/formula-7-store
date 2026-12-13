/** Storefront actions that write to / read from Supabase without exposing tables. */
import { supabase } from "@/integrations/supabase/client";
import type { TrackResult } from "@/types/store";

export async function trackOrder(orderNumber: string, phone: string): Promise<TrackResult | null> {
  if (!supabase) throw new Error("not-configured");
  const { data, error } = await supabase.rpc("track_order", { p_order_number: orderNumber, p_phone: phone });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as TrackResult[];
  return rows[0] ?? null;
}

export interface TicketInput {
  name: string;
  phone: string;
  topic: string;
  message: string;
  preferred_time: string;
  order_number: string;
}

export async function submitTicket(t: TicketInput) {
  if (!supabase) throw new Error("not-configured");
  const { error } = await supabase.from("support_tickets").insert(t);
  if (error) throw new Error(error.message);
}
