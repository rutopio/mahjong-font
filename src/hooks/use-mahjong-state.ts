import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { optionValues } from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import { decodeFromQuery, encodeToQuery } from "@/lib/url-state";

const findMatchingOption = (inputValue: string): string => {
  for (const [key, value] of Object.entries(optionValues)) {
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
  const selectedOption = findMatchingOption(input);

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

  const handleOptionChange = (value: string) => {
    const option = optionValues[value as keyof typeof optionValues];
    if (option === undefined) return;
    const transformedValue = expandMahjongNotation(option);
    setInput(transformedValue);
  };

  return {
    input,
    setInput,
    selectedOption,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  };
}
