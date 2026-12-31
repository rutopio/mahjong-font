import {
  ArrowUUpLeftIcon,
  BookOpenTextIcon,
  CalculatorIcon,
  KeyboardIcon,
  TextTIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  type ChangeEvent,
  type ClipboardEvent,
  Fragment,
  type KeyboardEvent,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  MoreDrawer,
  type TileStyleProps,
} from "@/components/mahjong/more-drawer";
import { PlayersControl } from "@/components/mahjong/players-control";
import { YakuSelector } from "@/components/mahjong/yaku-selector";
import { SegmentedTabs } from "@/components/ui/segmented-control";
import {
  addBreakPoints,
  BREAK_POINT,
  breaksAfter,
  offsetWithBreakPoints,
  removeBreakPoints,
} from "@/lib/breakable-notation";
import { splitNotation, splitUnknown } from "@/lib/mahjong-notation";
import { type Players, type TileKind, tileNotation } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

export type InputPanel = "keyboard" | "notation" | "score";

// A textarea cannot space tiles apart, so its own text is transparent and a copy
// behind it draws the characters and badges. Both must lay out text identically:
// the letter spacing makes the room, and the copy only shifts characters with
// `left`, which leaves line breaks and the caret alone.
const inputTextClass =
  "w-full p-4 pr-14 font-mono text-lg leading-7 whitespace-pre-wrap break-words [scrollbar-gutter:stable] lg:not-short:text-2xl lg:not-short:leading-9";

/** The row of buttons above the keys of phones. */
const toolClass =
  "h-11 min-w-0 shrink-0 rounded-lg px-3 text-base font-semibold max-w-[38%] max-[23rem]:px-2 max-[23rem]:[&_svg]:hidden short:max-md:px-2 short:max-md:[&_svg]:hidden";

const tabIconClass = "size-5 md:not-short:hidden";

/** Room for the gaps between badges; plain text keeps its normal spacing. */
const badgeTrackingClass = "tracking-[0.25em]";

/** All in em; LETTER_SPACING matches the tracking above. */
const LETTER_SPACING = 0.25;
const BADGE_GAP = 0.26;
const BADGE_PADDING = 0.12;

function TileBadge({ text }: { text: string }) {
  const chars = [...text];
  const middle = (chars.length - 1) / 2;
  const free = chars.length * LETTER_SPACING - BADGE_GAP - BADGE_PADDING * 2;
  const spacing = middle > 0 ? Math.max(0, free / (chars.length - 1)) : 0;
  return (
    <span className="bg-secondary rounded-lg box-decoration-clone shadow-[inset_0_0_0_0.13em_var(--background),inset_0_0_0_calc(0.13em+1px)_var(--border)]">
      {chars.map((char, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: characters have no identity beyond their position
          key={index}
          className="relative"
          style={{
            // Half the letter spacing centres each character in its own slot.
            left: `${LETTER_SPACING / 2 + (middle - index) * (LETTER_SPACING - spacing)}em`,
          }}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

interface InputSectionProps {
  input: string;
  onInputChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSelectionChange: (start: number, end: number) => void;
  /** Where typing continues; digits right before it may be unfinished. */
  caret: number;
  /** Tiles that a line has more than four of. */
  extraCopies: TileKind[];
  /** Tiles that the chosen number of players does not use. */
  outOfPlay: readonly TileKind[];
  players: Players;
  onPlayersChange: (players: Players) => void;
  styleProps: TileStyleProps;
  selectedOption: string;
  onOptionChange: (value: string) => void;
  panel: InputPanel;
  isFree: boolean;
  /** Undefined where free editing is not offered. */
  onFree?: () => void;
  /** Whether the points are a tab, rather than always in view. */
  hasScoreTab: boolean;
  canUndo: boolean;
  onUndo: () => void;
}

export function InputSection({
  input,
  onInputChange,
  textareaRef,
  onSelectionChange,
  caret,
  extraCopies,
  outOfPlay,
  players,
  onPlayersChange,
  styleProps,
  selectedOption,
  onOptionChange,
  panel,
  hasScoreTab,
  isFree,
  onFree,
  canUndo,
  onUndo,
}: InputSectionProps) {
  const { t } = useTranslation();
  const [isTextOpen, setIsTextOpen] = useState(false);
  const text = input.replace(/\r\n?/g, "\n");
  const segments = splitNotation(text);
  const parts = segments.map((segment) =>
    segment.isTile ? [] : splitUnknown(segment, caret)
  );
  const unknown = [
    ...new Set(
      parts
        .flat()
        .filter((part) => part.isUnknown)
        .map((part) => part.text)
    ),
  ];
  const hasBadges = segments.some((segment) => segment.isTile);
  const textClass = cn(inputTextClass, hasBadges && badgeTrackingClass);
  const badgesRef = useRef<HTMLDivElement>(null);

  // Input methods lose their place when the text changes under them, so new
  // break points wait until they finish.
  const [composing, setComposing] = useState<string | null>(null);
  const fieldText = composing ?? addBreakPoints(text);
  const pendingSelection = useRef<[number, number] | null>(null);
  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    pendingSelection.current = null;
    if (!pending || composing !== null) return;
    const [start, end] = pending.map((offset) =>
      offsetWithBreakPoints(text, offset)
    ) as [number, number];
    const field = textareaRef.current;
    if (field?.selectionStart !== start || field.selectionEnd !== end) {
      field?.setSelectionRange(start, end);
    }
  });
  const plainSelection = (field: HTMLTextAreaElement): [number, number] => [
    removeBreakPoints(field.value.slice(0, field.selectionStart)).length,
    removeBreakPoints(field.value.slice(0, field.selectionEnd)).length,
  ];
  const change = (value: string, start: number, end = start) => {
    pendingSelection.current = [start, end];
    onInputChange(value);
    onSelectionChange(start, end);
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const field = event.target;
    const { isComposing, inputType } = event.nativeEvent as InputEvent;
    setComposing(isComposing ? field.value : null);
    const value = removeBreakPoints(field.value);
    const [start, end] = plainSelection(field);
    // Only a break point was deleted: delete the character beyond it instead.
    if (value === text && inputType === "deleteContentBackward" && start > 0) {
      change(text.slice(0, start - 1) + text.slice(start), start - 1);
    } else if (value === text && inputType === "deleteContentForward") {
      change(text.slice(0, start) + text.slice(start + 1), start);
    } else {
      change(value, start, end);
    }
  };

  // Break points take no extra press to get past.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key, shiftKey, altKey, ctrlKey, metaKey } = event;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[key];
    if (!step || altKey || ctrlKey || metaKey) return;
    const field = event.currentTarget;
    const { selectionStart, selectionEnd, selectionDirection, value } = field;
    if (selectionStart !== selectionEnd && !shiftKey) return;
    const isBackward = selectionDirection === "backward";
    const focus = isBackward ? selectionStart : selectionEnd;
    if (value[step > 0 ? focus : focus - 1] !== BREAK_POINT) return;
    const moved = focus + step;
    const anchor = shiftKey
      ? isBackward
        ? selectionEnd
        : selectionStart
      : moved;
    field.setSelectionRange(
      Math.min(anchor, moved),
      Math.max(anchor, moved),
      moved < anchor ? "backward" : "forward"
    );
  };

  const handleCopy = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const [start, end] = plainSelection(event.currentTarget);
    if (start === end) return;
    event.preventDefault();
    event.clipboardData.setData("text/plain", text.slice(start, end));
    if (event.type === "cut") {
      change(text.slice(0, start) + text.slice(end), start);
    }
  };

  return (
    <div className="has-[textarea:focus-visible]:ring-ring/50 lg:not-short:shrink-0 lg:not-short:grow flex w-full flex-col ring-inset has-[textarea:focus-visible]:ring-[3px]">
      <div
        className={cn(
          "lg:not-short:grow relative flex w-full",
          // Phones have the tiles themselves to edit; the text opens on request.
          (!isTextOpen || panel === "score") && "phone:hidden"
        )}
      >
        {/* Gives the pane the height of the wrapped text, up to six lines. */}
        <div
          aria-hidden="true"
          className={cn(
            textClass,
            "invisible max-h-[calc(6lh+2rem)] overflow-hidden"
          )}
        >
          {fieldText || t("ui.placeholder")}
          {"\u200b"}
        </div>
        <div
          ref={badgesRef}
          aria-hidden="true"
          className={cn(
            textClass,
            "pointer-events-none absolute inset-y-0 left-0 overflow-hidden select-none forced-colors:hidden",
            hasBadges && "-left-[0.125em]"
          )}
        >
          {segments.map((segment, index) => (
            <Fragment key={segment.start}>
              {segment.isTile ? (
                <TileBadge text={segment.text} />
              ) : (
                <span
                  className="relative"
                  style={{ left: hasBadges ? `${LETTER_SPACING / 2}em` : 0 }}
                >
                  {parts[index]?.map((part, partIndex) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: parts have no identity beyond their position
                      key={partIndex}
                      className={cn(
                        part.isUnknown &&
                          "text-error underline decoration-wavy decoration-1 underline-offset-4"
                      )}
                    >
                      {part.text}
                    </span>
                  ))}
                </span>
              )}
              {breaksAfter(segments, index) && BREAK_POINT}
            </Fragment>
          ))}
          {/* A final line break only takes up a line when something follows it. */}
          {"\u200b"}
        </div>
        <textarea
          ref={textareaRef}
          placeholder={t("ui.placeholder")}
          aria-label={t("ui.placeholder")}
          aria-describedby="input-unknown"
          className={cn(
            textClass,
            "caret-foreground selection:bg-primary/20 placeholder:text-muted-foreground absolute inset-0 h-full resize-none bg-transparent text-transparent outline-none selection:text-transparent"
          )}
          value={fieldText}
          onChange={handleChange}
          onCompositionEnd={(e) => {
            pendingSelection.current = plainSelection(e.currentTarget);
            setComposing(null);
          }}
          onKeyDown={handleKeyDown}
          onCopy={handleCopy}
          onCut={handleCopy}
          onScroll={(e) => {
            if (badgesRef.current) {
              badgesRef.current.scrollTop = e.currentTarget.scrollTop;
            }
          }}
          onSelect={(e) =>
            onSelectionChange(...plainSelection(e.currentTarget))
          }
        />
        {input && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="hover:bg-hover absolute top-2 right-2 size-9"
            aria-label={t("ui.clearInput")}
            title={t("ui.clearInput")}
            data-sound="delete"
            onClick={() => onInputChange("")}
          >
            <XIcon aria-hidden="true" />
          </Button>
        )}
      </div>

      <p
        id="input-unknown"
        role="status"
        className={cn(
          "text-error truncate px-4 text-base empty:hidden",
          panel === "score" && "phone:hidden"
        )}
      >
        {[
          unknown.length > 0 &&
            t("ui.unknownNotation", { text: unknown.join(" ") }),
          extraCopies.length > 0 &&
            t("ui.extraCopies", {
              tiles: extraCopies.map(tileNotation).join(" "),
            }),
          outOfPlay.length > 0 &&
            t("ui.notInThree", {
              tiles: outOfPlay.map(tileNotation).join(" "),
            }),
        ]
          .filter(Boolean)
          .join(" / ")}
      </p>

      <div
        className={cn(
          "phone:px-2 phone:py-2 flex w-full flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-4",
          panel === "score" && "phone:p-0"
        )}
      >
        <div
          className={cn(
            "phone:gap-1 flex w-full min-w-0 items-center gap-2",
            panel === "score" && "phone:hidden"
          )}
        >
          <Button
            type="button"
            variant="outline"
            aria-expanded={isTextOpen}
            className={cn(
              toolClass,
              "aria-expanded:bg-selected phone:inline-flex hidden"
            )}
            onClick={() => {
              // Phones only raise their keyboard for a focus during the press.
              flushSync(() => setIsTextOpen(!isTextOpen));
              const field = textareaRef.current;
              if (isTextOpen || !field) return;
              field.focus();
              // A field that never had the focus starts at its first letter.
              const offset = offsetWithBreakPoints(
                removeBreakPoints(field.value),
                caret
              );
              field.setSelectionRange(offset, offset);
            }}
          >
            <TextTIcon aria-hidden="true" />
            <span className="truncate">{t("ui.editText")}</span>
          </Button>
          <div className="phone:hidden contents">
            <PlayersControl
              earlyAction="players"
              players={players}
              onPlayersChange={onPlayersChange}
              isFree={isFree}
              onFree={onFree}
            />
          </div>
          <YakuSelector
            players={players}
            theme={styleProps.theme}
            tileColor={styleProps.tileColor}
            selectedOption={selectedOption}
            onOptionChange={onOptionChange}
          />
          <MoreDrawer
            players={players}
            onPlayersChange={onPlayersChange}
            className={cn(toolClass, "phone:inline-flex hidden")}
            {...styleProps}
          />
          <Button
            type="button"
            variant="ghost"
            className="hover:bg-hover phone:hidden md:not-short:px-3 -mr-2 ml-auto h-9 shrink-0 px-2 text-base"
            aria-keyshortcuts="Meta+Z Control+Z"
            title={t("ui.undo")}
            disabled={!canUndo}
            data-sound="undo"
            onClick={onUndo}
          >
            <ArrowUUpLeftIcon aria-hidden="true" />
            <span className="lg:max-[75rem]:sr-only">{t("ui.undo")}</span>
          </Button>
        </div>
        {/* Beside the result, the tabs sit in the bottom page margin; on phones
            they are a bar at the bottom of the screen. */}
        <div className="phone:border-border phone:bg-frame short:right-1/2 phone:fixed phone:left-0 phone:right-0 phone:bottom-0 phone:z-20 phone:h-14 phone:border-t lg:not-short:fixed lg:not-short:bottom-0 lg:not-short:left-margin lg:not-short:z-20 lg:not-short:flex lg:not-short:h-margin lg:not-short:items-center lg:not-short:px-2">
          <SegmentedTabs
            aria-label={[
              t("ui.keyboard"),
              t("notation.notation"),
              ...(hasScoreTab ? [t("score.tab")] : []),
            ].join(" / ")}
            earlyAction="tab"
            itemClassName="px-2 sm:px-3"
            options={[
              {
                value: "keyboard",
                label: (
                  <>
                    <span className="phone:hidden">{t("ui.keyboard")}</span>
                    <span className="phone:inline hidden">{t("ui.input")}</span>
                  </>
                ),
                icon: (
                  <KeyboardIcon className={tabIconClass} aria-hidden="true" />
                ),
              },
              {
                value: "notation",
                label: t("notation.notation"),
                // Phones have it under "more".
                className: "phone:hidden",
                icon: (
                  <BookOpenTextIcon
                    className={tabIconClass}
                    aria-hidden="true"
                  />
                ),
              },
              ...(hasScoreTab
                ? [
                    {
                      value: "score" as const,
                      label: t("score.tab"),
                      className: "lg:not-short:hidden",
                      icon: (
                        <CalculatorIcon
                          className={tabIconClass}
                          aria-hidden="true"
                        />
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>
    </div>
  );
}
