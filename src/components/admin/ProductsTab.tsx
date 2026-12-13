import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { requireDb } from "@/integrations/supabase/client";
import { useProducts } from "@/hooks/useStore";
import { formatINR } from "@/lib/utils";
import type { Product } from "@/types/store";
import { ProductImage } from "@/components/store/ProductImage";
import { ProductEditor } from "./ProductEditor";
import { ConfirmDialog } from "./ConfirmDialog";

export function ProductsTab() {
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useProducts(true);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["products"] });

  const patch = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<Product> }) => {
      const { error } = await requireDb().from("products").update(values).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });

  const reorder = useMutation({
    mutationFn: async (list: Product[]) => {
      // Re-number everything 1..n so the order is always clean
      const results = await Promise.all(list.map((p, i) => requireDb().from("products").update({ sort_order: i + 1 }).eq("id", p.id)));
      const err = results.find((r) => r.error)?.error;
      if (err) throw err;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireDb().from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      toast.success("Product deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= products.length) return;
    const next = [...products];
    [next[i], next[j]] = [next[j], next[i]];
    reorder.mutate(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {products.length} products • {products.filter((p) => p.is_active).length} live on store
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus /> Add product
        </Button>
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ul className="space-y-2">
          {products.map((p, i) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft sm:flex-nowrap">
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} disabled={i === 0 || reorder.isPending} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Move up">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button onClick={() => move(i, 1)} disabled={i === products.length - 1 || reorder.isPending} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Move down">
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border">
                <ProductImage product={p} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-semibold">
                  {p.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" />}
                  {p.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {p.category} • {p.images.length} photo{p.images.length === 1 ? "" : "s"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold">{formatINR(p.price)}</span>
                  {p.mrp && p.mrp > p.price && <span className="text-xs text-muted-foreground line-through">{formatINR(p.mrp)}</span>}
                  {!p.is_active && <Badge variant="muted">Hidden</Badge>}
                  {!p.in_stock && <Badge variant="destructive">Out of stock</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                  <Switch checked={p.is_active} onCheckedChange={(v) => patch.mutate({ id: p.id, values: { is_active: v } })} />
                  Active
                </label>
                <label className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                  <Switch checked={p.in_stock} onCheckedChange={(v) => patch.mutate({ id: p.id, values: { in_stock: v } })} />
                  In stock
                </label>
                <Button variant="outline" size="sm" onClick={() => setEditing(p)}>
                  <Pencil /> Edit
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} className="text-muted-foreground hover:text-destructive">
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProductEditor
        product={editing}
        existingIds={products.map((p) => p.id)}
        nextSort={products.length + 1}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${deleting?.name}?`}
        description="This removes the product permanently. Past orders keep their item names. Tip: switch it to inactive instead if you may sell it again."
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onOpenChange={(o) => !o && setDeleting(null)}
      />
    </div>
  );
}
