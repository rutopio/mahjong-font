import { buildTilesContent } from "./render-tile-svg";
import type { TilesData } from "./tiles-data";

/** On every side of the default layout, about a quarter of a tile's height. */
export const EXPORT_INTRINSIC_PADDING = 200;
export const EXPORT_PNG_SCALE = 2;
const CANVAS_PADDING = 48;

export type ExportLayout = "default" | "story" | "square" | "wide";
export type ImageApiFormat = "svg" | "png" | "jpg";

export const EXPORT_LAYOUT_SIZE: Record<
  Exclude<ExportLayout, "default">,
  { width: number; height: number; ratioKey: string }
> = {
  story: { width: 1080, height: 1920, ratioKey: "9:16" },
  square: { width: 1080, height: 1080, ratioKey: "1:1" },
  wide: { width: 1440, height: 1080, ratioKey: "4:3" },
};

export interface RenderExportSvgOptions {
  text: string;
  theme: string;
  tileColor: string;
  layout?: ExportLayout;
  data: TilesData;
}

export function renderExportSvg({
  text,
  theme,
  tileColor,
  layout = "default",
  data,
}: RenderExportSvgOptions): string | null {
  const content = buildTilesContent({ text, theme, tileColor, data });
  if (!content) return null;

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

export function parseSvgPixelSize(svg: string): {
  width: number;
  height: number;
} {
  const width = Number(svg.match(/\bwidth="(\d+)"/)?.[1]);
  const height = Number(svg.match(/\bheight="(\d+)"/)?.[1]);
  return {
    width: Number.isFinite(width) ? width : 1,
    height: Number.isFinite(height) ? height : 1,
  };
}

function extractSvgInner(svg: string): string {
  const openEnd = svg.indexOf(">");
  const closeStart = svg.lastIndexOf("</svg>");
  if (openEnd === -1 || closeStart === -1) return svg;
  return svg.slice(openEnd + 1, closeStart);
}

const backgroundRect = (width: number, height: number, color?: string) =>
  color ? `<rect width="${width}" height="${height}" fill="${color}"/>` : "";

/** Fill the whole canvas behind the tiles; no color leaves it transparent. */
export function addSvgBackground(svg: string, color?: string): string {
  const { width, height } = parseSvgPixelSize(svg);
  return svg.replace(">", () => `>${backgroundRect(width, height, color)}`);
}

/** Prepare export SVG for raster formats (padding / backgrounds). */
export function augmentSvgForRaster(
  svg: string,
  layout: ExportLayout,
  backgroundColor?: string
): string {
  if (layout !== "default") return addSvgBackground(svg, backgroundColor);

  const { width, height } = parseSvgPixelSize(svg);
  const pad = EXPORT_INTRINSIC_PADDING;
  const viewW = width + pad * 2;
  const viewH = height + pad * 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${viewW} ${viewH}" ` +
    `width="${viewW * EXPORT_PNG_SCALE}" height="${viewH * EXPORT_PNG_SCALE}">` +
    backgroundRect(viewW, viewH, backgroundColor) +
    `<g transform="translate(${pad} ${pad})">${extractSvgInner(svg)}</g></svg>`
  );
}
