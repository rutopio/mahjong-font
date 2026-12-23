import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import type { Locale } from "@/lib/locale";

const FILES = import.meta.glob<Record<string, unknown>>("../locales/*.json", {
  import: "default",
});

// Route entry controls language; browser detection would disagree with shared URLs.
i18next.use(initReactI18next).init({
  resources: {},
  lng: "ja",
  fallbackLng: "ja",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export function isLanguageLoaded(code: Locale): boolean {
  return i18next.hasResourceBundle(code, "translation");
}

const pending = new Map<Locale, Promise<void>>();

/** Every locale defines every key, so no fallback locale has to load. */
export function loadLanguage(code: Locale): Promise<void> {
  let promise = pending.get(code);
  if (!promise) {
    const load = FILES[`../locales/${code}.json`];
    if (!load) return Promise.reject(new Error(`Unknown locale: ${code}`));
    promise = load()
      .then((messages) => {
        i18next.addResourceBundle(code, "translation", messages);
      })
      .catch((error) => {
        pending.delete(code);
        throw error;
      });
    pending.set(code, promise);
  }
  return promise;
}

export default i18next;
