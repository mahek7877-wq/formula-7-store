import { PlayCircle } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStore";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import type { AboutBlock, VideoItem } from "@/types/store";

/** Extracts the YouTube video id from watch / youtu.be / shorts / embed links. */
// eslint-disable-next-line react-refresh/only-export-components
export function youTubeId(url: string): string | null {
  const m =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i.exec(url.trim()) ??
    /^([A-Za-z0-9_-]{11})$/.exec(url.trim());
  return m ? m[1] : null;
}

function VideoCard({ v }: { v: VideoItem }) {
  const { t } = useI18n();
  const yt = v.kind === "youtube" ? youTubeId(v.url) : null;
  return (
    <figure className="overflow-hidden rounded-2xl border-2 border-primary/70 bg-black shadow-lift">
      <div className="relative aspect-video">
        {yt ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&playsinline=1`}
            title={v.title || "Video"}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : v.url ? (
          <video className="absolute inset-0 h-full w-full object-contain" src={v.url} poster={v.poster || undefined} controls playsInline preload="metadata">
            {t("videoUnsupported")}
          </video>
        ) : (
          <div className="absolute inset-0 grid place-items-center text-[#F3D27A]">
            <PlayCircle className="h-14 w-14 opacity-70" />
          </div>
        )}
      </div>
      {v.title && <figcaption className="bg-[#1C1408] px-4 py-2.5 text-sm font-semibold text-[#F3D27A]">{v.title}</figcaption>}
    </figure>
  );
}

function Block({ b }: { b: AboutBlock }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight sm:text-xl">
        {b.emoji && <span aria-hidden>{b.emoji}</span>}
        {b.title}
      </h3>
      {b.intro && <p className="mt-2 text-[15px] text-muted-foreground">{b.intro}</p>}
      {b.points.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {b.points.map((p, i) => (
            <li key={i} className="flex items-start gap-2 text-[15px]">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-gradient" />
              {p}
            </li>
          ))}
        </ul>
      )}
      {b.outro && <p className="mt-3 rounded-lg border-s-4 border-primary bg-brand-soft/60 px-3 py-2 text-[15px] font-medium">{b.outro}</p>}
    </section>
  );
}

/** Two awareness videos side by side + description card (all editable in Admin → Homepage). */
export function VideosAbout() {
  const s = useStoreSettings();
  const { t } = useI18n();
  const videos = s.videos.filter((v) => v.url.trim());
  const blocks = s.about_blocks.filter((b) => b.title.trim() || b.points.length);
  const showPlaceholders = import.meta.env.DEV && videos.length === 0;
  if (!videos.length && !blocks.length && !showPlaceholders) return null;

  return (
    <section id="about" className="scroll-mt-40 py-14 md:py-20">
      <div className="container max-w-5xl">
        {(videos.length > 0 || showPlaceholders) && (
          <>
            <div className="mb-8 text-center">
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{s.videos_title || t("videosTitle")}</h2>
              <span className="mx-auto mt-3 block h-1 w-24 rounded-full bg-gold-gradient" />
              <p className="mt-3 text-sm text-muted-foreground">{t("videosSub")}</p>
            </div>
            <div className={cn("grid gap-5", (videos.length || 2) > 1 && "md:grid-cols-2")}>
              {showPlaceholders
                ? [0, 1].map((i) => <VideoCard key={i} v={{ title: "Add a video in Admin → Homepage", url: "", kind: "youtube", poster: "" }} />)
                : videos.map((v, i) => <VideoCard key={i} v={v} />)}
            </div>
          </>
        )}

        {blocks.length > 0 && (
          <div className="mt-6 space-y-8 rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
            {blocks.map((b, i) => (
              <Block key={i} b={b} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
