import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import tilesData from "../../src/data/tiles-data.json";
import { handleImageRequest } from "../../src/lib/image-api-request";
import type { TilesData } from "../../src/lib/tiles-data";

const data = tilesData as unknown as TilesData;

export const onRequest: PagesFunction = (context) => {
  const raw = context.params.tile;
  return handleImageRequest({
    request: context.request,
    segment: (Array.isArray(raw) ? raw[0] : raw) ?? "",
    data,
    wasmModule: resvgWasm,
    openCache: (name) => caches.open(name),
    waitUntil: (promise) => context.waitUntil(promise),
  });
};

export const config = { runtime: "edge" };
