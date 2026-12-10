// Export paths directly; DOM capture with webfonts can produce blank images on iOS.

import { isTouchDevice } from "./is-touch-device";
import { buildTilesContent } from "./render-tile-svg";
import { loadTilesData } from "./tiles-data";

/** Output scale for tight PNG raster (multiplies the SVG's intrinsic pixel size). */
const PNG_SCALE = 2;
const INTRINSIC_PADDING = 48;
const CANVAS_PADDING = 48;

export type ExportFormat = "png" | "jpg" | "svg";
export type ExportLayout = "default" | "story" | "square" | "wide";

export const EXPORT_LAYOUT_SIZE: Record<
  Exclude<ExportLayout, "default">,
  { width: number; height: number; ratioKey: string }
> = {
  story: { width: 1080, height: 1920, ratioKey: "9:16" },
  square: { width: 1080, height: 1080, ratioKey: "1:1" },
  wide: { width: 1440, height: 1080, ratioKey: "4:3" },
};

function canShareFiles(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function"
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export interface ExportOptions {
  text: string;
  theme: string;
  tileColor: string;
  filename: string;
  layout?: ExportLayout;
}

export async function buildExportSvg({
  text,
  theme,
  tileColor,
  layout = "default",
}: Omit<ExportOptions, "filename"> & {
  layout?: ExportLayout;
}): Promise<string> {
  const data = await loadTilesData();
  const content = buildTilesContent({ text, theme, tileColor, data });
  if (!content) return "";

  const { inner, width: tileWidth, height: tileHeight } = content;

  if (layout === "default") {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" ` +
      `viewBox="0 0 ${tileWidth} ${tileHeight}" ` +
      `width="${tileWidth}" height="${tileHeight}">${inner}</svg>`
    );
  }

  const { width: canvasWidth, height: canvasHeight } =
    EXPORT_LAYOUT_SIZE[layout];
  const scale = Math.min(
    (canvasWidth - CANVAS_PADDING * 2) / tileWidth,
    (canvasHeight - CANVAS_PADDING * 2) / tileHeight
  );
  const offsetX = (canvasWidth - tileWidth * scale) / 2;
  const offsetY = (canvasHeight - tileHeight * scale) / 2;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${canvasWidth} ${canvasHeight}" ` +
    `width="${canvasWidth}" height="${canvasHeight}">` +
    `<g transform="translate(${offsetX} ${offsetY}) scale(${scale})">${inner}</g></svg>`
  );
}

async function svgToRasterBlob(
  svg: string,
  mime: "image/png" | "image/jpeg",
  layout: ExportLayout,
  background?: string
): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load SVG image"));
      img.src = url;
    });

    const intrinsicW = img.naturalWidth || img.width;
    const intrinsicH = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");

    if (layout === "default") {
      const w = intrinsicW;
      const h = intrinsicH;
      canvas.width = (w + INTRINSIC_PADDING * 2) * PNG_SCALE;
      canvas.height = (h + INTRINSIC_PADDING * 2) * PNG_SCALE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.scale(PNG_SCALE, PNG_SCALE);
      ctx.drawImage(img, INTRINSIC_PADDING, INTRINSIC_PADDING, w, h);
    } else {
      canvas.width = intrinsicW;
      canvas.height = intrinsicH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, intrinsicW, intrinsicH);
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to generate image"));
      }, mime);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function deliverRaster(blob: Blob, filename: string, mime: string) {
  const file = new File([blob], filename, { type: mime });

  if (
    isTouchDevice() &&
    canShareFiles() &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
  }

  triggerDownload(blob, filename);
}

function downloadFilename(base: string, layout: ExportLayout, ext: string) {
  const stem = layout === "default" ? base : `${base}-${layout}`;
  return `${stem}.${ext}`;
}

export async function downloadExport(
  opts: ExportOptions,
  format: ExportFormat,
  layout: ExportLayout = opts.layout ?? "default"
) {
  const { filename, ...renderOpts } = opts;
  const svg = await buildExportSvg({ ...renderOpts, layout });
  if (!svg) throw new Error("Nothing to export");

  if (format === "svg") {
    triggerDownload(
      new Blob([svg], { type: "image/svg+xml" }),
      downloadFilename(filename, layout, "svg")
    );
    return;
  }

  const mime = format === "jpg" ? "image/jpeg" : "image/png";
  const background = format === "jpg" ? "#ffffff" : undefined;
  const blob = await svgToRasterBlob(svg, mime, layout, background);
  await deliverRaster(blob, downloadFilename(filename, layout, format), mime);
}

export async function downloadSvg(opts: ExportOptions) {
  await downloadExport(opts, "svg", opts.layout ?? "default");
}

export async function downloadPng(opts: ExportOptions) {
  await downloadExport(opts, "png", opts.layout ?? "default");
}

export async function downloadJpg(opts: ExportOptions) {
  await downloadExport(opts, "jpg", opts.layout ?? "default");
}

async function buildRasterBlob(
  opts: Omit<ExportOptions, "filename">,
  format: "png" | "jpg",
  layout: ExportLayout = "default"
) {
  const svg = await buildExportSvg({ ...opts, layout });
  if (!svg) throw new Error("Nothing to export");
  const mime = format === "jpg" ? "image/jpeg" : "image/png";
  const background = format === "jpg" ? "#ffffff" : undefined;
  return svgToRasterBlob(svg, mime, layout, background);
}

export async function copyExport(
  opts: Omit<ExportOptions, "filename">,
  format: ExportFormat,
  layout: ExportLayout = "default"
) {
  const svg = await buildExportSvg({ ...opts, layout });
  if (!svg) throw new Error("Nothing to export");

  if (format === "svg") {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard is not supported");
    }
    await navigator.clipboard.writeText(svg);
    return;
  }

  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("Image clipboard is not supported");
  }

  const mime = format === "jpg" ? "image/jpeg" : "image/png";
  await navigator.clipboard.write([
    new ClipboardItem({
      [mime]: buildRasterBlob(opts, format, layout),
    }),
  ]);
}

/** @deprecated Use {@link copyExport} with format `"png"`. */
export async function copyPng(
  opts: Omit<ExportOptions, "filename">,
  layout: ExportLayout = "default"
) {
  await copyExport(opts, "png", layout);
}
