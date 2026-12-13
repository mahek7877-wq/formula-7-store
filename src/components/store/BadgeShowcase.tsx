import { useState } from "react";
import { FileText } from "lucide-react";
import { useCertifications } from "@/hooks/useStore";
import { useI18n } from "@/i18n/I18nProvider";
import { certIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { Certification, CertSection } from "@/types/store";
import { CertificateViewer } from "./CertificateViewer";
import { useCertTitle } from "./certText";

function BadgeTile({ c, onOpen, size = "lg" }: { c: Certification; onOpen: (c: Certification) => void; size?: "lg" | "sm" }) {
  const { t } = useI18n();
  const text = useCertTitle()(c);
  const Icon = certIcon(c.icon);
  const big = size === "lg";
  return (
    <button
      type="button"
      onClick={() => onOpen(c)}
      title={c.pdf_url ? t("viewCertificate") : text.title}
      className={cn("group flex flex-col items-center gap-2 rounded-2xl p-2 text-center transition focus-visible:ring-2 focus-visible:ring-ring", big && "p-3 hover:bg-card hover:shadow-soft")}
    >
      <span className={cn("relative grid place-items-center", big ? "h-28 w-28 sm:h-32 sm:w-32" : "h-14 w-14")}>
        {c.image_url ? (
          <img src={c.image_url} alt={text.title} loading="lazy" className="h-full w-full object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <span className="grid h-full w-full place-items-center rounded-full bg-gold-gradient text-primary-foreground">
            <Icon className={big ? "h-10 w-10" : "h-6 w-6"} />
          </span>
        )}
        {c.pdf_url && (
          <span className={cn("absolute -bottom-1 end-0 grid place-items-center rounded-full bg-primary text-primary-foreground shadow ring-2 ring-background", big ? "h-7 w-7" : "h-5 w-5")}>
            <FileText className={big ? "h-3.5 w-3.5" : "h-3 w-3"} />
          </span>
        )}
      </span>
      <span className={cn("font-semibold leading-tight", big ? "text-sm" : "text-[11px]")}>{text.title}</span>
      {big && c.pdf_url && <span className="text-[11px] font-semibold text-primary opacity-80 group-hover:underline">{t("viewCertificate")}</span>}
    </button>
  );
}

function Section({ title, certs, onOpen, tinted }: { title: string; certs: Certification[]; onOpen: (c: Certification) => void; tinted?: boolean }) {
  const { t } = useI18n();
  if (!certs.length) return null;
  return (
    <section className={cn("py-12 md:py-16", tinted && "border-y bg-card")}>
      <div className="container">
        <div className="mb-8 text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
          <span className="mx-auto mt-3 block h-1 w-24 rounded-full bg-gold-gradient" />
          <p className="mt-3 text-sm text-muted-foreground">{t("tapBadgeHint")}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {certs.map((c) => (
            <BadgeTile key={c.id} c={c} onOpen={onOpen} />
          ))}
        </div>
      </div>
    </section>
  );
}

/** "100% Satisfaction Guarantee" or "Certified Product" badge section. Each badge opens its certificate. */
export function BadgeShowcase({ section }: { section: CertSection }) {
  const { t } = useI18n();
  const { data: certs = [] } = useCertifications();
  const [open, setOpen] = useState<Certification | null>(null);
  const list = certs.filter((c) => (c.section ?? "certified") === section);
  return (
    <>
      <Section title={t(section === "guarantee" ? "guaranteeTitle" : "certifiedTitle")} certs={list} onOpen={setOpen} tinted={section === "guarantee"} />
      <CertificateViewer cert={open} onOpenChange={(o) => !o && setOpen(null)} />
    </>
  );
}

/** Small clickable badges for the product popup. */
export function BadgesCompact() {
  const { data: certs = [] } = useCertifications();
  const [open, setOpen] = useState<Certification | null>(null);
  if (!certs.length) return null;
  return (
    <>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-6">
        {certs.map((c) => (
          <BadgeTile key={c.id} c={c} onOpen={setOpen} size="sm" />
        ))}
      </div>
      <CertificateViewer cert={open} onOpenChange={(o) => !o && setOpen(null)} />
    </>
  );
}
