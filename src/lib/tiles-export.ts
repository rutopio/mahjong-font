// Export paths directly; DOM capture with webfonts can produce blank images on iOS.

import { parseBackground } from "./image-background";
import { isTouchDevice } from "./is-touch-device";
import {
  addSvgBackground,
  augmentSvgForRaster,
  EXPORT_LAYOUT_SIZE,
  type ExportLayout,
  renderExportSvg,
} from "./render-export-svg";
import {
  DIGITS_FAMILY,
  type MeasureText,
  renderScoreSheet,
  SCORE_TEXT_STYLE,
} from "./render-score-sheet";
import { DIGITS_FONT_URL } from "./score-digits-font";
import type { ScoreSheet } from "./score-sheet";
import { loadTilesData } from "./tiles-data";

export type ExportFormat = "png" | "svg";
export type { ExportLayout };
export { EXPORT_LAYOUT_SIZE };

const PNG = "image/png";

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
  layout: ExportLayout;
  /** A hex color; anything else is transparent. */
  backgroundColor?: string;
  /** Draws this hand with its points instead of `text`. */
  sheet?: ScoreSheet;
}

let digitsFont: Promise<unknown> | undefined;
/** The text can only be measured once its digits are there. */
function loadDigitsFont() {
  digitsFont ??= (async () => {
    const font = new FontFace(DIGITS_FAMILY, `url(${DIGITS_FONT_URL})`, {
      weight: "400 700",
    });
    document.fonts.add(await font.load());
  })().catch(() => {
    // The digits of the next font will do.
  });
  return digitsFont;
}

let measuringText: SVGTextElement | undefined;
const textWidths = new Map<string, number>();
/** Drawn as in the picture; a canvas cannot measure tabular figures. */
const measureText: MeasureText = (text, size, weight, family) => {
  const key = [size, weight, family, text].join("|");
  const known = textWidths.get(key);
  if (known !== undefined) return known;
  if (!measuringText) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute(
      "style",
      "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden"
    );
    measuringText = document.createElementNS(namespace, "text");
    measuringText.setAttribute("style", SCORE_TEXT_STYLE);
    svg.append(measuringText);
    document.body.append(svg);
  }
  measuringText.setAttribute("font-size", String(size));
  measuringText.setAttribute("font-weight", String(weight));
  measuringText.setAttribute("font-family", family);
  measuringText.textContent = text;
  const width = measuringText.getComputedTextLength();
  textWidths.set(key, width);
  return width;
};

/** The picture exactly as it is saved in this format. */
export async function buildExportSvg(
  { text, theme, tileColor, layout, backgroundColor, sheet }: ExportOptions,
  format: ExportFormat
): Promise<string> {
  const background = parseBackground(backgroundColor);
  if (sheet) {
    await loadDigitsFont();
    const shown = [
      sheet.text,
      ...sheet.tables.flatMap(({ items }) => items.map(({ tiles }) => tiles)),
    ].join("");
    const svg = renderScoreSheet({
      sheet,
      theme,
      tileColor,
      layout,
      background,
      data: await loadTilesData(theme, shown),
      measure: measureText,
    });
    return svg ? addSvgBackground(svg, background) : "";
  }
  const data = await loadTilesData(theme, text);
  const svg = renderExportSvg({ text, theme, tileColor, layout, data });
  if (!svg) return "";
  return format === "svg"
    ? addSvgBackground(svg, background)
    : augmentSvgForRaster(svg, layout, background);
}

async function svgToPng(svg: string): Promise<Blob> {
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

    canvas.width = intrinsicW;
    canvas.height = intrinsicH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");
    ctx.drawImage(img, 0, 0, intrinsicW, intrinsicH);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to generate image"));
      }, PNG);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** False when the share sheet was dismissed. */
async function deliverPng(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: PNG });

  if (
    isTouchDevice() &&
    canShareFiles() &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return true;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return false;
    }
  }

  triggerDownload(blob, filename);
  return true;
}

function downloadFilename(base: string, layout: ExportLayout, ext: string) {
  const stem = layout === "default" ? base : `${base}-${layout}`;
  return `${stem}.${ext}`;
}

/** False when nothing was saved after all, as the share sheet was dismissed. */
export async function downloadExport(
  opts: ExportOptions,
  format: ExportFormat,
  filename: string
) {
  const svg = await buildExportSvg(opts, format);
  if (!svg) throw new Error("Nothing to export");

  const name = downloadFilename(filename, opts.layout, format);
  if (format === "svg") {
    triggerDownload(new Blob([svg], { type: "image/svg+xml" }), name);
    return true;
  }
  return deliverPng(await svgToPng(svg), name);
}

export async function copyExport(opts: ExportOptions, format: ExportFormat) {
  const svg = await buildExportSvg(opts, format);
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
  await navigator.clipboard.write([
    new ClipboardItem({ [PNG]: svgToPng(svg) }),
  ]);
}
