import type { StoreSettings } from "@/types/store";

export const calcShipping = (subtotal: number, s: Pick<StoreSettings, "free_shipping_threshold" | "shipping_fee">) =>
  subtotal === 0 || subtotal >= s.free_shipping_threshold ? 0 : s.shipping_fee;

export const discountPercent = (price: number, mrp: number | null) =>
  mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
