// What the points tab reads from the input, shared with the preview.

import { expandMahjongNotation } from "./mahjong-notation";
import { type Conditions, DEFAULT_CONDITIONS, scoreBestHand } from "./score";
import {
  arrangeHand,
  isTileInPlay,
  type Players,
  readHand,
  readRows,
  type TileKind,
} from "./score-hand";
import { moveItem, moveTile } from "./tile-rows";

export interface ScoreSettings {
  conditions: Conditions;
  /** The input that `row` and `winningTile` were picked for. */
  input: string;
  row: number;
  /** Null for the default: the last loose tile. */
  winningTile: TileKind | null;
}

export const INITIAL_SCORE_SETTINGS: ScoreSettings = {
  conditions: DEFAULT_CONDITIONS,
  input: "",
  row: 0,
  winningTile: null,
};

/** The settings as they apply to this many players. */
export function forPlayers(
  settings: ScoreSettings,
  players: Players
): ScoreSettings {
  const { conditions } = settings;
  const inPlay = (kind: TileKind) => isTileInPlay(kind, players);
  return {
    ...settings,
    conditions: {
      ...conditions,
      players,
      // Nobody sits north of a three-player table.
      seatWind: Math.min(conditions.seatWind, players - 1),
      kita: players === 3 ? conditions.kita : 0,
      doraIndicators: conditions.doraIndicators.filter(inPlay),
      uraIndicators: conditions.uraIndicators.filter(inPlay),
    },
  };
}

function scoreRow(
  text: string,
  winningTile: TileKind | null,
  conditions: Conditions
) {
  const { hands, problem } = readHand(
    text,
    conditions.players,
    conditions.rules.koizumi
  );
  return {
    problem,
    outcome: hands && scoreBestHand(hands, winningTile, conditions),
  };
}

export function scoreInput(input: string, settings: ScoreSettings) {
  // Picks made for another hand do not carry over.
  const picks =
    settings.input === input ? settings : { row: 0, winningTile: null };
  const rows = readRows(input, settings.conditions.rules.koizumi);
  const row = Math.min(picks.row, Math.max(rows.length - 1, 0));
  return {
    picks,
    rows,
    row,
    ...scoreRow(rows[row] ?? "", picks.winningTile, settings.conditions),
  };
}

/** The settings after an edit of the input, still about the row picked before. */
export function keepRow(
  settings: ScoreSettings,
  input: string,
  next: string
): ScoreSettings {
  const { row } = settings;
  if (settings.input !== input || row === 0) return settings;
  const { koizumi } = settings.conditions.rules;
  const before = readRows(input, koizumi);
  const after = readRows(next, koizumi);
  const isSameRow =
    before.length === after.length ||
    (row < after.length &&
      before.slice(0, row).every((text, index) => text === after[index]));
  return isSameRow ? { ...settings, input: next, winningTile: null } : settings;
}

interface ArrangedRow {
  text: string;
  /** What the row's tiles are; undefined unless it is a complete hand. */
  hand?: {
    loose: TileKind[];
    /** As they are written, between the loose tiles and the winning one. */
    melds: string[];
    winningTile: TileKind;
  };
}

/** The rows with every complete hand laid out around its winning tile. */
export function arrangeRows(
  input: string,
  settings: ScoreSettings,
  sorted = true
): ArrangedRow[] {
  const { rows, row, picks } = scoreInput(input, settings);
  if (rows.length === 0) return [{ text: expandMahjongNotation(input) }];
  const arranged = rows.map((written, index) => {
    const { outcome } = scoreRow(
      written,
      index === row ? picks.winningTile : null,
      settings.conditions
    );
    if (!outcome) return { text: expandMahjongNotation(written) };
    const { hand, winningTile } = outcome;
    const { text, ...parts } = arrangeHand(hand, winningTile, sorted);
    return { text, hand: { ...parts, winningTile } };
  });
  // Without a hand the text stays as it was written, empty lines included.
  return arranged.some(({ hand }) => hand)
    ? arranged
    : [{ text: expandMahjongNotation(input) }];
}

/** Changes a complete hand, which is written as it is shown. */
function rewriteHand(
  input: string,
  settings: ScoreSettings,
  sorted: boolean,
  line: number,
  rewrite: (text: string) => string
): ScoreSettings {
  const { rows, picks } = scoreInput(input, settings);
  const shown = arrangeRows(input, settings, sorted)[line];
  if (!shown?.hand) return settings;
  const value = rewrite(shown.text);
  const next =
    rows.length === 1
      ? value
      : rows.map((row, index) => (index === line ? value : row)).join("\n");
  return {
    ...settings,
    input: next,
    row: picks.row,
    winningTile:
      picks.row === line ? shown.hand.winningTile : picks.winningTile,
  };
}

type HandMove = [
  input: string,
  settings: ScoreSettings,
  sorted: boolean,
  line: number,
  from: number,
  to: number,
];

export const moveLooseTile = (
  ...[input, settings, sorted, line, from, to]: HandMove
) =>
  rewriteHand(
    input,
    settings,
    sorted,
    line,
    // The loose tiles come first, so they count from the start of the row.
    (text) => moveTile(text, from, to).value
  );

/** Melds only trade places with each other. */
export const moveMeld = (
  ...[input, settings, sorted, line, from, to]: HandMove
) =>
  rewriteHand(input, settings, sorted, line, (text) =>
    // Gaps are nowhere but between the loose tiles, melds and winning tile.
    moveItem(text.split(" "), from + 1, to + 1).join(" ")
  );

export function arrangeInput(input: string, settings: ScoreSettings): string {
  return arrangeRows(input, settings)
    .map(({ text }) => text)
    .join("\n");
}
