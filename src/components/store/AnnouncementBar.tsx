import { useStoreSettings } from "@/hooks/useStore";

export function AnnouncementBar() {
  const s = useStoreSettings();
  if (!s.announcement_text.trim()) return null;
  return (
    <div style={{ background: s.announcement_bg, color: s.announcement_fg }}>
      <p className="container py-2 text-center text-xs font-medium tracking-wide sm:text-[13px]">{s.announcement_text}</p>
    </div>
  );
}
