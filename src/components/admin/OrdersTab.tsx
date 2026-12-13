import { useMemo, useState } from "react";
import { CalendarDays, IndianRupee, PackageOpen, RefreshCw, Search, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useOrders, useProducts, useStoreSettings } from "@/hooks/useStore";
import { cn, formatINR } from "@/lib/utils";
import type { Order } from "@/types/store";
import { fmtDate } from "./shared";
import { PaymentBadge, StatusBadge } from "./statusBadges";
import { OrderDialog } from "./OrderDialog";

const FILTERS = ["All", "Paid", "New", "Packed", "Shipped", "Delivered", "Unpaid"] as const;
type Filter = (typeof FILTERS)[number];

const isPaid = (o: Order) => o.payment_status === "paid" || o.payment_status === "unverified";

function matches(o: Order, f: Filter) {
  switch (f) {
    case "All":
      return true;
    case "Paid":
      return isPaid(o);
    case "Unpaid":
      return o.payment_status === "pending" || o.payment_status === "failed";
    default:
      return isPaid(o) && o.status === f.toLowerCase();
  }
}

export function OrdersTab() {
  const { data: orders = [], isLoading, refetch, isFetching } = useOrders();
  const { data: products = [] } = useProducts(true);
  const settings = useStoreSettings();
  const [filter, setFilter] = useState<Filter>("Paid");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const paid = orders.filter((o) => isPaid(o) && o.status !== "cancelled");
    const today = new Date().toDateString();
    const todays = paid.filter((o) => new Date(o.created_at).toDateString() === today);
    const revenue = paid.reduce((s, o) => s + o.total, 0);
    return {
      revenue,
      todayRevenue: todays.reduce((s, o) => s + o.total, 0),
      todayCount: todays.length,
      toShip: paid.filter((o) => o.status === "new" || o.status === "packed").length,
      aov: paid.length ? Math.round(revenue / paid.length) : 0,
      paidCount: paid.length,
    };
  }, [orders]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f, orders.filter((o) => matches(o, f)).length])) as Record<Filter, number>, [orders]);

  const visible = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter(
      (o) => matches(o, filter) && (!s || o.order_number.toLowerCase().includes(s) || o.phone.includes(s) || o.customer_name.toLowerCase().includes(s)),
    );
  }, [orders, filter, q]);

  const current = orders.find((o) => o.id === openId) ?? null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={IndianRupee} label="Total revenue" value={formatINR(stats.revenue)} sub={`${stats.paidCount} paid orders`} />
        <Stat icon={CalendarDays} label="Today" value={formatINR(stats.todayRevenue)} sub={`${stats.todayCount} orders`} />
        <Stat icon={PackageOpen} label="To pack / ship" value={String(stats.toShip)} sub="New + Packed" highlight={stats.toShip > 0} />
        <Stat icon={TrendingUp} label="Avg. order value" value={formatINR(stats.aov)} sub="Paid orders" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
              <span className={cn("rounded-full px-1.5 text-[10px]", filter === f ? "bg-white/20" : "bg-muted")}>{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order ID, phone or name" className="h-10 pl-9" />
          </div>
          <Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className={cn(isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    Loading orders…
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No orders here yet.
                  </td>
                </tr>
              ) : (
                visible.map((o) => (
                  <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer border-b transition last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold">{o.order_number}</p>
                      <p className="text-xs text-muted-foreground">{fmtDate(o.created_at)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customer_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.phone} • {o.city}
                      </p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-muted-foreground">{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(o.total)}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge s={o.payment_status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge s={o.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <OrderDialog order={current} settings={settings} products={products} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, highlight }: { icon: typeof IndianRupee; label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-4 shadow-soft", highlight && "border-gold/50 bg-gold-soft/40")}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
