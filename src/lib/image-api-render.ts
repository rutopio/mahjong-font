import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import { encode as encodeJpeg } from "jpeg-js";

import {
  augmentSvgForRaster,
  type ExportLayout,
  type ImageApiFormat,
  renderExportSvg,
} from "./render-export-svg";
import type { TilesData } from "./tiles-data";

let wasmReady: Promise<void> | null = null;

function ensureResvgWasm(): Promise<void> {
  if (!wasmReady) {
    wasmReady = initWasm(resvgWasm as WebAssembly.Module).catch((error) => {
      wasmReady = null;
      throw error;
    });
  }
  return wasmReady;
}

export interface ImageApiRenderInput {
  text: string;
  theme: string;
  tileColor: string;
  size: ExportLayout;
  format: ImageApiFormat;
  data: TilesData;
}

export async function renderImageApiResponse({
  text,
  theme,
  tileColor,
  size,
  format,
  data,
}: ImageApiRenderInput): Promise<{
  body: Uint8Array | string;
  contentType: string;
} | null> {
  const svg = renderExportSvg({
    text,
    theme,
    tileColor,
    layout: size,
    data,
  });
  if (!svg) return null;

  if (format === "svg") {
    return { body: svg, contentType: "image/svg+xml;charset=utf-8" };
  }

  const rasterSvg = augmentSvgForRaster(svg, size, format);
  await ensureResvgWasm();
  const resvg = new Resvg(rasterSvg);
  const rendered = resvg.render();

  if (format === "png") {
    return {
      body: rendered.asPng(),
      contentType: "image/png",
    };
  }

  const jpeg = encodeJpeg(
    {
      data: rendered.pixels,
      width: rendered.width,
      height: rendered.height,
    },
    90
  );
  return { body: jpeg.data, contentType: "image/jpeg" };
}
