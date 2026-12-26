import {
  ArrowUUpLeftIcon,
  BookOpenTextIcon,
  CalculatorIcon,
  KeyboardIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { type RefObject, useRef } from "react";
import { useTranslation } from "react-i18next";
import { YakuSelector } from "@/components/mahjong/yaku-selector";
import {
  SegmentedControl,
  SegmentedTabs,
} from "@/components/ui/segmented-control";
import { splitNotation, splitUnknown } from "@/lib/mahjong-notation";
import type { Players } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

export type InputPanel = "keyboard" | "notation" | "score";

// A textarea cannot space tiles apart, so its own text is transparent and a copy
// behind it draws the characters and badges. Both must lay out text identically:
// the letter spacing makes the room, and the copy only shifts characters with
// `left`, which leaves line breaks and the caret alone.
const inputTextClass =
  "w-full p-4 pr-14 font-mono text-lg leading-7 whitespace-pre-wrap break-words [scrollbar-gutter:stable] lg:text-2xl lg:leading-9";

const tabIconClass = "size-5 md:hidden";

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
  players: Players;
  onPlayersChange: (players: Players) => void;
  theme: string;
  tileColor: string;
  selectedOption: string;
  onOptionChange: (value: string) => void;
  panel: InputPanel;
  canUndo: boolean;
  onUndo: () => void;
}

export function InputSection({
  input,
  onInputChange,
  textareaRef,
  onSelectionChange,
  caret,
  players,
  onPlayersChange,
  theme,
  tileColor,
  selectedOption,
  onOptionChange,
  panel,
  canUndo,
  onUndo,
}: InputSectionProps) {
  const { t } = useTranslation();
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

  return (
    <div className="has-[textarea:focus-visible]:ring-ring/50 flex w-full flex-col ring-inset has-[textarea:focus-visible]:ring-[3px] lg:shrink-0 lg:grow">
      <div
        className={cn(
          "relative flex w-full lg:grow",
          // Phones leave the space to the points; the preview shows the hand.
          panel === "score" && input && "max-md:hidden"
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
          {text || t("ui.placeholder")}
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
          {segments.map((segment, index) =>
            segment.isTile ? (
              <TileBadge key={segment.start} text={segment.text} />
            ) : (
              <span
                key={segment.start}
                className="relative"
                style={{ left: hasBadges ? `${LETTER_SPACING / 2}em` : 0 }}
              >
                {parts[index]?.map((part, partIndex) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts have no identity beyond their position
                    key={partIndex}
                    className={cn(
                      part.isUnknown &&
                        "text-red-600 underline decoration-wavy decoration-1 underline-offset-4"
                    )}
                  >
                    {part.text}
                  </span>
                ))}
              </span>
            )
          )}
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
            "caret-foreground placeholder:text-muted-foreground selection:bg-primary/20 absolute inset-0 h-full resize-none bg-transparent text-transparent outline-none selection:text-transparent"
          )}
          value={input}
          onChange={(e) => {
            onInputChange(e.target.value);
            onSelectionChange(e.target.selectionStart, e.target.selectionEnd);
          }}
          onScroll={(e) => {
            if (badgesRef.current) {
              badgesRef.current.scrollTop = e.currentTarget.scrollTop;
            }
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

      <p
        id="input-unknown"
        role="status"
        className={cn(
          "truncate px-4 text-base text-red-600 empty:hidden",
          panel === "score" && "max-md:hidden"
        )}
      >
        {unknown.length > 0 &&
          t("ui.unknownNotation", { text: unknown.join(" ") })}
      </p>

      <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-4 max-md:py-2">
        <div className="flex min-w-0 items-center gap-2 max-md:w-full">
          <SegmentedControl
            aria-label={t("players.label")}
            earlyAction="players"
            itemClassName="px-2 sm:px-3"
            options={[
              { value: "4", label: t("players.four") },
              { value: "3", label: t("players.three") },
            ]}
            value={players === 3 ? "3" : "4"}
            onValueChange={(value) => onPlayersChange(value === "3" ? 3 : 4)}
          />
          <YakuSelector
            players={players}
            theme={theme}
            tileColor={tileColor}
            selectedOption={selectedOption}
            onOptionChange={onOptionChange}
          />
          <Button
            type="button"
            variant="ghost"
            className="h-9 shrink-0 px-2 text-base md:px-3"
            aria-keyshortcuts="Meta+Z Control+Z"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <ArrowUUpLeftIcon aria-hidden="true" />
            {t("ui.undo")}
          </Button>
        </div>
        {/* Beside the result, the tabs sit in the bottom page margin; on phones
            they are a bar at the bottom of the screen. */}
        <div className="max-md:border-border max-md:bg-frame max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-14 max-md:border-t lg:fixed lg:bottom-0 lg:left-14 lg:z-20 lg:flex lg:h-14 lg:items-center lg:px-2">
          <SegmentedTabs
            aria-label={`${t("ui.keyboard")} / ${t("notation.notation")} / ${t("score.tab")}`}
            earlyAction="tab"
            itemClassName="px-2 sm:px-3"
            options={[
              {
                value: "keyboard",
                label: t("ui.keyboard"),
                icon: (
                  <KeyboardIcon className={tabIconClass} aria-hidden="true" />
                ),
              },
              {
                value: "notation",
                label: t("notation.notation"),
                icon: (
                  <BookOpenTextIcon
                    className={tabIconClass}
                    aria-hidden="true"
                  />
                ),
              },
              {
                value: "score",
                label: t("score.tab"),
                icon: (
                  <CalculatorIcon className={tabIconClass} aria-hidden="true" />
                ),
              },
            ]}
            value={panel}
          />
        </div>
      </div>
    </div>
  );
}
