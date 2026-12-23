import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import tilesData from "../../src/data/tiles-data.json";
import { readImageApiOptions } from "../../src/lib/image-api-params";
import { renderImageApiResponse } from "../../src/lib/image-api-render";
import { decodeImageTilePath, imageCacheUrl } from "../../src/lib/image-input";
import type { TilesData } from "../../src/lib/tiles-data";
import { decodeFromQuery } from "../../src/lib/url-state";

const data = tilesData as unknown as TilesData;

export const onRequestGet: PagesFunction = async (context) => {
  const { request, params } = context;
  const url = new URL(request.url);

  const raw = params.tile;
  const tile = decodeImageTilePath((Array.isArray(raw) ? raw[0] : raw) ?? "");
  if (tile === null) {
    return new Response("Invalid tile path", { status: 400 });
  }
  const state = decodeFromQuery(url.search, tile);
  const { size, format, backgroundColor } = readImageApiOptions(
    url.searchParams
  );

  const cache = await caches.open("mahjong-images-web-v4");
  const cacheKey = new Request(
    imageCacheUrl(url.origin, { ...state, size, format, backgroundColor })
  );
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const rendered = await renderImageApiResponse({
    text: state.input,
    theme: state.theme,
    tileColor: state.tileColor,
    size,
    format,
    backgroundColor,
    data,
    wasmModule: resvgWasm,
  });

  if (!rendered) {
    return new Response("No tiles to render", { status: 400 });
  }

  const response = new Response(rendered.body, {
    headers: {
      "content-type": rendered.contentType,
      "content-security-policy":
        format === "svg" ? "sandbox" : "default-src 'none'",
      "x-content-type-options": "nosniff",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
  context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
};

export const config = { runtime: "edge" };
