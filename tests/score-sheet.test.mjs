import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const { renderScoreSheet } = await loadSource(
  new URL("../src/lib/render-score-sheet.ts", import.meta.url),
  {
    imports: {
      "./render-export-svg": {
        EXPORT_LAYOUT_SIZE: {
          story: { width: 1080, height: 1920 },
          square: { width: 1080, height: 1080 },
        },
      },
      "./score-digits-font": { DIGITS_FONT_URL: "data:font/woff2;base64,AA" },
      "./render-tile-svg": {
        buildTilesContent: ({ text }) =>
          text && {
            inner: "<path/>",
            width: text.length * 350,
            height: 1000,
            maxRowHeight: 900,
          },
      },
    },
  }
);

const sheet = {
  text: "1m2m3m",
  language: "en",
  points: "8,000 points",
  summary: ["Closed <hand>", "Pays & loses"],
  tables: ["Yaku", "Fu"].map((title) => ({
    title,
    total: "4 han",
    items: Array.from({ length: 40 }, (_, index) => ({
      label: `Item ${index}`,
      tiles: index % 2 ? "1z1z1z" : undefined,
      value: "1 han",
    })),
  })),
};
const render = (options) =>
  renderScoreSheet({
    sheet,
    theme: "colorful",
    tileColor: "#aa7942",
    layout: "default",
    data: {},
    measure: (text, size) => text.length * size * 0.5,
    ...options,
  });

test("a saved score lists every row and escapes its text", () => {
  const svg = render();
  assert.match(svg, /^<svg [^>]*width="2400" height="\d+"/);
  assert.equal(svg.match(/>Item \d+</g).length, 80);
  assert.match(svg, /Closed &lt;hand&gt;/);
  assert.match(svg, /Pays &amp; loses/);
});

test("the picture carries its own digits", () => {
  const svg = render();
  const [, family] = svg.match(
    /<style>@font-face\{font-family:"([^"]+)";src:url\(data:font\/woff2;/
  );
  assert.ok(svg.includes(`font-family="'${family}',system-ui,`));
});

test("a long score shrinks to stay inside a fixed canvas", () => {
  for (const [layout, height] of [
    ["square", 1080],
    ["story", 1920],
  ]) {
    const svg = render({ layout });
    const [, top, scale] = svg.match(
      /translate\(64 ([\d.-]+)\) scale\(([\d.]+)\)/
    );
    assert.ok(Number(top) >= 64, `${layout} starts at ${top}`);
    assert.ok(Number(scale) < 1);
    assert.match(svg, new RegExp(`height="${height}"`));
  }
});

test("the text of a saved score stands out from the background", () => {
  assert.match(render({ background: "#0a22c0" }), /fill="#ffffff"/);
  assert.match(render({ background: "#ffffff" }), /fill="#171717"/);
  assert.match(render(), /fill="#171717"/);
});
