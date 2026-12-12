import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("all dice render with a white face in color and monochrome SVG", async () => {
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const shape = await loadSource(
    new URL("../src/lib/shape-tiles.ts", import.meta.url)
  );
  const { renderTilesSvg } = await loadSource(
    new URL("../src/lib/render-tile-svg.ts", import.meta.url),
    {
      imports: {
        "./constants": constants,
        "./shape-tiles": shape,
        "./tiles-data": {},
      },
    }
  );
  const data = JSON.parse(
    await readFile(new URL("../src/data/tiles-data.json", import.meta.url))
  );

  for (const theme of ["colorful", "monochrome"]) {
    const svg = renderTilesSvg({
      text: "1.2.3.4.5.6.1m",
      theme,
      tileColor: "#aa7942",
      data,
    });
    assert.equal((svg.match(/<rect[^>]+fill="#fff"\/>/g) ?? []).length, 6);
    assert.equal((svg.match(/<rect/g) ?? []).length, 6);
    assert.match(svg, /<rect[^>]+fill="#fff"\/><path/);
  }
});
