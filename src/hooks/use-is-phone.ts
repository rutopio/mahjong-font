import { useSyncExternalStore } from "react";

/** The same as the `phone` variant in globals.css. */
const PHONE_QUERY = "(width < 48rem), (height < 27rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Undefined while prerendering, when the screen is not known yet. */
export function useIsPhone(): boolean | undefined {
  return useSyncExternalStore<boolean | undefined>(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => undefined
  );
}
