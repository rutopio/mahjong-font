const TILE_SUFFIX_RE = /([A-Za-z]|\.)/;
const DIGIT_RE = /\d/;
/** Expand grouped notation, e.g. "123m" to "1m2m3m". */
export function expandMahjongNotation(text: string) {
  const charArr = text.replace(/\r\n?/g, "\n").split("");
  const result: string[] = [];
  let stack: string[] = [];
  let indicator: string;
  for (const char of charArr) {
    if (TILE_SUFFIX_RE.test(char)) {
      indicator = char;

      for (let j = 0; j < stack.length; j++) {
        result.push(`${stack[j]}${indicator}`);
      }

      stack = [];
    } else if (DIGIT_RE.test(char)) {
      stack.push(char);
    } else {
      // Preserve unsuffixed digits before emitting a symbol.
      result.push(...stack);
      stack = [];
      result.push(char);
    }
  }
  return result.concat(stack).join("");
}

export interface NotationSegment {
  /** Offset in the source text. */
  start: number;
  text: string;
  /** Whether these characters draw one tile (or die). */
  isTile: boolean;
}

const NOTATION_RUN_RE = /(\d+)([A-Za-z.])?([*=!-]*)/g;
/** One tile, as the font's ligatures define it. */
const TILE_RE =
  /^(?:0[mpsz]-?|5[mps](?:\*[-=!]?|[-=!]\*?)?|[1-9][mps][-=!]?|[1-7]z[-=!]?|[1-6]\.)/i;

/**
 * Split notation into tiles and everything else, keeping every character.
 * In grouped notation the last digit owns the suffix: "123m" is "1", "2", "3m".
 */
export function splitNotation(text: string): NotationSegment[] {
  const segments: NotationSegment[] = [];
  let end = 0;
  const addTile = (start: number, length: number) => {
    if (start > end) {
      segments.push({
        start: end,
        text: text.slice(end, start),
        isTile: false,
      });
    }
    end = start + length;
    segments.push({ start, text: text.slice(start, end), isTile: true });
  };

  for (const match of text.matchAll(NOTATION_RUN_RE)) {
    const [, digits = "", suffix, marks = ""] = match;
    if (!suffix) {
      // The font also draws a bare "00" as a face-down tile.
      for (const pair of digits.matchAll(/00/g)) {
        addTile(match.index + pair.index, 2);
      }
      continue;
    }
    const last = digits.length - 1;
    for (let i = 0; i <= last; i++) {
      const tile = TILE_RE.exec(
        `${digits[i]}${suffix}${i === last ? marks : ""}`
      );
      if (tile) addTile(match.index + i, i === last ? tile[0].length : 1);
    }
  }
  if (end < text.length) {
    segments.push({ start: end, text: text.slice(end), isTile: false });
  }
  return segments;
}

export interface NotationPart {
  text: string;
  /** Whether these characters draw nothing and are not a gap either. */
  isUnknown: boolean;
}

/**
 * Split text between tiles into gaps and characters that mean nothing. Digits
 * that end at the caret may still be waiting for their suit.
 */
export function splitUnknown(
  { start, text }: NotationSegment,
  caret: number
): NotationPart[] {
  return text
    .split(/([^\s_]+)/)
    .flatMap((part, index, parts) => {
      if (index % 2 === 0) return [{ text: part, isUnknown: false }];
      const end = start + parts.slice(0, index + 1).join("").length;
      const waiting = end === caret ? (/\d+$/.exec(part)?.[0].length ?? 0) : 0;
      return [
        { text: part.slice(0, part.length - waiting), isUnknown: true },
        { text: part.slice(part.length - waiting), isUnknown: false },
      ];
    })
    .filter((part) => part.text);
}

/** More tiles than this make a line too small to read well. */
const LONG_LINE = 20;
const WRAPPED_LINE = 14;

const tilesIn = (line: string) =>
  splitNotation(line).filter((segment) => segment.isTile);

export function hasLongLine(text: string) {
  return text
    .split(/\r\n?|\n/)
    .some((line) => tilesIn(line).length > LONG_LINE);
}

function wrapLine(line: string): string[] {
  const tiles = tilesIn(line);
  if (tiles.length <= WRAPPED_LINE) return [line];
  // A line can only end after a suit, and best where a gap or a new suit starts.
  const suit = (index: number) => {
    for (const tile of tiles.slice(index)) {
      const letter = /[A-Za-z.]/.exec(tile.text);
      if (letter) return letter[0].toLowerCase();
    }
  };
  let best = 0;
  let bestRank = 0;
  let count = 0;
  for (const [index, tile] of tiles.slice(0, WRAPPED_LINE).entries()) {
    if (/^\d$/.test(tile.text)) continue;
    const end = tile.start + tile.text.length;
    const isEarly = index + 1 < WRAPPED_LINE / 2;
    const isBoundary =
      /^[\s_]/.test(line.slice(end)) || suit(index) !== suit(index + 1);
    const rank = isBoundary && !isEarly ? 2 : 1;
    if (rank >= bestRank) {
      best = end;
      bestRank = rank;
      count = index + 1;
    }
  }
  if (count === 0) return wrapLine(expandMahjongNotation(line));
  return [
    line.slice(0, best),
    ...wrapLine(line.slice(best).replace(/^[\s_]+/, "")),
  ];
}

/** Break every line that is too long into lines of up to one hand. */
export function wrapLongLines(text: string) {
  return text
    .split(/\r\n?|\n/)
    .flatMap((line) => (hasLongLine(line) ? wrapLine(line) : [line]))
    .join("\n");
}

/** Remove the final tile or separator without changing grouped notation. */
export function removeLastNotationItem(text: string) {
  const tile = text.match(/([0-9]+)([mpsz])\*?[-=!]?$/i);
  if (tile?.[1] && tile[2]) {
    const before = text.slice(0, -tile[0].length);
    return tile[1].length > 1
      ? `${before}${tile[1].slice(0, -1)}${tile[2]}`
      : before;
  }
  if (/[1-6]\.$/.test(text)) return text.slice(0, -2);
  return text.slice(0, -1);
}

export interface NotationSelection {
  start: number;
  end: number;
}

function selectionRange(text: string, selection?: NotationSelection | null) {
  const start = Math.max(
    0,
    Math.min(selection?.start ?? text.length, text.length)
  );
  const end = Math.max(start, Math.min(selection?.end ?? start, text.length));
  return { start, end };
}

/** Replace the selected text, or insert at the caret. */
export function insertNotationAtSelection(
  text: string,
  notation: string,
  selection?: NotationSelection | null
) {
  const { start, end } = selectionRange(text, selection);
  return {
    value: `${text.slice(0, start)}${notation}${text.slice(end)}`,
    caret: start + notation.length,
  };
}

const FACE_DOWN_AT_END_RE = /((?:[1-9][mps]|[1-7]z)\*?)!(\*?)$/i;

export function endsFaceDown(text: string) {
  return FACE_DOWN_AT_END_RE.test(text);
}

/** Turn the tile before the caret over, or back. */
export function turnTileAtSelection(
  text: string,
  selection?: NotationSelection | null
) {
  const { start } = selectionRange(text, selection);
  const before = text.slice(0, start);
  if (!endsFaceDown(before)) {
    return insertNotationAtSelection(text, "!", selection);
  }
  const turned = before.replace(FACE_DOWN_AT_END_RE, "$1$2");
  return { value: turned + text.slice(start), caret: turned.length };
}

/** Delete a selection, or the notation item immediately before the caret. */
export function removeNotationAtSelection(
  text: string,
  selection?: NotationSelection | null
) {
  const { start, end } = selectionRange(text, selection);
  if (start !== end) {
    return { value: `${text.slice(0, start)}${text.slice(end)}`, caret: start };
  }
  const before = removeLastNotationItem(text.slice(0, start));
  return { value: before + text.slice(end), caret: before.length };
}
