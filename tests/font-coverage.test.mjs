import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) =>
  readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("the CJK subsets hold every character of the Japanese and Chinese text", async () => {
  const covered = new Set();
  const css = await read("styles/generated-noto.css");
  for (const [, ranges] of css.matchAll(/unicode-range: ([^;]+);/g)) {
    for (const range of ranges.split(",")) {
      const [start, end = start] = range
        .slice(2)
        .split("-")
        .map((hex) => Number.parseInt(hex, 16));
      for (let code = start; code <= end; code++) covered.add(code);
    }
  }
  const text =
    (await read("locales/ja.json")) + (await read("locales/zh-TW.json"));
  const missing = [...new Set(text)].filter(
    (char) => /[\u2e80-\u9fff]/.test(char) && !covered.has(char.codePointAt(0))
  );
  assert.deepEqual(missing, [], "Run scripts/optimize-fonts.py");
});
