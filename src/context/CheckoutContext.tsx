import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useProducts, useStoreSettings } from "@/hooks/useStore";
import { calcShipping } from "@/lib/pricing";
import type { Product } from "@/types/store";
import type { CustomerDetails, PaymentResult } from "@/utils/razorpay";

export interface CartItem {
  id: string;
  qty: number;
}

export interface CompletedOrder extends PaymentResult {
  customer: CustomerDetails;
  placedAt: string;
}

export interface CartLine {
  id: string;
  name: string;
  price: number;
  qty: number;
  product: Product;
}

interface CheckoutContextValue {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  buyNow: (productId: string) => void;
  addItem: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
  completedOrder: CompletedOrder | null;
  setCompletedOrder: (order: CompletedOrder | null) => void;
}

const MAX_QTY = 10;
const CheckoutContext = createContext<CheckoutContextValue | null>(null);

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const { data: products = [] } = useProducts();
  const settings = useStoreSettings();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);

  const addItem = useCallback((id: string, qty = 1) => {
    setItems((prev) =>
      prev.some((i) => i.id === id) ? prev.map((i) => (i.id === id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i)) : [...prev, { id, qty }],
    );
  }, []);
  const buyNow = useCallback((id: string) => {
    setItems((prev) => (prev.some((i) => i.id === id) ? prev : [...prev, { id, qty: 1 }]));
    setOpen(true);
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) => (qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(MAX_QTY, qty) } : i))));
  }, []);
  const removeItem = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CheckoutContextValue>(() => {
    const lines: CartLine[] = [];
    for (const i of items) {
      const product = products.find((p) => p.id === i.id && p.in_stock);
      if (product) lines.push({ id: product.id, name: product.name, price: product.price, qty: i.qty, product });
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const shipping = calcShipping(subtotal, settings);
    return {
      lines,
      itemCount: lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      isOpen,
      setOpen,
      buyNow,
      addItem,
      setQty,
      removeItem,
      clear,
      completedOrder,
      setCompletedOrder,
    };
  }, [items, products, settings, isOpen, buyNow, addItem, setQty, removeItem, clear, completedOrder]);

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCheckout() {
  const ctx = useContext(CheckoutContext);
  if (!ctx) throw new Error("useCheckout must be used inside <CheckoutProvider>");
  return ctx;
}
