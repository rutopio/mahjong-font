// The scoring rules a visitor plays by, remembered in this browser.

import { DEFAULT_CONDITIONS, type Rules } from "./score";

const STORAGE_KEY = "mahjong-score-rules";

/** Only the rules the visitor changed. The scoring mode is left out. */
export type SavedRules = Partial<Omit<Rules, "noLimit" | "koizumi">>;

const RULE_KEYS = Object.keys(DEFAULT_CONDITIONS.rules).filter(
  (key) => key !== "noLimit" && key !== "koizumi"
) as (keyof SavedRules)[];

export function readSavedRules(): SavedRules {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return Object.fromEntries(
      RULE_KEYS.filter((key) => typeof stored?.[key] === "boolean").map(
        (key) => [key, stored[key]]
      )
    );
  } catch {
    return {};
  }
}

export function writeSavedRules(rules: SavedRules) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // The rules still apply to this visit when storage is unavailable.
  }
}

/** Runs `onChange` when another tab changes the rules. */
export function watchSavedRules(onChange: (rules: SavedRules) => void) {
  const listener = (event: StorageEvent) => {
    // Clearing the whole storage has no key.
    if (event.key === STORAGE_KEY || event.key === null)
      onChange(readSavedRules());
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

/** Does to `rules` what led from `before` to `after`. */
export function rebaseRules(
  rules: SavedRules,
  before: SavedRules,
  after: SavedRules
): SavedRules {
  const next = { ...rules };
  for (const key of RULE_KEYS) {
    if (before[key] === after[key]) continue;
    if (after[key] === undefined) delete next[key];
    else next[key] = after[key];
  }
  return next;
}

/** Adds what the visitor just changed, leaving out rules a shared link brought. */
export function withChangedRules(
  saved: SavedRules,
  before: Rules,
  after: Rules
): SavedRules {
  const changed = RULE_KEYS.filter((key) => before[key] !== after[key]);
  if (changed.length === 0) return saved;
  return {
    ...saved,
    ...Object.fromEntries(changed.map((key) => [key, after[key]])),
  };
}
