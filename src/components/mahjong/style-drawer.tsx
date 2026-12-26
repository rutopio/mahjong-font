import { CheckIcon, PaletteIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@rutopio/ui/drawer";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PRESET_COLORS, themeOptions } from "@/lib/constants";
import { cn } from "@/lib/utils";

const swatchClass =
  "relative flex aspect-square items-center justify-center rounded-lg outline-none";

interface StyleDrawerProps {
  text: string;
  theme: string;
  onThemeChange: (value: string) => void;
  onRedIndicatorChange: (enabled: boolean) => void;
  tileColor: string;
  onColorChange: (value: string) => void;
}

/** The look of the tiles on phones, where the settings get room for names. */
export function StyleDrawer({
  text,
  theme,
  onThemeChange,
  onRedIndicatorChange,
  tileColor,
  onColorChange,
}: StyleDrawerProps) {
  const { t } = useTranslation();
  const id = useId();
  const isColorful = theme !== "monochrome";
  const isPreset = PRESET_COLORS.some(
    (color) => color.toLowerCase() === tileColor.toLowerCase()
  );

  return (
    <Drawer>
      <DrawerTrigger
        render={
          <Button
            variant="outline"
            className="h-9 rounded-lg px-3 text-base font-semibold"
          >
            <PaletteIcon aria-hidden="true" />
            {t("ui.style")}
          </Button>
        }
      />
      <DrawerContent>
        <DrawerHeader className="border-border border-b pb-4">
          <DrawerTitle>{t("ui.style")}</DrawerTitle>
        </DrawerHeader>
        <div className="flex flex-col gap-5 overflow-y-auto px-4 pt-4 pb-6">
          {text && (
            <TileSvg
              text={text}
              theme={theme}
              tileColor={tileColor}
              ariaLabel={t("ui.mahjongPreview")}
              className="[&>svg]:h-auto [&>svg]:max-h-20 [&>svg]:max-w-full"
            />
          )}
          <SegmentedControl
            aria-label={t("ui.theme")}
            className="h-10 w-full"
            itemClassName="flex-1"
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
                <legend className="mb-2 text-base font-medium">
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
              <div className="flex min-h-10 items-center justify-between gap-3">
                <label
                  htmlFor={`${id}-red`}
                  className="flex-1 text-base font-medium"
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
        </div>
      </DrawerContent>
    </Drawer>
  );
}
