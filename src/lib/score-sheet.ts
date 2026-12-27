// The result of the points tab as plain text, for the panel and saved pictures.

import type { TFunction } from "i18next";

import type { Score } from "./score";
import type { Players } from "./score-hand";

export interface ScoreTable {
  title: string;
  total: string;
  /** `tiles` is notation to draw after the label. */
  items: { label: string; tiles?: string; value: string }[];
}

export interface ScoreSheet {
  /** Notation of the hand that was scored. */
  text: string;
  language: string;
  points: string;
  /** The value of the hand, then who pays what. */
  summary: string[];
  tables: ScoreTable[];
}

/** Without a ceiling a yakuman is counted in han and fu like any other hand. */
export const countsAsYakuman = (score: Score) => score.fu === 0;

export const countRawFu = (score: Score) =>
  score.fuItems.reduce((sum, item) => sum + item.fu, 0);

/** Who pays what, as phrases to translate. */
export function paymentLines({ payment }: Score, players: Players) {
  if (payment.type === "ron") {
    return [{ phrase: "score.payRon", value: payment.points }];
  }
  if (payment.type === "all") {
    return [{ phrase: "score.payAll", value: payment.points }];
  }
  return [
    { phrase: "score.payDealer", value: payment.dealer },
    {
      phrase: players === 3 ? "score.payOther" : "score.payOthers",
      value: payment.others,
    },
  ];
}

export function buildScoreSheet(
  score: Score,
  {
    text,
    closed,
    deposits,
    players,
  }: { text: string; closed: boolean; deposits: number; players: Players },
  t: TFunction,
  language: string
): ScoreSheet {
  const format = new Intl.NumberFormat(language);
  // The phrases name their number either way.
  const phrase = (key: string, amount: number | bigint) => {
    const value = format.format(amount);
    return t(key, { value, points: value });
  };
  const han = (value: number) => phrase("score.han", value);
  const fu = (value: number) => phrase("score.fu", value);
  const yakuman = (times: number) =>
    times > 1
      ? t("score.multipleYakuman", { times })
      : t("score.limit.yakuman");

  const isYakuman = countsAsYakuman(score);
  const rawFu = countRawFu(score);
  const limit =
    score.limit === "none"
      ? []
      : [
          score.yakuman > 1
            ? yakuman(score.yakuman)
            : t(`score.limit.${score.limit}`),
        ];
  const payments = paymentLines(score, players).map((line) =>
    phrase(line.phrase, line.value)
  );
  if (deposits > 0) {
    payments.push(`+ ${phrase("score.deposits", deposits)}`);
  }

  const tables: ScoreTable[] = [
    {
      title: t("score.yakuList"),
      total: isYakuman ? "" : han(score.han),
      items: score.yaku.map((item) => ({
        label: t(item.key),
        value: isYakuman ? yakuman(item.han / 13) : han(item.han),
      })),
    },
  ];
  if (!isYakuman) {
    tables.push({
      title: t("score.fuList"),
      total:
        rawFu === score.fu
          ? fu(score.fu)
          : `${format.format(rawFu)} → ${fu(score.fu)}`,
      items: score.fuItems.map((item) => ({
        label: t(`score.fuItem.${item.type}`),
        tiles: item.tiles,
        value: fu(item.fu),
      })),
    });
  }

  return {
    text,
    language,
    points: phrase("score.points", score.total),
    summary: [
      [
        t(closed ? "score.closedHand" : "score.openHand"),
        ...(isYakuman ? [] : [`${han(score.han)} ${fu(score.fu)}`]),
        ...limit,
      ].join(" "),
      ...payments,
    ],
    tables,
  };
}
