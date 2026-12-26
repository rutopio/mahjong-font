// Resolve COLR layers to SVG paths so rendering does not depend on browser color-font support.

import { DEFAULT_TILE_COLOR } from "./constants";
import { shapeTiles } from "./shape-tiles";
import type { TilesData } from "./tiles-data";

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

/** CPAL index the user is allowed to recolor (the tile base). */
const TILE_BASE_INDEX = 3;

/** Default advance for glyphs missing from the advances table. */
const DEFAULT_ADVANCE = 854;

/** Font-unit padding prevents outlines from clipping at the viewBox edge. */
const MARGIN = 16;

/** Fill the inside of dice glyphs while keeping their rounded outline visible. */
const DICE_BACKGROUND =
  '<rect x="16" y="16" width="527" height="525" rx="68" fill="#fff"/>';

function resolveColor(
  index: number,
  palette: TilesData["palette"],
  tileColor: string
): string {
  if (index === TILE_BASE_INDEX) return tileColor;
  const c = palette[index];
  return c ? `rgb(${c[0]},${c[1]},${c[2]})` : "#000";
}

export type TileAlign = "left" | "center" | "right";

/** Share of a shorter row's free space that goes before it. */
const ALIGN_OFFSET: Record<TileAlign, number> = {
  left: 0,
  center: 0.5,
  right: 1,
};

interface RenderOptions {
  text: string;
  theme: string;
  /** Six-digit hex color overriding the tile base (colorful only). */
  tileColor: string;
  data: TilesData;
  /** How shorter rows line up with the widest one. */
  align?: TileAlign;
}

/** Tile content as a positioned <g>, plus its total box size in font units. */
export interface TilesContent {
  /** The `<g>` group with all tiles, already flipped to y-down svg space. */
  inner: string;
  width: number;
  height: number;
  /** Tallest row's visible glyph height, excluding the image padding. */
  maxRowHeight: number;
}

export function buildTilesContent({
  text,
  theme,
  tileColor,
  data,
  align = "left",
}: RenderOptions): TilesContent | null {
  const {
    palette,
    ligatures,
    advances,
    bounds,
    colorful,
    colorfulDots,
    monochrome,
  } = data;
  const isColorful = theme !== "monochrome";
  // This string is also served as SVG, so validate colors before interpolating attributes.
  const safeTileColor = HEX_COLOR_RE.test(tileColor)
    ? tileColor
    : DEFAULT_TILE_COLOR;

  // Shape each line separately so ligatures cannot cross a line break.
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const glyphLines = lines.map((line) => shapeTiles(line, ligatures));
  if (glyphLines.every((glyphs) => glyphs.length === 0)) return null;

  const rows: {
    groups: string;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    overlap: number;
  }[] = [];
  // Overlapping tiles can extend beyond their advances; measure visible glyph bounds.

  for (const glyphs of glyphLines) {
    let x = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let overlap = 0;
    const groups: string[] = [];

    for (const name of glyphs) {
      const advance = advances[name] ?? DEFAULT_ADVANCE;
      const [bxMin, byMin, bxMax, byMax] = bounds[name] ?? [0, 0, advance, 0];
      let paths = /^uni268[0-5]$/.test(name) ? DICE_BACKGROUND : "";

      if (isColorful) {
        const layers =
          theme === "colorful-dots"
            ? (colorfulDots[name] ?? colorful[name] ?? [])
            : (colorful[name] ?? []);
        for (const layer of layers) {
          const fill = resolveColor(layer.p, palette, safeTileColor);
          paths += `<path d="${layer.d}" fill="${fill}"/>`;
        }
      } else {
        const d = monochrome[name];
        if (d) paths += `<path d="${d}" fill="#000"/>`;
      }

      groups.push(`<g transform="translate(${x} 0)">${paths}</g>`);

      minX = Math.min(minX, x + bxMin);
      maxX = Math.max(maxX, x + bxMax);
      minY = Math.min(minY, byMin);
      maxY = Math.max(maxY, byMax);
      if (advance > 0) {
        overlap = Math.max(overlap, bxMax - bxMin - advance);
      }
      x += advance;
    }
    rows.push({ groups: groups.join(""), minX, maxX, minY, maxY, overlap });
  }

  const fallbackRowHeight = Math.max(
    ...rows.map((row) => (row.groups ? row.maxY - row.minY : 0))
  );
  const width = Math.max(
    ...rows.map((row) => (row.groups ? row.maxX - row.minX + MARGIN * 2 : 0))
  );

  // Keep padding around the image; tile outlines overlap between adjacent rows.
  let y = MARGIN;
  let previousOverlap = 0;
  const inner = rows
    .map((row) => {
      if (!row.groups) {
        y += fallbackRowHeight;
        previousOverlap = 0;
        return "";
      }
      // Tile outlines extend past their horizontal advances; match that overlap vertically.
      y -= Math.min(previousOverlap, row.overlap);
      const free = width - MARGIN * 2 - (row.maxX - row.minX);
      const x = MARGIN - row.minX + free * ALIGN_OFFSET[align];
      const group = `<g transform="translate(${x} ${y + row.maxY}) scale(1 -1)">${row.groups}</g>`;
      y += row.maxY - row.minY;
      previousOverlap = row.overlap;
      return group;
    })
    .join("");
  const height = y + MARGIN;

  return { inner, width, height, maxRowHeight: fallbackRowHeight };
}

export function renderTilesSvgContent(content: TilesContent): string {
  const { inner, width, height } = content;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${width} ${height}" ` +
    `width="${width}" height="${height}">${inner}</svg>`
  );
}

export function renderTilesSvg(options: RenderOptions): string {
  const content = buildTilesContent(options);
  return content ? renderTilesSvgContent(content) : "";
}
