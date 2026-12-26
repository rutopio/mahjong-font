import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { yakuExamples } from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import type { Players } from "@/lib/score-hand";
import { decodeFromQuery, encodeToQuery } from "@/lib/url-state";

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

export const getInitialState = () => {
  if (typeof window === "undefined") return decodeFromQuery("");
  const initial = decodeFromQuery(window.location.search);
  if (new URLSearchParams(window.location.search).has("theme")) return initial;
  return readRedIndicatorPreference()
    ? { ...initial, theme: "colorful-dots" }
    : initial;
};

// A shared URL's explicit theme takes priority over the saved preference.
export function useMahjongState() {
  const navigate = useNavigate();
  const [state, setState] = useState(getInitialState);
  const { input, theme, tileColor } = state;
  const [redIndicatorEnabled, setRedIndicatorEnabled] = useState(
    () =>
      theme === "colorful-dots" ||
      (theme === "monochrome" && readRedIndicatorPreference())
  );
  const [players, setPlayersState] = useState<Players>(4);
  const selectedOption = findMatchingOption(input, players);

  const syncUrl = (next: typeof state) => {
    const encoded = encodeToQuery(next);
    const current = window.location.search.slice(1);
    if (current !== encoded) {
      const url = `${window.location.pathname}?${encoded}${window.location.hash}`;
      void navigate({ href: url, replace: true, resetScroll: false });
    }
  };

  const update = (next: typeof state) => {
    setState(next);
    syncUrl(next);
  };

  useMountEffect(() => {
    syncUrl(state);
  });

  const setInput = (value: string) => update({ ...state, input: value });
  const setTheme = (value: string) =>
    update({
      ...state,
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
    update({ ...state, theme: enabled ? "colorful-dots" : "colorful" });
  };
  const setTileColor = (value: string) =>
    update({ ...state, tileColor: value });

  const showExample = (key: string, count: Players) => {
    const example = yakuExamples[count].values[key];
    if (example !== undefined) setInput(expandMahjongNotation(example));
  };
  const handleOptionChange = (value: string) => showExample(value, players);
  /** An example becomes its counterpart; a hand of the user's own stays. */
  const setPlayers = (next: Players) => {
    setPlayersState(next);
    if (!selectedOption) return;
    const { values } = yakuExamples[next];
    showExample(
      selectedOption in values ? selectedOption : "yaku.one_han.tanyao",
      next
    );
  };

  return {
    input,
    setInput,
    selectedOption,
    players,
    setPlayers,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  };
}
