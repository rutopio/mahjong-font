import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const full = JSON.parse(
  await readFile(new URL("../src/data/tiles-data.json", import.meta.url))
);
const { tilesPart } = await loadSource(
  new URL("../scripts/tiles-parts-plugin.ts", import.meta.url),
  {
    imports: { "node:fs": { readFileSync() {} } },
    meta: { url: import.meta.url },
  }
);
const { shapeTiles } = await loadSource(
  new URL("../src/lib/shape-tiles.ts", import.meta.url)
);

function loadModule(onImport) {
  return loadSource(new URL("../src/lib/tiles-data.ts", import.meta.url), {
    dynamicImport: (specifier) => {
      const part = specifier.split("virtual:tiles/")[1];
      onImport?.(part);
      const json = JSON.stringify(tilesPart(full, part));
      return import(
        `data:text/javascript,export default ${encodeURIComponent(json)}`
      );
    },
  });
}

test("tile loading retries rejected imports and retains successful data", async () => {
  const calls = [];
  const { loadTilesData, readTilesData } = await loadModule((part) => {
    calls.push(part);
    if (calls.length === 1) throw new Error("Chunk unavailable");
  });
  assert.equal(readTilesData("colorful", "1m"), undefined);
  await assert.rejects(async () => loadTilesData("colorful", "1m"));
  const data = await loadTilesData("colorful", "1m");
  assert.equal(data.metrics.unitsPerEm, 1000);
  assert.equal(await loadTilesData("colorful", "2m"), data);
  assert.equal(readTilesData("colorful", "1m"), data);
  assert.deepEqual(new Set(calls), new Set(["core", "colorful-upright"]));
  assert.equal(readTilesData("colorful", "1m-"), undefined);
  assert.equal(readTilesData("monochrome", "1m"), undefined);
});

test("the parts of every notation contain each glyph it draws", async () => {
  const { tilesPartsFor } = await loadModule();
  for (const notation of Object.keys(full.ligatures)) {
    for (const theme of ["colorful", "colorful-dots", "monochrome"]) {
      const parts = tilesPartsFor(theme, notation).map((p) =>
        tilesPart(full, p)
      );
      for (const glyph of shapeTiles(notation, full.ligatures)) {
        for (const kind of theme === "monochrome"
          ? ["monochrome"]
          : ["colorful", "colorfulDots"]) {
          assert.deepEqual(
            parts.find((p) => p[kind]?.[glyph] !== undefined)?.[kind][glyph],
            full[kind][glyph],
            `${theme} ${notation} ${glyph}`
          );
        }
      }
    }
  }
});

test("loading every part restores the complete data", async () => {
  const { loadTilesData } = await loadModule();
  await loadTilesData("colorful", "1m-");
  const data = await loadTilesData("monochrome", "1m-");
  assert.deepEqual(JSON.parse(JSON.stringify(data)), full);
});
