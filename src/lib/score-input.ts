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
  const { hands, problem } = readHand(text, conditions.players);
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
