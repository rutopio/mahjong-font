import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const source = (path, imports) =>
  loadSource(new URL(`../src/lib/${path}`, import.meta.url), { imports });

const {
  expandMahjongNotation,
  hasLongLine,
  splitNotation,
  splitUnknown,
  wrapLongLines,
} = await source("mahjong-notation.ts");
const { shapeTiles } = await source("shape-tiles.ts");
const { ligatures } = JSON.parse(
  await readFile(
    new URL("../src/data/tiles-data.json", import.meta.url),
    "utf8"
  )
);

const tiles = (text) =>
  Array.from(splitNotation(text))
    .filter((segment) => segment.isTile)
    .map((segment) => segment.text);

test("each tile keeps its suffix and marks together", () => {
  for (const [input, expected] of [
    ["1m2p", ["1m", "2p"]],
    ["123m", ["1", "2", "3m"]],
    ["5m*-5p=*", ["5m*-", "5p=*"]],
    ["1m--", ["1m-"]],
    ["1z~11z5p~*5p*~", ["1z~", "1", "1z", "5p~*", "5p*~"]],
    ["0m~", ["0m"]],
    ["1m~-", ["1m~"]],
    ["1m*", ["1m"]],
    ["0m=", ["0m"]],
    ["6.7.", ["6."]],
    ["79z", ["7"]],
    ["1m_2m 3\n4s", ["1m", "2m", "4s"]],
    ["12", []],
    ["1a", []],
    ["", []],
  ]) {
    assert.deepEqual(tiles(input), expected, input);
  }
});

test("badges match the tiles the font draws and keep every character", () => {
  const gaps = new Set([" ", "  ", "   ", "_"].map((key) => ligatures[key]));
  const drawn = (text) =>
    shapeTiles(expandMahjongNotation(text), ligatures).filter(
      (glyph) => !gaps.has(glyph)
    ).length;
  const inputs = Object.keys(ligatures);
  // Every short combination of the characters that matter.
  const chars = [..."0157mz.*-=~a _"];
  let combinations = [""];
  for (let length = 1; length <= 4; length++) {
    combinations = combinations.flatMap((text) => chars.map((c) => text + c));
    inputs.push(...combinations);
  }
  for (const input of inputs) {
    const segments = Array.from(splitNotation(input));
    assert.equal(segments.map((segment) => segment.text).join(""), input);
    assert.equal(tiles(input).length, drawn(input), JSON.stringify(input));
  }
});

test("characters that draw nothing are marked, but not digits being typed", () => {
  const unknown = (text, caret = -1) =>
    Array.from(splitNotation(text))
      .filter((segment) => !segment.isTile)
      .flatMap((segment) => Array.from(splitUnknown(segment, caret)))
      .filter((part) => part.isUnknown)
      .map((part) => part.text);
  for (const [input, caret, expected] of [
    ["1m_2m 3p\n4s", -1, []],
    ["222z9x", 6, ["9x"]],
    ["79z", 3, ["9z"]],
    ["1m--", -1, ["-"]],
    ["1m23", 4, []],
    ["1m23", 0, ["23"]],
    ["1mx23", 5, ["x"]],
    ["12 1m", 2, []],
  ]) {
    assert.deepEqual(unknown(input, caret), expected, input);
  }
});

test("long lines break at gaps and suits without losing a tile", () => {
  for (const [input, expected] of [
    ["123456789m123456789p123456789s", "123456789m\n123456789p\n123456789s"],
    ["123456789m123456789p11z", "123456789m123456789p11z"],
    [
      "123m\n123m456m789m123p456p_789p123s456s",
      "123m\n123m456m789m\n123p456p_789p\n123s456s",
    ],
  ]) {
    assert.equal(wrapLongLines(input), expected);
  }
  const grouped = `${"1".repeat(30)}m`;
  assert.equal(hasLongLine(grouped), true);
  const wrapped = wrapLongLines(grouped);
  assert.equal(hasLongLine(wrapped), false);
  assert.equal(tiles(wrapped).length, 30);
});

test("lines can only break between tiles", async () => {
  const { addBreakPoints, offsetWithBreakPoints, removeBreakPoints } =
    await source("breakable-notation.ts", {
      "@/lib/mahjong-notation": { splitNotation },
    });
  const show = (text) => addBreakPoints(text).replaceAll("\u200b", "|");
  for (const [plain, expected] of [
    ["1m2m3m", "1m|2m|3m"],
    ["123m5p*-", "1|2|3m|5p*-"],
    ["1m 2m\n3m_4m", "1m 2m\n3m|_|4m"],
    ["1m23", "1m|23"],
    ["", ""],
  ]) {
    assert.equal(show(plain), expected);
    assert.equal(removeBreakPoints(addBreakPoints(plain)), plain);
  }
  // The end of a tile stays on its own side of the break point.
  assert.equal(offsetWithBreakPoints("1m2m", 2), 2);
  assert.equal(offsetWithBreakPoints("1m2m", 3), 4);
  assert.equal(offsetWithBreakPoints("1m2m", 4), 5);
});
