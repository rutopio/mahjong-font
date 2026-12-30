import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { useLang } from "@/hooks/use-lang";
import { withLocale } from "@/lib/locale";

/** The one-dot tile of the favicon, in the square where the margins meet. */
export function CornerLogo() {
  const { t } = useTranslation();
  const language = useLang();
  return (
    <Link
      to={withLocale("/", language)}
      aria-label={t("ui.toolTitle")}
      className="text-foreground focus-visible:ring-ring/50 md:not-short:flex size-margin absolute top-0 left-0 z-20 hidden items-center justify-center rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
    >
      <svg
        viewBox="0 0 735 734"
        className="size-6"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M368,734c203,0,367-164,367-367s-164-367-367-367c-204,0-368,164-368,367s164,367,368,367ZM368,669c-167,0-298-139-298-302c0-165,133-302,298-302c162,0,297,135,297,302c0,162-131,302-297,302ZM368,530c91,0,165-71,165-160c0-91-73-162-165-162c-91,0-165,71-165,162c0,89,74,160,165,160Z" />
      </svg>
    </Link>
  );
}
