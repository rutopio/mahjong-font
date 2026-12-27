import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("the color fonts hold a palette for every tile color of the picker", async () => {
  const { PRESET_COLORS } = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const source = await readFile(
    new URL("../fonts/Riichi-Mahjong.glyphs", import.meta.url),
    "utf8"
  );
  const block = source.match(
    /name = "Color Palettes";\nvalue = \(\n(.*?)\n\);/s
  )[1];
  // The fourth color of a palette is the tile color.
  const colors = block.split("\n),\n(\n").map((palette) => {
    const channels = palette
      .match(/\([\d,]+\)/g)[3]
      .match(/\d+/g)
      .map(Number);
    const rgb = channels.length === 2 ? Array(3).fill(channels[0]) : channels;
    const hex = rgb.slice(0, 3).map((n) => n.toString(16).padStart(2, "0"));
    return `#${hex.join("")}`;
  });
  assert.deepEqual(
    colors,
    Array.from(PRESET_COLORS, (color) => color.toLowerCase())
  );
});
