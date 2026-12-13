import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { requireDb } from "@/integrations/supabase/client";
import { useCertifications, useStoreSettings } from "@/hooks/useStore";
import { applyTheme } from "@/lib/color";
import { CERT_ICONS, certIcon } from "@/lib/icons";
import { DEFAULT_SETTINGS } from "@/data/defaults";
import type { Certification, HeroStat, StoreSettings } from "@/types/store";
import { ColorInput, Field, Panel, useSaveSettings } from "./shared";
import { ImageUploader } from "./ImageUploader";
import { ConfirmDialog } from "./ConfirmDialog";
import { FileUploader } from "./FileUploader";
import type { CertSection } from "@/types/store";

type BrandDraft = Pick<
  StoreSettings,
  | "primary_color"
  | "accent_color"
  | "background_color"
  | "text_color"
  | "logo_url"
  | "announcement_text"
  | "announcement_bg"
  | "announcement_fg"
  | "hero_badge"
  | "hero_headline"
  | "hero_highlight"
  | "hero_subheadline"
  | "hero_image_url"
  | "hero_stats"
>;

const pickBrand = (s: StoreSettings): BrandDraft => ({
  primary_color: s.primary_color,
  accent_color: s.accent_color,
  background_color: s.background_color,
  text_color: s.text_color,
  logo_url: s.logo_url,
  announcement_text: s.announcement_text,
  announcement_bg: s.announcement_bg,
  announcement_fg: s.announcement_fg,
  hero_badge: s.hero_badge,
  hero_headline: s.hero_headline,
  hero_highlight: s.hero_highlight,
  hero_subheadline: s.hero_subheadline,
  hero_image_url: s.hero_image_url,
  hero_stats: s.hero_stats,
});

export function BrandingTab() {
  const settings = useStoreSettings();
  const save = useSaveSettings();
  const [d, setD] = useState<BrandDraft>(() => pickBrand(settings));

  // Re-sync when saved settings change
  useEffect(() => setD(pickBrand(settings)), [settings]);
  // Live preview of colours across the admin while editing; restore saved theme on leave
  useEffect(() => applyTheme(d), [d]);
  useEffect(() => () => applyTheme(settings), [settings]);

  const set = <K extends keyof BrandDraft>(k: K, v: BrandDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(d) !== JSON.stringify(pickBrand(settings));
  const setStat = (i: number, patch: Partial<HeroStat>) => set("hero_stats", d.hero_stats.map((s, k) => (k === i ? { ...s, ...patch } : s)));

  return (
    <div className="space-y-5">
      <div className="sticky top-[4.5rem] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 p-3 shadow-soft backdrop-blur">
        <p className="text-sm text-muted-foreground">{dirty ? "Unsaved changes — colours are previewed live on this page." : "All changes saved."}</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setD(pickBrand(settings))} disabled={!dirty}>
            <RotateCcw /> Discard
          </Button>
          <Button size="sm" onClick={() => save.mutate(d)} disabled={!dirty || save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save & publish
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel
          title="Brand colours"
          description="Applied to buttons, headers, badges and accents across the whole site."
          actions={
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setD((x) => ({
                  ...x,
                  primary_color: DEFAULT_SETTINGS.primary_color,
                  accent_color: DEFAULT_SETTINGS.accent_color,
                  background_color: DEFAULT_SETTINGS.background_color,
                  text_color: DEFAULT_SETTINGS.text_color,
                }))
              }
            >
              Reset to Formula 7 defaults
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Primary (buttons, headers)">
              <ColorInput value={d.primary_color} onChange={(v) => set("primary_color", v)} />
            </Field>
            <Field label="Accent (badges, stars)">
              <ColorInput value={d.accent_color} onChange={(v) => set("accent_color", v)} />
            </Field>
            <Field label="Page background">
              <ColorInput value={d.background_color} onChange={(v) => set("background_color", v)} />
            </Field>
            <Field label="Text colour">
              <ColorInput value={d.text_color} onChange={(v) => set("text_color", v)} />
            </Field>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border bg-background p-4">
            <span className="text-xs font-semibold text-muted-foreground">Preview:</span>
            <Button size="sm">Buy Now</Button>
            <Button size="sm" variant="outline">
              Details
            </Button>
            <span className="rounded-full border border-gold/30 bg-gold-soft px-2.5 py-0.5 text-xs font-semibold text-gold-ink">🔥 Bestseller</span>
            <span className="text-sm font-bold text-primary">दमदार स्टैमिना</span>
          </div>
        </Panel>

        <Panel title="Logo & announcement bar">
          <div className="space-y-4">
            <Field label="Brand logo" hint="Transparent PNG/SVG works best. Leave empty to use the F7 text logo.">
              <ImageUploader value={d.logo_url ? [d.logo_url] : []} onChange={(v) => set("logo_url", v[0] ?? "")} folder="brand" max={1} />
            </Field>
            <Field label="Announcement text" hint="Leave empty to hide the bar">
              <Input value={d.announcement_text} onChange={(e) => set("announcement_text", e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bar background">
                <ColorInput value={d.announcement_bg} onChange={(v) => set("announcement_bg", v)} />
              </Field>
              <Field label="Bar text">
                <ColorInput value={d.announcement_fg} onChange={(v) => set("announcement_fg", v)} />
              </Field>
            </div>
            {d.announcement_text && (
              <p className="rounded-lg py-2 text-center text-xs font-medium" style={{ background: d.announcement_bg, color: d.announcement_fg }}>
                {d.announcement_text}
              </p>
            )}
          </div>
        </Panel>

        <Panel title="Hero banner" className="lg:col-span-2">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="Top badge / positioning line">
                <Input value={d.hero_badge} onChange={(e) => set("hero_badge", e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Headline">
                  <Input value={d.hero_headline} onChange={(e) => set("hero_headline", e.target.value)} />
                </Field>
                <Field label="Highlighted line">
                  <Input value={d.hero_highlight} onChange={(e) => set("hero_highlight", e.target.value)} />
                </Field>
              </div>
              <Field label="Sub-headline">
                <Textarea rows={3} value={d.hero_subheadline} onChange={(e) => set("hero_subheadline", e.target.value)} />
              </Field>
              <Field label="Stats (up to 4)">
                <div className="space-y-2">
                  {d.hero_stats.map((st, i) => (
                    <div key={i} className="flex gap-2">
                      <Input value={st.value} onChange={(e) => setStat(i, { value: e.target.value })} placeholder="1 Lakh+" className="w-32" />
                      <Input value={st.label} onChange={(e) => setStat(i, { label: e.target.value })} placeholder="Happy Customers" />
                      <Button variant="ghost" size="icon" onClick={() => set("hero_stats", d.hero_stats.filter((_, k) => k !== i))} aria-label="Remove stat">
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                  {d.hero_stats.length < 4 && (
                    <Button variant="outline" size="sm" onClick={() => set("hero_stats", [...d.hero_stats, { value: "", label: "" }])}>
                      <Plus /> Add stat
                    </Button>
                  )}
                </div>
              </Field>
            </div>
            <Field label="Hero banner image" hint="Landscape image, ~1600×1200. Leave empty for the branded placeholder.">
              <ImageUploader value={d.hero_image_url ? [d.hero_image_url] : []} onChange={(v) => set("hero_image_url", v[0] ?? "")} folder="brand" max={1} />
            </Field>
          </div>
        </Panel>
      </div>

      <CertificationsManager />
    </div>
  );
}

/* ───────────── Certifications ───────────── */

function CertificationsManager() {
  const qc = useQueryClient();
  const { data: certs = [] } = useCertifications(true);
  const [deleting, setDeleting] = useState<Certification | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["certifications"] });

  const upsert = useMutation({
    mutationFn: async (c: Partial<Certification> & { id?: string }) => {
      const { error } = c.id ? await requireDb().from("certifications").update(c).eq("id", c.id) : await requireDb().from("certifications").insert(c);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireDb().from("certifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const reorder = useMutation({
    mutationFn: async (list: Certification[]) => {
      const res = await Promise.all(list.map((c, i) => requireDb().from("certifications").update({ sort_order: i + 1 }).eq("id", c.id)));
      const err = res.find((r) => r.error)?.error;
      if (err) throw err;
    },
    onSuccess: refresh,
  });

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= certs.length) return;
    const next = [...certs];
    [next[i], next[j]] = [next[j], next[i]];
    reorder.mutate(next);
  };

  return (
    <Panel
      title="Certifications & trust badges"
      description="Badges show on the homepage and in product popups. Upload each certificate PDF — customers tap a badge to view it. Only show certifications your business actually holds."
      actions={
        <Button size="sm" variant="outline" onClick={() => upsert.mutate({ title: "New certification", description: "", icon: "Award", section: "certified", sort_order: certs.length + 1 })}>
          <Plus /> Add badge
        </Button>
      }
    >
      <ul className="grid gap-3 lg:grid-cols-2">
        {certs.map((c, i) => (
          <CertRow key={c.id} c={c} first={i === 0} last={i === certs.length - 1} onMove={(dir) => move(i, dir)} onSave={(patch) => upsert.mutateAsync({ id: c.id, ...patch })} onDelete={() => setDeleting(c)} />
        ))}
      </ul>
      <ConfirmDialog
        open={!!deleting}
        title={`Delete “${deleting?.title}”?`}
        description="It will be removed from the store immediately."
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onOpenChange={(o) => !o && setDeleting(null)}
      />
    </Panel>
  );
}

function CertRow({ c, first, last, onMove, onSave, onDelete }: { c: Certification; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onSave: (p: Partial<Certification>) => Promise<void>; onDelete: () => void }) {
  const [d, setD] = useState(c);
  const [saving, setSaving] = useState(false);
  useEffect(() => setD(c), [c]);
  const dirty = d.title !== c.title || d.description !== c.description || d.icon !== c.icon || d.image_url !== c.image_url || d.pdf_url !== c.pdf_url || d.section !== c.section;
  const Icon = certIcon(d.icon);

  const commit = async (patch: Partial<Certification>) => {
    setSaving(true);
    try {
      await onSave(patch);
      toast.success("Badge saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div className="flex items-start gap-3">
        {d.image_url ? (
          <img src={d.image_url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-contain" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="flex-1 space-y-2">
          <Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} className="h-9 font-semibold" />
          <Input value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} className="h-9" placeholder="Short description" />
        </div>
        <div className="flex flex-col">
          <button onClick={() => onMove(-1)} disabled={first} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Move up">
            <ArrowUp className="h-4 w-4" />
          </button>
          <button onClick={() => onMove(1)} disabled={last} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Move down">
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="space-y-1.5 rounded-lg border border-primary/30 bg-brand-soft/40 p-3">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Certificate (PDF) — opens when customers tap this badge</p>
        <FileUploader value={d.pdf_url ?? ""} onChange={(v) => setD({ ...d, pdf_url: v })} bucket="certificates" folder="pdf" accept="application/pdf,image/*" maxMB={10} label="PDF" />
        {!d.pdf_url && <p className="text-xs text-muted-foreground">No certificate yet — customers see “certificate will be added soon”.</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Show in section">
          <NativeSelect value={d.section ?? "certified"} onChange={(e) => setD({ ...d, section: e.target.value as CertSection })}>
            <option value="guarantee">100% Satisfaction Guarantee</option>
            <option value="certified">Certified Product</option>
          </NativeSelect>
        </Field>
        <Field label="Icon (when no image)">
          <NativeSelect value={d.icon} onChange={(e) => setD({ ...d, icon: e.target.value })}>
            {Object.keys(CERT_ICONS).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </NativeSelect>
        </Field>
        <div className="flex items-end justify-between gap-2 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={c.is_active} onCheckedChange={(v) => commit({ is_active: v })} /> Visible
          </label>
          <Button variant="ghost" size="icon" onClick={onDelete} className="text-muted-foreground hover:text-destructive" aria-label="Delete badge">
            <Trash2 />
          </Button>
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-primary">Change badge image</summary>
        <div className="pt-3">
          <ImageUploader value={d.image_url ? [d.image_url] : []} onChange={(v) => setD({ ...d, image_url: v[0] ?? "" })} folder="certifications" max={1} />
        </div>
      </details>
      {dirty && (
        <Button size="sm" className="w-full" disabled={saving} onClick={() => commit({ title: d.title, description: d.description, icon: d.icon, image_url: d.image_url, pdf_url: d.pdf_url, section: d.section })}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />} Save badge
        </Button>
      )}
    </li>
  );
}

