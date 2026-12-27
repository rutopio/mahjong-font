import { Tabs } from "@base-ui/react/tabs";
import {
  ArrowElbowDownLeftIcon,
  CircleNotchIcon,
  CursorClickIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { FrameDot } from "@/components/layout/frame";
import { ActionButtons } from "@/components/mahjong/action-buttons";
import { EmptyPreview } from "@/components/mahjong/empty-preview";
import {
  type InputPanel,
  InputSection,
} from "@/components/mahjong/input-section";
import { MahjongPreview } from "@/components/mahjong/mahjong-preview";
import { Notations } from "@/components/mahjong/notations";
import { ScorePanel } from "@/components/mahjong/score-panel";
import { StyleDrawer } from "@/components/mahjong/style-drawer";
import { StylePopover } from "@/components/mahjong/style-popover";
import { ThemeSelector } from "@/components/mahjong/theme-selector";
import { TilePicker } from "@/components/mahjong/tile-picker";
import { useLang } from "@/hooks/use-lang";
import { useMahjongState } from "@/hooks/use-mahjong-state";
import { offsetWithBreakPoints } from "@/lib/breakable-notation";
import type { Locale } from "@/lib/locale";
import {
  expandMahjongNotation,
  hasLongLine,
  insertNotationAtSelection,
  type NotationSelection,
  removeNotationAtSelection,
  turnTileAtSelection,
  wrapLongLines,
} from "@/lib/mahjong-notation";
import {
  countCopies,
  findExtraCopies,
  MAX_COPIES,
  type TileKind,
  tileNotation,
} from "@/lib/score-hand";
import { arrangeRows, forPlayers, scoreInput } from "@/lib/score-input";
import { buildScoreSheet } from "@/lib/score-sheet";
import { textActionClass } from "@/lib/text-action";
import { cn } from "@/lib/utils";

const panelClass =
  "focus-visible:ring-ring/50 flex flex-col outline-none focus-visible:ring-[3px] focus-visible:ring-inset tab-panel";

// Everything ruled inside these panes uses the quieter line.
const quietPanelClass = cn(panelClass, "[--border:var(--hairline)]");

/** Languages whose names for the tile styles are short. */
const SHORT_NAMES: ReadonlySet<Locale> = new Set([
  "en",
  "ja",
  "ko",
  "zh-CN",
  "zh-TW",
]);
/** From which width half the bottom margin holds all the tile styles. */
const FITS_EARLY = { button: "max-xl:block", controls: "max-xl:hidden" };
const FITS_LATE = {
  button: "max-[1500px]:block",
  controls: "max-[1500px]:hidden",
};

export function HomePage() {
  const { t, i18n, ready } = useTranslation();
  const lang = useLang();
  const {
    input,
    setInput,
    typeInput,
    undo,
    redo,
    canUndo,
    selectedOption,
    players,
    setPlayers,
    panel,
    setPanel,
    settings,
    setScoreSettings,
    resetScore,
    scoreParam,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  } = useMahjongState();
  const scoreSettings = forPlayers(settings, players);
  const [selection, setSelection] = useState<NotationSelection | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaretRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const caret = pendingCaretRef.current;
    if (caret !== null) {
      const offset = offsetWithBreakPoints(input, caret);
      textareaRef.current?.setSelectionRange(offset, offset);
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
    typeInput(value);
  };

  // The browser cannot undo what buttons did to the text, so take over its keys.
  const handleUndoKeys = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    const isRedo =
      (key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey);
    if (key !== "z" && !isRedo) return;
    // Dialogs and other text fields keep their own undo.
    const isElsewhere =
      event.target instanceof Element &&
      event.target.closest(
        'input:not([type="checkbox"], [type="radio"]), [data-slot="dialog-content"], [data-slot="drawer-content"], [data-slot="drawer-popup"]'
      );
    if (isElsewhere || event.isComposing) return;
    event.preventDefault();
    setSelection(null);
    if (isRedo) redo();
    else undo();
  });
  useMountEffect(() => {
    const listener = (event: KeyboardEvent) => handleUndoKeys(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });

  const cursorStart = selection?.start ?? input.length;
  const cursorEnd = selection?.end ?? cursorStart;

  // A line is one hand, and a real set of tiles has four of each.
  const { koizumi } = scoreSettings.conditions.rules;
  const caretLine =
    (input
      .slice(0, cursorStart)
      .split(/[\r\n]/)
      .at(-1) ?? "") + (input.slice(cursorEnd).split(/[\r\n]/)[0] ?? "");
  const usedUp = new Set(
    koizumi
      ? []
      : countCopies(caretLine).flatMap((count, kind) =>
          count >= MAX_COPIES ? [tileNotation(kind)] : []
        )
  );

  // While scoring, the hand is shown, saved and shared with its winning tile
  // set apart.
  const isScoring = panel === "score";
  const arrangedRows = isScoring ? arrangeRows(input, scoreSettings) : [];
  const resultText = isScoring
    ? arrangedRows.map(({ text }) => text).join("\n")
    : expandMahjongNotation(input);
  const scored = isScoring ? scoreInput(input, scoreSettings) : null;
  const scoreSheet =
    scored?.outcome?.score &&
    buildScoreSheet(
      scored.outcome.score,
      {
        text: arrangedRows[scored.row]?.text ?? "",
        closed: scored.outcome.hand.melds.every((meld) => meld.concealed),
        deposits: scoreSettings.conditions.riichiSticks * 1000,
        players,
      },
      t,
      i18n.language
    );
  // Pressing a loose tile of a complete hand makes it the winning tile.
  const winningTileTargets = arrangedRows.flatMap(({ hand }, line) => {
    if (!hand) return [];
    const target = (kind: TileKind, glyph: number, pressed: boolean) => ({
      line,
      glyph,
      pressed,
      label: `${t("score.winningTile")}: ${tileNotation(kind)}`,
      onPress: () =>
        setScoreSettings({
          ...scoreSettings,
          input,
          row: line,
          winningTile: kind,
        }),
    });
    return [
      ...hand.loose.map((kind, glyph) => target(kind, glyph, false)),
      target(hand.winningTile, -1, true),
    ];
  });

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

  const styleFit = SHORT_NAMES.has(lang) ? FITS_EARLY : FITS_LATE;
  const styleProps = {
    theme,
    onThemeChange: setTheme,
    onRedIndicatorChange: setRedIndicator,
    tileColor,
    onColorChange: setTileColor,
  };

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col lg:flex-row-reverse">
      <h1 className="sr-only">{t("ui.toolTitle")}</h1>

      <section
        aria-label={t("ui.mahjongPreview")}
        className="bg-table flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4 max-md:py-3"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-4 max-md:gap-3">
          {input ? (
            <MahjongPreview
              text={resultText}
              theme={theme}
              tileColor={tileColor}
              targets={winningTileTargets}
            />
          ) : (
            <EmptyPreview
              players={players}
              theme={theme}
              tileColor={tileColor}
              onSelect={(example) => {
                setSelection(null);
                handleOptionChange(example);
              }}
            />
          )}
          {!isScoring && hasLongLine(input) && (
            <div className="bg-muted text-muted-foreground flex items-center gap-1 rounded-full py-1 pr-1 pl-4 text-base">
              {t("ui.longLine")}
              <Button
                type="button"
                variant="ghost"
                className="h-8 rounded-full px-3 text-base"
                onClick={() => {
                  setSelection(null);
                  setInput(wrapLongLines(input));
                }}
              >
                <ArrowElbowDownLeftIcon aria-hidden="true" />
                {t("ui.wrapLines")}
              </Button>
            </div>
          )}
          {/* Keeps its space on the other tabs, so that the hand stays put. */}
          {input && (isScoring || !hasLongLine(input)) && (
            <p
              aria-hidden={winningTileTargets.length === 0}
              className={cn(
                "bg-foreground/4 text-quiet flex items-center gap-1.5 rounded-full px-3 py-1 text-center text-sm",
                winningTileTargets.length === 0 && "invisible max-md:hidden"
              )}
            >
              <CursorClickIcon className="size-4 shrink-0" aria-hidden="true" />
              {t("score.pickWinningTile")}
            </p>
          )}

          {/* In the bottom page margin; without one, below the preview, where it
              keeps its space while hidden so that the preview does not shift. */}
          <div className="flex w-full flex-wrap items-center justify-between gap-2 md:contents">
            <div className="md:hidden">
              <StyleDrawer text={resultText} {...styleProps} />
            </div>
            {/* Under the preview; one button where the names do not fit there.
                Stacked, it goes between the reset and save buttons. */}
            <div className="hidden items-center gap-2 px-2 md:fixed md:bottom-0 md:left-[38%] md:z-20 md:flex md:h-14 lg:left-1/2">
              <div className={cn("hidden", styleFit.button)}>
                <StylePopover {...styleProps} />
              </div>
              <div className={cn("flex items-center gap-2", styleFit.controls)}>
                <ThemeSelector {...styleProps} />
              </div>
            </div>
            <div
              className={cn(
                "flex items-center md:fixed md:right-14 md:bottom-0 md:z-20 md:h-14 md:w-auto md:px-2",
                !input && "invisible"
              )}
              aria-hidden={!input}
            >
              <ActionButtons
                text={resultText}
                isRearranged={isScoring}
                scoreSheet={scoreSheet}
                scoreParam={scoreParam}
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
        className="border-border relative flex h-[60%] shrink-0 flex-col border-t max-md:h-[68%] max-md:pb-14 lg:h-auto lg:w-1/2 lg:border-t-0 lg:border-r"
      >
        <FrameDot className="-top-[4.5px] -left-1 lg:-right-[4.5px] lg:left-auto" />
        <FrameDot className="-top-[4.5px] -right-1 lg:top-auto lg:-right-[4.5px] lg:-bottom-1" />
        {/* The input stays put and only the pane below it scrolls. Beside the
            result they split about 1:3; the input grows if its content needs it. */}
        <div className="flex max-h-[65%] shrink-0 flex-col overflow-y-auto overscroll-contain max-md:max-h-1/2 lg:min-h-1/4">
          <InputSection
            input={input}
            onInputChange={handleInputChange}
            textareaRef={textareaRef}
            caret={cursorEnd}
            extraCopies={koizumi ? [] : findExtraCopies(input)}
            onSelectionChange={(start, end) => setSelection({ start, end })}
            panel={panel}
            canUndo={canUndo}
            onUndo={() => {
              setSelection(null);
              undo();
            }}
            theme={theme}
            tileColor={tileColor}
            players={players}
            onPlayersChange={(next) => {
              setSelection(null);
              setPlayers(next);
            }}
            selectedOption={selectedOption}
            onOptionChange={(value) => {
              setSelection(null);
              handleOptionChange(value);
            }}
          />
        </div>

        <div className="border-border relative flex min-h-0 flex-1 flex-col border-t">
          <FrameDot className="-top-[4.5px] -left-1 md:hidden lg:block" />
          <FrameDot className="-top-[4.5px] -right-[4.5px] md:hidden lg:block" />
          <Tabs.Panel
            value="keyboard"
            className={cn("bg-hatch max-md:[container-type:size]", panelClass)}
          >
            <ScrollArea className="flex-1" fill overscrollContain>
              <div className="flex min-h-full md:p-4">
                <div className="flex w-full md:m-auto md:max-w-3xl">
                  <TilePicker
                    players={players}
                    input={input}
                    cursorStart={cursorStart}
                    cursorEnd={cursorEnd}
                    theme={theme}
                    tileColor={tileColor}
                    usedUp={usedUp}
                    onSelect={(tile) =>
                      applyKeyboardEdit(
                        insertNotationAtSelection(input, tile, selection)
                      )
                    }
                    onTurnTile={() =>
                      applyKeyboardEdit(turnTileAtSelection(input, selection))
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
          <Tabs.Panel value="notation" className={quietPanelClass}>
            <ScrollArea className="flex-1" overscrollContain>
              <Notations theme={theme} />
            </ScrollArea>
          </Tabs.Panel>
          <Tabs.Panel value="score" className={quietPanelClass}>
            <ScorePanel
              input={input}
              settings={scoreSettings}
              onSettingsChange={setScoreSettings}
              onReset={resetScore}
              theme={theme}
              tileColor={tileColor}
            />
          </Tabs.Panel>
        </div>
      </Tabs.Root>

      {/* In the bottom page margin; without one, the panel has its own button. */}
      {isScoring && (
        <div className="fixed bottom-0 left-14 z-20 flex h-14 items-center px-2 max-md:hidden lg:right-1/2 lg:left-auto">
          <FluidHoverControls
            compact
            label={t("score.conditions")}
            className="base-site-header-actions"
          >
            <Button
              variant="ghost"
              className={textActionClass}
              onClick={resetScore}
            >
              {t("score.reset")}
            </Button>
          </FluidHoverControls>
        </div>
      )}
    </div>
  );
}
