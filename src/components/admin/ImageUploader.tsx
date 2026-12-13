import { useRef, useState, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";
import { PRODUCT_IMAGES_BUCKET, requireDb } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  value: string[];
  onChange: (urls: string[]) => void;
  /** Storage folder, e.g. "products/stamina-prash" or "brand" */
  folder: string;
  max?: number;
  /** Storage bucket (default: product-images) */
  bucket?: string;
  className?: string;
}

const MAX_MB = 5;

/** Drag-and-drop uploader → Supabase Storage (product-images bucket), with URL paste fallback. */
export function ImageUploader({ value, onChange, folder, max = 10, className, bucket = PRODUCT_IMAGES_BUCKET }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [url, setUrl] = useState("");
  const single = max === 1;

  const upload = async (files: FileList | File[]) => {
    try {
      requireDb();
    } catch (e) {
      return toast.error((e as Error).message);
    }
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return toast.error("Please choose image files");
    const room = max - (single ? 0 : value.length);
    const batch = list.slice(0, Math.max(room, 0));
    if (!batch.length) return toast.error(`Maximum ${max} images`);

    setUploading(batch.length);
    const uploaded: string[] = [];
    for (const file of batch) {
      if (file.size > MAX_MB * 1024 * 1024) {
        toast.error(`${file.name} is larger than ${MAX_MB} MB`);
        setUploading((n) => n - 1);
        continue;
      }
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await requireDb().storage.from(bucket).upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
      if (error) toast.error(`Upload failed: ${error.message}`);
      else uploaded.push(requireDb().storage.from(bucket).getPublicUrl(path).data.publicUrl);
      setUploading((n) => n - 1);
    }
    if (uploaded.length) {
      onChange(single ? uploaded.slice(0, 1) : [...value, ...uploaded]);
      toast.success(`${uploaded.length} image${uploaded.length > 1 ? "s" : ""} uploaded`);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) upload(e.dataTransfer.files);
  };

  const addUrl = () => {
    const u = url.trim();
    if (!/^https?:\/\/\S+$/i.test(u)) return toast.error("Paste a full image URL starting with https://");
    onChange(single ? [u] : [...value, u].slice(0, max));
    setUrl("");
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className={cn("space-y-3", className)}>
      {value.length > 0 && (
        <ul className={cn("grid gap-2", single ? "grid-cols-1" : "grid-cols-3 sm:grid-cols-4")}>
          {value.map((src, i) => (
            <li key={src + i} className={cn("group relative overflow-hidden rounded-xl border bg-muted", single ? "aspect-[3/1]" : "aspect-square")}>
              <img src={src} alt="" className={cn("h-full w-full", single ? "object-contain" : "object-cover")} />
              {!single && i === 0 && (
                <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                  <Star className="h-3 w-3" /> Main
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                {!single && (
                  <span className="flex gap-1">
                    <IconBtn label="Move left" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn label="Move right" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </IconBtn>
                  </span>
                )}
                <IconBtn label="Remove" onClick={() => onChange(value.filter((_, k) => k !== i))}>
                  <X className="h-3.5 w-3.5" />
                </IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(single || value.length < max) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition",
            dragging ? "border-primary bg-brand-soft" : "border-input hover:border-primary/50 hover:bg-muted/50",
          )}
        >
          {uploading > 0 ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <ImagePlus className="h-6 w-6 text-primary" />}
          <p className="text-sm font-semibold">{uploading > 0 ? `Uploading ${uploading}…` : single ? (value.length ? "Replace image" : "Upload image") : "Drag & drop photos or click to upload"}</p>
          <p className="text-xs text-muted-foreground">JPG, PNG, WebP • up to {MAX_MB} MB{!single && ` • ${value.length}/${max}`}</p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple={!single}
            hidden
            onChange={(e) => {
              if (e.target.files) upload(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an image URL" className="h-10 pl-9" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addUrl())} />
        </div>
        <Button type="button" variant="outline" onClick={addUrl}>
          Add
        </Button>
      </div>
    </div>
  );
}

function IconBtn({ children, label, onClick, disabled }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground transition hover:bg-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}
