/** Background colors stored as hex for canvas and SVG export. */
export const DEFAULT_JPG_BACKGROUND = "#ffffff";

export const JPG_BACKGROUND_PRESETS = [
  "#f1f5f9", // slate-100
  "#ffe2e2", // red-100
  "#ffedd4", // orange-100
  "#fef9c2", // yellow-100
  "#dcfce7", // green-100
  "#cbfbf1", // teal-100
  "#dff2fe", // sky-100
  "#dbeafe", // blue-100
  "#ede9fe", // violet-100
  "#fce7f3", // pink-100
  DEFAULT_JPG_BACKGROUND,
] as const;

export function normalizeJpgBackground(
  value: string | null | undefined
): string {
  if (!value) return DEFAULT_JPG_BACKGROUND;
  const hex = value.startsWith("#") ? value : `#${value}`;
  return /^#[\da-fA-F]{6}$/.test(hex)
    ? hex.toLowerCase()
    : DEFAULT_JPG_BACKGROUND;
}
