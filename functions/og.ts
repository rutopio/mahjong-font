import { Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import tilesData from "../src/data/tiles-data.json";
import { isValidImageTile } from "../src/lib/image-input";
import { OG_WIDTH, renderOgSvg } from "../src/lib/render-og-image";
import { ensureResvgWasm } from "../src/lib/resvg-wasm";
import type { TilesData } from "../src/lib/tiles-data";
import { decodeFromQuery, encodeToQuery } from "../src/lib/url-state";

const data = tilesData as unknown as TilesData;

export const onRequestGet: PagesFunction = async (context) => {
  const { request } = context;
  const url = new URL(request.url);
  const requestedTile = url.searchParams.get("tile");
  if (requestedTile !== null && !isValidImageTile(requestedTile)) {
    return new Response("Invalid tile string", { status: 400 });
  }
  const state = decodeFromQuery(url.search);
  const cache = await caches.open("mahjong-images");
  // Equivalent URLs (parameter order, unrelated parameters) share one image.
  const cacheKey = new Request(`${url.origin}/og?${encodeToQuery(state)}`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const svg = renderOgSvg({
    text: state.input,
    theme: state.theme,
    tileColor: state.tileColor,
    data,
  });

  if (!svg) {
    return new Response("No tiles to render", { status: 400 });
  }

  await ensureResvgWasm(resvgWasm);
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: OG_WIDTH },
  });
  // WASM memory is not garbage collected; unreleased images exhaust the isolate.
  let png: Uint8Array;
  try {
    const rendered = resvg.render();
    try {
      png = rendered.asPng();
    } finally {
      rendered.free();
    }
  } finally {
    resvg.free();
  }

  const response = new Response(png.buffer as ArrayBuffer, {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
  context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
};

/** Link checkers ask for the headers before the picture. */
export const onRequestHead: PagesFunction = async (context) =>
  new Response(null, await onRequestGet(context));

export const config = { runtime: "edge" };
