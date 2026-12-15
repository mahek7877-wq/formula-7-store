import { useEffect, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useStoreSettings } from "@/hooks/useStore";
import type { StoreSettings } from "@/types/store";
import { checkoutMode, isValidRazorpayKey } from "@/utils/razorpay";
import { formatINR } from "@/lib/utils";
import { Field, Panel, useSaveSettings } from "./shared";

const KEYS = [
  "store_name",
  "razorpay_key_id",
  "free_shipping_threshold",
  "shipping_fee",
  "delivery_estimate",
  "whatsapp_primary",
  "whatsapp_secondary",
  "phone_primary",
  "phone_secondary",
  "support_email",
  "store_address",
  "gstin",
  "label_sender_name",
  "label_contents_text",
  "policy_privacy",
  "policy_terms",
  "policy_refund",
  "footer_disclaimer",
] as const satisfies readonly (keyof StoreSettings)[];

type Draft = Pick<StoreSettings, (typeof KEYS)[number]>;
const pick = (s: StoreSettings) => Object.fromEntries(KEYS.map((k) => [k, s[k]])) as Draft;

export function SettingsTab() {
  const settings = useStoreSettings();
  const save = useSaveSettings();
  const [d, setD] = useState<Draft>(() => pick(settings));
  useEffect(() => setD(pick(settings)), [settings]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(d) !== JSON.stringify(pick(settings));
  const keyOk = !d.razorpay_key_id || isValidRazorpayKey(d.razorpay_key_id);
  const mode = checkoutMode();

  const submit = () => {
    if (!keyOk) return;
    save.mutate({
      ...d,
      razorpay_key_id: d.razorpay_key_id.trim(),
      whatsapp_primary: d.whatsapp_primary.replace(/\D/g, ""),
      whatsapp_secondary: d.whatsapp_secondary.replace(/\D/g, ""),
      free_shipping_threshold: Math.max(0, Math.round(Number(d.free_shipping_threshold) || 0)),
      shipping_fee: Math.max(0, Math.round(Number(d.shipping_fee) || 0)),
    });
  };

  return (
    <div className="space-y-5">
      <div className="sticky top-[4.5rem] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 p-3 shadow-soft backdrop-blur">
        <p className="text-sm text-muted-foreground">{dirty ? "You have unsaved changes." : "All settings saved."}</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setD(pick(settings))} disabled={!dirty}>
            <RotateCcw /> Discard
          </Button>
          <Button size="sm" onClick={submit} disabled={!dirty || !keyOk || save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save settings
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel
          title="Razorpay payments"
          description="Only the public Key ID goes here. The Key Secret stays in Supabase Edge Function secrets."
          actions={<Badge variant={mode === "server" ? "brand" : "gold"}>{mode === "server" ? "Server-verified mode" : "Client mode"}</Badge>}
        >
          <Field label="Razorpay Key ID" hint="Starts with rzp_test_ (testing) or rzp_live_ (real payments). Overrides VITE_RAZORPAY_KEY_ID.">
            <Input value={d.razorpay_key_id} onChange={(e) => set("razorpay_key_id", e.target.value)} placeholder="rzp_live_xxxxxxxxxxxx" aria-invalid={!keyOk} className="font-mono" />
          </Field>
          {!keyOk && <p className="mt-2 text-xs font-medium text-destructive">That doesn't look like a Razorpay Key ID.</p>}
          {mode === "server" && d.razorpay_key_id && (
            <p className="mt-3 text-xs text-muted-foreground">Server mode: make sure this Key ID matches the RAZORPAY_KEY_ID secret used by the Edge Functions.</p>
          )}
        </Panel>

        <Panel title="Shipping">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Free shipping minimum (₹)">
              <Input type="number" min={0} value={d.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", Number(e.target.value))} />
            </Field>
            <Field label="Standard shipping charge (₹)">
              <Input type="number" min={0} value={d.shipping_fee} onChange={(e) => set("shipping_fee", Number(e.target.value))} />
            </Field>
            <Field label="Delivery estimate" className="col-span-2">
              <Input value={d.delivery_estimate} onChange={(e) => set("delivery_estimate", e.target.value)} />
            </Field>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Orders under {formatINR(Number(d.free_shipping_threshold) || 0)} pay {formatINR(Number(d.shipping_fee) || 0)} shipping. The database uses these same values when it calculates the payable amount.
          </p>
        </Panel>

        <Panel title="Contact & WhatsApp">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Store name">
              <Input value={d.store_name} onChange={(e) => set("store_name", e.target.value)} />
            </Field>
            <Field label="Support email">
              <Input type="email" value={d.support_email} onChange={(e) => set("support_email", e.target.value)} />
            </Field>
            <Field label="Primary WhatsApp" hint="Receives customer messages, e.g. 917888087666">
              <Input value={d.whatsapp_primary} onChange={(e) => set("whatsapp_primary", e.target.value)} />
            </Field>
            <Field label="Secondary WhatsApp">
              <Input value={d.whatsapp_secondary} onChange={(e) => set("whatsapp_secondary", e.target.value)} />
            </Field>
            <Field label="Phone (display)">
              <Input value={d.phone_primary} onChange={(e) => set("phone_primary", e.target.value)} />
            </Field>
            <Field label="Phone 2 (display)">
              <Input value={d.phone_secondary} onChange={(e) => set("phone_secondary", e.target.value)} />
            </Field>
            <Field label="Store address" className="sm:col-span-2">
              <Textarea rows={2} value={d.store_address} onChange={(e) => set("store_address", e.target.value)} />
            </Field>
          </div>
        </Panel>

        <Panel title="Shipping label & invoice" description="The outer label never shows product names.">
          <div className="grid gap-3">
            <Field label="Sender name on outer label" hint="Keep it neutral for privacy, e.g. “F7 Dispatch”">
              <Input value={d.label_sender_name} onChange={(e) => set("label_sender_name", e.target.value)} />
            </Field>
            <Field label="Contents description on label">
              <Input value={d.label_contents_text} onChange={(e) => set("label_contents_text", e.target.value)} />
            </Field>
            <Field label="GSTIN (optional)" hint="Shown on invoices and in the footer when filled">
              <Input value={d.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase())} className="font-mono" />
            </Field>
          </div>
        </Panel>

        <Panel title="Footer policies" description='Start a line with "## " to make it a heading.' className="lg:col-span-2">
          <div className="grid gap-4 lg:grid-cols-3">
            <Field label="Privacy Policy">
              <Textarea rows={10} value={d.policy_privacy} onChange={(e) => set("policy_privacy", e.target.value)} className="font-mono text-xs" />
            </Field>
            <Field label="Terms & Conditions">
              <Textarea rows={10} value={d.policy_terms} onChange={(e) => set("policy_terms", e.target.value)} className="font-mono text-xs" />
            </Field>
            <Field label="Refund & Shipping Policy">
              <Textarea rows={10} value={d.policy_refund} onChange={(e) => set("policy_refund", e.target.value)} className="font-mono text-xs" />
            </Field>
            <Field label="Footer disclaimer (Ayurvedic / 18+)" className="lg:col-span-3">
              <Textarea rows={3} value={d.footer_disclaimer} onChange={(e) => set("footer_disclaimer", e.target.value)} />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
}
