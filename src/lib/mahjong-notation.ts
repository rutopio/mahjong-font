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

/** Remove the final tile or separator without changing grouped notation. */
export function removeLastNotationItem(text: string) {
  const tile = text.match(/([0-9]+)([mpsz])\*?[-=]?$/i);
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
