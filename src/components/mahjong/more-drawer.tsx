import {
  CaretRightIcon,
  CheckIcon,
  DotsThreeIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@rutopio/ui/drawer";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { Notations } from "@/components/mahjong/notations";
import { PlayersControl } from "@/components/mahjong/players-control";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PRESET_COLORS, themeOptions } from "@/lib/constants";
import type { Players } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

const swatchClass =
  "relative flex aspect-square items-center justify-center rounded-lg outline-none";

export interface TileStyleProps {
  theme: string;
  onThemeChange: (value: string) => void;
  onRedIndicatorChange: (enabled: boolean) => void;
  tileColor: string;
  onColorChange: (value: string) => void;
}

interface MoreDrawerProps extends TileStyleProps {
  players: Players;
  onPlayersChange: (players: Players) => void;
  className?: string;
}

/** What phones need less often: the players, the look and the notation. */
export function MoreDrawer({
  players,
  onPlayersChange,
  className,
  theme,
  onThemeChange,
  onRedIndicatorChange,
  tileColor,
  onColorChange,
}: MoreDrawerProps) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [showsNotation, setShowsNotation] = useState(false);
  const isColorful = theme !== "monochrome";
  const isPreset = PRESET_COLORS.some(
    (color) => color.toLowerCase() === tileColor.toLowerCase()
  );

  return (
    <>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger
          render={
            <Button variant="outline" className={className}>
              <DotsThreeIcon weight="bold" aria-hidden="true" />
              <span className="truncate">{t("ui.more")}</span>
            </Button>
          }
        />
        <DrawerContent>
          <DrawerHeader className="border-border border-b pb-4">
            <DrawerTitle>{t("ui.more")}</DrawerTitle>
          </DrawerHeader>
          <div className="flex flex-col gap-6 overflow-y-auto px-4 pt-4 pb-6">
            <PlayersControl
              className="flex h-11 w-full *:w-full"
              players={players}
              onPlayersChange={onPlayersChange}
            />
            <SegmentedControl
              aria-label={t("ui.theme")}
              className="flex h-11 w-full *:w-full"
              onValueChange={onThemeChange}
              options={themeOptions.map(({ value, labelKey }) => ({
                value,
                label: t(labelKey),
              }))}
              value={isColorful ? "colorful" : "monochrome"}
            />
            {isColorful && (
              <>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-base font-semibold">
                    {t("ui.tileColor")}
                  </legend>
                  <div className="grid grid-cols-6 gap-2">
                    {PRESET_COLORS.map((color) => {
                      const selected =
                        color.toLowerCase() === tileColor.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          aria-label={color}
                          aria-pressed={selected}
                          className={cn(
                            swatchClass,
                            "focus-visible:ring-ring/50 text-white focus-visible:ring-[3px]"
                          )}
                          style={{ backgroundColor: color }}
                          onClick={() => onColorChange(color)}
                        >
                          {selected && (
                            <CheckIcon
                              weight="bold"
                              className="size-5 drop-shadow-[0_0_2px_black]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                    <label
                      className={cn(
                        swatchClass,
                        "border-input focus-within:ring-ring/50 border border-dashed focus-within:ring-[3px]",
                        !isPreset && "border-solid"
                      )}
                      style={
                        isPreset ? undefined : { backgroundColor: tileColor }
                      }
                    >
                      {isPreset ? (
                        <PlusIcon className="size-5" aria-hidden="true" />
                      ) : (
                        <CheckIcon
                          weight="bold"
                          className="size-5 text-white drop-shadow-[0_0_2px_black]"
                          aria-hidden="true"
                        />
                      )}
                      <input
                        type="color"
                        aria-label={t("ui.customColor")}
                        value={tileColor}
                        onChange={(event) => onColorChange(event.target.value)}
                        className="absolute inset-0 size-full opacity-0"
                      />
                    </label>
                  </div>
                </fieldset>
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <label
                    htmlFor={`${id}-red`}
                    className="flex-1 text-base font-semibold"
                  >
                    {t("ui.showRedIndicator")}
                  </label>
                  <Checkbox
                    id={`${id}-red`}
                    checked={theme === "colorful-dots"}
                    onCheckedChange={onRedIndicatorChange}
                  />
                </div>
              </>
            )}
            <button
              type="button"
              className="border-border hover:bg-hover focus-visible:ring-ring/50 -mx-4 flex min-h-12 items-center justify-between border-t px-4 pt-3 text-base font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
              onClick={() => {
                setOpen(false);
                setShowsNotation(true);
              }}
            >
              {t("notation.notation")}
              <CaretRightIcon className="size-4" aria-hidden="true" />
            </button>
          </div>
        </DrawerContent>
      </Drawer>
      <Drawer open={showsNotation} onOpenChange={setShowsNotation}>
        <DrawerContent>
          <DrawerHeader className="border-border border-b pb-4">
            <DrawerTitle>{t("notation.notation")}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto overscroll-contain [--border:var(--hairline)]">
            <Notations theme={theme} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
