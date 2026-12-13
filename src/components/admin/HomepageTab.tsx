import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Save, Trash2, Youtube, Film } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useStoreSettings } from "@/hooks/useStore";
import { youTubeId } from "@/components/store/VideosAbout";
import { cn } from "@/lib/utils";
import type { AboutBlock, StoreSettings, VideoItem } from "@/types/store";
import { Field, Panel, useSaveSettings } from "./shared";
import { ImageUploader } from "./ImageUploader";
import { FileUploader } from "./FileUploader";

type Draft = Pick<
  StoreSettings,
  "banner_enabled" | "banner_image_url" | "banner_mobile_image_url" | "banner_link" | "ticker_items" | "hero_enabled" | "videos_title" | "videos" | "about_blocks"
>;

const pick = (s: StoreSettings): Draft => ({
  banner_enabled: s.banner_enabled,
  banner_image_url: s.banner_image_url,
  banner_mobile_image_url: s.banner_mobile_image_url,
  banner_link: s.banner_link,
  ticker_items: s.ticker_items,
  hero_enabled: s.hero_enabled,
  videos_title: s.videos_title,
  videos: s.videos,
  about_blocks: s.about_blocks,
});

const MAX_VIDEOS = 4;
const emptyVideo = (): VideoItem => ({ title: "", url: "", kind: "youtube", poster: "" });
const emptyBlock = (): AboutBlock => ({ emoji: "✨", title: "", intro: "", points: [], outro: "" });

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function HomepageTab() {
  const settings = useStoreSettings();
  const save = useSaveSettings();
  const [d, setD] = useState<Draft>(() => pick(settings));
  const [tickerText, setTickerText] = useState(settings.ticker_items.join("\n"));
  useEffect(() => {
    setD(pick(settings));
    setTickerText(settings.ticker_items.join("\n"));
  }, [settings]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const current: Draft = { ...d, ticker_items: tickerText.split("\n").map((s) => s.trim()).filter(Boolean) };
  const dirty = JSON.stringify(current) !== JSON.stringify(pick(settings));

  const setVideo = (i: number, patch: Partial<VideoItem>) => set("videos", d.videos.map((v, k) => (k === i ? { ...v, ...patch } : v)));
  const setBlock = (i: number, patch: Partial<AboutBlock>) => set("about_blocks", d.about_blocks.map((b, k) => (k === i ? { ...b, ...patch } : b)));

  const submit = () => {
    const bad = current.videos.find((v) => v.kind === "youtube" && v.url && !youTubeId(v.url));
    if (bad) return toast.error(`“${bad.url}” is not a valid YouTube link`);
    save.mutate({ ...current, videos: current.videos.filter((v) => v.url.trim()) });
  };

  return (
    <div className="space-y-5">
      <div className="sticky top-[4.5rem] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 p-3 shadow-soft backdrop-blur">
        <p className="text-sm text-muted-foreground">{dirty ? "Unsaved changes." : "All changes saved."}</p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={!dirty}
            onClick={() => {
              setD(pick(settings));
              setTickerText(settings.ticker_items.join("\n"));
            }}
          >
            <RotateCcw /> Discard
          </Button>
          <Button size="sm" onClick={submit} disabled={!dirty || save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save & publish
          </Button>
        </div>
      </div>

      {/* ── Banner ── */}
      <Panel
        title="Big banner (top of homepage)"
        description="Full-width image at the top of the store. Recommended 1920 × 820 px for desktop and 1080 × 1350 px for mobile."
        actions={
          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={d.banner_enabled} onCheckedChange={(v) => set("banner_enabled", v)} /> Show banner
          </label>
        }
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Field label="Desktop banner">
            <ImageUploader value={d.banner_image_url ? [d.banner_image_url] : []} onChange={(v) => set("banner_image_url", v[0] ?? "")} folder="banner" bucket="media" max={1} />
          </Field>
          <Field label="Mobile banner (optional)" hint="If empty, the desktop banner is used on phones too.">
            <ImageUploader value={d.banner_mobile_image_url ? [d.banner_mobile_image_url] : []} onChange={(v) => set("banner_mobile_image_url", v[0] ?? "")} folder="banner" bucket="media" max={1} />
          </Field>
          <Field label="When customers click the banner, go to" hint="#shop = product list, #about = videos & description, or any full https:// link. Leave empty for no link.">
            <Input value={d.banner_link} onChange={(e) => set("banner_link", e.target.value)} placeholder="#shop" />
          </Field>
          <Field label="Scrolling gold strip (one line per message)" hint="Shown under the banner. Leave empty to hide.">
            <Textarea rows={5} value={tickerText} onChange={(e) => setTickerText(e.target.value)} />
          </Field>
        </div>
        <label className="mt-5 flex items-center gap-2 border-t pt-4 text-sm font-medium">
          <Switch checked={d.hero_enabled} onCheckedChange={(v) => set("hero_enabled", v)} /> Also show the text hero section (headline, stats, buttons) below the banner
        </label>
      </Panel>

      {/* ── Videos ── */}
      <Panel
        title="Awareness videos"
        description="Shown side by side with a gold border. Paste a YouTube link (normal, Shorts or youtu.be) or upload an MP4 (max 50 MB)."
        actions={
          d.videos.length < MAX_VIDEOS && (
            <Button size="sm" variant="outline" onClick={() => set("videos", [...d.videos, emptyVideo()])}>
              <Plus /> Add video
            </Button>
          )
        }
      >
        <Field label="Section heading (optional)" hint="Leave empty to use “Awareness Videos” in the shopper's language." className="mb-4 max-w-md">
          <Input value={d.videos_title} onChange={(e) => set("videos_title", e.target.value)} />
        </Field>

        {d.videos.length === 0 ? (
          <button
            type="button"
            onClick={() => set("videos", [emptyVideo(), emptyVideo()])}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-sm text-muted-foreground transition hover:border-primary/50 hover:bg-muted/40"
          >
            <Film className="h-7 w-7 text-primary" />
            No videos yet — click to add 2 videos
          </button>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {d.videos.map((v, i) => {
              const yt = v.kind === "youtube" ? youTubeId(v.url) : null;
              return (
                <li key={i} className="space-y-3 rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">Video {i + 1}</span>
                    <div className="flex">
                      <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => set("videos", move(d.videos, i, -1))} aria-label="Move up">
                        <ArrowUp />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === d.videos.length - 1} onClick={() => set("videos", move(d.videos, i, 1))} aria-label="Move down">
                        <ArrowDown />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={() => set("videos", d.videos.filter((_, k) => k !== i))} aria-label="Remove video">
                        <Trash2 />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-1">
                    {(["youtube", "file"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setVideo(i, { kind: k, url: "" })}
                        className={cn("flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition", v.kind === k ? "bg-card shadow-sm" : "text-muted-foreground")}
                      >
                        {k === "youtube" ? <Youtube className="h-4 w-4" /> : <Film className="h-4 w-4" />}
                        {k === "youtube" ? "YouTube link" : "Upload video"}
                      </button>
                    ))}
                  </div>

                  {v.kind === "youtube" ? (
                    <Field label="YouTube link">
                      <Input value={v.url} onChange={(e) => setVideo(i, { url: e.target.value.trim() })} placeholder="https://youtube.com/shorts/…" aria-invalid={!!v.url && !yt} />
                    </Field>
                  ) : (
                    <>
                      <Field label="Video file (MP4 / WebM)">
                        <FileUploader value={v.url} onChange={(url) => setVideo(i, { url })} bucket="media" folder="videos" accept="video/mp4,video/webm,video/quicktime" maxMB={50} label="video" kind="video" />
                      </Field>
                      <Field label="Cover image (optional)">
                        <ImageUploader value={v.poster ? [v.poster] : []} onChange={(p) => setVideo(i, { poster: p[0] ?? "" })} folder="videos" bucket="media" max={1} />
                      </Field>
                    </>
                  )}

                  <Field label="Caption (optional)">
                    <Input value={v.title} onChange={(e) => setVideo(i, { title: e.target.value })} placeholder="e.g. Formula 7 gets appreciation in China" />
                  </Field>

                  {(yt || (v.kind === "file" && v.url)) && (
                    <div className="overflow-hidden rounded-lg border-2 border-primary/70 bg-black">
                      <div className="relative aspect-video">
                        {yt ? (
                          <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`} title={`Preview ${i + 1}`} allowFullScreen />
                        ) : (
                          <video className="absolute inset-0 h-full w-full object-contain" src={v.url} poster={v.poster || undefined} controls playsInline preload="metadata" />
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {/* ── Description ── */}
      <Panel
        title="Description section"
        description="Shown under the videos. Each block has a heading, an optional intro line, bullet points and an optional closing line."
        actions={
          <Button size="sm" variant="outline" onClick={() => set("about_blocks", [...d.about_blocks, emptyBlock()])}>
            <Plus /> Add block
          </Button>
        }
      >
        <ul className="space-y-4">
          {d.about_blocks.map((b, i) => (
            <li key={i} className="space-y-3 rounded-xl border p-4">
              <div className="flex items-start gap-2">
                <Input value={b.emoji} onChange={(e) => setBlock(i, { emoji: e.target.value.slice(0, 4) })} className="w-14 text-center text-lg" aria-label="Emoji" />
                <Input value={b.title} onChange={(e) => setBlock(i, { title: e.target.value })} placeholder="Heading, e.g. Formula 7 Kyun Alag Hai?" className="flex-1 font-semibold" />
                <Button variant="ghost" size="icon" disabled={i === 0} onClick={() => set("about_blocks", move(d.about_blocks, i, -1))} aria-label="Move up">
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon" disabled={i === d.about_blocks.length - 1} onClick={() => set("about_blocks", move(d.about_blocks, i, 1))} aria-label="Move down">
                  <ArrowDown />
                </Button>
                <Button variant="ghost" size="icon" className="hover:text-destructive" onClick={() => set("about_blocks", d.about_blocks.filter((_, k) => k !== i))} aria-label="Delete block">
                  <Trash2 />
                </Button>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <Field label="Intro line (optional)">
                  <Textarea rows={2} value={b.intro} onChange={(e) => setBlock(i, { intro: e.target.value })} />
                </Field>
                <Field label="Closing line (optional)">
                  <Textarea rows={2} value={b.outro} onChange={(e) => setBlock(i, { outro: e.target.value })} />
                </Field>
              </div>
              <Field label="Bullet points (one per line)">
                <Textarea rows={5} value={b.points.join("\n")} onChange={(e) => setBlock(i, { points: e.target.value.split("\n") })} onBlur={(e) => setBlock(i, { points: e.target.value.split("\n").map((p) => p.trim()).filter(Boolean) })} />
              </Field>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">
          Tip: write health statements carefully — claims about curing or treating sexual problems can break Indian advertising law (Drugs & Magic Remedies Act).
        </p>
      </Panel>
    </div>
  );
}
