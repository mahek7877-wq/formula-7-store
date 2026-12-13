import type { StoreSettings } from "@/types/store";

/** "#14532D" -> [h, s, l] (0-360, 0-100, 0-100). Returns null for invalid input. */
export function hexToHsl(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hue = 0;
  let sat = 0;
  if (max !== min) {
    const d = max - min;
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue *= 60;
  }
  return [Math.round(hue), Math.round(sat * 100), Math.round(l * 100)];
}

const hsl = (h: number, s: number, l: number) => `${h} ${s}% ${l}%`;

function luminance(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** WCAG contrast check: is white text more readable on this colour than near-black text? */
export function prefersWhiteText(hex: string) {
  const l = luminance(hex);
  return (1.05 / (l + 0.05)) >= ((l + 0.05) / 0.05) * 0.9;
}

/** Writes the brand colours from Store Settings into the CSS variables used by Tailwind. */
export function applyTheme(s: Pick<StoreSettings, "primary_color" | "accent_color" | "background_color" | "text_color">) {
  const root = document.documentElement.style;
  const primary = hexToHsl(s.primary_color);
  const accent = hexToHsl(s.accent_color);
  const bg = hexToHsl(s.background_color);
  const fg = hexToHsl(s.text_color);

  if (primary) {
    const [h, sat, l] = primary;
    root.setProperty("--primary", hsl(h, sat, l));
    root.setProperty("--primary-foreground", prefersWhiteText(s.primary_color) ? "0 0% 100%" : "0 0% 9%");
    root.setProperty("--ring", hsl(h, sat, Math.min(l + 10, 60)));
    root.setProperty("--primary-light", hsl(h, Math.max(sat - 15, 30), Math.min(l + 22, 62)));
    root.setProperty("--primary-dark", hsl(h, sat, Math.max(l - 9, 10)));
    root.setProperty("--border", hsl(h, Math.min(sat, 35), 85));
    root.setProperty("--input", hsl(h, Math.min(sat, 30), 82));
    root.setProperty("--brand-soft", hsl(h, Math.min(sat, 55), 95));
    root.setProperty("--accent", hsl(h, Math.min(sat, 35), 94));
    root.setProperty("--accent-foreground", hsl(h, sat, Math.max(l - 4, 12)));
  }
  if (accent) {
    const [h, sat] = accent;
    root.setProperty("--gold", hsl(...accent));
    root.setProperty("--gold-foreground", prefersWhiteText(s.accent_color) ? "0 0% 100%" : "0 0% 9%");
    root.setProperty("--gold-soft", hsl(h, Math.min(sat, 90), 95));
    root.setProperty("--gold-ink", hsl(h, Math.min(sat, 90), 28));
  }
  if (bg) {
    root.setProperty("--background", hsl(...bg));
    root.setProperty("--muted", hsl(bg[0], Math.min(bg[1], 30), Math.max(bg[2] - 3, 0)));
    root.setProperty("--secondary", hsl(bg[0], Math.min(bg[1], 30), Math.max(bg[2] - 4, 0)));
  }
  if (fg) {
    root.setProperty("--foreground", hsl(...fg));
    root.setProperty("--card-foreground", hsl(...fg));
    root.setProperty("--popover-foreground", hsl(...fg));
  }
}
