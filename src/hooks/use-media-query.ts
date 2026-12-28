import { useSyncExternalStore } from "react";

/** Undefined while prerendering, when the screen is not known yet. */
function useMediaQuery(media: string): boolean | undefined {
  return useSyncExternalStore<boolean | undefined>(
    (onChange) => {
      const query = window.matchMedia(media);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(media).matches,
    () => undefined
  );
}

/** The same as the `phone` variant in globals.css. */
export const useIsPhone = () =>
  useMediaQuery("(width < 48rem), (height < 27rem)");

/** The same as `lg:not-short`: the generator has two columns. */
export const useIsWide = () =>
  useMediaQuery("(width >= 64rem) and (height >= 27rem)");
