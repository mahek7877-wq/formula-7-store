import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();

/** true when the store is connected to Supabase (orders, admin, uploads work). */
const isPlaceholder = (v: string) => /your-project|your-anon|xxxx|example/i.test(v);
export const isSupabaseConfigured =
  /^https?:\/\/.+/.test(SUPABASE_URL) && !isPlaceholder(SUPABASE_URL) && !isPlaceholder(SUPABASE_KEY) && SUPABASE_KEY.length > 20;

/**
 * Supabase client, or null in "static demo mode" (no env vars). In demo mode the
 * storefront runs on the defaults in src/data/defaults.ts so you can test locally.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storage: typeof window !== "undefined" ? window.localStorage : undefined },
    })
  : null;

export const PRODUCT_IMAGES_BUCKET = "product-images";

/** Returns the client or throws a friendly error (used by admin actions). */
export function requireDb(): SupabaseClient {
  if (!supabase) throw new Error("Demo preview — connect Supabase to save changes.");
  return supabase;
}
