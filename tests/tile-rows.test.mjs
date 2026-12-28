import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const load = (name, imports = {}) =>
  loadSource(new URL(`../src/lib/${name}.ts`, import.meta.url), { imports });
const notation = await load("mahjong-notation");
const { shapeTiles } = await load("shape-tiles");
const {
  tokenize,
  layoutRows,
  rowsText,
  placeInRows,
  caretInRows,
  caretBeside,
  moveTile,
  placeTiles,
} = await load("tile-rows", { "@/lib/mahjong-notation": notation });
const { ligatures } = JSON.parse(
  await readFile(new URL("../src/data/tiles-data.json", import.meta.url))
);
const plain = (value) => JSON.parse(JSON.stringify(value));

test("tokens match the written out text and its glyphs", () => {
  const parts = [
    "1",
    "5",
    "0",
    "9",
    "m",
    "p",
    "z",
    "M",
    "*",
    "-",
    "=",
    "!",
    " ",
    "_",
    "\n",
    ".",
    "x",
    "123m",
    "5p*",
    "00",
  ];
  let seed = 7;
  const next = (limit) => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return Math.floor((seed / 2 ** 31) * limit);
  };
  for (let round = 0; round < 4000; round++) {
    const source = Array.from(
      { length: 1 + next(16) },
      () => parts[next(parts.length)]
    ).join("");
    const tokens = tokenize(source);
    assert.equal(
      tokens.map(({ text }) => text).join(""),
      notation.expandMahjongNotation(source),
      JSON.stringify(source)
    );
    // Leaving out a stray letter can join the spaces around it.
    if (/ [A-Za-z.]+ /.test(source)) continue;
    for (const row of layoutRows(source)) {
      const text = row.tokens.map((token) => token.text).join("");
      assert.equal(
        shapeTiles(text, ligatures).length,
        row.tokens.filter((token) => token.hasGlyph).length,
        JSON.stringify([source, text])
      );
    }
  }
});

const LONG_LINE = "1m2m3m4m5m6m7m8m9m1p2p3p4p5p6p7p8p9p1s2s3s4s5s6s7s8s9s_1z";

test("a hand stays in one row and longer lines fold", () => {
  for (const hand of [
    "1m2m3m4p5p6p7s8s9s1z1z2z2z 2z",
    "4s 2m-2m2m2m= 3m-3m3m3m= 4m-4m4m4m= 5m-5m5m5m= 4s",
  ]) {
    assert.equal(rowsText(layoutRows(hand)), hand);
  }
  assert.equal(
    rowsText(layoutRows(LONG_LINE)),
    "1m2m3m4m5m6m7m8m9m1p2p3p4p5p6p7p\n8p9p1s2s3s4s5s6s7s8s9s_1z"
  );
  // Called tiles stay together.
  assert.equal(
    rowsText(layoutRows("123456789m123p 1111z- 123456789s 2z")),
    "1m2m3m4m5m6m7m8m9m1p2p3p \n1z1z1z1z- 1s2s3s4s5s6s7s8s9s 2z"
  );
  const lines = Array(4).fill(LONG_LINE).join("\n");
  assert.equal(rowsText(layoutRows(lines)), lines);
});

test("winning tiles and the cursor follow their tiles to the new rows", () => {
  const rows = layoutRows(LONG_LINE);
  assert.deepEqual(plain(placeInRows(rows, 0, 16)), { line: 1, glyph: 0 });
  assert.deepEqual(plain(placeInRows(rows, 0, -1)), { line: 1, glyph: 12 });
  assert.deepEqual(plain(caretInRows(rows, 0)), { line: 0, glyph: 0 });
  assert.deepEqual(plain(caretInRows(rows, 32)), { line: 0, glyph: 16 });
  assert.deepEqual(plain(caretInRows(rows, 57)), { line: 1, glyph: 13 });
  assert.deepEqual(plain(caretInRows(layoutRows("1m\n"), 3)), {
    line: 1,
    glyph: 0,
  });
});

test("the cursor beside a tile writes out a group it would split", () => {
  const press = (source, index, side) =>
    plain(caretBeside(source, tokenize(source)[index], side));
  assert.deepEqual(press("1m2m3m", 1, "before"), { value: "1m2m3m", caret: 2 });
  assert.deepEqual(press("123m4p", 0, "after"), {
    value: "1m2m3m4p",
    caret: 2,
  });
  assert.deepEqual(press("123m4p", 2, "after"), { value: "123m4p", caret: 4 });
  assert.deepEqual(press("123m4p", 0, "before"), { value: "123m4p", caret: 0 });
  assert.deepEqual(press("1m2m_", 1, "after"), { value: "1m2m_", caret: 5 });
});

test("a tile moves to the place of another and the gaps stay", () => {
  assert.deepEqual(plain(moveTile("123m 4p", 0, 2)), {
    value: "2m3m1m 4p",
    caret: 6,
  });
  assert.equal(moveTile("123m 4p", 3, 0).value, "4p1m2m3m ");
  assert.equal(moveTile("1m\n5p*-6p", 1, 0).value, "5p*-1m\n6p");
  assert.equal(moveTile("123m", 1, 1).value, "123m");
  assert.equal(moveTile("123m", 0, 9).value, "123m");
  assert.deepEqual(plain(placeTiles("12m 3p\n_1z")), [
    { line: 0, glyph: 0 },
    { line: 0, glyph: 1 },
    { line: 0, glyph: 3 },
    { line: 1, glyph: 1 },
  ]);
});
