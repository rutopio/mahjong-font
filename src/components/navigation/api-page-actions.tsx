import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { useTranslation } from "react-i18next";
import { ApiShareButton } from "@/components/navigation/api-share-button";
import { getMainScroll } from "@/lib/main-scroll";
import { textActionClass } from "@/lib/text-action";
import { cn } from "@/lib/utils";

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
    <div className="max-md:bg-background max-md:border-border fixed right-4 bottom-4 z-20 flex items-center max-md:rounded-lg max-md:border max-md:p-1 max-md:shadow-sm md:right-12 md:bottom-0 md:h-12 md:px-2">
      <FluidHoverControls
        compact
        label={label ?? t("apiActions.label")}
        className="base-site-header-actions"
      >
        <ApiShareButton />
        <Button
          variant="ghost"
          className={cn(textActionClass, "max-md:h-9")}
          onClick={scrollToTop}
        >
          {t("apiActions.scrollToTop")}
        </Button>
      </FluidHoverControls>
    </div>
  );
}
