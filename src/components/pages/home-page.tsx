import { CircleNotchIcon } from "@phosphor-icons/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { FrameDot } from "@/components/layout/frame";
import { ActionButtons } from "@/components/mahjong/action-buttons";
import { InputSection } from "@/components/mahjong/input-section";
import { MahjongPreview } from "@/components/mahjong/mahjong-preview";
import { NotationHelpPanel } from "@/components/mahjong/notation-help-panel";
import { TilePicker } from "@/components/mahjong/tile-picker";
import { useMahjongState } from "@/hooks/use-mahjong-state";
import {
  expandMahjongNotation,
  insertNotationAtSelection,
  type NotationSelection,
  removeNotationAtSelection,
} from "@/lib/mahjong-notation";

export function HomePage() {
  const { t, ready } = useTranslation();
  const {
    input,
    setInput,
    selectedOption,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  } = useMahjongState();
  const [showNotations, setShowNotations] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(true);
  const [selection, setSelection] = useState<NotationSelection | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaretRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const caret = pendingCaretRef.current;
    if (caret !== null) {
      textareaRef.current?.setSelectionRange(caret, caret);
      pendingCaretRef.current = null;
    }
  });

  const applyKeyboardEdit = ({
    value,
    caret,
  }: {
    value: string;
    caret: number;
  }) => {
    pendingCaretRef.current = caret;
    setSelection({ start: caret, end: caret });
    setInput(value);
  };

  const handleInputChange = (value: string) => {
    setSelection(null);
    setInput(value);
  };

  const cursorStart = selection?.start ?? input.length;
  const cursorEnd = selection?.end ?? cursorStart;

  const transformedText = expandMahjongNotation(input);

  if (!ready) {
    return (
      <div
        className="flex w-full flex-1 items-center justify-center"
        role="status"
        aria-busy="true"
        aria-label={t("ui.loading")}
      >
        <CircleNotchIcon
          className="size-12 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <h1 className="sr-only">{t("ui.toolTitle")}</h1>

      <section
        aria-label={t("ui.mahjongPreview")}
        className="bg-hatch flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-4">
          <MahjongPreview
            text={transformedText}
            theme={theme}
            tileColor={tileColor}
          />

          {/* Always render to reserve layout space so the centered column does not
              shift when the buttons appear; hide it until there is input. */}
          <div className={input ? undefined : "invisible"} aria-hidden={!input}>
            <ActionButtons
              text={transformedText}
              theme={theme}
              tileColor={tileColor}
            />
          </div>
        </div>
      </section>

      <div className="border-border relative flex max-h-[70%] shrink-0 flex-col border-t">
        <FrameDot className="-top-[4.5px] -left-1" />
        <FrameDot className="-top-[4.5px] -right-1" />
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4">
            <InputSection
              input={input}
              onInputChange={handleInputChange}
              textareaRef={textareaRef}
              onSelectionChange={(start, end) => setSelection({ start, end })}
              selectedOption={selectedOption}
              onOptionChange={(value) => {
                setSelection(null);
                handleOptionChange(value);
              }}
              theme={theme}
              onThemeChange={setTheme}
              onRedIndicatorChange={setRedIndicator}
              onShowNotations={() => setShowNotations(true)}
              keyboardVisible={keyboardVisible}
              onToggleKeyboard={() => setKeyboardVisible((visible) => !visible)}
              tileColor={tileColor}
              onColorChange={setTileColor}
            />

            <div
              id="mahjong-tile-picker"
              className="w-full max-w-3xl"
              hidden={!keyboardVisible}
            >
              {keyboardVisible && (
                <TilePicker
                  input={input}
                  cursorStart={cursorStart}
                  cursorEnd={cursorEnd}
                  theme={theme}
                  tileColor={tileColor}
                  onSelect={(tile) =>
                    applyKeyboardEdit(
                      insertNotationAtSelection(input, tile, selection)
                    )
                  }
                  onRemoveLast={() =>
                    applyKeyboardEdit(
                      removeNotationAtSelection(input, selection)
                    )
                  }
                  onNewLine={() =>
                    applyKeyboardEdit(
                      insertNotationAtSelection(input, "\n", selection)
                    )
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <NotationHelpPanel
        open={showNotations}
        onOpenChange={setShowNotations}
        theme={theme}
      />
    </div>
  );
}
