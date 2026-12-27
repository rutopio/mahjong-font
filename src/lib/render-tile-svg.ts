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

interface RenderOptions {
  text: string;
  theme: string;
  /** Six-digit hex color overriding the tile base (colorful only). */
  tileColor: string;
  data: TilesData;
}

/** Where a glyph is drawn, in the units of the viewBox. */
export interface GlyphBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where the glyphs of a line start and end, for a cursor between them. */
interface RowPens {
  /** The top of the line. */
  y: number;
  /** Before the first glyph and after every one. */
  stops: number[];
}

/** One glyph on its own, for drawing it somewhere else. */
interface GlyphDrawing {
  /** Its origin, on the baseline. */
  x: number;
  y: number;
  /** Outlines with y pointing up. */
  paths: string;
}

/** Tile content as a positioned <g>, plus its total box size in font units. */
export interface TilesContent {
  /** The `<g>` group with all tiles, already flipped to y-down svg space. */
  inner: string;
  width: number;
  height: number;
  /** Tallest row's visible glyph height, excluding the image padding. */
  maxRowHeight: number;
  /** The glyphs of every line, gaps included. */
  boxes: GlyphBox[][];
  drawings: GlyphDrawing[][];
  pens: RowPens[];
}

export function buildTilesContent({
  text,
  theme,
  tileColor,
  data,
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
    glyphs: { x: number; bounds: readonly number[]; paths: string }[];
    stops: number[];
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
    const placed: { x: number; bounds: readonly number[]; paths: string }[] =
      [];
    const stops = [0];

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

      placed.push({ x, bounds: [bxMin, byMin, bxMax, byMax], paths });
      groups.push(`<g transform="translate(${x} 0)">${paths}</g>`);

      minX = Math.min(minX, x + bxMin);
      maxX = Math.max(maxX, x + bxMax);
      minY = Math.min(minY, byMin);
      maxY = Math.max(maxY, byMax);
      if (advance > 0) {
        overlap = Math.max(overlap, bxMax - bxMin - advance);
      }
      x += advance;
      stops.push(x);
    }
    rows.push({
      groups: groups.join(""),
      glyphs: placed,
      stops,
      minX,
      maxX,
      minY,
      maxY,
      overlap,
    });
  }

  const fallbackRowHeight = Math.max(
    ...rows.map((row) => (row.groups ? row.maxY - row.minY : 0))
  );
  const width = Math.max(
    ...rows.map((row) => (row.groups ? row.maxX - row.minX + MARGIN * 2 : 0))
  );

  // Keep padding around the image; tile outlines overlap between adjacent rows.
  let y = MARGIN;
  const pens: RowPens[] = [];
  let previousOverlap = 0;
  const boxes: GlyphBox[][] = [];
  const drawings: GlyphDrawing[][] = [];
  const inner = rows
    .map((row) => {
      if (!row.groups) {
        pens.push({ y, stops: [MARGIN] });
        y += fallbackRowHeight;
        previousOverlap = 0;
        boxes.push([]);
        drawings.push([]);
        return "";
      }
      // Tile outlines extend past their horizontal advances; match that overlap vertically.
      y -= Math.min(previousOverlap, row.overlap);
      const x = MARGIN - row.minX;
      const group = `<g transform="translate(${x} ${y + row.maxY}) scale(1 -1)">${row.groups}</g>`;
      const baseline = y + row.maxY;
      pens.push({ y, stops: row.stops.map((stop) => x + stop) });
      boxes.push(
        row.glyphs.map(
          ({ x: left, bounds: [x0 = 0, y0 = 0, x1 = 0, y1 = 0] }) => ({
            x: x + left + x0,
            y: baseline - y1,
            width: x1 - x0,
            height: y1 - y0,
          })
        )
      );
      drawings.push(
        row.glyphs.map(({ x: left, paths }) => ({
          x: x + left,
          y: baseline,
          paths,
        }))
      );
      y += row.maxY - row.minY;
      previousOverlap = row.overlap;
      return group;
    })
    .join("");
  const height = y + MARGIN;

  return {
    inner,
    width,
    height,
    maxRowHeight: fallbackRowHeight,
    boxes,
    drawings,
    pens,
  };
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
