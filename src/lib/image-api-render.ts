import { Resvg } from "@resvg/resvg-wasm";
import { encode as encodeJpeg } from "jpeg-js";

import {
  augmentSvgForRaster,
  type ExportLayout,
  type ImageApiFormat,
  parseSvgPixelSize,
  renderExportSvg,
} from "./render-export-svg";
import { ensureResvgWasm } from "./resvg-wasm";
import type { TilesData } from "./tiles-data";

// Bound RGBA buffers (and the JPEG encoder's copies) within Workers memory.
const MAX_RASTER_PIXELS = 4_000_000;

function encodeJpegPixels(image: {
  data: Uint8Array;
  width: number;
  height: number;
}): Uint8Array {
  // jpeg-js's CommonJS build calls Buffer.from(byteout), even in Workers.
  // Encoding is synchronous, so restore the global before another request runs.
  const scope = globalThis as {
    Buffer?: { from(values: number[]): Uint8Array };
  };
  const previousBuffer = scope.Buffer;
  scope.Buffer ??= { from: (values) => Uint8Array.from(values) };
  try {
    return encodeJpeg(image, 90).data;
  } finally {
    if (previousBuffer === undefined) delete scope.Buffer;
  }
}

export interface ImageApiRenderInput {
  text: string;
  theme: string;
  tileColor: string;
  size: ExportLayout;
  format: ImageApiFormat;
  backgroundColor?: string;
  data: TilesData;
  wasmModule: WebAssembly.Module | BufferSource;
}

export async function renderImageApiResponse({
  text,
  theme,
  tileColor,
  size,
  format,
  backgroundColor,
  data,
  wasmModule,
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

  const rasterSvg = augmentSvgForRaster(svg, size, format, backgroundColor);
  const { width, height } = parseSvgPixelSize(rasterSvg);
  let renderWidth = Math.max(
    1,
    Math.min(width, Math.floor(Math.sqrt((MAX_RASTER_PIXELS * width) / height)))
  );
  while (
    renderWidth * Math.ceil((renderWidth * height) / width) >
    MAX_RASTER_PIXELS
  ) {
    renderWidth--;
  }
  await ensureResvgWasm(wasmModule);
  const resvg = new Resvg(rasterSvg, {
    fitTo: { mode: "width", value: renderWidth },
  });
  try {
    const rendered = resvg.render();
    try {
      if (format === "png") {
        return { body: rendered.asPng(), contentType: "image/png" };
      }

      return {
        body: encodeJpegPixels({
          data: rendered.pixels,
          width: rendered.width,
          height: rendered.height,
        }),
        contentType: "image/jpeg",
      };
    } finally {
      rendered.free();
    }
  } finally {
    resvg.free();
  }
}
