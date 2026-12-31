import { DownloadSimpleIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScoreSheet } from "@/lib/score-sheet";
import { canShareNatively, shareNatively } from "@/lib/share-link";
import { textActionClass } from "@/lib/text-action";
import { encodePageQuery } from "@/lib/url-state";
import { cn } from "@/lib/utils";

const SaveShareDialog = lazy(() =>
  import("@/components/mahjong/save-share-dialog").then((m) => ({
    default: m.SaveShareDialog,
  }))
);

interface ActionButtonsProps {
  text: string;
  theme: string;
  tileColor: string;
  /** Whether `text` is laid out differently from the input in the page URL. */
  isRearranged?: boolean;
  /** The points settings to share along with a rearranged hand. */
  scoreParam?: string;
  /** The points, to be saved along with the hand. */
  scoreSheet?: ScoreSheet;
  /** Turns the buttons off while there is nothing to save. */
  isEmpty: boolean;
  /** Shown after the share button. */
  children?: React.ReactNode;
}

export function ActionButtons({
  text,
  theme,
  tileColor,
  isRearranged = false,
  scoreParam,
  scoreSheet,
  isEmpty,
  children,
}: ActionButtonsProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);

  // Too much beside the hints of the narrower previews.
  const isLong = t("ui.saveAndShare").length > 10;

  const shareUrl = () => {
    if (!isRearranged) return window.location.href;
    const url = new URL(window.location.href);
    url.search = encodePageQuery({ input: text, theme, tileColor }, scoreParam);
    return url.href;
  };

  const openDialog = () => {
    setWasOpened(true);
    setIsOpen(true);
  };

  return (
    <>
      <FluidHoverControls
        compact
        label={t("ui.saveAndShare")}
        className="base-site-header-actions"
      >
        <Button
          variant="ghost"
          className={cn(
            textActionClass,
            "bg-primary! text-primary-foreground! hover:bg-primary/85! phone:order-last phone:ml-1 short:max-[52rem]:px-2 short:max-[52rem]:[&_svg]:hidden"
          )}
          disabled={isEmpty}
          // The dialog may still have to load.
          data-sound="dialog"
          onClick={openDialog}
        >
          <DownloadSimpleIcon aria-hidden="true" />
          <span className={cn("phone:hidden", isLong && "max-xl:hidden")}>
            {t("ui.saveAndShare")}
          </span>
          <span
            className={cn("phone:inline hidden", isLong && "max-xl:inline")}
          >
            {t("ui.save")}
          </span>
        </Button>

        {/* Phones: straight to the share sheet of the system. */}
        <Button
          variant="ghost"
          className={cn(
            textActionClass,
            "phone:inline-flex phone:size-11 phone:p-0 phone:[&_svg]:size-5! hidden"
          )}
          disabled={isEmpty}
          aria-label={t("share.share")}
          onClick={() =>
            canShareNatively()
              ? shareNatively(t("ui.toolTitle"), shareUrl())
              : openDialog()
          }
        >
          <ShareNetworkIcon aria-hidden="true" />
        </Button>
        {children}
      </FluidHoverControls>

      {wasOpened && (
        <Suspense>
          <SaveShareDialog
            open={isOpen}
            onOpenChange={setIsOpen}
            text={text}
            theme={theme}
            tileColor={tileColor}
            scoreSheet={scoreSheet}
            getPageUrl={shareUrl}
          />
        </Suspense>
      )}
    </>
  );
}
