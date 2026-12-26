/** The content panel scrolls instead of the window. */
export const MAIN_SCROLL_ID = "main-scroll";

export function getMainScroll() {
  return document.getElementById(MAIN_SCROLL_ID);
}
