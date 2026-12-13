import { useEffect } from "react";
import { useStoreSettings } from "@/hooks/useStore";
import { applyTheme } from "@/lib/color";

/** Keeps CSS colour variables and the tab title in sync with Store Settings. */
export function ThemeApplier() {
  const s = useStoreSettings();
  useEffect(() => {
    applyTheme(s);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", s.primary_color);
  }, [s]);
  return null;
}
