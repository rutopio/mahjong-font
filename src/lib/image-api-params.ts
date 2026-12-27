import { DEFAULT_BACKGROUND, parseBackground } from "./image-background";
import type { ExportLayout, ImageApiFormat } from "./render-export-svg";

const API_SIZES = new Set<ExportLayout>(["default", "story", "square", "wide"]);

export function parseImageApiSize(value: string | null): ExportLayout {
  if (
    value === "default" ||
    value === "story" ||
    value === "square" ||
    value === "wide"
  ) {
    return value;
  }
  return "default";
}

export function parseImageApiFormat(value: string | null): ImageApiFormat {
  if (value === "png" || value === "jpg") return value;
  return "svg";
}

const MIN_WIDTH = 16;
const MAX_WIDTH = 4096;

/** The requested width in pixels, or undefined for the natural size. */
export function parseImageApiWidth(value: string | null): number | undefined {
  if (!value || !/^\d{1,6}$/.test(value)) return undefined;
  const width = Number(value);
  return width ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)) : undefined;
}

export function readImageApiOptions(searchParams: URLSearchParams): {
  size: ExportLayout;
  format: ImageApiFormat;
  /** Left out unless asked for: only a JPG needs one. */
  backgroundColor?: string;
  width?: number;
} {
  return {
    size: parseImageApiSize(searchParams.get("size")),
    format: parseImageApiFormat(searchParams.get("format")),
    backgroundColor: parseBackground(searchParams.get("bg")),
    width: parseImageApiWidth(searchParams.get("w")),
  };
}

export function appendImageApiOptions(
  params: URLSearchParams,
  options: {
    layout: ExportLayout;
    format: "png" | "jpg" | "svg";
    backgroundColor?: string;
  }
) {
  if (API_SIZES.has(options.layout)) {
    params.set("size", options.layout);
  }
  if (options.format === "png" || options.format === "jpg") {
    params.set("format", options.format);
  }
  const background = parseBackground(options.backgroundColor);
  // White is what a JPG has anyway; the other formats are transparent.
  const isImplied =
    options.format === "jpg" && background === DEFAULT_BACKGROUND;
  if (background && !isImplied) params.set("bg", background.slice(1));
  else params.delete("bg");
}
