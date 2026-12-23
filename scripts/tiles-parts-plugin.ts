import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import type { TilesData, TilesPart } from "../src/lib/tiles-data";

const ROTATED_GLYPH = /\.(?:h2|hor)$/;

function pick<T>(glyphs: Record<string, T>, rotated: boolean) {
  return Object.fromEntries(
    Object.entries(glyphs).filter(
      ([name]) => ROTATED_GLYPH.test(name) === rotated
    )
  );
}

/** One downloadable slice of the tile data; together they equal the whole. */
export function tilesPart(
  data: TilesData,
  part: TilesPart
): Partial<TilesData> {
  if (part === "core") {
    const { metrics, palette, ligatures, advances, bounds } = data;
    return { metrics, palette, ligatures, advances, bounds };
  }
  const rotated = part.endsWith("-rotated");
  return part.startsWith("monochrome")
    ? { monochrome: pick(data.monochrome, rotated) }
    : {
        colorful: pick(data.colorful, rotated),
        colorfulDots: pick(data.colorfulDots, rotated),
      };
}

const PREFIX = "virtual:tiles/";
const DATA_URL = new URL("../src/data/tiles-data.json", import.meta.url);

/** Serve `virtual:tiles/<part>` as its own chunk. */
export function tilesPartsPlugin(): Plugin {
  return {
    name: "tiles-parts",
    resolveId(id) {
      if (id.startsWith(PREFIX)) return `\0${id}`;
    },
    load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return;
      const part = id.slice(PREFIX.length + 1) as TilesPart;
      const data = JSON.parse(readFileSync(DATA_URL, "utf8")) as TilesData;
      const json = JSON.stringify(tilesPart(data, part));
      // JSON.parse is faster than a large object literal.
      return `export default JSON.parse(${JSON.stringify(json)});`;
    },
  };
}
