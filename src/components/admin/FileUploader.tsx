import { useRef, useState } from "react";
import { ExternalLink, FileText, Film, Link2, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { requireDb } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (url: string) => void;
  bucket: "certificates" | "media";
  folder: string;
  /** e.g. "application/pdf,image/*" or "video/*" */
  accept: string;
  maxMB: number;
  label: string;
  kind?: "document" | "video";
  className?: string;
}

/** Single-file uploader (PDF certificates, videos) → Supabase Storage, with URL paste fallback. */
export function FileUploader({ value, onChange, bucket, folder, accept, maxMB, label, kind = "document", className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const Icon = kind === "video" ? Film : FileText;

  const upload = async (file: File) => {
    let db;
    try {
      db = requireDb();
    } catch (e) {
      return toast.error((e as Error).message);
    }
    if (file.size > maxMB * 1024 * 1024) return toast.error(`File is larger than ${maxMB} MB`);
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const safe = file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-").slice(0, 40).toLowerCase();
    const path = `${folder}/${Date.now()}-${safe || "file"}.${ext}`;
    const { error } = await db.storage.from(bucket).upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type || undefined });
    setBusy(false);
    if (error) return toast.error(`Upload failed: ${error.message}`);
    onChange(db.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    toast.success("Uploaded");
  };

  const fileName = value ? decodeURIComponent(value.split("/").pop() ?? value).replace(/^\d+-/, "") : "";

  return (
    <div className={cn("space-y-2", className)}>
      {value ? (
        <div className="flex items-center gap-2 rounded-xl border bg-brand-soft/50 p-2.5">
          <Icon className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium" title={value}>
            {fileName}
          </span>
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <a href={value} target="_blank" rel="noopener noreferrer" aria-label="Open file">
              <ExternalLink />
            </a>
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={() => onChange("")} aria-label="Remove file">
            <X />
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <Upload />} {value ? `Replace ${label}` : `Upload ${label}`}
        </Button>
        <span className="self-center text-xs text-muted-foreground">up to {maxMB} MB</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste a link" className="h-9 pl-9 text-sm" />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (!/^https?:\/\/\S+$/i.test(url.trim())) return toast.error("Paste a full link starting with https://");
            onChange(url.trim());
            setUrl("");
          }}
        >
          Use link
        </Button>
      </div>
    </div>
  );
}
