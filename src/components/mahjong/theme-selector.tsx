import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { ColorPicker } from "@/components/mahjong/color-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { themeOptions } from "@/lib/constants";
import { cn } from "@/lib/utils";

// Stays mounted and keeps its space, so the row does not jump while it fades.
// `invisible` also keeps the hidden controls out of reach of the keyboard.
const FADE_CLASS =
  "transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none";

interface ThemeSelectorProps {
  theme: string;
  onThemeChange: (value: string) => void;
  onRedIndicatorChange: (enabled: boolean) => void;
  tileColor: string;
  onColorChange: (value: string) => void;
}

export function ThemeSelector({
  theme,
  onThemeChange,
  onRedIndicatorChange,
  tileColor,
  onColorChange,
}: ThemeSelectorProps) {
  const { t } = useTranslation();
  const id = useId();
  const isColorful = theme !== "monochrome";
  const selectedTheme = isColorful ? "colorful" : "monochrome";
  const fadeClass = cn(FADE_CLASS, !isColorful && "invisible opacity-0");

  // Hold the last color setting, so the check mark does not vanish mid-fade.
  const [redIndicator, setRedIndicator] = useState(theme === "colorful-dots");
  if (isColorful && redIndicator !== (theme === "colorful-dots")) {
    setRedIndicator(theme === "colorful-dots");
  }

  return (
    <div className="contents">
      <SegmentedControl
        aria-label={t("ui.theme")}
        className="bg-foreground/6"
        earlyAction="theme"
        onValueChange={onThemeChange}
        options={themeOptions.map(({ value, labelKey }) => ({
          value,
          label: t(labelKey),
        }))}
        value={selectedTheme}
      />
      <div className={cn("flex", fadeClass)}>
        <ColorPicker color={tileColor} onColorChange={onColorChange} />
      </div>
      <div
        className={cn(
          "has-focus-visible:ring-ring/50 relative flex h-9 items-center gap-2 rounded-lg px-2 has-focus-visible:ring-[3px]",
          fadeClass
        )}
      >
        <Checkbox
          data-early-action="red-indicator"
          id={`${id}-red-indicator`}
          className="focus-visible:ring-0"
          checked={redIndicator}
          onCheckedChange={onRedIndicatorChange}
        />
        <label
          data-early-action="red-label"
          htmlFor={`${id}-red-indicator`}
          className="text-foreground flex h-full cursor-pointer items-center text-base whitespace-nowrap"
        >
          {t("ui.showRedIndicator")}
        </label>
      </div>
    </div>
  );
}
