import { Button } from "@rutopio/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@rutopio/ui/drawer";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { createContext, useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { PlayersControl } from "@/components/mahjong/players-control";
import {
  ScoreConditions,
  type TileStyle,
} from "@/components/mahjong/score-conditions";
import { TileSvg } from "@/components/mahjong/tile-svg";
import { RollingNumber } from "@/components/ui/rolling-number";
import { reportCopied, reportFailed } from "@/lib/feedback";
import {
  allowedConditions,
  type Conditions,
  possibleIndicators,
  type Score,
} from "@/lib/score";
import {
  countCopies,
  type HandProblem,
  hasCalls,
  type Players,
} from "@/lib/score-hand";
import { type ScoreSettings, scoreInput } from "@/lib/score-input";
import { countRawFu, countsAsYakuman, paymentLines } from "@/lib/score-sheet";
import { cn } from "@/lib/utils";

const SLOT = "\uFFFC";

/** Stands in for a number, and says nothing about how long it is. */
const MASK = "****";
const MASKED_ROWS = ["first", "second", "third"];

/** Whether everything that gives the points away is masked. */
const MaskContext = createContext(false);

/** A translated phrase around one number, which rolls when it changes. */
function NumberPhrase({
  phrase,
  value,
  unitClassName,
}: {
  phrase: string;
  value: number | bigint;
  unitClassName?: string;
}) {
  const { t, i18n } = useTranslation();
  const isMasked = useContext(MaskContext);
  // The phrases name their number either way.
  const [before, after = ""] = t(phrase, { points: SLOT, value: SLOT }).split(
    SLOT
  );
  return (
    <>
      {before}
      {isMasked ? (
        <span className="font-mono leading-[calc(1lh-2px)]">{MASK}</span>
      ) : (
        <RollingNumber value={value} locale={i18n.language} />
      )}
      {/* The unit stays on the line of its number. */}
      <span className={unitClassName}>{after.replace(/^ /, "\u00A0")}</span>
    </>
  );
}

const Han = ({ value }: { value: number }) => (
  <NumberPhrase phrase="score.han" value={value} />
);
const Fu = ({ value }: { value: number }) => (
  <NumberPhrase phrase="score.fu" value={value} />
);

function CopyButton({
  text,
  className,
  children,
}: {
  /** Points as digits alone, ready for a spreadsheet. */
  text: string;
  /** Negative margins make up for the padding, so the number stays in line. */
  className: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const isMasked = useContext(MaskContext);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      reportCopied(t("ui.codeCopied"), {
        description: <span className="wrap-anywhere">{text}</span>,
      });
    } catch {
      reportFailed(t("imgApi.copyFailed"));
    }
  };

  if (isMasked) {
    return <span className={cn("block min-w-0", className)}>{children}</span>;
  }
  return (
    <button
      type="button"
      title={t("ui.copyImageShort")}
      className={cn(
        "hover:bg-hover active:bg-press focus-visible:ring-ring/50 block min-w-0 cursor-pointer rounded-md transition-colors outline-none focus-visible:ring-[3px]",
        className
      )}
      data-sound="none"
      data-plays="copy failure"
      onClick={copy}
    >
      {children}
    </button>
  );
}

function Payment({
  score,
  deposits,
  players,
}: {
  score: Score;
  deposits: number;
  players: Players;
}) {
  const isMasked = useContext(MaskContext);
  const lines = paymentLines(score, players);
  return lines.map((line, index) => (
    <p
      // biome-ignore lint/suspicious/noArrayIndexKey: the number of a line rolls on when who pays changes
      key={index}
      className={cn(
        "text-muted-foreground flex justify-end text-base wrap-anywhere",
        !isMasked && isHuge(score) && "phone:text-sm"
      )}
    >
      <CopyButton text={String(line.value)} className="-mx-2 px-2 text-right">
        <NumberPhrase {...line} />
        {deposits > 0 && index === lines.length - 1 && (
          <>
            {" + "}
            <NumberPhrase phrase="score.deposits" value={deposits} />
          </>
        )}
      </CopyButton>
    </p>
  ));
}

function Breakdown({
  title,
  total,
  items,
}: {
  title: string;
  total: React.ReactNode;
  items: {
    key: string;
    label: React.ReactNode;
    value: React.ReactNode;
    /** What pressing the row copies. */
    text: string;
  }[];
}) {
  return (
    <div className="min-w-0 flex-1">
      <h2 className="border-border flex justify-between gap-4 border-b px-4 py-2 text-base font-bold">
        <span>{title}</span>
        <span>{total}</span>
      </h2>
      <ul className="flex flex-col px-4 py-2 text-base">
        {items.map(({ key, label, value, text }) => (
          // As tall as a row with tiles, so that all rows are evenly spaced.
          <li key={key}>
            <CopyButton
              text={text}
              className="-mx-2 flex min-h-7 w-[calc(100%+1rem)] items-center justify-between gap-4 px-2 text-left"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-1 shrink-0 rounded-full bg-neutral-400"
                />
                {label}
              </span>
              <span className="text-muted-foreground shrink-0">{value}</span>
            </CopyButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Without a ceiling points can run to dozens of digits, too many for phones. */
const isHuge = (score: Score) => score.total >= 10n ** 12n;

function ScoreSummary({
  score,
  closed,
  deposits,
  players,
}: {
  score: Score;
  closed: boolean;
  deposits: number;
  players: Players;
}) {
  const { t, i18n } = useTranslation();
  const isMasked = useContext(MaskContext);
  const isYakuman = !isMasked && countsAsYakuman(score);
  const format = new Intl.NumberFormat(i18n.language);
  const hanAndFu = [
    t("score.han", { value: format.format(score.han) }),
    t("score.fu", { value: format.format(score.fu) }),
  ].join(" ");

  return (
    <div className="phone:gap-x-3 phone:py-1 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
      <p
        className={cn(
          "text-3xl font-bold tracking-tight wrap-anywhere",
          // Longer numbers would push the payment onto a line of its own.
          (isMasked || score.total < 10n ** 6n) &&
            "md:not-short:text-4xl xl:text-[2.75rem] xl:leading-none",
          !isMasked && isHuge(score) && "phone:text-lg phone:leading-6"
        )}
      >
        <CopyButton text={String(score.total)} className="-mx-2 px-2 text-left">
          <NumberPhrase
            phrase="score.points"
            value={score.total}
            // Leaves room for the payment beside it in narrow panes.
            unitClassName="text-base tracking-normal phone:font-semibold md:not-short:max-lg:text-[length:inherit] xl:text-[length:inherit]"
          />
        </CopyButton>
      </p>
      <div className="md:not-short:basis-52 lg:not-short:max-xl:basis-36 flex min-w-0 flex-1 basis-44 flex-col gap-1 text-right">
        <p className="flex flex-wrap items-center justify-end gap-x-2 text-base font-semibold">
          <span className="text-muted-foreground text-base font-normal">
            {t(closed ? "score.closedHand" : "score.openHand")}
          </span>
          {!isYakuman && (
            <CopyButton text={hanAndFu} className="-mx-2 px-2">
              <Han value={score.han} /> <Fu value={score.fu} />
            </CopyButton>
          )}
          {!isMasked && score.limit !== "none" && (
            <span className="bg-secondary text-secondary-foreground -my-0.5 rounded-md px-2 py-0.5">
              {score.yakuman > 1
                ? t("score.multipleYakuman", { times: score.yakuman })
                : t(`score.limit.${score.limit}`)}
            </span>
          )}
        </p>
        <Payment score={score} deposits={deposits} players={players} />
      </div>
    </div>
  );
}

function ScoreDetails({
  score,
  theme,
  tileColor,
}: TileStyle & { score: Score }) {
  const { t, i18n } = useTranslation();
  const isMasked = useContext(MaskContext);
  const isYakuman = countsAsYakuman(score);
  const rawFu = countRawFu(score);
  const format = new Intl.NumberFormat(i18n.language);
  const yakuman = (times: number) =>
    times > 1
      ? t("score.multipleYakuman", { times })
      : t("score.limit.yakuman");
  const className =
    "divide-border @lg:not-short:flex-1 @lg:not-short:flex-row @lg:not-short:divide-x @lg:not-short:divide-y-0 flex flex-col divide-y";

  if (isMasked) {
    // Always as many rows, whatever the hand is worth.
    const rows = (value: React.ReactNode) =>
      MASKED_ROWS.map((key) => ({ key, label: MASK, value, text: "" }));
    return (
      <div className={className}>
        <Breakdown
          title={t("score.yakuList")}
          total={<Han value={0} />}
          items={rows(<Han value={0} />)}
        />
        <Breakdown
          title={t("score.fuList")}
          total={<Fu value={0} />}
          items={rows(<Fu value={0} />)}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <Breakdown
        title={t("score.yakuList")}
        total={!isYakuman && <Han value={score.han} />}
        items={score.yaku.map((item) => ({
          key: item.key,
          label: t(item.key),
          value: isYakuman ? yakuman(item.han / 13) : <Han value={item.han} />,
          text: [
            t(item.key),
            isYakuman
              ? yakuman(item.han / 13)
              : t("score.han", { value: format.format(item.han) }),
          ].join(" "),
        }))}
      />
      {!isYakuman && (
        <Breakdown
          title={t("score.fuList")}
          total={
            <>
              {rawFu !== score.fu && (
                <>
                  <RollingNumber value={rawFu} locale={i18n.language} />
                  {" → "}
                </>
              )}
              <Fu value={score.fu} />
            </>
          }
          items={score.fuItems.map((item, index) => ({
            key: `${item.type}-${item.tiles ?? ""}-${index}`,
            label: (
              <>
                {t(`score.fuItem.${item.type}`)}
                {item.tiles && (
                  <TileSvg
                    text={item.tiles}
                    theme={theme}
                    tileColor={tileColor}
                    ariaLabel={item.tiles}
                    className="shrink-0 [&>svg]:h-5.5 [&>svg]:w-auto"
                  />
                )}
              </>
            ),
            value: <Fu value={item.fu} />,
            text: [
              t(`score.fuItem.${item.type}`),
              item.tiles,
              t("score.fu", { value: format.format(item.fu) }),
            ]
              .filter(Boolean)
              .join(" "),
          }))}
        />
      )}
    </div>
  );
}

function Problem({ children }: { children: React.ReactNode }) {
  return <p className="p-4 text-base">{children}</p>;
}

interface ScorePanelProps extends TileStyle {
  input: string;
  settings: ScoreSettings;
  onSettingsChange: (settings: ScoreSettings) => void;
  onReset: () => void;
  isPhone?: boolean;
  /** Shows the hand's worth as asterisks. */
  isMasked?: boolean;
  onPlayersChange: (players: Players) => void;
}

export function ScorePanel({
  input,
  settings,
  onSettingsChange,
  onReset,
  isPhone,
  isMasked = false,
  onPlayersChange,
  ...style
}: ScorePanelProps) {
  const { t } = useTranslation();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { picks, rows, row, outcome, problem } = scoreInput(input, settings);
  const handCopies = countCopies(rows[row] ?? "");
  const conditions = {
    ...settings.conditions,
    ...possibleIndicators(handCopies, settings.conditions),
  };
  const pick = (change: Partial<ScoreSettings>) =>
    onSettingsChange({
      conditions: settings.conditions,
      ...picks,
      ...change,
      input,
    });

  const describe = (issue: HandProblem) =>
    "tiles" in issue
      ? t(`score.problem.${issue.type}`, { tiles: issue.tiles })
      : t(`score.problem.${issue.type}`);

  const conditionProps = {
    ...style,
    conditions,
    onChange: (change: Partial<Conditions>) =>
      pick({ conditions: { ...settings.conditions, ...change } }),
    handCopies,
    isOpen: hasCalls(rows[row] ?? ""),
    allowedWith: outcome
      ? (change: Partial<Conditions>) =>
          allowedConditions(outcome.hand, outcome.winningTile, {
            ...conditions,
            ...change,
          })
      : null,
  };
  const result = outcome?.score ? (
    <ScoreSummary
      score={outcome.score}
      closed={outcome.hand.melds.every((meld) => meld.concealed)}
      deposits={conditions.riichiSticks * 1000}
      players={conditions.players}
    />
  ) : (
    <Problem>
      {problem
        ? describe(problem)
        : outcome?.problem && t(`score.problem.${outcome.problem}`)}
    </Problem>
  );

  return (
    // Every number here changes with the hand and conditions.
    <MaskContext value={isMasked}>
      <div className="flex min-h-0 flex-1 flex-col tabular-nums">
        {/* The points stay in view while the details and conditions scroll. */}
        <section
          aria-label={t("score.result")}
          aria-live="polite"
          // Holds the three lines of a split payment, so that changing the
          // conditions does not move what is below.
          className="border-border min-h-score relative z-10 flex shrink-0 flex-col justify-center border-b"
        >
          {result}
        </section>

        {/* Pulled up a pixel, under the line of the points, so that two lines
          never stack there. */}
        <div className="@container [container-type:size] isolate -mt-px flex min-h-0 flex-1 flex-col">
          <ScrollArea className="flex-1" fill overscrollContain>
            <div className="flex h-full flex-col">
              {/* Only the details scroll, until two of their lines no longer fit
                above the conditions; then all of it does. */}
              <ScrollArea className="phone:min-h-0 min-h-22 flex-1" fill>
                <div className="divide-border flex min-h-full flex-col divide-y">
                  {outcome?.score && (
                    <ScoreDetails score={outcome.score} {...style} />
                  )}

                  {rows.length > 1 && (
                    <div className="flex flex-col gap-2 p-4">
                      <h2 className="text-muted-foreground text-base font-normal">
                        {t("score.pickRow")}
                      </h2>
                      <div className="flex flex-col gap-1">
                        {rows.map((text, index) => (
                          <button
                            // biome-ignore lint/suspicious/noArrayIndexKey: rows can repeat
                            key={index}
                            type="button"
                            aria-pressed={index === row}
                            className={cn(
                              "hover:bg-hover focus-visible:ring-ring/50 truncate rounded-lg px-3 py-2 text-left font-mono text-base transition-colors outline-none focus-visible:ring-[3px]",
                              index === row && "bg-selected font-bold"
                            )}
                            data-sound="select"
                            onClick={() =>
                              pick({ row: index, winningTile: null })
                            }
                          >
                            {index + 1}. {text}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {!isPhone && (
                <div className="border-border shrink-0 border-t">
                  <ScoreConditions {...conditionProps} />
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {isPhone && (
          <>
            <div className="border-border shrink-0 border-t">
              <ScoreConditions
                {...conditionProps}
                onMore={() => setIsSheetOpen(true)}
              />
            </div>
            <Drawer open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <DrawerContent>
                <DrawerHeader className="border-border border-b p-0 tabular-nums">
                  <DrawerTitle className="sr-only">
                    {t("score.conditions")}
                  </DrawerTitle>
                  {/* What the changes come to. */}
                  <div className="min-h-score flex flex-col justify-center text-left">
                    {result}
                  </div>
                </DrawerHeader>
                <div className="@container flex min-h-0 flex-col overflow-y-auto overscroll-contain tabular-nums [--border:var(--hairline)]">
                  <ScoreConditions {...conditionProps} />
                  <div className="border-border flex flex-col gap-3 border-t p-4">
                    <PlayersControl
                      className="flex h-11 w-full *:w-full"
                      players={conditions.players}
                      onPlayersChange={onPlayersChange}
                    />
                    <Button
                      variant="outline"
                      className="h-11 w-full text-base font-semibold"
                      data-sound="undo"
                      onClick={onReset}
                    >
                      {t("score.reset")}
                    </Button>
                  </div>
                </div>
              </DrawerContent>
            </Drawer>
          </>
        )}
      </div>
    </MaskContext>
  );
}
