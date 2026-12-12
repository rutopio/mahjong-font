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
