import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("JPG raster uses the selected background without changing PNG transparency", async () => {
  const background = await loadSource(
    new URL("../src/lib/jpg-background.ts", import.meta.url)
  );
  const { augmentSvgForRaster } = await loadSource(
    new URL("../src/lib/render-export-svg.ts", import.meta.url),
    {
      imports: {
        "./jpg-background": background,
        "./render-tile-svg": { buildTilesContent: () => null },
        "./tiles-data": {},
      },
    }
  );
  const svg = '<svg width="100" height="80"><path d="M0 0"/></svg>';

  for (const layout of ["default", "square"]) {
    assert.match(
      augmentSvgForRaster(svg, layout, "jpg", "#ffe2e2"),
      /<rect[^>]+fill="#ffe2e2"\/>/
    );
    assert.match(
      augmentSvgForRaster(svg, layout, "jpg"),
      /<rect[^>]+fill="#ffffff"\/>/
    );
    assert.doesNotMatch(augmentSvgForRaster(svg, layout, "png"), /<rect/);
  }

  assert.equal(background.JPG_BACKGROUND_PRESETS.length, 11);
  assert.equal(background.JPG_BACKGROUND_PRESETS[0], "#f1f5f9");
  assert.equal(background.JPG_BACKGROUND_PRESETS.at(-1), "#ffffff");
  assert.equal(background.normalizeJpgBackground('"/><script>'), "#ffffff");
});
