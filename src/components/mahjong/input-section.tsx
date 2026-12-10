import { XIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { Input } from "@rutopio/ui/input";
import { useTranslation } from "react-i18next";
import { NotationsButton } from "@/components/mahjong/notations-button";
import { ThemeSelector } from "@/components/mahjong/theme-selector";
import { YakuSelector } from "@/components/mahjong/yaku-selector";

interface InputSectionProps {
  input: string;
  onInputChange: (value: string) => void;
  selectedOption: string;
  onOptionChange: (value: string) => void;
  theme: string;
  onThemeChange: (value: string) => void;
  onRedIndicatorChange: (enabled: boolean) => void;
  onShowNotations: () => void;
  tileColor: string;
  onColorChange: (value: string) => void;
}

export function InputSection({
  input,
  onInputChange,
  selectedOption,
  onOptionChange,
  theme,
  onThemeChange,
  onRedIndicatorChange,
  onShowNotations,
  tileColor,
  onColorChange,
}: InputSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative w-full">
        <Input
          type="text"
          placeholder={t("ui.placeholder")}
          aria-label={t("ui.placeholder")}
          className="bg-background h-12 w-full px-12 text-center text-base lg:text-lg"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
        />
        {input && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-2 size-9 -translate-y-1/2"
            aria-label={t("ui.clearInput")}
            title={t("ui.clearInput")}
            onClick={() => onInputChange("")}
          >
            <XIcon aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="flex w-full flex-col gap-4 lg:flex-row lg:justify-between">
        <div className="flex flex-col items-center gap-4 lg:flex-row lg:flex-wrap lg:gap-2">
          <YakuSelector
            selectedOption={selectedOption}
            onOptionChange={onOptionChange}
          />
          <ThemeSelector
            theme={theme}
            onThemeChange={onThemeChange}
            onRedIndicatorChange={onRedIndicatorChange}
            tileColor={tileColor}
            onColorChange={onColorChange}
          />
        </div>

        <div className="mx-auto flex items-center gap-2 lg:mx-0">
          <NotationsButton onClick={onShowNotations} />
        </div>
      </div>
    </div>
  );
}
