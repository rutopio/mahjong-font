import {
  CheckIcon,
  DownloadSimpleIcon,
  FacebookLogoIcon,
  LinkIcon,
  ShareNetworkIcon,
  ThreadsLogoIcon,
  XLogoIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rutopio/ui/dialog";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { lazy, Suspense, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { TileSvg } from "@/components/mahjong/tile-svg";
import { isTouchDevice } from "@/lib/is-touch-device";
import type { ScoreSheet } from "@/lib/score-sheet";
import {
  copyLink,
  shareToFacebook,
  shareToThreads,
  shareToX,
} from "@/lib/share-link";
import { textActionClass } from "@/lib/text-action";
import { encodePageQuery } from "@/lib/url-state";
import { cn } from "@/lib/utils";

const SaveImageDialog = lazy(() =>
  import("@/components/mahjong/save-image-dialog").then((m) => ({
    default: m.SaveImageDialog,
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
  /** Keeps the place of the buttons while there is nothing to save. */
  isEmpty: boolean;
  /** Shown after the share button. */
  children?: React.ReactNode;
}

const gridButtonClass =
  "h-auto flex-col gap-1.5 py-3 [&_svg:not([class*='size-'])]:size-6";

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
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadRequested, setDownloadRequested] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  const mounted = useRef(false);
  useMountEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(copyTimer.current);
    };
  });

  const preview = (
    <div className="flex items-center justify-center overflow-hidden p-2">
      <TileSvg
        text={text}
        theme={theme}
        tileColor={tileColor}
        ariaLabel={t("ui.mahjongPreview")}
        className="[&>svg]:h-auto [&>svg]:max-h-32 [&>svg]:w-full"
      />
    </div>
  );

  const shareUrl = () => {
    if (!isRearranged) return window.location.href;
    const url = new URL(window.location.href);
    url.search = encodePageQuery({ input: text, theme, tileColor }, scoreParam);
    return url.href;
  };

  const handleCopy = async () => {
    const url = shareUrl();
    try {
      await copyLink(url);
      if (!mounted.current) return;
      window.clearTimeout(copyTimer.current);
      setCopied(true);
      copyTimer.current = window.setTimeout(() => {
        copyTimer.current = undefined;
        setCopied(false);
      }, 2000);
      toast.success(t("imgApi.copied"), { description: url });
    } catch {
      toast.error(t("imgApi.copyFailed"));
    }
  };

  const handleShareClick = async () => {
    if (isTouchDevice() && navigator.share) {
      try {
        await navigator.share({
          title: t("ui.toolTitle"),
          url: shareUrl(),
        });
      } catch {
        // Dismissing the native share sheet should not open another dialog.
      }
      return;
    }
    setShareOpen(true);
  };

  return (
    <>
      <FluidHoverControls
        compact
        label={`${t("ui.saveAsImage")} / ${t("share.share")}`}
        className="base-site-header-actions"
      >
        <Button
          variant="ghost"
          className={cn(
            textActionClass,
            isEmpty && "invisible",
            "bg-primary! text-primary-foreground! hover:bg-primary/85! phone:order-last phone:ml-1 short:max-[52rem]:px-2 short:max-[52rem]:[&_svg]:hidden"
          )}
          onClick={() => {
            setDownloadRequested(true);
            setDownloadOpen(true);
          }}
        >
          <DownloadSimpleIcon aria-hidden="true" />
          <span className="phone:hidden lg:max-[75rem]:hidden">
            {t("ui.saveAsImage")}
          </span>
          <span className="phone:inline hidden lg:max-[75rem]:inline">
            {t("ui.save")}
          </span>
        </Button>

        <Button
          variant="ghost"
          className={cn(
            textActionClass,
            isEmpty && "invisible",
            "phone:size-11 phone:p-0 phone:[&_svg]:size-5"
          )}
          onClick={handleShareClick}
        >
          <ShareNetworkIcon
            className="md:not-short:hidden"
            aria-hidden="true"
          />
          <span className="phone:sr-only">{t("share.share")}</span>
        </Button>
        {children}
      </FluidHoverControls>

      {downloadRequested && (
        <Suspense>
          <SaveImageDialog
            open={downloadOpen}
            onOpenChange={setDownloadOpen}
            text={text}
            theme={theme}
            tileColor={tileColor}
            scoreSheet={scoreSheet}
          />
        </Suspense>
      )}

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("share.shareTitle")}</DialogTitle>
            <DialogDescription>{t("share.shareDescription")}</DialogDescription>
          </DialogHeader>
          {preview}
          <div className="grid grid-cols-4 gap-2">
            <Button
              variant="outline"
              className={gridButtonClass}
              onClick={() => shareToFacebook(shareUrl())}
            >
              <FacebookLogoIcon aria-hidden="true" />
              <span>Facebook</span>
            </Button>
            <Button
              variant="outline"
              className={gridButtonClass}
              onClick={() => shareToX(shareUrl())}
            >
              <XLogoIcon aria-hidden="true" />
              <span>X</span>
            </Button>
            <Button
              variant="outline"
              className={gridButtonClass}
              onClick={() => shareToThreads(shareUrl())}
            >
              <ThreadsLogoIcon aria-hidden="true" />
              <span>Threads</span>
            </Button>
            <Button
              variant="outline"
              className={gridButtonClass}
              onClick={handleCopy}
            >
              {copied ? (
                <CheckIcon aria-hidden="true" />
              ) : (
                <LinkIcon aria-hidden="true" />
              )}
              <span>{copied ? t("share.copied") : t("share.copyLink")}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
