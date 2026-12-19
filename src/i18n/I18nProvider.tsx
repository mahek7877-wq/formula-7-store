import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type Dict, type TKey } from "./locales/en";
import { hi } from "./locales/hi";
import { mr } from "./locales/mr";
import { gu } from "./locales/gu";
import { ta } from "./locales/ta";
import { bn } from "./locales/bn";
import { ne } from "./locales/ne";
import { ar } from "./locales/ar";
import { zh } from "./locales/zh";
import { ja } from "./locales/ja";
import { ru } from "./locales/ru";
import { getLanguage, LANGUAGES, type LangCode, type Language } from "./languages";

const DICTS: Record<LangCode, Dict> = { en, hi, mr, gu, ta, bn, ne, ar, zh, ja, ru };
const STORAGE_KEY = "f7_lang";

type Vars = Record<string, string | number>;

interface I18nValue {
  lang: LangCode;
  language: Language;
  setLang: (l: LangCode) => void;
  t: (key: TKey, vars?: Vars) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function detectInitial(): LangCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved in DICTS) return saved as LangCode;
  } catch {
    /* storage unavailable */
  }
  const nav = (typeof navigator !== "undefined" ? navigator.language : "en").toLowerCase().split("-")[0];
  return (LANGUAGES.some((l) => l.code === nav) ? nav : "en") as LangCode;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(detectInitial);
  const language = getLanguage(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = language.dir;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang, language.dir]);

  const t = useCallback(
    (key: TKey, vars?: Vars) => {
      let s = DICTS[lang][key] ?? en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, language, setLang: setLangState, t }), [lang, language, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Translate category names stored in English in the database. */
const CATEGORY_KEYS: Record<string, TKey> = {
  All: "cat_all",
  "Stamina & Vitality": "cat_stamina",
  "Herbal Oils": "cat_oils",
  "Wellness Devices": "cat_devices",
  "Joint Care": "cat_joint",
};
// eslint-disable-next-line react-refresh/only-export-components
export const categoryKey = (c: string): TKey | null => CATEGORY_KEYS[c] ?? null;
