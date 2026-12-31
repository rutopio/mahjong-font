import {
  FacebookLogoIcon,
  LinkIcon,
  ThreadsLogoIcon,
  XLogoIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rutopio/ui/dialog";
import { Input } from "@rutopio/ui/input";
import { openShareWindow, usePageShare } from "@rutopio/ui/page-share";
import { useTranslation } from "react-i18next";
import { DialogContent } from "@/components/ui/dialog-content";
import { reportCopied, reportFailed } from "@/lib/feedback";
import { textActionClass } from "@/lib/text-action";

export function ApiShareButton() {
  const { t } = useTranslation();
  const { open, setOpen, shareUrl, targets, copy, share } = usePageShare({
    onCopied: (url) =>
      reportCopied(t("share.linkCopied"), { description: url }),
    onCopyError: () => reportFailed(t("imgApi.copyFailed")),
  });

  return (
    <>
      <Button variant="ghost" className={textActionClass} onClick={share}>
        {t("share.share")}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("share.shareTitle")}</DialogTitle>
            <DialogDescription>{t("share.shareDescription")}</DialogDescription>
          </DialogHeader>
          <Input
            value={shareUrl}
            disabled
            aria-label={t("apiActions.currentUrl")}
            className="bg-muted"
          />
          <div className="grid grid-cols-4 gap-2">
            <Button
              variant="outline"
              className="h-auto flex-col gap-2 py-3 [&_svg:not([class*='size-'])]:size-6"
              onClick={() => openShareWindow(targets[0].url)}
            >
              <FacebookLogoIcon aria-hidden="true" />
              <span className="text-sm">Facebook</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col gap-2 py-3 [&_svg:not([class*='size-'])]:size-6"
              onClick={() => openShareWindow(targets[1].url)}
            >
              <XLogoIcon aria-hidden="true" />
              <span className="text-sm">X</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col gap-2 py-3 [&_svg:not([class*='size-'])]:size-6"
              onClick={() => openShareWindow(targets[2].url)}
            >
              <ThreadsLogoIcon aria-hidden="true" />
              <span className="text-sm">Threads</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col gap-2 py-3 [&_svg:not([class*='size-'])]:size-6"
              data-sound="none"
              data-plays="copy failure"
              onClick={copy}
            >
              <LinkIcon aria-hidden="true" />
              <span className="text-sm">{t("share.copyLink")}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
