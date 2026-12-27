import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("a picture is filled with its background, or left transparent", async () => {
  const { addSvgBackground, augmentSvgForRaster } = await loadSource(
    new URL("../src/lib/render-export-svg.ts", import.meta.url),
    {
      imports: {
        "./render-tile-svg": { buildTilesContent: () => null },
        "./tiles-data": {},
      },
    }
  );
  const svg = '<svg width="100" height="80"><path d="M0 0"/></svg>';
  assert.equal(
    addSvgBackground(svg, "#ffe2e2"),
    '<svg width="100" height="80"><rect width="100" height="80" fill="#ffe2e2"/><path d="M0 0"/></svg>'
  );
  assert.equal(addSvgBackground(svg), svg);
  for (const layout of ["default", "square"]) {
    assert.match(
      augmentSvgForRaster(svg, layout, "#ffe2e2"),
      /<rect[^>]+fill="#ffe2e2"\/>/
    );
    assert.doesNotMatch(augmentSvgForRaster(svg, layout), /<rect/);
  }
});

test("only six-digit hex colors are backgrounds", async () => {
  const { BACKGROUND_PRESETS, parseBackground } = await loadSource(
    new URL("../src/lib/image-background.ts", import.meta.url)
  );
  for (const preset of BACKGROUND_PRESETS) {
    assert.equal(parseBackground(preset), preset);
  }
  assert.equal(parseBackground("FFE2E2"), "#ffe2e2");
  for (const value of ['"/><script>', "transparent", "#fff", "", null]) {
    assert.equal(parseBackground(value), undefined);
  }
});
