// What the points tab reads from the input, shared with the preview.

import { expandMahjongNotation } from "./mahjong-notation";
import { type Conditions, DEFAULT_CONDITIONS, scoreBestHand } from "./score";
import { arrangeHand, readHand, readRows, type TileKind } from "./score-hand";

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

function scoreRow(
  text: string,
  winningTile: TileKind | null,
  conditions: Conditions
) {
  const { hands, problem } = readHand(text);
  return {
    problem,
    outcome: hands && scoreBestHand(hands, winningTile, conditions),
  };
}

export function scoreInput(input: string, settings: ScoreSettings) {
  // Picks made for another hand do not carry over.
  const picks =
    settings.input === input ? settings : { row: 0, winningTile: null };
  const rows = readRows(input);
  const row = Math.min(picks.row, Math.max(rows.length - 1, 0));
  return {
    picks,
    rows,
    row,
    ...scoreRow(rows[row] ?? "", picks.winningTile, settings.conditions),
  };
}

/** The input with every complete hand laid out around its winning tile. */
export function arrangeInput(input: string, settings: ScoreSettings): string {
  const { rows, row, picks } = scoreInput(input, settings);
  if (rows.length === 0) return expandMahjongNotation(input);
  return rows
    .map((text, index) => {
      const { outcome } = scoreRow(
        text,
        index === row ? picks.winningTile : null,
        settings.conditions
      );
      return outcome
        ? arrangeHand(outcome.hand, outcome.winningTile)
        : expandMahjongNotation(text);
    })
    .join("\n");
}
