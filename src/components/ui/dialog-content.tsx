import { XIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  DialogClose,
  DialogContent as SharedDialogContent,
} from "@rutopio/ui/dialog";
import { useTranslation } from "react-i18next";

/** The shared dialog, whose own close button only speaks English. */
export function DialogContent({
  children,
  ...props
}: Omit<React.ComponentProps<typeof SharedDialogContent>, "showCloseButton">) {
  const { t } = useTranslation();
  return (
    <SharedDialogContent showCloseButton={false} {...props}>
      {children}
      <DialogClose
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-4 right-4"
            aria-label={t("ui.close")}
          />
        }
      >
        <XIcon aria-hidden="true" />
      </DialogClose>
    </SharedDialogContent>
  );
}
