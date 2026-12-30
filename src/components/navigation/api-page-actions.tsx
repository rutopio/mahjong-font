import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { useTranslation } from "react-i18next";
import { ApiShareButton } from "@/components/navigation/api-share-button";
import { getMainScroll } from "@/lib/main-scroll";
import { textActionClass } from "@/lib/text-action";

function scrollToTop() {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  getMainScroll()?.scrollTo({
    top: 0,
    behavior: reduceMotion ? "auto" : "smooth",
  });
}

/** Sits in the bottom page margin; floats over the content where there is none. */
export function ApiPageActions({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="phone:bg-background phone:border-border phone:rounded-lg phone:border phone:p-1 phone:shadow-md md:not-short:right-margin md:not-short:bottom-0 md:not-short:h-margin md:not-short:px-2 fixed right-4 bottom-4 z-10 flex items-center">
      <FluidHoverControls
        compact
        label={label ?? t("apiActions.label")}
        className="base-site-header-actions"
      >
        <ApiShareButton />
        <Button
          variant="ghost"
          className={textActionClass}
          onClick={scrollToTop}
        >
          {t("apiActions.scrollToTop")}
        </Button>
      </FluidHoverControls>
    </div>
  );
}
