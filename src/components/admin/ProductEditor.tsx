import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { requireDb } from "@/integrations/supabase/client";
import { CATEGORIES, type Product } from "@/types/store";
import { discountPercent } from "@/lib/pricing";
import { Field } from "./shared";
import { ImageUploader } from "./ImageUploader";

const BADGES = ["⚡ Fast Selling", "🔥 High Demand", "⭐ Top Rated", "🔥 Bestseller", "🆕 New Launch", "💎 Premium"];

const blank = (sort: number): Product => ({
  id: "",
  name: "",
  price: 0,
  mrp: null,
  badge: "",
  hindi_tagline: "",
  category: "Stamina & Vitality",
  short_description: "",
  description: "",
  ingredients: [],
  how_to_use: "",
  net_quantity: "",
  images: [],
  is_active: true,
  in_stock: true,
  featured: false,
  sort_order: sort,
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

interface Props {
  product: Product | "new" | null;
  existingIds: string[];
  nextSort: number;
  onOpenChange: (o: boolean) => void;
}

export function ProductEditor({ product, existingIds, nextSort, onOpenChange }: Props) {
  const qc = useQueryClient();
  const isNew = product === "new";
  const [d, setD] = useState<Product>(blank(nextSort));
  const [ingredientsText, setIngredientsText] = useState("");

  useEffect(() => {
    if (!product) return;
    const p = product === "new" ? blank(nextSort) : product;
    setD(p);
    setIngredientsText(p.ingredients.join(", "));
  }, [product, nextSort]);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setD((x) => ({ ...x, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      if (d.name.trim().length < 2) throw new Error("Product name is required");
      if (!Number.isFinite(d.price) || d.price <= 0) throw new Error("Enter a valid price");
      const row: Product = {
        ...d,
        name: d.name.trim(),
        mrp: d.mrp && d.mrp > 0 ? d.mrp : null,
        ingredients: ingredientsText
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (isNew) {
        let id = slugify(row.name) || `product-${Date.now()}`;
        let n = 2;
        while (existingIds.includes(id)) id = `${slugify(row.name)}-${n++}`;
        const { error } = await requireDb().from("products").insert({ ...row, id });
        if (error) throw error;
      } else {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id, ...rest } = row;
        const { error } = await requireDb().from("products").update(rest).eq("id", d.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(isNew ? "Product added" : "Product saved");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const off = discountPercent(d.price, d.mrp);

  return (
    <Dialog open={!!product} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "Add product" : `Edit: ${d.name}`}</DialogTitle>
          <DialogDescription>Changes go live on the store as soon as you save.</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-5 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="space-y-4">
            <Field label="Product photos" hint="First photo is the main image. Drag & drop several at once.">
              <ImageUploader value={d.images} onChange={(v) => set("images", v)} folder={`products/${d.id || slugify(d.name) || "new"}`} max={8} />
            </Field>
            <div className="grid grid-cols-3 gap-3 rounded-xl border p-3">
              <ToggleRow label="Active" checked={d.is_active} onChange={(v) => set("is_active", v)} />
              <ToggleRow label="In stock" checked={d.in_stock} onChange={(v) => set("in_stock", v)} />
              <ToggleRow label="Featured" checked={d.featured} onChange={(v) => set("featured", v)} />
            </div>
          </div>

          <div className="space-y-4">
            <Field label="Product name">
              <Input value={d.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Selling price (₹)">
                <Input type="number" min={1} inputMode="numeric" value={d.price || ""} onChange={(e) => set("price", Math.round(Number(e.target.value)))} required />
              </Field>
              <Field label="MRP (₹)" hint={off ? `Shows ${off}% off` : "Optional — leave empty for no discount"}>
                <Input type="number" min={0} inputMode="numeric" value={d.mrp ?? ""} onChange={(e) => set("mrp", e.target.value ? Math.round(Number(e.target.value)) : null)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <NativeSelect value={d.category} onChange={(e) => set("category", e.target.value)}>
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Badge">
                <Input list="badge-list" value={d.badge} onChange={(e) => set("badge", e.target.value)} placeholder="🔥 Bestseller" />
                <datalist id="badge-list">
                  {BADGES.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Field>
            </div>
            <Field label="Hindi tagline">
              <Input lang="hi" className="font-hindi" value={d.hindi_tagline} onChange={(e) => set("hindi_tagline", e.target.value)} />
            </Field>
            <Field label="Net quantity">
              <Input value={d.net_quantity} onChange={(e) => set("net_quantity", e.target.value)} placeholder="125 g / 25 ml / 60 capsules" />
            </Field>
          </div>

          <div className="space-y-4 md:col-span-2">
            <Field label="Short description (product card)">
              <Input value={d.short_description} onChange={(e) => set("short_description", e.target.value)} maxLength={140} />
            </Field>
            <Field label="Full description (details popup)">
              <Textarea rows={3} value={d.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Field label="Ingredients" hint="Separate with commas">
              <Textarea rows={2} value={ingredientsText} onChange={(e) => setIngredientsText(e.target.value)} placeholder="Ashwagandha, Shilajit, Safed Musli" />
            </Field>
            <Field label="How to use / dosage" hint="Also used in the WhatsApp “Usage Instructions” message">
              <Textarea rows={2} value={d.how_to_use} onChange={(e) => set("how_to_use", e.target.value)} />
            </Field>
          </div>

          <div className="flex justify-end gap-2 md:col-span-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} {isNew ? "Add product" : "Save product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex flex-col items-center gap-1.5 text-xs font-semibold">
      <Switch checked={checked} onCheckedChange={onChange} />
      {label}
    </label>
  );
}
