import type { ExportLayout, ImageApiFormat } from "./render-export-svg";

const API_SIZES = new Set<ExportLayout>(["default", "story", "square", "wide"]);

export function parseImageApiSize(
  value: string | null
): Exclude<ExportLayout, "default"> | "default" {
  if (value === "story" || value === "square" || value === "wide") {
    return value;
  }
  return "default";
}

export function parseImageApiFormat(value: string | null): ImageApiFormat {
  if (value === "png" || value === "jpg") return value;
  return "svg";
}

export function readImageApiOptions(searchParams: URLSearchParams): {
  size: ExportLayout;
  format: ImageApiFormat;
} {
  return {
    size: parseImageApiSize(searchParams.get("size")),
    format: parseImageApiFormat(searchParams.get("format")),
  };
}

export function appendImageApiOptions(
  params: URLSearchParams,
  options: { layout: ExportLayout; format: "png" | "jpg" | "svg" }
) {
  if (options.layout !== "default" && API_SIZES.has(options.layout)) {
    params.set("size", options.layout);
  }
  if (options.format === "png" || options.format === "jpg") {
    params.set("format", options.format);
  }
}
