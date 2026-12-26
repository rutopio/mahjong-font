import { Button } from "@rutopio/ui/button";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";

import { ThemeSelector } from "@/components/mahjong/theme-selector";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { textActionClass } from "@/lib/text-action";
import { cn } from "@/lib/utils";

/** The look of the tiles behind one button, where the margin has no room for it. */
export function StylePopover(props: ComponentProps<typeof ThemeSelector>) {
  const { t } = useTranslation();
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            className={cn(textActionClass, "aria-expanded:bg-foreground/6")}
          />
        }
      >
        {t("ui.style")}
      </PopoverTrigger>
      <PopoverContent
        aria-label={t("ui.style")}
        side="top"
        align="start"
        className="w-auto max-w-(--available-width) flex-row flex-wrap items-center gap-2"
      >
        <ThemeSelector {...props} />
      </PopoverContent>
    </Popover>
  );
}
