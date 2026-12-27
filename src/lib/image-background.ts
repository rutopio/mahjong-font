/** Backgrounds are stored as hex for canvas and SVG export. */
export const DEFAULT_BACKGROUND = "#ffffff";

/** The other choice of the save dialog, next to any hex color. */
export const TRANSPARENT = "transparent";

export const BACKGROUND_PRESETS = [
  "#f1f5f9", // slate-100
  "#ffe2e2", // red-100
  "#ffedd4", // orange-100
  "#fef9c2", // yellow-100
  "#dcfce7", // green-100
  "#dff2fe", // sky-100
  "#dbeafe", // blue-100
  "#ede9fe", // violet-100
  "#fce7f3", // pink-100
  DEFAULT_BACKGROUND,
] as const;

/** The color as `#rrggbb`, or undefined when it is not one. */
export function parseBackground(
  value: string | null | undefined
): string | undefined {
  const hex = value?.replace(/^#?/, "#").toLowerCase();
  return hex && /^#[\da-f]{6}$/.test(hex) ? hex : undefined;
}
