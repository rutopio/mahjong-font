import { normalizeJpgBackground } from "@/lib/jpg-background";
import type { ExportFormat, ExportLayout } from "@/lib/tiles-export";

const EXPORT_FORMAT_KEY = "mahjong-export-format";
const EXPORT_LAYOUT_KEY = "mahjong-export-layout";
const JPG_BACKGROUND_KEY = "mahjong-jpg-background";

const FORMATS: ExportFormat[] = ["png", "jpg", "svg"];
const LAYOUTS: ExportLayout[] = ["default", "story", "square", "wide"];

export function readExportFormat(): ExportFormat {
  try {
    const value = window.localStorage.getItem(EXPORT_FORMAT_KEY);
    if (value && FORMATS.includes(value as ExportFormat)) {
      return value as ExportFormat;
    }
  } catch {
    // Persistence is optional when storage is unavailable.
  }
  return "png";
}

export function writeExportFormat(format: ExportFormat) {
  try {
    window.localStorage.setItem(EXPORT_FORMAT_KEY, format);
  } catch {
    // The dialog still works when browser storage is unavailable.
  }
}

export function readExportLayout(): ExportLayout {
  try {
    const value = window.localStorage.getItem(EXPORT_LAYOUT_KEY);
    if (value && LAYOUTS.includes(value as ExportLayout)) {
      return value as ExportLayout;
    }
  } catch {
    // Persistence is optional when storage is unavailable.
  }
  return "default";
}

export function writeExportLayout(layout: ExportLayout) {
  try {
    window.localStorage.setItem(EXPORT_LAYOUT_KEY, layout);
  } catch {
    // The dialog still works when browser storage is unavailable.
  }
}

export function readJpgBackground(): string {
  try {
    return normalizeJpgBackground(
      window.localStorage.getItem(JPG_BACKGROUND_KEY)
    );
  } catch {
    return normalizeJpgBackground(null);
  }
}

export function writeJpgBackground(color: string) {
  try {
    window.localStorage.setItem(JPG_BACKGROUND_KEY, color);
  } catch {
    // The dialog still works when browser storage is unavailable.
  }
}
