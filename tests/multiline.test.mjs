import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const notationUrl = new URL("../src/lib/mahjong-notation.ts", import.meta.url);
const imageInputUrl = new URL("../src/lib/image-input.ts", import.meta.url);

test("grouped notation preserves line breaks and starts a new group on each row", async () => {
  const { expandMahjongNotation } = await loadSource(notationUrl);
  assert.equal(expandMahjongNotation("123m\n456p"), "1m2m3m\n4p5p6p");
  assert.equal(expandMahjongNotation("12\n3m"), "12\n3m");
  assert.equal(expandMahjongNotation("1m\r\n\r\n2p"), "1m\n\n2p");
});

test("share query and image path preserve multiline notation", async () => {
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const { encodeToQuery, decodeFromQuery } = await loadSource(
    new URL("../src/lib/url-state.ts", import.meta.url),
    { imports: { "./constants": constants } }
  );
  const { encodeImageTilePath, decodeImageTilePath } =
    await loadSource(imageInputUrl);
  const input = "1m2m\n3p4p\n5s";
  const query = encodeToQuery({
    input,
    theme: "colorful",
    tileColor: "#aa7942",
  });
  assert.match(query, /tile=1m2m~3p4p~5s/);
  assert.equal(decodeFromQuery(`?${query}`).input, input);
  const path = encodeImageTilePath(input);
  assert.equal(path, "1m2m~3p4p~5s");
  assert.equal(decodeImageTilePath(path), input);
  assert.equal(decodeImageTilePath("1m%7E2p"), "1m\n2p");
});

test("SVG rows share a left edge and empty rows retain vertical space", async () => {
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const shape = await loadSource(
    new URL("../src/lib/shape-tiles.ts", import.meta.url)
  );
  const { buildTilesContent } = await loadSource(
    new URL("../src/lib/render-tile-svg.ts", import.meta.url),
    {
      imports: {
        "./constants": constants,
        "./shape-tiles": shape,
        "./tiles-data": {},
      },
    }
  );
  const data = {
    palette: [],
    ligatures: { "1m": "one", "2m": "two" },
    advances: { one: 100, two: 100 },
    bounds: { one: [0, -20, 110, 80], two: [0, -20, 110, 80] },
    colorful: { one: [{ p: 3, d: "M0 0" }], two: [{ p: 3, d: "M0 0" }] },
    colorfulDots: {},
    monochrome: {},
  };
  const result = buildTilesContent({
    text: "1m2m\n\n2m",
    theme: "colorful",
    tileColor: "#ffffff",
    data,
  });
  assert.equal(result.width, 242);
  assert.equal(result.height, 332);
  assert.match(result.inner, /translate\(16 96\)/);
  assert.match(result.inner, /translate\(16 296\)/);
  assert.equal((result.inner.match(/<path/g) ?? []).length, 3);

  const adjacent = buildTilesContent({
    text: "1m2m\n2m",
    theme: "colorful",
    tileColor: "#ffffff",
    data,
  });
  assert.equal(adjacent.height, 222);
  assert.match(adjacent.inner, /translate\(16 186\)/);

  // The preview can move shorter rows; the widest row and the size stay put.
  for (const [align, x] of [
    ["center", 66],
    ["right", 116],
  ]) {
    const aligned = buildTilesContent({
      text: "1m2m\n2m",
      theme: "colorful",
      tileColor: "#ffffff",
      data,
      align,
    });
    assert.equal(aligned.width, adjacent.width);
    assert.ok(aligned.inner.includes("translate(16 96)"));
    assert.ok(aligned.inner.includes(`translate(${x} 186)`));
  }
});

test("small gaps advance half a tile and large gaps advance a full tile", async () => {
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const shape = await loadSource(
    new URL("../src/lib/shape-tiles.ts", import.meta.url)
  );
  const { buildTilesContent } = await loadSource(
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
  const render = (text) =>
    buildTilesContent({ text, theme: "colorful", tileColor: "#ffffff", data })
      .inner;

  assert.match(render("1m1m"), /translate\(632 0\)/);
  assert.equal(
    data.bounds[data.ligatures["1m"]][2] - data.advances[data.ligatures["1m"]],
    33
  );
  assert.match(render("1m 1m"), /translate\(948 0\)/);
  assert.match(render("1m_1m"), /translate\(1264 0\)/);
  assert.match(render("1m  1m"), /translate\(1264 0\)/);
  assert.match(render("1m   1m"), /translate\(1580 0\)/);
});
