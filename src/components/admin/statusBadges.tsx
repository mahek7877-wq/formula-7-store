import { Badge } from "@/components/ui/badge";
import type { OrderStatus, PaymentStatus } from "@/types/store";

const PAY: Record<PaymentStatus, { label: string; variant: "brand" | "gold" | "muted" | "destructive" | "outline" }> = {
  paid: { label: "Paid ✓", variant: "brand" },
  unverified: { label: "Paid · verify", variant: "gold" },
  pending: { label: "Unpaid", variant: "muted" },
  failed: { label: "Failed", variant: "destructive" },
  refunded: { label: "Refunded", variant: "outline" },
};

const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  packed: { label: "Packed", cls: "bg-violet-50 text-violet-700 border-violet-200" },
  shipped: { label: "Shipped", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  delivered: { label: "Delivered", cls: "bg-green-50 text-green-700 border-green-200" },
  cancelled: { label: "Cancelled", cls: "bg-red-50 text-red-700 border-red-200" },
};

export const PaymentBadge = ({ s }: { s: PaymentStatus }) => <Badge variant={PAY[s].variant}>{PAY[s].label}</Badge>;
export const StatusBadge = ({ s }: { s: OrderStatus }) => <Badge variant="outline" className={STATUS[s].cls}>{STATUS[s].label}</Badge>;
export const STATUS_OPTIONS = Object.entries(STATUS).map(([value, v]) => ({ value: value as OrderStatus, label: v.label }));
export const PAYMENT_OPTIONS = (Object.keys(PAY) as PaymentStatus[]).map((value) => ({ value, label: PAY[value].label }));
