import { useEffect, useRef, useState } from "react";
import { Download, FileWarning, Loader2, MessageCircle } from "lucide-react";
// pdf.js "legacy" build = widest browser support (older Android/iOS phones too)
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { useStoreSettings } from "@/hooks/useStore";
import { whatsappLink } from "@/utils/whatsapp";
import type { Certification } from "@/types/store";
import { useCertTitle } from "./certText";

const isPdf = (url: string) => /\.pdf($|\?)/i.test(url) || url.startsWith("data:application/pdf");

/** Renders every page of a PDF to canvas with pdf.js (works on mobile, unlike <iframe>). */
function PdfPages({ url }: { url: string }) {
  const { t } = useI18n();
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pages, setPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const el = holder.current;
    if (!el) return;
    el.innerHTML = "";
    setState("loading");

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const doc = await pdfjs.getDocument({ url }).promise;
        if (cancelled) return;
        setPages(doc.numPages);
        const width = el.clientWidth || 600;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = "100%";
          canvas.className = "rounded-lg border bg-white shadow-soft";
          canvas.setAttribute("aria-label", t("page", { n, total: doc.numPages }));
          el.appendChild(canvas);
          await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
          if (n === 1) setState("ready");
        }
        setState("ready");
      } catch (err) {
        console.warn("[certificate] PDF render failed", err);
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url, t]);

  return (
    <div>
      {state === "loading" && (
        <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("loadingCertificate")}
        </p>
      )}
      {state === "error" && (
        <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <FileWarning className="h-4 w-4 shrink-0" /> {t("certLoadError")}
        </p>
      )}
      <div ref={holder} className="space-y-3" />
      {pages > 20 && <p className="mt-2 text-center text-xs text-muted-foreground">{t("page", { n: 20, total: pages })}</p>}
    </div>
  );
}

export function CertificateViewer({ cert, onOpenChange }: { cert: Certification | null; onOpenChange: (o: boolean) => void }) {
  const { t } = useI18n();
  const s = useStoreSettings();
  const certText = useCertTitle();
  const text = cert ? certText(cert) : null;

  return (
    <Dialog open={!!cert} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {cert && text && (
          <>
            <DialogHeader className="flex-row items-center gap-4 space-y-0 pe-8">
              {cert.image_url && <img src={cert.image_url} alt="" className="h-16 w-16 shrink-0 object-contain" />}
              <div>
                <DialogTitle className="text-xl">{text.title}</DialogTitle>
                <DialogDescription>{text.description}</DialogDescription>
              </div>
            </DialogHeader>

            {cert.pdf_url ? (
              <>
                {isPdf(cert.pdf_url) ? (
                  <PdfPages url={cert.pdf_url} />
                ) : (
                  <img src={cert.pdf_url} alt={text.title} className="w-full rounded-lg border bg-white shadow-soft" />
                )}
                <Button variant="outline" asChild>
                  <a href={cert.pdf_url} target="_blank" rel="noopener noreferrer" download>
                    <Download /> {t("openDownload")}
                  </a>
                </Button>
              </>
            ) : (
              <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">
                {cert.image_url && <img src={cert.image_url} alt="" className="mx-auto h-40 w-40 object-contain" />}
                <p className="text-sm text-muted-foreground">{t("certNotUploaded")}</p>
                <Button variant="whatsapp" asChild>
                  <a href={whatsappLink(s.whatsapp_primary, `Hello ${s.store_name}, please share the "${cert.title}" certificate.`)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle /> WhatsApp
                  </a>
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
