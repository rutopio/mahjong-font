import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import translationDE from "@/locales/de.json";
import translationEN from "@/locales/en.json";
import translationES from "@/locales/es.json";
import translationFR from "@/locales/fr.json";
import translationID from "@/locales/id.json";
import translationJA from "@/locales/ja.json";
import translationKO from "@/locales/ko.json";
import translationNL from "@/locales/nl.json";
import translationPT from "@/locales/pt.json";
import translationVI from "@/locales/vi.json";
import translationZHCN from "@/locales/zh-CN.json";
import translationZHTW from "@/locales/zh-TW.json";

const resources = {
  en: { translation: translationEN },
  "zh-TW": { translation: translationZHTW },
  "zh-CN": { translation: translationZHCN },
  ja: { translation: translationJA },
  ko: { translation: translationKO },
  fr: { translation: translationFR },
  de: { translation: translationDE },
  es: { translation: translationES },
  pt: { translation: translationPT },
  nl: { translation: translationNL },
  id: { translation: translationID },
  vi: { translation: translationVI },
};

// Route entry controls language; browser detection would disagree with shared URLs.
i18next.use(initReactI18next).init({
  resources,
  lng: "ja",
  fallbackLng: "ja",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18next;
