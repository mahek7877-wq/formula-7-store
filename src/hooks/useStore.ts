import { useQuery } from "@tanstack/react-query";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { DEFAULT_CERTIFICATIONS, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from "@/data/defaults";
import { DEMO_ORDERS, DEMO_TICKETS } from "@/data/demoAdmin";
import type { Certification, Order, Product, StoreSettings, SupportTicket } from "@/types/store";

export const qk = {
  settings: ["settings"] as const,
  products: (all: boolean) => ["products", all] as const,
  certifications: (all: boolean) => ["certifications", all] as const,
  orders: ["orders"] as const,
  tickets: ["tickets"] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: qk.settings,
    queryFn: async (): Promise<StoreSettings> => {
      if (!supabase) return DEFAULT_SETTINGS;
      const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
      if (error) {
        console.warn("[store] Could not load settings from Supabase, using defaults:", error.message);
        return DEFAULT_SETTINGS;
      }
      return { ...DEFAULT_SETTINGS, ...(data ?? {}) } as StoreSettings;
    },
    placeholderData: DEFAULT_SETTINGS,
    staleTime: 60_000,
  });
}

/** Store settings, always defined (falls back to defaults while loading). */
export function useStoreSettings(): StoreSettings {
  return useSettings().data ?? DEFAULT_SETTINGS;
}

export function useProducts(includeInactive = false) {
  return useQuery({
    queryKey: qk.products(includeInactive),
    queryFn: async (): Promise<Product[]> => {
      if (!supabase) return DEFAULT_PRODUCTS;
      let q = supabase.from("products").select("*").order("sort_order").order("created_at");
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) {
        console.warn("[store] Could not load products from Supabase, showing defaults:", error.message);
        return includeInactive ? [] : DEFAULT_PRODUCTS;
      }
      return (data ?? []) as Product[];
    },
    placeholderData: isSupabaseConfigured ? undefined : DEFAULT_PRODUCTS,
    staleTime: 30_000,
  });
}

export function useCertifications(includeInactive = false) {
  return useQuery({
    queryKey: qk.certifications(includeInactive),
    queryFn: async (): Promise<Certification[]> => {
      if (!supabase) return DEFAULT_CERTIFICATIONS;
      let q = supabase.from("certifications").select("*").order("sort_order");
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) return includeInactive ? [] : DEFAULT_CERTIFICATIONS;
      return (data ?? []) as Certification[];
    },
    placeholderData: isSupabaseConfigured ? undefined : DEFAULT_CERTIFICATIONS,
    staleTime: 60_000,
  });
}

export function useOrders(enabled = true) {
  return useQuery({
    queryKey: qk.orders,
    enabled,
    queryFn: async (): Promise<Order[]> => {
      if (!supabase) return import.meta.env.DEV ? DEMO_ORDERS : [];
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    refetchInterval: 30_000, // "live" order table
  });
}

export function useTickets(enabled = true) {
  return useQuery({
    queryKey: qk.tickets,
    enabled,
    queryFn: async (): Promise<SupportTicket[]> => {
      if (!supabase) return import.meta.env.DEV ? DEMO_TICKETS : [];
      const { data, error } = await supabase.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return (data ?? []) as SupportTicket[];
    },
    refetchInterval: 30_000,
  });
}
