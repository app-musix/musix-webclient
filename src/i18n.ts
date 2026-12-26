import { createI18n } from "vue-i18n";

import en_US from "./locales/en_US.json";
import pt_BR from "./locales/pt_BR.json";

export type SupportedLocale = "pt_BR" | "en_US";
export const supportedLocales: SupportedLocale[] = ["pt_BR", "en_US"];

const defaultLocale: SupportedLocale = "pt_BR";
const fallbackLocale: SupportedLocale = "pt_BR";

function isSupportedLocale(value: unknown): value is SupportedLocale {
  return value === "pt_BR" || value === "en_US";
}

function getInitialLocale(): SupportedLocale {
  try {
    const raw = localStorage.getItem("settings");
    if (!raw) return defaultLocale;
    const saved = JSON.parse(raw)?.locale;
    return isSupportedLocale(saved) ? saved : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

function applyDocumentLang(locale: SupportedLocale) {
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = locale === "pt_BR" ? "pt-BR" : "en-US";
  }
}

const activeLocale = getInitialLocale();
applyDocumentLang(activeLocale);

const i18n = createI18n({
  legacy: false,
  locale: activeLocale,
  fallbackLocale,
  globalInjection: true,
  messages: {
    pt_BR,
    en_US,
  },
});

export function setAppLocale(nextLocale: SupportedLocale) {
  if (!isSupportedLocale(nextLocale)) return;
  i18n.global.locale.value = nextLocale;
  applyDocumentLang(nextLocale);
}

export function useT() {
  return i18n.global;
}

export default i18n;
