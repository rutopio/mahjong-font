import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useNavigate } from "@tanstack/react-router";
import { useEffectEvent, useRef, useState } from "react";

import type { InputPanel } from "@/components/mahjong/input-section";
import { yakuExamples } from "@/lib/constants";
import { readLastPage, rememberPage } from "@/lib/last-page";
import { stripLocale } from "@/lib/locale";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import {
  readSavedRules,
  rebaseRules,
  type SavedRules,
  watchSavedRules,
  withChangedRules,
  writeSavedRules,
} from "@/lib/saved-rules";
import type { Players } from "@/lib/score-hand";
import {
  INITIAL_SCORE_SETTINGS,
  keepRow,
  type ScoreSettings,
} from "@/lib/score-input";
import { decodeScore, encodeScore } from "@/lib/score-url";
import {
  decodeFromQuery,
  encodePageQuery,
  hasPageState,
  readPageColor,
  readScoreParam,
} from "@/lib/url-state";

const findMatchingOption = (inputValue: string, players: Players): string => {
  for (const [key, value] of Object.entries(yakuExamples[players].values)) {
    if (value === inputValue || expandMahjongNotation(value) === inputValue) {
      return key;
    }
  }
  return "";
};

const RED_INDICATOR_STORAGE_KEY = "mahjong-show-red-indicator";

function readRedIndicatorPreference() {
  try {
    return window.localStorage.getItem(RED_INDICATOR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const AUTO_SORT_STORAGE_KEY = "mahjong-auto-sort";

function readAutoSort() {
  try {
    return window.localStorage.getItem(AUTO_SORT_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

/** What undo brings back; colors and tabs are quick to change by hand. */
interface Snapshot {
  input: string;
  /** Tiles as a picture, without points; only two columns offer it. */
  isFree: boolean;
  players: Players;
  settings: ScoreSettings;
  savedRules: SavedRules;
  /** Whether the points tab puts the loose tiles in order. */
  autoSort: boolean;
}

/** The same text for snapshots that no one could tell apart. */
function describeSnapshot({ settings, ...rest }: Snapshot) {
  const picks =
    settings.input === rest.input ? [settings.row, settings.winningTile] : [];
  return JSON.stringify(
    [rest, settings.conditions, picks.some(Boolean) ? picks : []],
    // Objects by sorted keys, whatever order they were put together in.
    (_, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))
        : value
  );
}

interface GeneratorState extends Snapshot {
  theme: string;
  tileColor: string;
  panel: InputPanel;
}

const MAX_UNDO = 100;
/** Typing without a longer pause is undone in one go. */
const TYPING_PAUSE_MS = 1000;

function readTiles(search: string) {
  const initial = {
    ...decodeFromQuery(search),
    tileColor: readPageColor(search),
  };
  if (new URLSearchParams(search).has("theme")) return initial;
  return readRedIndicatorPreference()
    ? { ...initial, theme: "colorful-dots" }
    : initial;
}

export function getInitialState(): GeneratorState {
  const isBrowser = typeof window !== "undefined";
  const search = isBrowser ? window.location.search : "";
  const last = isBrowser ? readLastPage() : undefined;
  // A link shows what it says; only a bare address continues where it was left.
  if (last && !hasPageState(search)) return readState(last.query, last.panel);
  // The tab of a reloaded page; links only ever say to open the points.
  return readState(
    search,
    last && last.query === search.slice(1) ? last.panel : undefined
  );
}

function readState(search: string, panel?: InputPanel): GeneratorState {
  const isBrowser = typeof window !== "undefined";
  const tiles = isBrowser ? readTiles(search) : decodeFromQuery("");
  const savedRules = isBrowser ? readSavedRules() : {};
  const { isScoring, isFree, players, settings } = decodeScore(
    readScoreParam(search) ?? "",
    tiles.input,
    { ...INITIAL_SCORE_SETTINGS.conditions.rules, ...savedRules }
  );
  return {
    ...tiles,
    isFree,
    players,
    settings,
    savedRules,
    autoSort: !isBrowser || readAutoSort(),
    panel: panel ?? (isScoring ? "score" : "keyboard"),
  };
}

export const scoreParamOf = ({
  panel,
  isFree,
  players,
  settings,
  savedRules,
  input,
}: GeneratorState) =>
  encodeScore(
    { isScoring: panel === "score", isFree, players, settings },
    input,
    { ...INITIAL_SCORE_SETTINGS.conditions.rules, ...savedRules }
  );

// `showsPoints` says that the points are in view whichever tab is open.
// A shared URL's explicit theme and rules take priority over saved preferences.
export function useMahjongState(showsPoints = false) {
  const navigate = useNavigate();
  const [state, setState] = useState(getInitialState);
  const { input, theme, tileColor, players, settings, panel, autoSort } = state;
  const { isFree } = state;
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const lastTyped = useRef(0);
  const [redIndicatorEnabled, setRedIndicatorEnabled] = useState(
    () =>
      theme === "colorful-dots" ||
      (theme === "monochrome" && readRedIndicatorPreference())
  );
  const selectedOption = findMatchingOption(input, players);

  const current: Snapshot = {
    input,
    isFree,
    players,
    settings,
    savedRules: state.savedRules,
    autoSort,
  };

  const syncUrl = (next: GeneratorState, isEdit = true) => {
    const encoded = encodePageQuery(next, scoreParamOf(next));
    rememberPage({ query: encoded, panel: next.panel }, isEdit);
    if (window.location.search.slice(1) !== encoded) {
      const url = `${window.location.pathname}?${encoded}${window.location.hash}`;
      void navigate({ href: url, replace: true, resetScroll: false });
    }
  };

  const update = (change: Partial<GeneratorState>) => {
    const next = { ...state, ...change };
    // Pictures have no points. Two columns show either of them, and the tab
    // only waits for a narrower screen; elsewhere opening it asks for points.
    if (next.isFree && next.panel === "score") {
      if (showsPoints) next.panel = "keyboard";
      else next.isFree = false;
    }
    setState(next);
    syncUrl(next);
    if (next.savedRules !== state.savedRules) writeSavedRules(next.savedRules);
    if (next.autoSort !== autoSort) {
      try {
        window.localStorage.setItem(
          AUTO_SORT_STORAGE_KEY,
          String(next.autoSort)
        );
      } catch {
        // The switch still works when browser storage is unavailable.
      }
    }
  };

  /** An update that undo can take back. */
  const edit = (change: Partial<Snapshot>, isTyping = false) => {
    // Nothing for undo to take back.
    if (
      describeSnapshot({ ...current, ...change }) === describeSnapshot(current)
    )
      return;
    const now = Date.now();
    const continues = isTyping && now - lastTyped.current < TYPING_PAUSE_MS;
    lastTyped.current = isTyping ? now : 0;
    if (!continues) setPast([...past.slice(1 - MAX_UNDO), current]);
    setFuture([]);
    update(change);
  };

  const restore = (snapshot: Snapshot) => {
    lastTyped.current = 0;
    // Show the points when nothing else changes, or undo would seem to do nothing.
    const isScoreOnly =
      !showsPoints &&
      snapshot.input === input &&
      snapshot.isFree === isFree &&
      snapshot.players === players;
    update({ ...snapshot, panel: isScoreOnly ? "score" : panel });
  };

  const undo = () => {
    const previous = past.at(-1);
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([current, ...future]);
    restore(previous);
  };

  const redo = () => {
    const [next, ...later] = future;
    if (!next) return;
    setPast([...past, current]);
    setFuture(later);
    restore(next);
  };

  // The rules in use stay, but this tab must not write old ones back.
  const adoptSavedRules = useEffectEvent((latest: SavedRules) => {
    const adopt = (snapshot: Snapshot) => ({
      ...snapshot,
      savedRules: rebaseRules(snapshot.savedRules, state.savedRules, latest),
    });
    setPast(past.map(adopt));
    setFuture(future.map(adopt));
    const next = { ...state, savedRules: latest };
    setState(next);
    syncUrl(next, false);
  });
  useMountEffect(() => watchSavedRules((latest) => adoptSavedRules(latest)));

  useMountEffect(() => {
    // Leaving with the back button mounts the page once more under the address
    // of the next one, which is not ours to change.
    if (stripLocale(window.location.pathname) === "/") syncUrl(state, false);
  });

  const changeInput = (text: string, isTyping = false) => {
    // The URL writes line ends this way.
    const value = text.replaceAll("~", "\n");
    if (value === input) return;
    edit({ input: value, settings: keepRow(settings, input, value) }, isTyping);
  };
  const setInput = (value: string) => changeInput(value);
  const typeInput = (value: string) => {
    // Clearing or replacing much at once is a step of its own.
    const isTyping = value !== "" && Math.abs(value.length - input.length) <= 2;
    changeInput(value, isTyping);
  };
  const setTheme = (value: string) =>
    update({
      theme:
        value === "colorful" && redIndicatorEnabled ? "colorful-dots" : value,
    });
  const setRedIndicator = (enabled: boolean) => {
    setRedIndicatorEnabled(enabled);
    try {
      window.localStorage.setItem(RED_INDICATOR_STORAGE_KEY, String(enabled));
    } catch {
      // The switch still works when browser storage is unavailable.
    }
    update({ theme: enabled ? "colorful-dots" : "colorful" });
  };
  const setTileColor = (value: string) => update({ tileColor: value });
  const setPanel = (value: InputPanel) => update({ panel: value });

  const setScoreSettings = (next: ScoreSettings) =>
    edit({
      settings: next,
      savedRules: withChangedRules(
        state.savedRules,
        settings.conditions.rules,
        next.conditions.rules
      ),
    });
  const setAutoSort = (value: boolean) => edit({ autoSort: value });
  /** Loose tiles put in order by hand would be sorted back at once. */
  const setTileOrder = (next: ScoreSettings, keepsSorting: boolean) =>
    edit({
      input: next.input,
      settings: next,
      ...(!keepsSorting && { autoSort: false }),
    });
  const resetScore = () =>
    edit({ settings: INITIAL_SCORE_SETTINGS, savedRules: {} });

  const handleOptionChange = (key: string) => {
    const example = yakuExamples[players].values[key];
    if (example !== undefined) setInput(expandMahjongNotation(example));
  };
  /** The tiles stay; those that do not fit are pointed out instead. */
  const setPlayers = (next: Players) => {
    if (next !== players || isFree) edit({ isFree: false, players: next });
  };
  /** Every tile is in play, and the text stays as it is. */
  const setFree = () => edit({ isFree: true, players: 4 });

  return {
    input,
    setInput,
    typeInput,
    undo,
    redo,
    canUndo: past.length > 0,
    selectedOption,
    players,
    setPlayers,
    isFree,
    setFree,
    panel,
    setPanel,
    settings,
    setScoreSettings,
    resetScore,
    autoSort,
    setAutoSort,
    setTileOrder,
    scoreParam: scoreParamOf(state),
    /** For links that open the points on phones too. */
    pointsParam: scoreParamOf({ ...state, panel: "score" }),
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  };
}
