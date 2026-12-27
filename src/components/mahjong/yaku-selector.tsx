import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@rutopio/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@rutopio/ui/drawer";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useIsNarrowViewport } from "@rutopio/ui/use-is-narrow-viewport";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TileSvg } from "@/components/mahjong/tile-svg";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { yakuExamples } from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import type { Players } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

export const PARENTHETICAL_SUFFIX_RE = /\s*\(.*\)$/;

interface TileStyle {
  theme: string;
  tileColor: string;
}

function YakuCommandList({
  players,
  theme,
  tileColor,
  onSelect,
  commandClassName,
  listClassName,
  scrollArea = false,
}: TileStyle & {
  players: Players;
  onSelect: (item: string) => void;
  commandClassName?: string;
  listClassName?: string;
  scrollArea?: boolean;
}) {
  const { t } = useTranslation();
  const examples = yakuExamples[players];
  const list = (
    <CommandList className={listClassName} scrollable={!scrollArea}>
      <CommandEmpty>{t("ui.noYakuFound")}</CommandEmpty>
      {examples.groups.map((group, index) => (
        <div key={group.labelKey}>
          {index > 0 && (
            <CommandSeparator className={scrollArea ? "mx-0" : undefined} />
          )}
          <CommandGroup
            heading={t(group.labelKey)}
            className="p-2 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pt-3 **:[[cmdk-group-heading]]:pb-2 **:[[cmdk-group-items]]:flex **:[[cmdk-group-items]]:flex-col **:[[cmdk-group-items]]:gap-1"
          >
            {group.items.map((item) => (
              <CommandItem
                key={item}
                value={t(item)}
                className="flex-col items-start gap-2.5 px-3 py-3"
                onSelect={() => onSelect(item)}
              >
                {t(item)}
                <TileSvg
                  text={expandMahjongNotation(examples.values[item] ?? "")}
                  theme={theme}
                  tileColor={tileColor}
                  className="w-full [&>svg]:h-auto [&>svg]:max-h-8 [&>svg]:w-auto [&>svg]:max-w-full"
                />
              </CommandItem>
            ))}
          </CommandGroup>
        </div>
      ))}
    </CommandList>
  );
  return (
    <Command className={commandClassName}>
      <CommandInput placeholder={t("ui.searchYaku")} />
      {scrollArea ? (
        <ScrollArea
          className="h-auto max-h-[60dvh] [&_[data-orientation=horizontal]]:hidden"
          viewportClassName="max-h-[60dvh]"
          scrollFade
          overscrollContain
        >
          {list}
        </ScrollArea>
      ) : (
        list
      )}
    </Command>
  );
}

interface YakuSelectorProps extends TileStyle {
  players: Players;
  selectedOption: string;
  onOptionChange: (value: string) => void;
}

export function YakuSelector({
  players,
  theme,
  tileColor,
  selectedOption,
  onOptionChange,
}: YakuSelectorProps) {
  const { t } = useTranslation();
  const isNarrowViewport = useIsNarrowViewport();
  const [open, setOpen] = useState(false);

  const selectedLabel = selectedOption
    ? selectedOption in yakuExamples[players].values
      ? t(selectedOption).replace(PARENTHETICAL_SUFFIX_RE, "")
      : undefined
    : undefined;

  const triggerButton = (
    <Button
      variant="outline"
      role="combobox"
      aria-expanded={open}
      aria-label={t("ui.examples")}
      className="border-input bg-background hover:bg-muted phone:h-11 md:not-short:w-fit md:not-short:min-w-36 md:not-short:flex-none lg:not-short:min-w-[180px] min-w-0 flex-1 justify-start px-3 font-normal"
      onClick={() => isNarrowViewport && setOpen(true)}
    >
      <BookmarkSimpleIcon aria-hidden="true" />
      <span
        className={cn("truncate", !selectedLabel && "text-muted-foreground")}
      >
        {selectedLabel ?? t("ui.examples")}
      </span>
    </Button>
  );

  if (isNarrowViewport) {
    return (
      <>
        {triggerButton}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{t("ui.examples")}</DrawerTitle>
              <DrawerDescription className="sr-only">
                {t("ui.examples")}
              </DrawerDescription>
            </DrawerHeader>
            <div className="overflow-auto p-2">
              <YakuCommandList
                players={players}
                theme={theme}
                tileColor={tileColor}
                commandClassName="bg-background"
                listClassName="max-h-none"
                onSelect={(item) => {
                  onOptionChange(item);
                  setOpen(false);
                }}
              />
            </div>
            <DrawerFooter>
              <DrawerClose
                render={<Button variant="outline">{t("ui.close")}</Button>}
              />
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={triggerButton} />
      <DialogContent className="gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="px-5 pt-5 pb-1">
          <DialogTitle>{t("ui.examples")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("ui.examples")}
          </DialogDescription>
        </DialogHeader>
        <YakuCommandList
          players={players}
          theme={theme}
          tileColor={tileColor}
          scrollArea
          onSelect={(item) => {
            onOptionChange(item);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
