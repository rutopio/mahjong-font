// Lays a hand out over several rows for narrow screens and keeps track of which
// characters of the notation each tile came from.

import { splitNotation } from "@/lib/mahjong-notation";

export interface TileToken {
  /** What draws it; grouped notation is written out, so "12m" has "1m". */
  text: string;
  /** Its place in the source. */
  start: number;
  end: number;
  isTile: boolean;
  /** Whether the font draws or spaces anything for it. */
  hasGlyph: boolean;
}

interface TileRow {
  /** The line of the source that it is part of. */
  line: number;
  start: number;
  tokens: TileToken[];
}

/** In tiles, which leaves them wide enough to press on a small phone. */
const ROW_WIDTH = 8;
/** A last tile that is set apart may go this far, to not end up alone. */
const LAST_TILE_WIDTH = 9;
/** With more rows than this, the height makes tiles smaller than the width. */
const MAX_ROWS = 5;
const SIDEWAYS_RE = /[-=]/;
const LONE_DIGIT_RE = /^\d$/;
const SUIT_RE = /^\d+([A-Za-z.])/;

/** The same as expandMahjongNotation, for characters that are not a tile. */
function writtenOut(source: string, offset: number, text: string) {
  if (/[A-Za-z.]/.test(text)) return "";
  const suffix = /^\d+([A-Za-z.])/.exec(source.slice(offset))?.[1] ?? "";
  return text + suffix;
}

export function tokenize(source: string): TileToken[] {
  const segments = splitNotation(source);
  return segments.flatMap(({ text, start, isTile }, index): TileToken[] => {
    if (isTile) {
      const suit = LONE_DIGIT_RE.test(text)
        ? segments
            .slice(index + 1)
            .map((segment) => SUIT_RE.exec(segment.text)?.[1])
            .find(Boolean)
        : "";
      return [
        {
          text: text + (suit ?? ""),
          start,
          end: start + text.length,
          isTile,
          hasGlyph: true,
        },
      ];
    }
    // The font joins up to three spaces into one glyph.
    return [...text.matchAll(/ {1,3}|[\s\S]/g)].map((match) => ({
      text: writtenOut(source, start + match.index, match[0]),
      start: start + match.index,
      end: start + match.index + match[0].length,
      isTile,
      hasGlyph: /^[ _]/.test(match[0]),
    }));
  });
}

function widthOf({ text, isTile, hasGlyph }: TileToken) {
  if (isTile) return SIDEWAYS_RE.test(text) ? 1.4 : 1;
  if (!hasGlyph) return 0;
  return text === "_" ? 1 : text.length / 2;
}

const totalWidth = (tokens: TileToken[]) =>
  tokens.reduce((sum, token) => sum + widthOf(token), 0);

function foldLine(tokens: TileToken[]): TileToken[][] {
  const rows: TileToken[][] = [];
  let row: TileToken[] = [];
  const last = tokens.map((token) => token.isTile).lastIndexOf(true);
  for (const [index, token] of tokens.entries()) {
    const isSetApart = index === last && !tokens[index - 1]?.isTile;
    const limit = isSetApart ? LAST_TILE_WIDTH : ROW_WIDTH;
    // A gap at the end of a row takes no room.
    if (token.isTile && totalWidth(row) + widthOf(token) > limit) {
      // Keep called tiles together where a gap is near.
      const gap = row
        .map((item) => item.hasGlyph && !item.isTile)
        .lastIndexOf(true);
      const head = row.slice(0, gap + 1);
      const cut = totalWidth(head) >= ROW_WIDTH / 2 ? gap + 1 : row.length;
      rows.push(row.slice(0, cut));
      row = row.slice(cut);
    }
    row.push(token);
  }
  rows.push(row);
  return rows;
}

export function layoutRows(source: string): TileRow[] {
  const lines: { start: number; tokens: TileToken[] }[] = [
    { start: 0, tokens: [] },
  ];
  for (const token of tokenize(source)) {
    if (token.text === "\n") lines.push({ start: token.end, tokens: [] });
    else lines.at(-1)?.tokens.push(token);
  }
  const folded = lines.flatMap(({ start, tokens }, line) =>
    foldLine(tokens).map((row) => ({
      line,
      start: row[0]?.start ?? start,
      tokens: row,
    }))
  );
  return folded.length <= MAX_ROWS
    ? folded
    : lines.map(({ start, tokens }, line) => ({ line, start, tokens }));
}

export const rowsText = (rows: TileRow[]) =>
  rows.map(({ tokens }) => tokens.map(({ text }) => text).join("")).join("\n");

const glyphsOf = ({ tokens }: TileRow) =>
  tokens.filter((token) => token.hasGlyph);

/** Where a glyph of a line ended up; a negative one counts from its end. */
export function placeInRows(rows: TileRow[], line: number, glyph: number) {
  const places = rows.flatMap((row, index) =>
    row.line === line
      ? glyphsOf(row).map((_, at) => ({ line: index, glyph: at }))
      : []
  );
  return places.at(glyph);
}

/** The row of an offset in the source and how many glyphs come before it. */
export function caretInRows(rows: TileRow[], offset: number) {
  // Between two rows of one line, the end of the first one.
  const index = rows
    .map(
      (row, at) =>
        row.start < offset ||
        (row.start === offset && rows[at - 1]?.line !== row.line)
    )
    .lastIndexOf(true);
  const line = Math.max(index, 0);
  const row = rows[line];
  return {
    line,
    glyph: row ? glyphsOf(row).filter(({ end }) => end <= offset).length : 0,
  };
}

/** Puts the caret next to a tile; writes out a group that it would split. */
export function caretBeside(
  source: string,
  tile: TileToken,
  side: "before" | "after"
): { value: string; caret: number } {
  const tokens = tokenize(source);
  const index = tokens.findIndex(({ start }) => start === tile.start);
  let count = side === "after" ? index + 1 : index;
  // Past the last tile there is only the end, beyond any gap.
  if (tokens.slice(count).every((token) => !token.isTile)) {
    return { value: source, caret: source.length };
  }
  count = Math.max(count, 0);
  const previous = tokens[count - 1];
  if (!previous) return { value: source, caret: 0 };
  if (previous.text === source.slice(previous.start, previous.end)) {
    return { value: source, caret: previous.end };
  }
  const text = (part: TileToken[]) => part.map((token) => token.text).join("");
  return { value: text(tokens), caret: text(tokens.slice(0, count)).length };
}

/**
 * Moves a tile to the place of another one, both counted without the gaps,
 * which stay where they are. Grouped notation is written out.
 */
export function moveTile(
  source: string,
  from: number,
  to: number
): { value: string; caret: number } {
  const tokens = tokenize(source);
  const tiles = tokens.filter(({ isTile }) => isTile);
  const tile = tiles[from];
  const target = tiles[to];
  if (!tile || !target || tile === target) {
    return { value: source, caret: source.length };
  }
  const rest = tokens.filter((token) => token !== tile);
  const index = rest.indexOf(target) + (to > from ? 1 : 0);
  const text = (part: TileToken[]) => part.map((token) => token.text).join("");
  const before = text(rest.slice(0, index)) + tile.text;
  return { value: before + text(rest.slice(index)), caret: before.length };
}

/** The line and the place in it of every tile, gaps counted. */
export function placeTiles(source: string): { line: number; glyph: number }[] {
  let line = 0;
  let glyph = 0;
  return tokenize(source).flatMap((token) => {
    if (token.text === "\n") {
      line++;
      glyph = 0;
      return [];
    }
    if (!token.hasGlyph) return [];
    const place = { line, glyph: glyph++ };
    return token.isTile ? [place] : [];
  });
}
