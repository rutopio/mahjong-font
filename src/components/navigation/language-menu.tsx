import { LanguageToggle } from "@rutopio/ui/language-toggle";
import { useIsNarrowViewport } from "@rutopio/ui/use-is-narrow-viewport";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useLang } from "@/hooks/use-lang";
import { languages } from "@/lib/constants";
import { loadLanguage } from "@/lib/i18n";
import { type Locale, withLocale } from "@/lib/locale";

export function LanguageMenu({ className }: { className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const language = useLang();
  const isNarrowViewport = useIsNarrowViewport();

  const handleLanguageChange = async (value: string) => {
    // Keep the current page on screen until its translation is ready; if the
    // download fails, the page itself retries it.
    await loadLanguage(value as Locale).catch(() => {});
    // Only the language changes: keep the hand, the scroll position and history.
    await navigate({
      to: withLocale(pathname, value as Locale),
      search: true,
      hash: true,
      replace: true,
      resetScroll: false,
      hashScrollIntoView: false,
    });
  };

  return (
    <LanguageToggle
      className={className}
      label={t("ui.language")}
      current={language}
      options={languages.map((lang) => ({
        value: lang.value as Locale,
        label: lang.label,
        htmlLang: lang.value,
      }))}
      isNarrowViewport={isNarrowViewport}
      onChange={handleLanguageChange}
    />
  );
}
