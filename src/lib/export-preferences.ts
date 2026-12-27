import {
  DEFAULT_BACKGROUND,
  parseBackground,
  TRANSPARENT,
} from "@/lib/image-background";
import type { ExportFormat, ExportLayout } from "@/lib/tiles-export";

const EXPORT_FORMAT_KEY = "mahjong-export-format";
const EXPORT_LAYOUT_KEY = "mahjong-export-layout";
const BACKGROUND_KEY = "mahjong-export-background";

const SCORE_KEY = "mahjong-export-score";

const FORMATS: ExportFormat[] = ["png", "svg"];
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

export function readExportsScore(): boolean {
  try {
    return window.localStorage.getItem(SCORE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function writeExportsScore(isIncluded: boolean) {
  try {
    window.localStorage.setItem(SCORE_KEY, String(isIncluded));
  } catch {
    // The dialog still works when browser storage is unavailable.
  }
}

/** A hex color, or `transparent`. */
export function readExportBackground(): string {
  try {
    const value = window.localStorage.getItem(BACKGROUND_KEY);
    if (value === TRANSPARENT) return value;
    return parseBackground(value) ?? DEFAULT_BACKGROUND;
  } catch {
    return DEFAULT_BACKGROUND;
  }
}

export function writeExportBackground(background: string) {
  try {
    window.localStorage.setItem(BACKGROUND_KEY, background);
  } catch {
    // The dialog still works when browser storage is unavailable.
  }
}
