/*
 * How well an abbreviation matches a text, from 0 (not at all) to 1 (exactly).
 * Ported from cmdk 1.1.1, https://github.com/pacocoursey/cmdk
 * MIT License, Copyright (c) 2022 Paco Coursey
 */

const SCORE_CONTINUE_MATCH = 1;
const SCORE_SPACE_WORD_JUMP = 0.9;
const SCORE_NON_SPACE_WORD_JUMP = 0.8;
const SCORE_CHARACTER_JUMP = 0.17;
const SCORE_TRANSPOSITION = 0.1;
const PENALTY_SKIPPED = 0.999;
const PENALTY_CASE_MISMATCH = 0.9999;
const PENALTY_NOT_COMPLETE = 0.99;

const IS_GAP_RE = /[\\/_+.#"@[({&]/;
const COUNT_GAPS_RE = /[\\/_+.#"@[({&]/g;
const IS_SPACE_RE = /[\s-]/;
const COUNT_SPACE_RE = /[\s-]/g;

const formatInput = (text: string) =>
  text.toLowerCase().replace(COUNT_SPACE_RE, " ");

export function commandScore(text: string, abbreviation: string): number {
  const lowerText = formatInput(text);
  const lowerAbbreviation = formatInput(abbreviation);
  const memo = new Map<string, number>();

  function skipPenalty(from: number, to: number, re: RegExp) {
    const breaks = from > 0 && text.slice(from, to).match(re);
    return breaks ? PENALTY_SKIPPED ** breaks.length : 1;
  }

  function scoreFrom(textIndex: number, abbreviationIndex: number): number {
    if (abbreviationIndex === abbreviation.length) {
      return textIndex === text.length
        ? SCORE_CONTINUE_MATCH
        : PENALTY_NOT_COMPLETE;
    }
    const key = `${textIndex},${abbreviationIndex}`;
    const known = memo.get(key);
    if (known !== undefined) return known;

    const char = lowerAbbreviation.charAt(abbreviationIndex);
    const nextChar = lowerAbbreviation.charAt(abbreviationIndex + 1);
    let highScore = 0;
    let index = lowerText.indexOf(char, textIndex);
    while (index >= 0) {
      const before = text.charAt(index - 1);
      let score = scoreFrom(index + 1, abbreviationIndex + 1);
      if (score > highScore) {
        if (index === textIndex) {
          score *= SCORE_CONTINUE_MATCH;
        } else if (IS_GAP_RE.test(before)) {
          score *= SCORE_NON_SPACE_WORD_JUMP;
          score *= skipPenalty(textIndex, index - 1, COUNT_GAPS_RE);
        } else if (IS_SPACE_RE.test(before)) {
          score *= SCORE_SPACE_WORD_JUMP;
          score *= skipPenalty(textIndex, index - 1, COUNT_SPACE_RE);
        } else {
          score *= SCORE_CHARACTER_JUMP;
          if (textIndex > 0) score *= PENALTY_SKIPPED ** (index - textIndex);
        }
        if (text.charAt(index) !== abbreviation.charAt(abbreviationIndex)) {
          score *= PENALTY_CASE_MISMATCH;
        }
      }

      const lowerBefore = lowerText.charAt(index - 1);
      if (
        (score < SCORE_TRANSPOSITION && lowerBefore === nextChar) ||
        (nextChar === char && lowerBefore !== char)
      ) {
        const transposed =
          scoreFrom(index + 1, abbreviationIndex + 2) * SCORE_TRANSPOSITION;
        if (transposed > score) score = transposed;
      }

      if (score > highScore) highScore = score;
      index = lowerText.indexOf(char, index + 1);
    }
    memo.set(key, highScore);
    return highScore;
  }

  return scoreFrom(0, 0);
}
