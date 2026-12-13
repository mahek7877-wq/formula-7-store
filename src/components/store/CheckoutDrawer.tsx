import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Lock, Minus, PackageCheck, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useProducts, useStoreSettings } from "@/hooks/useStore";
import { cn, formatINR } from "@/lib/utils";
import { useCheckout } from "@/context/CheckoutContext";
import { checkoutMode, getRazorpayKey, isValidRazorpayKey, startRazorpayCheckout, type CustomerDetails, type PaymentResult } from "@/utils/razorpay";
import { ProductImage } from "./ProductImage";
import { RazorpaySetupBanner } from "./RazorpaySetupBanner";
import { useI18n } from "@/i18n/I18nProvider";
import type { TKey } from "@/i18n/locales/en";
import { DEFAULT_SETTINGS } from "@/data/defaults";

const EMPTY: CustomerDetails = { name: "", phone: "", email: "", address: "", city: "", state: "", pincode: "" };
const STORAGE_KEY = "f7_checkout_details";

type Errors = Partial<Record<keyof CustomerDetails, TKey>>;

function validate(c: CustomerDetails): Errors {
  const e: Errors = {};
  if (c.name.trim().length < 2) e.name = "errName";
  if (!/^[6-9]\d{9}$/.test(c.phone)) e.phone = "errPhone";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = "errEmail";
  if (c.address.trim().length < 10) e.address = "errAddress";
  if (c.city.trim().length < 2) e.city = "errRequired";
  if (c.state.trim().length < 2) e.state = "errRequired";
  if (!/^[1-9]\d{5}$/.test(c.pincode)) e.pincode = "errPincode";
  return e;
}

function loadSaved(): CustomerDetails {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function CheckoutDrawer() {
  const { isOpen, setOpen, lines, subtotal, shipping, total, setQty, removeItem, addItem, clear, setCompletedOrder } = useCheckout();
  const settings = useStoreSettings();
  const { t } = useI18n();
  const days = settings.delivery_estimate === DEFAULT_SETTINGS.delivery_estimate ? t("deliveryDefault") : settings.delivery_estimate;
  const { data: products = [] } = useProducts();
  const rzpKey = getRazorpayKey(settings);
  const paymentsReady = isValidRazorpayKey(rzpKey);
  const isTestKey = rzpKey.startsWith("rzp_test_");
  const [form, setForm] = useState<CustomerDetails>(loadSaved);
  const [errors, setErrors] = useState<Errors>({});
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      /* storage unavailable — ignore */
    }
  }, [form]);

  const threshold = settings.free_shipping_threshold;
  const remainingForFree = Math.max(0, threshold - subtotal);
  const progress = threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;

  const suggestions = useMemo(
    () => products.filter((p) => p.in_stock && !lines.some((l) => l.id === p.id)).sort((a, b) => a.price - b.price).slice(0, 2),
    [lines, products],
  );

  const update = (key: keyof CustomerDetails, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const finishOrder = (payment: PaymentResult) => {
    setCompletedOrder({ ...payment, customer: { ...form, email: form.email.trim(), name: form.name.trim() }, placedAt: new Date().toISOString() });
    clear();
    setOpen(false);
  };

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error(t("checkDetails"));
      document.getElementById(`f7-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    if (lines.length === 0) return;
    if (!paymentsReady) {
      toast.error(
        import.meta.env.DEV
          ? "Razorpay Key ID missing — add VITE_RAZORPAY_KEY_ID in .env (or Admin → Store & Razorpay) and restart npm run dev."
          : t("paymentUnavailable"),
      );
      return;
    }

    setPaying(true);
    try {
      const payment = await startRazorpayCheckout({
        lines: lines.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
        customer: { ...form, name: form.name.trim(), email: form.email.trim() },
        settings,
      });
      finishOrder(payment);
      toast.success(t("paymentSuccess"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      if (msg === "dismissed") toast(t("paymentCancelled"));
      else toast.error(msg);
    } finally {
      setPaying(false);
    }
  };

  const simulateDemoOrder = () => {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Fill in the form to preview the confirmation screen");
    finishOrder({
      orderNumber: "F7-DEMO-00000",
      razorpayPaymentId: "pay_DEMO_NOT_A_REAL_PAYMENT",
      verified: false,
      saved: false,
      items: lines.map((l) => ({ product_id: l.id, name: l.name, price: l.price, qty: l.qty })),
      subtotal,
      shipping,
      total,
    });
  };

  const field = (key: keyof CustomerDetails) => ({
    id: `f7-${key}`,
    value: form[key],
    "aria-invalid": !!errors[key],
  });

  return (
    <Sheet open={isOpen} onOpenChange={(o) => !paying && setOpen(o)}>
      <SheetContent className="p-0 sm:max-w-[460px]">
        <div className="border-b px-5 py-4 pe-12">
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" /> {t("quickCheckout")}
          </SheetTitle>
          <SheetDescription>{t("noSignup")}</SheetDescription>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-muted">
              <ShoppingBag className="h-7 w-7 text-muted-foreground" />
            </span>
            <p className="font-semibold">{t("cartEmpty")}</p>
            <p className="text-sm text-muted-foreground">{t("cartEmptyHint")}</p>
            <Button
              className="mt-2"
              onClick={() => {
                setOpen(false);
                document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {t("browseProducts")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handlePay} className="flex min-h-0 flex-1 flex-col" noValidate>
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {import.meta.env.DEV && <RazorpaySetupBanner compact mode={checkoutMode()} keyReady={paymentsReady} />}

              {/* Free-shipping progress */}
              <div className="rounded-xl border bg-brand-soft/60 p-3">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Truck className="h-4 w-4 text-primary" />
                  {remainingForFree > 0 ? (
                    <span>{t("addMoreForFree", { amount: formatINR(remainingForFree) })}</span>
                  ) : (
                    <strong>{t("unlockedFree")}</strong>
                  )}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-gold-gradient transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Line items */}
              <ul className="space-y-3">
                {lines.map((l) => (
                  <li key={l.id} className="flex gap-3 rounded-xl border p-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border">
                      <ProductImage product={l.product} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{l.name}</p>
                        <button type="button" onClick={() => removeItem(l.id)} className="text-muted-foreground transition hover:text-destructive" aria-label={t("remove", { name: l.name })}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground">{t("eachPrice", { price: formatINR(l.price) })}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border">
                          <button type="button" onClick={() => setQty(l.id, l.qty - 1)} className="grid h-8 w-8 place-items-center transition hover:bg-muted" aria-label={t("decrease")}>
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold tabular-nums">{l.qty}</span>
                          <button type="button" onClick={() => setQty(l.id, l.qty + 1)} className="grid h-8 w-8 place-items-center transition hover:bg-muted" aria-label={t("increase")}>
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="font-bold tabular-nums">{formatINR(l.price * l.qty)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {suggestions.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("addToOrder")}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {suggestions.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => addItem(p.id)}
                        className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-start text-xs transition hover:border-primary/40 hover:bg-accent"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.name}</span>
                          <span className="text-muted-foreground">{formatINR(p.price)}</span>
                        </span>
                        <Plus className="h-4 w-4 shrink-0 text-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              {/* Customer form — 4 fields */}
              <fieldset className="space-y-4" disabled={paying}>
                <legend className="mb-3 text-sm font-bold">{t("deliveryDetails")}</legend>

                <FormRow label={t("fullName")} htmlFor="f7-name" error={errors.name && t(errors.name)}>
                  <Input {...field("name")} autoComplete="name" placeholder={t("fullNamePh")} onChange={(e) => update("name", e.target.value)} />
                </FormRow>

                <FormRow label={t("mobile")} htmlFor="f7-phone" error={errors.phone && t(errors.phone)}>
                  <div className="flex">
                    <span className="inline-flex items-center rounded-s-lg border border-e-0 bg-muted px-3 text-sm text-muted-foreground">+91</span>
                    <Input
                      {...field("phone")}
                      className="rounded-s-none"
                      dir="ltr"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder={t("mobilePh")}
                      maxLength={10}
                      onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                    />
                  </div>
                </FormRow>

                <FormRow label={t("email")} htmlFor="f7-email" error={errors.email && t(errors.email)}>
                  <Input {...field("email")} type="email" autoComplete="email" placeholder={t("emailPh")} onChange={(e) => update("email", e.target.value)} />
                </FormRow>

                <FormRow label={t("address")} htmlFor="f7-address" error={(() => { const k = errors.address ?? errors.city ?? errors.state ?? errors.pincode; return k && t(k); })()}>
                  <Textarea {...field("address")} autoComplete="street-address" rows={2} placeholder={t("addressPh")} onChange={(e) => update("address", e.target.value)} />
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <Input {...field("city")} autoComplete="address-level2" placeholder={t("city")} onChange={(e) => update("city", e.target.value)} />
                    <Input {...field("state")} autoComplete="address-level1" placeholder={t("state")} onChange={(e) => update("state", e.target.value)} />
                    <Input
                      {...field("pincode")}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder={t("pincode")}
                      maxLength={6}
                      onChange={(e) => update("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </div>
                </FormRow>
              </fieldset>

              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <PackageCheck className="h-4 w-4 text-primary" /> {t("shipsDiscreet", { days })}
              </p>
            </div>

            {/* Sticky summary */}
            <div className="border-t bg-background px-5 py-4 shadow-[0_-8px_24px_-12px_rgba(0,0,0,.12)]">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("subtotal")}</dt>
                  <dd className="tabular-nums">{formatINR(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("shipping")}</dt>
                  <dd className={cn("tabular-nums", shipping === 0 && "font-semibold text-primary")}>{shipping === 0 ? t("free") : formatINR(shipping)}</dd>
                </div>
                <div className="flex justify-between pt-1 text-base font-extrabold">
                  <dt>{t("totalPayable")}</dt>
                  <dd className="tabular-nums">{formatINR(total)}</dd>
                </div>
              </dl>

              <Button type="submit" size="lg" className="mt-3 w-full" disabled={paying}>
                {paying ? (
                  <>
                    <Loader2 className="animate-spin" /> {t("openingPayment")}
                  </>
                ) : (
                  <>
                    <Lock /> {t("paySecurely", { amount: formatINR(total) })}
                  </>
                )}
              </Button>

              {!paymentsReady && import.meta.env.DEV && (
                <Button type="button" variant="ghost" size="sm" className="mt-1 w-full text-xs" onClick={simulateDemoOrder}>
                  Preview confirmation screen (demo — no payment)
                </Button>
              )}

              <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> {t("paymentMethods")}
                {isTestKey && <span className="ml-1 rounded bg-gold-soft px-1.5 font-semibold text-gold-ink">{t("testMode")}</span>}
              </p>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

function FormRow({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
