// The points settings as one compact, readable URL value, such as
// "tab.ron.riichi.s1.d1m5p.o011011".

import { DEFAULT_CONDITIONS, type Rules } from "./score";
import {
  isTileInPlay,
  type Players,
  type TileKind,
  tileNotation,
} from "./score-hand";
import { INITIAL_SCORE_SETTINGS, type ScoreSettings } from "./score-input";

export interface SharedScore {
  /** Whether the points tab is open. */
  isScoring: boolean;
  /** Whether the tiles are only a picture, without points. */
  isFree: boolean;
  players: Players;
  settings: ScoreSettings;
}

/** Links in circulation depend on this order: only append to it. */
const RULE_ORDER: (keyof Rules)[] = [
  "noLimit",
  "openTanyao",
  "roundUpMangan",
  "countedYakuman",
  "doubleYakuman",
  "doubleWindFu",
  "tsumoLoss",
  "koizumi",
];
const FLAGS = [
  "ippatsu",
  "lastTile",
  "rinshan",
  "chankan",
  "firstTurn",
] as const;
const SUITS = "mpsz";
const MAX_INDICATORS = 5;
const MAX_COUNT = 99;
const MAX_KITA = 4;

/**
 * Undefined when there is nothing to share beyond the tiles. `ownRules` are what
 * a link without rules would mean to this visitor.
 */
export function encodeScore(
  { isScoring, isFree, players, settings }: SharedScore,
  input: string,
  ownRules: Rules = DEFAULT_CONDITIONS.rules
): string | undefined {
  const { conditions } = settings;
  const tokens: string[] = [];
  const add = (prefix: string, value: number, initial = 0) => {
    if (value !== initial) tokens.push(`${prefix}${value}`);
  };

  if (isScoring) tokens.push("tab");
  if (isFree) tokens.push("free");
  if (players === 3) tokens.push("p3");
  if (!conditions.tsumo) tokens.push("ron");
  for (const flag of FLAGS) if (conditions[flag]) tokens.push(flag);
  if (conditions.riichi !== "none") tokens.push(conditions.riichi);
  add("r", conditions.roundWind, DEFAULT_CONDITIONS.roundWind);
  add("s", conditions.seatWind, DEFAULT_CONDITIONS.seatWind);
  add("h", conditions.honba);
  add("k", conditions.riichiSticks);
  add("n", conditions.kita);
  if (conditions.doraIndicators.length > 0)
    tokens.push(`d${conditions.doraIndicators.map(tileNotation).join("")}`);
  if (conditions.uraIndicators.length > 0)
    tokens.push(`u${conditions.uraIndicators.map(tileNotation).join("")}`);
  // Picks made for another hand do not apply.
  if (settings.input === input) {
    add("l", settings.row);
    if (settings.winningTile !== null)
      tokens.push(`w${tileNotation(settings.winningTile)}`);
  }
  const isUnderstood = RULE_ORDER.every(
    (rule) =>
      conditions.rules[rule] === DEFAULT_CONDITIONS.rules[rule] &&
      conditions.rules[rule] === ownRules[rule]
  );
  if (tokens.length === 0 && isUnderstood) return;

  // Always spelled out, or the reader's own saved rules would change the points.
  tokens.push(
    `o${RULE_ORDER.map((rule) => Number(conditions.rules[rule])).join("")}`
  );
  return tokens.join(".");
}

function readTiles(text: string, players: Players): TileKind[] {
  return [...text.matchAll(/[1-9][mpsz]/g)]
    .map(
      ([tile]) => SUITS.indexOf(tile.charAt(1)) * 9 + Number(tile.charAt(0)) - 1
    )
    .filter((kind) => kind < 34 && isTileInPlay(kind, players))
    .slice(0, MAX_INDICATORS);
}

/** Unknown or impossible parts are ignored; `rules` fill in what is missing. */
export function decodeScore(
  value: string,
  input: string,
  rules: Rules
): SharedScore {
  const tokens = value.split(".");
  const has = (token: string) => tokens.includes(token);
  const read = (pattern: RegExp) => {
    for (const token of tokens) {
      const match = pattern.exec(token);
      if (match) return match[1];
    }
  };
  const count = (prefix: string, max: number, initial = 0) => {
    const digits = read(new RegExp(`^${prefix}(\\d{1,2})$`));
    return digits === undefined ? initial : Math.min(Number(digits), max);
  };

  const players: Players = has("p3") ? 3 : 4;
  const sharedRules = read(/^o([01]+)$/) ?? "";
  const linkedRules: Rules = {
    ...rules,
    ...Object.fromEntries(
      RULE_ORDER.slice(0, sharedRules.length).map((rule, index) => [
        rule,
        sharedRules[index] === "1",
      ])
    ),
  };
  const winningTile = readTiles(read(/^w([1-9][mpsz])$/) ?? "", players)[0];
  const isScoring = has("tab");
  return {
    isScoring,
    // Pictures have no points.
    isFree: has("free") && !isScoring,
    players,
    settings: {
      input,
      row: count("l", MAX_COUNT),
      winningTile: winningTile ?? null,
      conditions: {
        ...INITIAL_SCORE_SETTINGS.conditions,
        tsumo: !has("ron"),
        ...Object.fromEntries(FLAGS.map((flag) => [flag, has(flag)])),
        riichi: has("double") ? "double" : has("riichi") ? "riichi" : "none",
        roundWind: count("r", 2, DEFAULT_CONDITIONS.roundWind),
        seatWind: count("s", players - 1, DEFAULT_CONDITIONS.seatWind),
        honba: count("h", MAX_COUNT),
        riichiSticks: count("k", MAX_COUNT),
        kita: players === 3 ? count("n", MAX_KITA) : 0,
        doraIndicators: readTiles(read(/^d((?:[1-9][mpsz])+)$/) ?? "", players),
        uraIndicators: readTiles(read(/^u((?:[1-9][mpsz])+)$/) ?? "", players),
        rules: {
          ...linkedRules,
          koizumi: linkedRules.koizumi && linkedRules.noLimit,
        },
      },
    },
  };
}
