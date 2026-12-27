import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const lib = (name, options) =>
  loadSource(new URL(`../src/lib/${name}.ts`, import.meta.url), options);

async function setup() {
  const background = await lib("image-background");
  const input = await lib("image-input");
  const params = await lib("image-api-params", {
    imports: { "./image-background": background, "./render-export-svg": {} },
  });
  const exportSvg = await lib("render-export-svg", {
    imports: {
      "./render-tile-svg": {
        buildTilesContent: ({ text }) =>
          text.includes("m")
            ? { inner: '<path d="M0 0"/>', width: 200, height: 100 }
            : null,
      },
    },
  });
  const rasterWidths = [];
  let renders = 0;
  const render = await lib("image-api-render", {
    imports: {
      "@resvg/resvg-wasm": {
        Resvg: class {
          constructor(_svg, { fitTo }) {
            rasterWidths.push(fitTo.value);
          }
          render() {
            return { asPng: () => new Uint8Array([1]), free() {} };
          }
          free() {}
        },
      },
      "jpeg-js": { encode: () => ({ data: new Uint8Array([2]) }) },
      "./render-export-svg": {
        ...exportSvg,
        renderExportSvg: (options) => {
          renders++;
          return exportSvg.renderExportSvg(options);
        },
      },
      "./resvg-wasm": { ensureResvgWasm: async () => {} },
    },
  });
  const urlState = await lib("url-state", {
    imports: { "./constants": { DEFAULT_TILE_COLOR: "#AA7942" } },
  });
  const { handleImageRequest } = await lib("image-api-request", {
    globals: { crypto, TextEncoder, Uint8Array },
    imports: {
      "./image-api-params": params,
      "./image-api-render": render,
      "./image-background": background,
      "./image-input": input,
      "./url-state": urlState,
    },
  });
  const stored = new Map();
  const send = (path, init) => {
    const url = new URL(`https://example.com/img/${path}`);
    return handleImageRequest({
      request: new Request(url, init),
      segment: url.pathname.slice("/img/".length),
      data: {},
      wasmModule: {},
      openCache: async () => ({
        match: async (key) => stored.get(key)?.clone(),
        put: async (key, response) => stored.set(key, response),
      }),
      waitUntil() {},
    });
  };
  return { send, rasterWidths, renderCount: () => renders };
}

test("HEAD answers like GET without a body, and other sites may read images", async () => {
  const { send } = await setup();
  const get = await send("1m2m");
  const head = await send("1m2m", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.deepEqual([...head.headers], [...get.headers]);
  assert.equal(get.headers.get("access-control-allow-origin"), "*");

  const preflight = await send("1m2m", { method: "OPTIONS" });
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get("access-control-allow-methods"), /GET/);
  assert.equal((await send("1m2m", { method: "POST" })).status, 405);

  const empty = await send("xyz");
  assert.equal(empty.status, 400);
  assert.equal(empty.headers.get("access-control-allow-origin"), "*");
  assert.equal(empty.headers.get("cache-control"), "no-store");
});

test("the extension sets the format and a die before it survives", async () => {
  const { send } = await setup();
  const type = async (path) => (await send(path)).headers.get("content-type");
  assert.equal(await type("1m2m.png"), "image/png");
  assert.equal(await type("1m2m.PNG?format=jpg"), "image/png");
  assert.equal(
    await type("1m2m.svg?format=png"),
    "image/svg+xml;charset=utf-8"
  );
  assert.match(await (await send("1m6.svg")).text(), />Mahjong tiles: 1m6\.</);
  assert.match(await (await send("1m6..svg")).text(), />Mahjong tiles: 1m6\.</);
});

test("the width scales vector and raster images", async () => {
  const { send, rasterWidths } = await setup();
  const root = async (path) =>
    (await (await send(path)).text()).match(/<svg[^>]+>/)[0];
  assert.match(await root("1m"), / width="200" height="100"/);
  assert.match(await root("1m?w=600"), / width="600" height="300"/);
  assert.match(await root("1m?w=600"), /viewBox="0 0 200 100"/);
  assert.match(await root("1m?w=999999"), / width="4096"/);
  for (const width of ["0", "-5", "1.5", "abc", ""]) {
    assert.match(await root(`1m?w=${width}`), / width="200"/);
  }
  await send("1m.png?w=600");
  assert.equal(rasterWidths.at(-1), 600);
  // 4096 px on a 9:16 canvas would exceed the pixel limit.
  await send("1m.png?size=story&w=4096");
  assert.equal(rasterWidths.at(-1), 1499);
});

test("SVG names the tiles and escapes them", async () => {
  const { send } = await setup();
  const svg = await (
    await send(encodeURIComponent('1m~2m</title><script>&"\u0007牌'))
  ).text();
  assert.match(svg, /<svg[^>]+role="img"><title>Mahjong tiles: 1m \/ 2m&lt;/);
  assert.doesNotMatch(svg, /<script>|牌/);
  assert.ok(!svg.includes("\u0007"));
});

test("unchanged images are neither sent nor drawn again", async () => {
  const { send, renderCount } = await setup();
  const first = await send("1m2m?theme=color&size=default");
  const etag = first.headers.get("etag");
  assert.match(first.headers.get("cache-control"), /max-age=604800/);

  const repeat = await send("1m2m?size=default&theme=color", {
    headers: { "if-none-match": `"other", ${etag.replace("W/", "")}` },
  });
  assert.equal(repeat.status, 304);
  assert.equal(repeat.headers.get("etag"), etag);
  await send("1m2m");
  assert.equal(renderCount(), 1);

  const other = await send("1m2m?w=300", {
    headers: { "if-none-match": etag },
  });
  assert.equal(other.status, 200);
  assert.notEqual(other.headers.get("etag"), etag);
});

test("SVG and PNG take a background and stay transparent without one", async () => {
  const { send } = await setup();
  const body = async (path) => (await send(path)).text();
  assert.doesNotMatch(await body("1m"), /<rect/);
  assert.match(await body("1m?bg=ffe2e2"), /<rect[^>]+fill="#ffe2e2"\/>/);
  assert.doesNotMatch(await body("1m?bg=%22/%3E"), /<rect/);
  const tag = async (path) => (await send(path)).headers.get("etag");
  assert.notEqual(await tag("1m.png"), await tag("1m.png?bg=ffffff"));
  assert.equal(await tag("1m.jpg"), await tag("1m.jpg?bg=ffffff"));
});
