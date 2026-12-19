import inFlag from "flag-icons/flags/4x3/in.svg";
import gbFlag from "flag-icons/flags/4x3/gb.svg";
import aeFlag from "flag-icons/flags/4x3/ae.svg";
import npFlag from "flag-icons/flags/4x3/np.svg";
import bdFlag from "flag-icons/flags/4x3/bd.svg";
import cnFlag from "flag-icons/flags/4x3/cn.svg";
import jpFlag from "flag-icons/flags/4x3/jp.svg";
import ruFlag from "flag-icons/flags/4x3/ru.svg";

export type LangCode = "en" | "hi" | "mr" | "gu" | "ta" | "bn" | "ne" | "ar" | "zh" | "ja" | "ru";

export interface Language {
  code: LangCode;
  /** Name in its own script */
  label: string;
  /** English name (shown small) */
  english: string;
  country: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const LANGUAGES: Language[] = [
  { code: "en", label: "English", english: "English", country: "United Kingdom", flag: gbFlag, dir: "ltr" },
  { code: "hi", label: "हिन्दी", english: "Hindi", country: "India", flag: inFlag, dir: "ltr" },
  { code: "mr", label: "मराठी", english: "Marathi", country: "India", flag: inFlag, dir: "ltr" },
  { code: "gu", label: "ગુજરાતી", english: "Gujarati", country: "India", flag: inFlag, dir: "ltr" },
  { code: "ta", label: "தமிழ்", english: "Tamil", country: "India", flag: inFlag, dir: "ltr" },
  { code: "bn", label: "বাংলা", english: "Bengali", country: "Bangladesh", flag: bdFlag, dir: "ltr" },
  { code: "ne", label: "नेपाली", english: "Nepali", country: "Nepal", flag: npFlag, dir: "ltr" },
  { code: "ar", label: "العربية", english: "Arabic", country: "UAE", flag: aeFlag, dir: "rtl" },
  { code: "zh", label: "简体中文", english: "Chinese", country: "China", flag: cnFlag, dir: "ltr" },
  { code: "ja", label: "日本語", english: "Japanese", country: "Japan", flag: jpFlag, dir: "ltr" },
  { code: "ru", label: "Русский", english: "Russian", country: "Russia", flag: ruFlag, dir: "ltr" },
];

export const getLanguage = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
