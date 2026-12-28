const STORAGE_KEY = "mahjong-show-score";

/** Whether the points are in view, as last chosen on this device. */
export function readShowScore(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function writeShowScore(isShown: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(isShown));
  } catch {
    // The switch still works when browser storage is unavailable.
  }
}
