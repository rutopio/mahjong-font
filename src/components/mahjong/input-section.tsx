import { XIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { YakuSelector } from "@/components/mahjong/yaku-selector";
import { SegmentedTabs } from "@/components/ui/segmented-control";

export type InputPanel = "keyboard" | "notation";

interface InputSectionProps {
  input: string;
  onInputChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSelectionChange: (start: number, end: number) => void;
  selectedOption: string;
  onOptionChange: (value: string) => void;
  panel: InputPanel;
}

export function InputSection({
  input,
  onInputChange,
  textareaRef,
  onSelectionChange,
  selectedOption,
  onOptionChange,
  panel,
}: InputSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="has-[textarea:focus-visible]:ring-ring/50 @container flex w-full flex-col ring-inset has-[textarea:focus-visible]:ring-[3px] lg:shrink-0 lg:grow">
      <div className="relative flex w-full lg:grow">
        <textarea
          ref={textareaRef}
          placeholder={t("ui.placeholder")}
          aria-label={t("ui.placeholder")}
          rows={Math.min(6, input.split(/\r\n?|\n/).length)}
          className="min-h-12 w-full resize-none bg-transparent p-4 pr-14 font-mono text-lg leading-7 outline-none lg:text-2xl lg:leading-9"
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

      <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-4">
        <YakuSelector
          selectedOption={selectedOption}
          onOptionChange={onOptionChange}
        />
        <SegmentedTabs
          aria-label={`${t("ui.keyboard")} / ${t("notation.notation")}`}
          earlyAction="tab"
          options={[
            { value: "keyboard", label: t("ui.keyboard") },
            { value: "notation", label: t("notation.notation") },
          ]}
          value={panel}
        />
      </div>
    </div>
  );
}
