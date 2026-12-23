// Load only the outlines the current theme and notation need.

interface ColorLayer {
  /** SVG path data in font coordinate space (y-up, unitsPerEm scale). */
  d: string;
  /** CPAL palette index for this layer's fill. */
  p: number;
}

export interface TilesData {
  metrics: { unitsPerEm: number; ascent: number; descent: number };
  /** Base CPAL colors as [r, g, b]. */
  palette: [number, number, number][];
  /** Char sequence (e.g. "1m", "5m*-") -> tile glyph name. */
  ligatures: Record<string, string>;
  /** Glyph name -> horizontal advance in font units. */
  advances: Record<string, number>;
  /** Glyph name -> visible bounds [xMin, yMin, xMax, yMax] in font units. */
  bounds: Record<string, [number, number, number, number]>;
  /** Glyph name -> COLR layers for the colorful variant. */
  colorful: Record<string, ColorLayer[]>;
  /** Only glyphs whose red-five indicator layers differ from colorful. */
  colorfulDots: Record<string, ColorLayer[]>;
  /** Glyph name -> single outline path for the monochrome variant. */
  monochrome: Record<string, string>;
}

export type TilesPart =
  | "core"
  | "colorful-upright"
  | "colorful-rotated"
  | "monochrome-upright"
  | "monochrome-rotated";

type Loaded = { default: unknown };

// Literal specifiers let Vite emit one chunk per part.
const IMPORTS: Record<TilesPart, () => Promise<Loaded>> = {
  core: () => import("virtual:tiles/core"),
  "colorful-upright": () => import("virtual:tiles/colorful-upright"),
  "colorful-rotated": () => import("virtual:tiles/colorful-rotated"),
  "monochrome-upright": () => import("virtual:tiles/monochrome-upright"),
  "monochrome-rotated": () => import("virtual:tiles/monochrome-rotated"),
};

/** Called tiles are the only rotated glyphs, and only these marks produce them. */
const CALL_MARK_RE = /[-=]/;

export function tilesPartsFor(theme: string, text: string): TilesPart[] {
  const family = theme === "monochrome" ? "monochrome" : "colorful";
  const parts: TilesPart[] = ["core", `${family}-upright`];
  if (CALL_MARK_RE.test(text)) parts.push(`${family}-rotated`);
  return parts;
}

const pending = new Map<TilesPart, Promise<void>>();
const loaded = new Set<TilesPart>();
// Parts add glyphs in place; a glyph never changes once present.
const data = {
  colorful: {},
  colorfulDots: {},
  monochrome: {},
} as unknown as TilesData;

function merge(part: Partial<TilesData>) {
  const { colorful, colorfulDots, monochrome, ...core } = part;
  Object.assign(data, core);
  Object.assign(data.colorful, colorful);
  Object.assign(data.colorfulDots, colorfulDots);
  Object.assign(data.monochrome, monochrome);
}

function loadPart(part: TilesPart): Promise<void> {
  let promise = pending.get(part);
  if (!promise) {
    promise = IMPORTS[part]()
      .then((module) => {
        merge(module.default as Partial<TilesData>);
        loaded.add(part);
      })
      .catch((error) => {
        pending.delete(part);
        throw error;
      });
    pending.set(part, promise);
  }
  return promise;
}

const requests = new Map<string, Promise<TilesData>>();

/** Stable per set of parts, so a suspended component can wait on it. */
export function loadTilesData(theme: string, text: string): Promise<TilesData> {
  const parts = tilesPartsFor(theme, text);
  const key = parts.join();
  let request = requests.get(key);
  if (!request) {
    request = Promise.all(parts.map(loadPart))
      .then(() => data)
      .catch((error) => {
        requests.delete(key);
        throw error;
      });
    requests.set(key, request);
  }
  return request;
}

/** The data when everything needed has arrived, otherwise undefined. */
export function readTilesData(
  theme: string,
  text: string
): TilesData | undefined {
  return tilesPartsFor(theme, text).every((part) => loaded.has(part))
    ? data
    : undefined;
}

/** Fetch the remaining parts so theme and notation changes need no network. */
export function prefetchTilesData(): void {
  for (const part of Object.keys(IMPORTS) as TilesPart[]) {
    // A part that fails here is requested again when it is needed.
    loadPart(part).catch(() => {});
  }
}
