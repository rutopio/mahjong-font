import { Tabs } from "@base-ui/react/tabs";
import {
  ArrowElbowDownLeftIcon,
  ArrowUUpLeftIcon,
  CircleNotchIcon,
  CursorClickIcon,
  EyeIcon,
  EyeSlashIcon,
  HandGrabbingIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { play } from "tonette";

import { FrameDot } from "@/components/layout/frame";
import { ActionButtons } from "@/components/mahjong/action-buttons";
import { EmptyPreview } from "@/components/mahjong/empty-preview";
import {
  type InputPanel,
  InputSection,
} from "@/components/mahjong/input-section";
import { MahjongPreview } from "@/components/mahjong/mahjong-preview";
import { Notations } from "@/components/mahjong/notations";
import { PhonePreview } from "@/components/mahjong/phone-preview";
import { ScorePanel } from "@/components/mahjong/score-panel";
import { StylePopover } from "@/components/mahjong/style-popover";
import { ThemeSelector } from "@/components/mahjong/theme-selector";
import { TilePicker } from "@/components/mahjong/tile-picker";
import type { TileTarget } from "@/components/mahjong/tile-svg";
import { LanguageMenu } from "@/components/navigation/language-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { useLang } from "@/hooks/use-lang";
import { useMahjongState } from "@/hooks/use-mahjong-state";
import { useIsPhone, useIsWide } from "@/hooks/use-media-query";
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
  findTilesOutOfPlay,
  MAX_COPIES,
  type Players,
  type TileKind,
  tileNotation,
} from "@/lib/score-hand";
import {
  arrangeRows,
  forPlayers,
  moveLooseTile,
  moveMeld,
  scoreInput,
} from "@/lib/score-input";
import { buildScoreSheet } from "@/lib/score-sheet";
import { readShowScore, writeShowScore } from "@/lib/score-visibility";
import { textActionClass } from "@/lib/text-action";
import { moveTile, placeTiles } from "@/lib/tile-rows";
import { cn } from "@/lib/utils";

const panelClass =
  "focus-visible:ring-ring/50 flex flex-col outline-none focus-visible:ring-[3px] focus-visible:ring-inset tab-panel";

// Everything ruled inside these panes uses the quieter line.
const quietPanelClass = cn(panelClass, "[--border:var(--hairline)]");

const hintClass =
  "bg-foreground/4 text-muted-foreground flex items-center gap-2 rounded-full px-3 py-1 text-center";

/**
 * Where the tile styles go in the top page margin: at the middle, above the
 * reset button, or at its end where the navigation reaches past the middle.
 */
const BESIDE_SHORT_NAV = {
  place:
    "lg:not-short:max-[1080px]:right-margin min-[1080px]:not-short:left-1/2",
  button: "lg:hidden",
  controls: "max-lg:hidden",
};
const BESIDE_LONG_NAV = {
  place:
    "lg:not-short:max-[1380px]:right-margin min-[1380px]:not-short:left-1/2",
  button: "min-[1160px]:hidden",
  controls: "max-[1160px]:hidden",
};
const SHORT_NAV: ReadonlySet<Locale> = new Set(["ko", "zh-CN", "zh-TW"]);

export function HomePage() {
  const isPhone = useIsPhone();
  const isWide = useIsWide();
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
    isFree: isFreeChosen,
    setFree,
    panel: chosenPanel,
    setPanel,
    settings,
    setScoreSettings,
    resetScore,
    autoSort,
    setAutoSort,
    setTileOrder,
    scoreParam,
    pointsParam,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  } = useMahjongState(isWide);
  // Phones show the notation in a drawer instead, and two columns always have
  // room for the points.
  const isElsewhere = isPhone
    ? chosenPanel === "notation"
    : isWide && chosenPanel === "score";
  const panel = isElsewhere ? "keyboard" : chosenPanel;
  const isFree = isFreeChosen && isWide !== false;
  // The prerendered page is laid out for two columns.
  const hasScorePane = isWide !== false && !isFree;
  const [showsScore, setShowsScore] = useState(readShowScore);
  // Phones have no margin for the switch, and the points on a tab of their own.
  const isScoreMasked = !showsScore && isPhone === false;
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
    else {
      if (canUndo) play("undo");
      undo();
    }
  });
  useMountEffect(() => {
    const listener = (event: KeyboardEvent) => handleUndoKeys(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });

  const handleUndo = () => {
    setSelection(null);
    undo();
  };
  const handlePlayersChange = (next: Players) => {
    setSelection(null);
    setPlayers(next);
  };

  const cursorStart = selection?.start ?? input.length;
  const cursorEnd = selection?.end ?? cursorStart;

  // A line is one hand, and a real set of tiles has four of each.
  // Free pictures may show any number.
  const anyCopies = isFree || scoreSettings.conditions.rules.koizumi;
  const caretLine =
    (input
      .slice(0, cursorStart)
      .split(/[\r\n]/)
      .at(-1) ?? "") + (input.slice(cursorEnd).split(/[\r\n]/)[0] ?? "");
  const usedUp = new Set(
    anyCopies
      ? []
      : countCopies(caretLine).flatMap((count, kind) =>
          count >= MAX_COPIES ? [tileNotation(kind)] : []
        )
  );

  // While scoring, the hand is shown, saved and shared with its winning tile
  // set apart.
  const isScoreTab = panel === "score";
  const isScoring = isScoreTab || hasScorePane;
  const arrangedRows = isScoring
    ? arrangeRows(input, scoreSettings, autoSort)
    : [];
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
  /** Melds move as a whole, in a group of their own for each line. */
  const meldTargets = (
    looseCount: number,
    melds: string[],
    line: number
  ): TileTarget[] => {
    if (melds.length < 2) return [];
    let glyph = looseCount;
    return melds.map((meld, place) => {
      const span = placeTiles(meld).length;
      const target = {
        line,
        // After a gap.
        glyph: glyph + 1,
        span,
        order: { group: ~line, place },
        label: t("ui.moveMeld", { index: place + 1 }),
      };
      glyph += span + 1;
      return target;
    });
  };
  // Pressing a loose tile of a complete hand makes it the winning tile.
  const winningTileTargets = arrangedRows.flatMap(({ hand }, line) => {
    if (!hand) return [];
    const target = (kind: TileKind, glyph: number, pressed: boolean) => ({
      line,
      glyph,
      pressed,
      order: pressed ? undefined : { group: line, place: glyph },
      label: `${t("score.winningTile")}: ${tileNotation(kind)}`,
      onPress: () => {
        if (pressed && line === scored?.row) return;
        setScoreSettings({
          ...scoreSettings,
          input,
          row: line,
          winningTile: kind,
        });
      },
    });
    return [
      ...hand.loose.map((kind, glyph) => target(kind, glyph, false)),
      ...meldTargets(hand.loose.length, hand.melds, line),
      target(hand.winningTile, -1, true),
    ];
  });

  // Any other text has all its tiles free to move.
  const isHand = winningTileTargets.length > 0;
  const tileTargets =
    isHand || resultText !== expandMahjongNotation(input)
      ? winningTileTargets
      : placeTiles(resultText).map((place, index) => ({
          ...place,
          order: { group: 0, place: index },
          label: t("ui.moveTile", { index: index + 1 }),
        }));
  const handleMove = (group: number, from: number, to: number) => {
    if (isHand) {
      setSelection(null);
      const isMeld = group < 0;
      const move = isMeld ? moveMeld : moveLooseTile;
      const line = isMeld ? ~group : group;
      setTileOrder(
        move(input, scoreSettings, autoSort, line, from, to),
        isMeld
      );
    } else {
      applyKeyboardEdit(moveTile(input, from, to));
    }
  };

  // Hands are never that long, so with the points in view it is about a picture.
  const showsLongLine =
    hasLongLine(input) && (isScoring ? isWide && !isHand : true);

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

  const styleFit = SHORT_NAV.has(lang) ? BESIDE_SHORT_NAV : BESIDE_LONG_NAV;
  const styleProps = {
    theme,
    onThemeChange: setTheme,
    onRedIndicatorChange: setRedIndicator,
    tileColor,
    onColorChange: setTileColor,
  };

  const scorePanel = (
    <ScorePanel
      input={input}
      settings={scoreSettings}
      onSettingsChange={setScoreSettings}
      onReset={resetScore}
      theme={theme}
      tileColor={tileColor}
      isPhone={isPhone}
      isMasked={isScoreMasked}
      onPlayersChange={handlePlayersChange}
    />
  );
  const resetButton = (
    <FluidHoverControls
      compact
      label={t("score.conditions")}
      className="base-site-header-actions"
    >
      <Button
        variant="ghost"
        className={textActionClass}
        data-sound="undo"
        onClick={resetScore}
      >
        {t("score.reset")}
      </Button>
    </FluidHoverControls>
  );

  return (
    // Two columns share their rows, about 1:2, so that the lines meet; the
    // first grows if the input or the preview needs it.
    <div className="lg:not-short:grid lg:not-short:grid-cols-2 lg:not-short:grid-rows-[minmax(33.333%,auto)_minmax(0,1fr)] short:flex-row flex min-h-0 w-full flex-1 flex-col">
      <h1 className="sr-only">{t("ui.toolTitle")}</h1>

      <section
        aria-label={t("ui.mahjongPreview")}
        className={cn(
          "bg-table phone:px-4 phone:py-3 short:pb-17 lg:not-short:col-start-2 lg:not-short:row-start-1 flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4",
          hasScorePane
            ? "lg:not-short:max-h-[calc((100dvh-2*var(--spacing-margin))/2)]"
            : "lg:not-short:row-span-2"
        )}
      >
        <div className="phone:gap-3 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-4">
          {input ? (
            <>
              {/* Only prerendering, before the screen is known, draws both. */}
              {isPhone !== false && (
                <div className="phone:flex hidden w-full flex-1">
                  <PhonePreview
                    text={isScoreTab ? resultText : input}
                    theme={theme}
                    tileColor={tileColor}
                    targets={tileTargets}
                    onMove={handleMove}
                    caret={isScoreTab ? undefined : cursorEnd}
                    onCaretChange={applyKeyboardEdit}
                  />
                </div>
              )}
              {!isPhone && (
                <div
                  className="phone:hidden lg:not-short:min-h-(--rows-height) flex w-full flex-1"
                  // Room for rows of a readable size, up to about four.
                  style={
                    {
                      "--rows-height": `${Math.min(resultText.split("\n").length, 4) * 3.5}rem`,
                    } as React.CSSProperties
                  }
                >
                  <MahjongPreview
                    text={resultText}
                    theme={theme}
                    tileColor={tileColor}
                    targets={tileTargets}
                    onMove={handleMove}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyPreview
              isCompact={hasScorePane}
              players={players}
              theme={theme}
              tileColor={tileColor}
              onSelect={(example) => {
                setSelection(null);
                handleOptionChange(example);
              }}
            />
          )}
          {showsLongLine && (
            <div className="phone:hidden bg-muted text-muted-foreground flex items-center gap-1 rounded-full py-1 pr-1 pl-4 text-base">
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
          {/* The hints stay in the middle while the button leaves them room. */}
          <div className="phone:contents flex w-full items-end gap-2">
            <div className="phone:hidden flex-1" />
            {input && !showsLongLine && (
              <div
                className={cn(
                  // A second line goes up into free space, so the hand stays put.
                  "md:not-short:h-9 md:not-short:pb-1 flex min-w-0 flex-wrap content-end items-center justify-center gap-2 text-sm",
                  (!isHand || isWide === undefined) && "phone:hidden"
                )}
              >
                <p className={cn(hintClass, isHand && "max-[359px]:hidden")}>
                  {isHand ? (
                    <CursorClickIcon className="size-4 shrink-0" aria-hidden />
                  ) : (
                    <HandGrabbingIcon className="size-4 shrink-0" aria-hidden />
                  )}
                  {isHand ? t("score.pickWinningTile") : t("ui.dragTiles")}
                </p>
                {isHand && (
                  // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside
                  <label
                    className={cn(
                      hintClass,
                      "hover:bg-press phone:min-h-9 cursor-pointer transition-colors select-none"
                    )}
                  >
                    <Checkbox
                      checked={autoSort}
                      onCheckedChange={setAutoSort}
                    />
                    {t("score.autoSort")}
                  </label>
                )}
              </div>
            )}
            {/* In the corner of the preview, or in the navbar of phones. */}
            <div
              className={cn(
                // Isolated, or the button would cover the menus of the navbar.
                "phone:fixed phone:top-0 phone:right-2 phone:z-20 phone:h-12 isolate flex min-w-fit flex-1 items-center justify-end",
                !input && "md:not-short:hidden"
              )}
            >
              <Button
                type="button"
                variant="ghost"
                className="phone:inline-flex hidden size-11 rounded-lg [&_svg]:size-5!"
                aria-label={t("ui.undo")}
                title={t("ui.undo")}
                disabled={!canUndo}
                data-sound="undo"
                onClick={handleUndo}
              >
                <ArrowUUpLeftIcon aria-hidden="true" />
              </Button>
              <ActionButtons
                text={resultText}
                isRearranged={isScoring}
                // Points that are hidden stay out of the picture as well.
                scoreSheet={isScoreMasked ? undefined : scoreSheet}
                scoreParam={isWide && scoreSheet ? pointsParam : scoreParam}
                theme={theme}
                tileColor={tileColor}
                isEmpty={!input}
              >
                {/* As close to share as undo is; elsewhere the header has it. */}
                <div className="phone:flex min-[360px]:phone:-ml-2 hidden">
                  <LanguageMenu className="size-11 rounded-lg [&_svg]:size-5!" />
                </div>
              </ActionButtons>
            </div>
          </div>
          {/* In the top page margin; stacked, in the one at the bottom. */}
          <div
            className={cn(
              "md:not-short:fixed md:not-short:max-lg:bottom-0 md:not-short:max-lg:left-[38%] lg:not-short:top-0 md:not-short:z-20 md:not-short:flex md:not-short:h-margin hidden items-center gap-2 px-2",
              styleFit.place
            )}
          >
            <div className={styleFit.button}>
              <StylePopover {...styleProps} />
            </div>
            <div className={cn("flex items-center gap-2", styleFit.controls)}>
              <ThemeSelector {...styleProps} />
            </div>
          </div>
        </div>
      </section>

      <Tabs.Root
        value={panel}
        onValueChange={(value) => setPanel(value as InputPanel)}
        className={cn(
          "border-border phone:pb-14 lg:not-short:col-start-1 lg:not-short:row-span-2 lg:not-short:row-start-1 lg:not-short:grid lg:not-short:h-auto lg:not-short:grid-rows-subgrid lg:not-short:border-t-0 lg:not-short:border-r short:h-auto short:w-1/2 short:border-t-0 short:border-l short:pb-0 relative flex h-[60%] shrink-0 flex-col border-t",
          // The keys at their full height; the points can use more.
          isScoreTab ? "phone:h-[74%]" : "phone:h-[min(68%,26rem)]"
        )}
      >
        <FrameDot className="lg:not-short:-right-[4.5px] lg:not-short:left-auto -top-[4.5px] -left-1" />
        <FrameDot className="lg:not-short:top-auto lg:not-short:-right-[4.5px] lg:not-short:-bottom-1 -top-[4.5px] -right-1" />
        {/* The input stays put and only the pane below it scrolls. */}
        <div className="phone:max-h-1/2 lg:not-short:max-h-[calc((100dvh-2*var(--spacing-margin))/2)] flex max-h-[65%] shrink-0 flex-col overflow-y-auto overscroll-contain">
          <InputSection
            input={input}
            onInputChange={handleInputChange}
            textareaRef={textareaRef}
            caret={cursorEnd}
            extraCopies={anyCopies ? [] : findExtraCopies(input)}
            outOfPlay={findTilesOutOfPlay(input, players)}
            onSelectionChange={(start, end) => setSelection({ start, end })}
            panel={panel}
            hasScoreTab={!isWide}
            canUndo={canUndo}
            onUndo={handleUndo}
            styleProps={styleProps}
            players={players}
            onPlayersChange={handlePlayersChange}
            isFree={isFree}
            onFree={
              isWide === false
                ? undefined
                : () => {
                    setSelection(null);
                    setFree();
                  }
            }
            selectedOption={selectedOption}
            onOptionChange={(value) => {
              setSelection(null);
              handleOptionChange(value);
            }}
          />
        </div>

        <div className="border-border relative flex min-h-0 flex-1 flex-col border-t">
          <FrameDot className="md:not-short:hidden lg:not-short:block -top-[4.5px] -left-1" />
          <FrameDot className="md:not-short:hidden lg:not-short:block -top-[4.5px] -right-[4.5px]" />
          <Tabs.Panel
            value="keyboard"
            className={cn("bg-hatch phone:[container-type:size]", panelClass)}
          >
            <ScrollArea className="flex-1" fill overscrollContain>
              <div className="md:not-short:p-4 flex min-h-full">
                <div className="md:not-short:m-auto md:not-short:max-w-3xl flex w-full">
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
          {!isWide && (
            <Tabs.Panel value="score" className={quietPanelClass}>
              {scorePanel}
            </Tabs.Panel>
          )}
        </div>
      </Tabs.Root>

      {hasScorePane && (
        <section
          aria-label={t("score.tab")}
          className="border-border lg:not-short:flex relative col-start-2 row-start-2 hidden min-h-0 flex-col border-t"
        >
          <FrameDot className="-top-[4.5px] -right-1" />
          <div className="flex min-h-0 flex-1 flex-col [--border:var(--hairline)]">
            {scorePanel}
          </div>
        </section>
      )}

      {/* In the bottom page margin; without one, the panel has its own button. */}
      {(hasScorePane || isScoreTab) && (
        <div
          className={cn(
            "phone:hidden right-margin h-margin fixed bottom-0 z-10 flex items-center px-2",
            // Before the screen is known: only wide ones show the points.
            !isScoreTab && "max-lg:hidden"
          )}
        >
          {resetButton}
        </div>
      )}
      {/* In the square where the margins meet, below the language. */}
      {(hasScorePane || isScoreTab) && (
        <div
          className={cn(
            "phone:hidden size-margin fixed right-0 bottom-0 z-10 flex items-center justify-center",
            !isScoreTab && "max-lg:hidden"
          )}
        >
          <FluidHoverControls
            compact
            label={t("score.tab")}
            className="base-site-header-actions"
          >
            <Button
              type="button"
              variant="ghost"
              className="h-9 w-11 rounded-lg [&_svg]:size-5!"
              aria-label={t(showsScore ? "score.hide" : "score.show")}
              title={t(showsScore ? "score.hide" : "score.show")}
              data-sound="toggle"
              onClick={() => {
                setShowsScore(!showsScore);
                writeShowScore(!showsScore);
              }}
            >
              {showsScore ? (
                <EyeIcon aria-hidden="true" />
              ) : (
                <EyeSlashIcon aria-hidden="true" />
              )}
            </Button>
          </FluidHoverControls>
        </div>
      )}
    </div>
  );
}
