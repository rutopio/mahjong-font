/** The content panel scrolls instead of the window. */
export const MAIN_SCROLL_ID = "main-scroll";
export const MAIN_SCROLL_SELECTOR = `#${MAIN_SCROLL_ID} > [data-slot="scroll-area-viewport"]`;

export function getMainScroll() {
  return document.querySelector<HTMLElement>(MAIN_SCROLL_SELECTOR);
}
