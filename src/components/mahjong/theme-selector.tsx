import { useId } from "react";
import { useTranslation } from "react-i18next";

import { ColorPicker } from "@/components/mahjong/color-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { themeOptions } from "@/lib/constants";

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

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 lg:contents">
      <div className="bg-muted inline-flex h-9 rounded-lg p-[3px]">
        <RadioGroup
          aria-label={t("ui.theme")}
          className="group after:bg-background has-focus-visible:after:ring-ring/50 relative inline-grid grid-cols-2 items-center gap-0 text-base font-semibold after:absolute after:inset-y-0 after:w-1/2 after:rounded-md after:shadow-sm after:transition-[translate] after:duration-200 after:ease-out has-focus-visible:after:ring-[3px] data-[state=colorful]:after:translate-x-full motion-reduce:after:transition-none"
          data-state={selectedTheme}
          onValueChange={(value) => onThemeChange(value as string)}
          value={selectedTheme}
        >
          {themeOptions.map((option) => (
            <label
              key={option.value}
              data-early-action={`theme-${option.value}`}
              htmlFor={`${id}-${option.value}`}
              className="text-muted-foreground data-active:text-foreground relative z-10 inline-flex h-full items-center justify-center px-3 whitespace-nowrap transition-colors select-none"
              data-active={selectedTheme === option.value ? "" : undefined}
            >
              {t(option.labelKey)}
              <RadioGroupItem
                className="sr-only"
                id={`${id}-${option.value}`}
                value={option.value}
              />
            </label>
          ))}
        </RadioGroup>
      </div>
      {isColorful && (
        <>
          <ColorPicker color={tileColor} onColorChange={onColorChange} />
          <div
            className="border-input bg-background focus-within:ring-ring/50 data-[active=true]:border-primary/50 relative flex h-8 items-center gap-2 rounded-md border px-2.5 shadow-xs focus-within:ring-[3px]"
            data-active={theme === "colorful-dots"}
          >
            <Checkbox
              data-early-action="red-indicator"
              id={`${id}-red-indicator`}
              className="focus-visible:ring-0"
              checked={theme === "colorful-dots"}
              onCheckedChange={onRedIndicatorChange}
            />
            <label
              data-early-action="red-label"
              htmlFor={`${id}-red-indicator`}
              className="text-foreground cursor-pointer text-sm font-medium whitespace-nowrap"
            >
              {t("ui.showRedIndicator")}
            </label>
          </div>
        </>
      )}
    </div>
  );
}
