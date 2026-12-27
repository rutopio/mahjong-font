/** Bound public image generation before shaping or rasterizing user input. */
const MAX_IMAGE_TILE_LENGTH = 512;

export function isValidImageTile(tile: string): boolean {
  return tile.length > 0 && tile.length <= MAX_IMAGE_TILE_LENGTH;
}

const IMAGE_EXTENSION = /\.(svg|png|jpe?g)$/i;

/** Read `1m2m.png` as the tiles `1m2m` in the PNG format. */
export function splitImageExtension(segment: string): {
  path: string;
  format?: "svg" | "png" | "jpg";
} {
  const extension = segment.match(IMAGE_EXTENSION)?.[1]?.toLowerCase();
  if (!extension) return { path: segment };
  const path = segment.slice(0, -extension.length - 1);
  return {
    // A bare number is no tile, so in `1m6.png` the dot also belongs to a die.
    path: /\d$/.test(path) ? `${path}.` : path,
    format: extension === "jpeg" ? "jpg" : (extension as "svg" | "png" | "jpg"),
  };
}

export function decodeImageTilePath(segment: string): string | null {
  try {
    const tile = decodeURIComponent(segment).replaceAll("~", "\n");
    return isValidImageTile(tile) ? tile : null;
  } catch {
    return null;
  }
}

/** A URL-safe line separator for the image endpoint's single path segment. */
export function encodeImageTilePath(tile: string): string {
  return encodeURIComponent(tile.replace(/\r\n?|\n/g, "~"));
}

/** One cache URL per distinct image, however the request ordered its options. */
export function imageCacheUrl(
  origin: string,
  image: {
    input: string;
    theme: string;
    tileColor: string;
    size: string;
    format: string;
    backgroundColor?: string;
    width?: number;
  }
): string {
  const params = new URLSearchParams({
    theme: image.theme,
    color: image.tileColor,
    size: image.size,
    format: image.format,
  });
  if (image.backgroundColor) params.set("bg", image.backgroundColor);
  if (image.width) params.set("w", String(image.width));
  return `${origin}/img/${encodeImageTilePath(image.input)}?${params}`;
}
