import { Tabs } from "@base-ui/react/tabs";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { FrameDot } from "@/components/layout/frame";
import { ActionButtons } from "@/components/mahjong/action-buttons";
import { AlignSelector } from "@/components/mahjong/align-selector";
import {
  type InputPanel,
  InputSection,
} from "@/components/mahjong/input-section";
import { MahjongPreview } from "@/components/mahjong/mahjong-preview";
import { Notations } from "@/components/mahjong/notations";
import { ThemeSelector } from "@/components/mahjong/theme-selector";
import { TilePicker } from "@/components/mahjong/tile-picker";
import { useMahjongState } from "@/hooks/use-mahjong-state";
import {
  expandMahjongNotation,
  insertNotationAtSelection,
  type NotationSelection,
  removeNotationAtSelection,
} from "@/lib/mahjong-notation";
import type { TileAlign } from "@/lib/render-tile-svg";

const panelClass =
  "bg-hatch focus-visible:ring-ring/50 flex flex-col outline-none focus-visible:ring-[3px] focus-visible:ring-inset lg:min-h-0 lg:flex-1";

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
  const [panel, setPanel] = useState<InputPanel>("keyboard");
  const [align, setAlign] = useState<TileAlign>("left");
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
    <div className="flex min-h-0 w-full flex-1 flex-col lg:flex-row-reverse">
      <h1 className="sr-only">{t("ui.toolTitle")}</h1>

      <section
        aria-label={t("ui.mahjongPreview")}
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-4">
          <div className="flex w-full flex-wrap items-center gap-2">
            <AlignSelector align={align} onAlignChange={setAlign} />
            <ThemeSelector
              theme={theme}
              onThemeChange={setTheme}
              onRedIndicatorChange={setRedIndicator}
              tileColor={tileColor}
              onColorChange={setTileColor}
            />
          </div>

          <MahjongPreview
            text={transformedText}
            theme={theme}
            tileColor={tileColor}
            align={align}
          />

          <div className="flex w-full flex-wrap items-center gap-2">
            {/* Always render to reserve layout space so the centered column does not
              shift when the buttons appear; hide it until there is input. */}
            <div
              className={input ? undefined : "invisible"}
              aria-hidden={!input}
            >
              <ActionButtons
                text={transformedText}
                theme={theme}
                tileColor={tileColor}
              />
            </div>
          </div>
        </div>
      </section>

      <Tabs.Root
        value={panel}
        onValueChange={(value) => setPanel(value as InputPanel)}
        className="border-border relative flex max-h-[60%] shrink-0 flex-col border-t lg:max-h-none lg:w-1/2 lg:border-t-0 lg:border-r"
      >
        <FrameDot className="-top-[4.5px] -left-1 lg:-right-[4.5px] lg:left-auto" />
        <FrameDot className="-top-[4.5px] -right-1 lg:top-auto lg:-right-[4.5px] lg:-bottom-1" />
        {/* One scroll area when stacked; beside the result, separate panes at
            about 1:2, where the input only grows if its content needs it. */}
        <ScrollArea
          // Side by side it never scrolls; the frame dots alone would give it a bar.
          className="flex h-auto flex-col lg:flex-1 lg:[&>[data-slot=scroll-area-scrollbar]]:hidden"
          overscrollContain
          viewportClassName="h-auto min-h-0 lg:flex-1 lg:overflow-visible! lg:[&>*]:flex lg:[&>*]:h-full lg:[&>*]:flex-col"
        >
          <div className="lg:flex lg:max-h-[65%] lg:min-h-1/3 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:overscroll-contain">
            <InputSection
              input={input}
              onInputChange={handleInputChange}
              textareaRef={textareaRef}
              onSelectionChange={(start, end) => setSelection({ start, end })}
              panel={panel}
              selectedOption={selectedOption}
              onOptionChange={(value) => {
                setSelection(null);
                handleOptionChange(value);
              }}
            />
          </div>

          <div className="border-border relative border-t lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
            <FrameDot className="-top-[4.5px] -left-1 md:hidden lg:block" />
            <FrameDot className="-top-[4.5px] -right-[4.5px] md:hidden lg:block" />
            <Tabs.Panel value="keyboard" className={panelClass}>
              <ScrollArea className="flex-1" fill overscrollContain>
                <div className="flex min-h-full p-4">
                  <div className="m-auto w-full max-w-3xl">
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
                  </div>
                </div>
              </ScrollArea>
            </Tabs.Panel>
            <Tabs.Panel value="notation" className={panelClass}>
              <ScrollArea className="flex-1" overscrollContain>
                <div className="mx-auto w-full max-w-3xl p-4">
                  <Notations theme={theme} />
                </div>
              </ScrollArea>
            </Tabs.Panel>
          </div>
        </ScrollArea>
      </Tabs.Root>
    </div>
  );
}
