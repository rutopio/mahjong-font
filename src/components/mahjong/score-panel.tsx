import { Button } from "@rutopio/ui/button";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useTranslation } from "react-i18next";

import {
  ScoreConditions,
  TileButton,
  type TileStyle,
} from "@/components/mahjong/score-conditions";
import { TileSvg } from "@/components/mahjong/tile-svg";
import { allowedConditions, type Score } from "@/lib/score";
import { type HandProblem, type Players, tileNotation } from "@/lib/score-hand";
import { type ScoreSettings, scoreInput } from "@/lib/score-input";
import { cn } from "@/lib/utils";

function useNumberFormat() {
  const { i18n } = useTranslation();
  const format = new Intl.NumberFormat(i18n.language);
  return (value: number | bigint) => format.format(value);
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
  const { t } = useTranslation();
  const number = useNumberFormat();
  const { payment } = score;
  const paid =
    payment.type === "ron"
      ? t("score.payRon", { points: number(payment.points) })
      : payment.type === "all"
        ? t("score.payAll", { points: number(payment.points) })
        : t(players === 3 ? "score.paySplitThree" : "score.paySplit", {
            dealer: number(payment.dealer),
            others: number(payment.others),
          });
  return (
    <p className="text-muted-foreground text-base wrap-anywhere">
      {paid}
      {deposits > 0 &&
        ` + ${t("score.deposits", { points: number(deposits) })}`}
    </p>
  );
}

function Breakdown({
  title,
  total,
  items,
}: {
  title: string;
  total: string;
  items: { key: string; label: React.ReactNode; value: string }[];
}) {
  return (
    <div className="min-w-0 flex-1 p-4">
      <h3 className="mb-2 flex justify-between gap-4 text-base font-semibold">
        <span>{title}</span>
        <span className="tabular-nums">{total}</span>
      </h3>
      <ul className="flex flex-col gap-1.5 text-base">
        {items.map(({ key, label, value }) => (
          <li key={key} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2">{label}</span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Without a ceiling a yakuman is counted in han and fu like any other hand. */
const countsAsYakuman = (score: Score) => score.fu === 0;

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
  const { t } = useTranslation();
  const number = useNumberFormat();
  const han = (value: number) => t("score.han", { value });
  const fu = (value: number) => t("score.fu", { value });
  const isYakuman = countsAsYakuman(score);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 max-md:gap-x-3 max-md:py-3">
      <p className="text-3xl font-bold wrap-anywhere tabular-nums">
        {t("score.points", { points: number(score.total) })}
      </p>
      <div className="flex min-w-0 flex-1 basis-44 flex-col gap-0.5 text-right md:basis-52">
        <p className="flex flex-wrap items-center justify-end gap-x-2 text-base font-semibold">
          <span className="text-muted-foreground text-base font-medium">
            {t(closed ? "score.closedHand" : "score.openHand")}
          </span>
          {!isYakuman && (
            <span>
              {han(score.han)} {fu(score.fu)}
            </span>
          )}
          {score.limit !== "none" && (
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
  const { t } = useTranslation();
  const han = (value: number) => t("score.han", { value });
  const fu = (value: number) => t("score.fu", { value });
  const isYakuman = countsAsYakuman(score);
  const rawFu = score.fuItems.reduce((sum, item) => sum + item.fu, 0);

  return (
    <div className="divide-border flex flex-col divide-y @lg:flex-row @lg:divide-x @lg:divide-y-0">
      <Breakdown
        title={t("score.yakuList")}
        total={isYakuman ? "" : han(score.han)}
        items={score.yaku.map((item) => ({
          key: item.key,
          label: t(item.key),
          value: !isYakuman
            ? han(item.han)
            : item.han > 13
              ? t("score.multipleYakuman", { times: item.han / 13 })
              : t("score.limit.yakuman"),
        }))}
      />
      {!isYakuman && (
        <Breakdown
          title={t("score.fuList")}
          total={rawFu === score.fu ? fu(rawFu) : `${rawFu} → ${fu(score.fu)}`}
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
                    className="shrink-0 [&>svg]:h-6 [&>svg]:w-auto"
                  />
                )}
              </>
            ),
            value: fu(item.fu),
          }))}
        />
      )}
    </div>
  );
}

/** The yaku and fu below the hand, where the page has the result beside the input. */
export function ScoreBreakdown({
  input,
  settings,
  ...style
}: TileStyle & { input: string; settings: ScoreSettings }) {
  const { t } = useTranslation();
  const { outcome } = scoreInput(input, settings);
  if (!outcome?.score) return null;
  return (
    <section
      aria-label={`${t("score.yakuList")} / ${t("score.fuList")}`}
      className="border-border @container -mx-4 mt-4 -mb-4 shrink-0 border-t max-lg:hidden"
    >
      <ScoreDetails score={outcome.score} {...style} />
    </section>
  );
}

function Problem({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground p-4 text-base">{children}</p>;
}

interface ScorePanelProps extends TileStyle {
  input: string;
  settings: ScoreSettings;
  onSettingsChange: (settings: ScoreSettings) => void;
  onReset: () => void;
}

export function ScorePanel({
  input,
  settings,
  onSettingsChange,
  onReset,
  ...style
}: ScorePanelProps) {
  const { t } = useTranslation();
  const { conditions } = settings;
  const { picks, rows, row, outcome, problem } = scoreInput(input, settings);
  const pick = (change: Partial<ScoreSettings>) =>
    onSettingsChange({ conditions, ...picks, ...change, input });

  const describe = (issue: HandProblem) =>
    "tiles" in issue
      ? t(`score.problem.${issue.type}`, { tiles: issue.tiles })
      : t(`score.problem.${issue.type}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* The points stay in view while the details and conditions scroll. */}
      <section
        aria-label={t("score.result")}
        aria-live="polite"
        // Holds two lines, or a third for long payments where the pane is narrow,
        // so that changing the rules does not move what is below.
        className="border-border flex min-h-[77px] shrink-0 flex-col justify-center border-b lg:max-xl:min-h-[98px]"
      >
        {outcome?.score ? (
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
        )}
      </section>

      {/* Pulled up a pixel so two lines never stack under the points. */}
      <div className="@container [container-type:size] -mt-px flex min-h-0 flex-1 flex-col">
        <ScrollArea className="flex-1" fill overscrollContain>
          <div className="flex min-h-full flex-col">
            <div className="divide-border divide-y">
              {/* Beside the result, the details are below the hand instead. */}
              {outcome?.score && (
                <div className="lg:hidden">
                  <ScoreDetails score={outcome.score} {...style} />
                </div>
              )}

              {(rows.length > 1 || outcome) && (
                <section
                  aria-label={t("score.winningTile")}
                  className="divide-border divide-y"
                >
                  {rows.length > 1 && (
                    <div className="flex flex-col gap-2 p-4">
                      <h3 className="text-muted-foreground text-base font-medium">
                        {t("score.pickRow")}
                      </h3>
                      <div className="flex flex-col gap-1">
                        {rows.map((text, index) => (
                          <button
                            // biome-ignore lint/suspicious/noArrayIndexKey: rows can repeat
                            key={index}
                            type="button"
                            aria-pressed={index === row}
                            className={cn(
                              "hover:bg-accent focus-visible:ring-ring/50 truncate rounded-md px-3 py-1.5 text-left font-mono text-base transition-colors outline-none focus-visible:ring-[3px]",
                              index === row && "bg-accent font-semibold"
                            )}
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
                  {outcome && (
                    <div className="flex flex-col gap-2 p-4">
                      <h3 className="text-muted-foreground text-base font-medium">
                        {t("score.winningTile")}
                      </h3>
                      <div className="flex flex-wrap gap-0.5">
                        {[...new Set(outcome.hand.concealed)]
                          .sort((a, b) => a - b)
                          .map((kind) => (
                            <TileButton
                              key={kind}
                              kind={kind}
                              label={tileNotation(kind)}
                              pressed={kind === outcome.winningTile}
                              onClick={() => pick({ winningTile: kind })}
                              {...style}
                            />
                          ))}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* Pinned to the bottom where that leaves room for the details. Phones
                show it first, right under the points it changes. */}
            <div
              className={cn(
                "bg-background border-border bottom-0 z-10 mt-auto border-t max-md:order-first max-md:mt-0 max-md:border-b",
                // Three players have one more row of conditions.
                conditions.players === 3
                  ? "[@container_(min-width:24rem)_and_(min-height:27.25rem)]:sticky [@container_(min-width:32rem)_and_(min-height:22.25rem)]:sticky"
                  : "[@container_(min-width:24rem)_and_(min-height:22.25rem)]:sticky [@container_(min-width:32rem)_and_(min-height:18.25rem)]:sticky"
              )}
            >
              <ScoreConditions
                conditions={conditions}
                onChange={(next) => pick({ conditions: next })}
                allowed={
                  outcome
                    ? allowedConditions(
                        outcome.hand,
                        outcome.winningTile,
                        conditions
                      )
                    : null
                }
                {...style}
              />
              <div className="border-border border-t p-4 md:hidden">
                <Button
                  variant="outline"
                  className="h-10 w-full text-base font-semibold"
                  onClick={onReset}
                >
                  {t("score.reset")}
                </Button>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
