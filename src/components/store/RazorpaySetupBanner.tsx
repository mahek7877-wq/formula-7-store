import { KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CheckoutMode } from "@/utils/razorpay";

const MODE_TEXT: Record<CheckoutMode, string> = {
  demo: "Demo mode — Supabase not connected, orders are NOT saved.",
  client: "Client mode — orders save to Supabase as “unverified” (confirm in Razorpay).",
  server: "Server mode — orders verified by Edge Functions.",
};

/** Developer-only hint (rendered only in `npm run dev` / Lovable preview). */
export function RazorpaySetupBanner({ compact = false, mode, keyReady }: { compact?: boolean; mode: CheckoutMode; keyReady: boolean }) {
  const box = (
    <div role="status" className={cn("rounded-xl border border-gold/40 bg-gold-soft text-gold-ink", compact ? "p-3 text-xs" : "p-4 text-sm")}>
      <p className="flex items-center gap-2 font-semibold">
        <KeyRound className="h-4 w-4" /> {keyReady ? "Razorpay key found" : "Razorpay is not configured yet"} <span className="font-normal opacity-70">(dev only)</span>
      </p>
      <p className="mt-1 opacity-90">
        {!keyReady && (
          <>
            Add your Key ID in Admin → Settings or <code className="rounded bg-card/70 px-1 font-mono">VITE_RAZORPAY_KEY_ID</code>.{" "}
          </>
        )}
        {MODE_TEXT[mode]}
      </p>
    </div>
  );
  return compact ? box : <div className="container my-4">{box}</div>;
}
