// Read a winning hand (concealed tiles, melds, red fives) out of tile notation.

import { expandMahjongNotation, splitNotation } from "./mahjong-notation";

export type Players = 3 | 4;

/** 0-8 characters, 9-17 dots, 18-26 bamboo, 27-33 winds then dragons. */
export type TileKind = number;

export interface Meld {
  type: "sequence" | "triplet" | "quad";
  /** The lowest tile. */
  kind: TileKind;
  /** Only true for a concealed quad. */
  concealed: boolean;
}

export interface Hand {
  /** In written order, winning tile included. */
  concealed: TileKind[];
  melds: Meld[];
  redFives: number;
  /** The notation of each loose tile and meld, in the same order. */
  written: { concealed: string[]; melds: string[] };
}

export type HandProblem =
  | { type: "empty" }
  | { type: "melds" }
  | { type: "tooFew" | "tooMany"; tiles: number }
  | { type: "fiveOfAKind" }
  /** Three-player games have no 2m to 8m, and no chii. */
  | { type: "missingInThree" }
  | { type: "chii" };

export type HandReading =
  | { hands: Hand[]; problem?: undefined }
  | { hands?: undefined; problem: HandProblem };

const HAND_SIZE = 14;
const SUITS = "mpsz";
/** Enough for any real hand; stops pathological input from exploding. */
const MAX_READINGS = 200;

/** 2m to 8m are left out of three-player games. */
export const isTileInPlay = (kind: TileKind, players: Players) =>
  players === 4 || kind < 1 || kind > 7;

export function tileNotation(kind: TileKind): string {
  return `${(kind % 9) + 1}${SUITS[Math.floor(kind / 9)]}`;
}

interface Token {
  text: string;
  /** Undefined for a face-down tile that does not say what it is. */
  kind?: TileKind;
  red: boolean;
  called: boolean;
  added: boolean;
  /** Face down, but known. */
  turned: boolean;
}

/** Tiles between gaps. Dice and unknown characters are left out. */
function readBlocks(text: string): Token[][] {
  const blocks: Token[][] = [[]];
  for (const segment of splitNotation(expandMahjongNotation(text))) {
    if (!segment.isTile) {
      if (/[\s_]/.test(segment.text)) blocks.push([]);
      continue;
    }
    if (segment.text.endsWith(".")) continue;
    const digit = Number(segment.text[0]);
    const suit = SUITS.indexOf((segment.text[1] ?? "").toLowerCase());
    blocks.at(-1)?.push({
      text: segment.text,
      kind: digit === 0 ? undefined : suit * 9 + digit - 1,
      red: segment.text.includes("*"),
      called: segment.text.includes("-"),
      added: segment.text.includes("="),
      turned: segment.text.includes("!"),
    });
  }
  return blocks.filter((block) => block.length > 0);
}

/** Copies of each tile, with the unnamed ones of a concealed quad. */
function countWritten(blocks: Token[][]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const { kind } of blocks.flat()) {
    if (kind !== undefined) counts[kind] = (counts[kind] ?? 0) + 1;
  }
  for (const block of blocks) {
    let i = 0;
    while (i + 4 <= block.length) {
      const tokens = block.slice(i, i + 4);
      const meld = readMeld(tokens);
      if (meld?.type === "quad" && meld.concealed) {
        const unnamed = tokens.filter(({ kind }) => kind === undefined).length;
        counts[meld.kind] = (counts[meld.kind] ?? 0) + unnamed;
        // The next quad may follow at once, and shares no tile with this one.
        i += 4;
      } else {
        i++;
      }
    }
  }
  return counts;
}

/** A real set of tiles has no more than this of each. */
export const MAX_COPIES = 4;

/** How often each tile is written, whether or not the text is a hand. */
export const countCopies = (text: string) => countWritten(readBlocks(text));

/** Whether any tile is called, even while the text is not a hand yet. */
export const hasCalls = (text: string) =>
  readBlocks(text).some((block) =>
    block.some((token) => token.called || token.added)
  );

/** Tiles that a single line has more copies of than there are. */
export function findExtraCopies(text: string): TileKind[] {
  const extra = text
    .split(/\r\n?|\n/)
    .flatMap((line) =>
      countCopies(line).flatMap((count, kind) =>
        count > MAX_COPIES ? [kind] : []
      )
    );
  return [...new Set(extra)].sort((a, b) => a - b);
}

/** The kinds that this many players do not use. */
export const findTilesOutOfPlay = (
  text: string,
  players: Players
): TileKind[] =>
  countCopies(text).flatMap((count, kind) =>
    count > 0 && !isTileInPlay(kind, players) ? [kind] : []
  );

/** Read exactly these tiles as one meld, if they are written as one. */
function readMeld(tokens: Token[]): Meld | null {
  const kinds = tokens
    .flatMap((token) => (token.kind === undefined ? [] : [token.kind]))
    .sort((a, b) => a - b);
  const [first] = kinds;
  if (first === undefined) return null;
  const same = kinds.every((kind) => kind === first);
  const called = tokens.filter((token) => token.called).length;
  const added = tokens.filter((token) => token.added).length;
  const unnamed = tokens.length - kinds.length;

  // Only a concealed quad has tiles face down.
  if (unnamed > 0 || tokens.some((token) => token.turned)) {
    return tokens.length === 4 &&
      (unnamed === 0 || unnamed === 2) &&
      same &&
      !called &&
      !added
      ? { type: "quad", kind: first, concealed: true }
      : null;
  }
  if (called > 1 || added > 1 || called + added === 0) return null;
  if (tokens.length === 4) {
    return same ? { type: "quad", kind: first, concealed: false } : null;
  }
  if (added) return null;
  if (same) return { type: "triplet", kind: first, concealed: false };
  const isSequence =
    first < 27 &&
    first % 9 <= 6 &&
    kinds[1] === first + 1 &&
    kinds[2] === first + 2;
  return isSequence
    ? { type: "sequence", kind: first, concealed: false }
    : null;
}

type Reading = Pick<Hand, "concealed" | "melds" | "written">;

const NOTHING_READ: Reading = {
  concealed: [],
  melds: [],
  written: { concealed: [], melds: [] },
};

const writeTokens = (tokens: Token[]) =>
  tokens.map((token) => token.text).join("");

/** Every way to split a block into melds and loose tiles. */
function readBlock(block: Token[]): Reading[] {
  const results: Reading[] = [];
  const visit = (index: number, { concealed, melds, written }: Reading) => {
    if (results.length >= MAX_READINGS) return;
    const token = block[index];
    if (!token) {
      results.push({ concealed, melds, written });
      return;
    }
    for (const size of [4, 3]) {
      if (index + size > block.length) continue;
      const tokens = block.slice(index, index + size);
      const meld = readMeld(tokens);
      if (meld) {
        visit(index + size, {
          concealed,
          melds: [...melds, meld],
          written: {
            ...written,
            melds: [...written.melds, writeTokens(tokens)],
          },
        });
      }
    }
    if (
      token.kind !== undefined &&
      !(token.called || token.added || token.turned)
    ) {
      visit(index + 1, {
        concealed: [...concealed, token.kind],
        melds,
        written: { ...written, concealed: [...written.concealed, token.text] },
      });
    }
  };
  visit(0, NOTHING_READ);

  // Four of a kind set apart may also be a concealed quad shown face up.
  const [first] = block;
  if (
    block.length === 4 &&
    first?.kind !== undefined &&
    block.every(
      (t) => t.kind === first.kind && !(t.called || t.added || t.turned)
    )
  ) {
    results.push({
      concealed: [],
      melds: [{ type: "quad", kind: first.kind, concealed: true }],
      written: { concealed: [], melds: [writeTokens(block)] },
    });
  }
  return results;
}

export function countTiles({
  concealed,
  melds,
}: Pick<Hand, "concealed" | "melds">): number[] {
  const counts = new Array<number>(34).fill(0);
  const add = (kind: TileKind, n = 1) => {
    counts[kind] = (counts[kind] ?? 0) + n;
  };
  for (const kind of concealed) add(kind);
  for (const meld of melds) {
    if (meld.type === "sequence") {
      for (const offset of [0, 1, 2]) add(meld.kind + offset);
    } else {
      add(meld.kind, meld.type === "quad" ? 4 : 3);
    }
  }
  return counts;
}

/**
 * Every plausible hand in the text: marks do not always say where a meld starts.
 * `anyCopies` lifts the limit of four of each tile.
 */
export function readHand(
  text: string,
  players: Players = 4,
  anyCopies = false
): HandReading {
  const blocks = readBlocks(text);
  if (blocks.length === 0) return { problem: { type: "empty" } };

  const isMissing = ({ kind }: Token) =>
    kind !== undefined && !isTileInPlay(kind, players);
  if (blocks.flat().some(isMissing)) {
    return { problem: { type: "missingInThree" } };
  }
  // Said first: no further tile can mend it.
  if (!anyCopies && countWritten(blocks).some((count) => count > MAX_COPIES)) {
    return { problem: { type: "fiveOfAKind" } };
  }

  let readings: Reading[] = [NOTHING_READ];
  for (const block of blocks) {
    const options = readBlock(block);
    readings = readings
      .flatMap((left) =>
        options.map((right) => ({
          concealed: [...left.concealed, ...right.concealed],
          melds: [...left.melds, ...right.melds],
          written: {
            concealed: [...left.written.concealed, ...right.written.concealed],
            melds: [...left.written.melds, ...right.written.melds],
          },
        }))
      )
      .slice(0, MAX_READINGS);
  }
  const [first] = readings;
  if (!first) return { problem: { type: "melds" } };

  const size = (reading: Reading) =>
    reading.concealed.length + reading.melds.length * 3;
  const complete = readings.filter(
    (reading) => size(reading) === HAND_SIZE && reading.concealed.length >= 2
  );
  if (complete.length === 0) {
    const difference = size(first) - HAND_SIZE;
    return {
      problem:
        difference === 0
          ? { type: "melds" }
          : {
              type: difference < 0 ? "tooFew" : "tooMany",
              tiles: Math.abs(difference),
            },
    };
  }
  const possible = complete.filter(
    (reading) =>
      anyCopies || countTiles(reading).every((count) => count <= MAX_COPIES)
  );
  if (possible.length === 0) return { problem: { type: "fiveOfAKind" } };

  const allowed = possible.filter(
    ({ melds }) =>
      players === 4 || melds.every((meld) => meld.type !== "sequence")
  );
  if (allowed.length === 0) return { problem: { type: "chii" } };

  const redFives = blocks.flat().filter((token) => token.red).length;
  return { hands: allowed.map((reading) => ({ ...reading, redFives })) };
}

/**
 * Lay a hand out the way it is held: loose tiles, melds, then the winning tile
 * set apart. `loose` are the loose tiles, which come first in the text; without
 * `sorted` they keep the order they were written in.
 */
export function arrangeHand(
  hand: Hand,
  winningTile: TileKind,
  sorted = true
): { text: string; loose: TileKind[] } {
  const winner = hand.concealed.lastIndexOf(winningTile);
  const loose = hand.concealed
    .map((kind, index) => ({ kind, index }))
    .filter(({ index }) => index !== winner)
    .sort((a, b) => (sorted ? a.kind - b.kind : 0));
  const held = [
    loose.map(({ index }) => hand.written.concealed[index]).join(""),
    ...hand.written.melds,
  ].join(" ");
  // The wider gap sets the winning tile apart from the melds.
  const text = winner < 0 ? held : `${held}_${hand.written.concealed[winner]}`;
  return { text, loose: loose.map(({ kind }) => kind) };
}

/** The rows that can be scored, or the whole text when it is one hand. */
export function readRows(text: string, anyCopies = false): string[] {
  const rows = text
    .split(/\r\n?|\n/)
    .filter((row) => readBlocks(row).length > 0);
  if (rows.length < 2) return rows;
  return readHand(text, 4, anyCopies).hands ? [text] : rows;
}
