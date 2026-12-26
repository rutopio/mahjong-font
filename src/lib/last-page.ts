// The generator as it was last left, for coming back without a query string.

import type { InputPanel } from "@/components/mahjong/input-section";

// Also read by scripts/early-input-recorder.js.
const STORAGE_KEY = "mahjong-last-page";
const PANELS: readonly string[] = [
  "keyboard",
  "notation",
  "score",
] satisfies InputPanel[];

export interface LastPage {
  query: string;
  panel: InputPanel;
}

/** This visit's page, which may be a shared link that was only looked at. */
let current: LastPage | undefined;

export function readLastPage(): LastPage | undefined {
  if (current) return current;
  try {
    const { query, panel } = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "{}"
    );
    if (typeof query === "string" && PANELS.includes(panel)) {
      return { query, panel };
    }
  } catch {
    // Without a readable page the generator starts with its defaults.
  }
}

/** `keep` also remembers it for the next visit. */
export function rememberPage(page: LastPage, keep: boolean) {
  current = page;
  if (!keep) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(page));
  } catch {
    // Switching pages still works when storage is unavailable.
  }
}
