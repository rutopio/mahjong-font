import { XIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { NotationsButton } from "@/components/mahjong/notations-button";
import { ThemeSelector } from "@/components/mahjong/theme-selector";
import { YakuSelector } from "@/components/mahjong/yaku-selector";

interface InputSectionProps {
  input: string;
  onInputChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSelectionChange: (start: number, end: number) => void;
  selectedOption: string;
  onOptionChange: (value: string) => void;
  theme: string;
  onThemeChange: (value: string) => void;
  onRedIndicatorChange: (enabled: boolean) => void;
  onShowNotations: () => void;
  keyboardVisible: boolean;
  onToggleKeyboard: () => void;
  tileColor: string;
  onColorChange: (value: string) => void;
}

export function InputSection({
  input,
  onInputChange,
  textareaRef,
  onSelectionChange,
  selectedOption,
  onOptionChange,
  theme,
  onThemeChange,
  onRedIndicatorChange,
  onShowNotations,
  keyboardVisible,
  onToggleKeyboard,
  tileColor,
  onColorChange,
}: InputSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative w-full">
        <textarea
          ref={textareaRef}
          placeholder={t("ui.placeholder")}
          aria-label={t("ui.placeholder")}
          rows={Math.min(6, input.split(/\r\n?|\n/).length)}
          className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 min-h-12 w-full resize-y rounded-md border px-4 py-2 pr-12 font-mono text-base leading-7 outline-none focus-visible:ring-[3px] lg:text-lg"
          value={input}
          onChange={(e) => {
            onInputChange(e.target.value);
            onSelectionChange(e.target.selectionStart, e.target.selectionEnd);
          }}
          onSelect={(e) =>
            onSelectionChange(
              e.currentTarget.selectionStart,
              e.currentTarget.selectionEnd
            )
          }
        />
        {input && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-2 right-2 size-9"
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
          <Button
            type="button"
            variant="outline"
            data-early-action="toggle-keyboard"
            aria-controls="mahjong-tile-picker"
            aria-expanded={keyboardVisible}
            onClick={onToggleKeyboard}
          >
            {t(keyboardVisible ? "ui.hideKeyboard" : "ui.showKeyboard")}
          </Button>
          <NotationsButton onClick={onShowNotations} />
        </div>
      </div>
    </div>
  );
}
