import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const source = (path) =>
  loadSource(new URL(`../src/lib/${path}`, import.meta.url));

const { expandMahjongNotation, splitNotation } = await source(
  "mahjong-notation.ts"
);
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
  const chars = [..."0157mz.*-=a _"];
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
