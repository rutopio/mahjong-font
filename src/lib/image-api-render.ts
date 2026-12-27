import { Resvg } from "@resvg/resvg-wasm";
import { encode as encodeJpeg } from "jpeg-js";

import {
  addSvgBackground,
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

/** Name the picture for screen readers and apply the requested width. */
function finishSvg(svg: string, text: string, requestedWidth?: number): string {
  const { width, height } = parseSvgPixelSize(svg);
  const outputWidth = requestedWidth ?? width;
  const outputHeight = Number(((height * outputWidth) / width).toFixed(2));
  // Notation is ASCII; anything else could make the XML invalid.
  const tiles = text
    .replace(/\n+/g, " / ")
    .replace(/[^ -~]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return svg.replace(
    ` width="${width}" height="${height}">`,
    () =>
      ` width="${outputWidth}" height="${outputHeight}" role="img">` +
      `<title>Mahjong tiles: ${tiles}</title>`
  );
}

export interface ImageApiRenderInput {
  text: string;
  theme: string;
  tileColor: string;
  size: ExportLayout;
  format: ImageApiFormat;
  backgroundColor?: string;
  /** Output width in pixels; the height follows. */
  width?: number;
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
  width: requestedWidth,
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
    return {
      body: finishSvg(
        addSvgBackground(svg, backgroundColor),
        text,
        requestedWidth
      ),
      contentType: "image/svg+xml;charset=utf-8",
    };
  }

  const rasterSvg = augmentSvgForRaster(svg, size, backgroundColor);
  const { width, height } = parseSvgPixelSize(rasterSvg);
  let renderWidth = Math.max(
    1,
    Math.min(
      requestedWidth ?? width,
      Math.floor(Math.sqrt((MAX_RASTER_PIXELS * width) / height))
    )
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
