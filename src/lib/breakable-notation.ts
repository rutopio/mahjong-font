import type { NotationSegment } from "@/lib/mahjong-notation";
import { splitNotation } from "@/lib/mahjong-notation";

// A line of notation is one long word to the browser, which breaks it anywhere,
// even inside a tile. The textarea therefore holds invisible break points between
// tiles. They never leave it: everything else works with the plain notation.
export const BREAK_POINT = "\u200b";

/** Whether a line may break between this segment and the next. */
export function breaksAfter(segments: NotationSegment[], index: number) {
  const segment = segments[index];
  const next = segments[index + 1];
  return (
    !!segment && !!next && !/\s$/.test(segment.text) && !/^\s/.test(next.text)
  );
}

export function addBreakPoints(text: string) {
  return splitNotation(text)
    .map((segment, index, segments) =>
      breaksAfter(segments, index) ? segment.text + BREAK_POINT : segment.text
    )
    .join("");
}

export function removeBreakPoints(text: string) {
  return text.replaceAll(BREAK_POINT, "");
}

/** Where an offset in the plain notation is in the text with break points. */
export function offsetWithBreakPoints(plain: string, offset: number) {
  const text = addBreakPoints(plain);
  let left = offset;
  let index = 0;
  while (left > 0 && index < text.length) {
    if (text[index] !== BREAK_POINT) left--;
    index++;
  }
  return index;
}
