// Input made on the prerendered page before React takes over. The recorder is
// scripts/early-input-recorder.js, which the prerender step inlines.

interface EarlyInput {
  /** Clicked controls: landmark tag and position among its controls. */
  clicks: { region: string; index: number }[];
  /** Selector whose matches `index` counts. */
  controls: string;
  /** A press or text composition is in progress. */
  busy: boolean;
  /** The text field, readable even after React removed it from the page. */
  field: HTMLTextAreaElement | null;
  edited: boolean;
  focused: boolean;
  stop: () => void;
}

declare global {
  interface Window {
    __earlyInput?: EarlyInput;
  }
}

const MAX_WAIT_MS = 1500;

/** Replacing the page mid-press or mid-composition would drop that input. */
export async function whenInputSettles(): Promise<void> {
  const early = window.__earlyInput;
  if (!early) return;
  const deadline = performance.now() + MAX_WAIT_MS;
  while (early.busy && performance.now() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 16));
  }
}

/** Let React apply an event before anything depends on its result. */
const settle = () => new Promise((resolve) => window.setTimeout(resolve));

async function restoreField({ field, edited, focused }: EarlyInput) {
  const next = document.querySelector<HTMLTextAreaElement>("#root textarea");
  if (!field || !next) return;
  if (edited) {
    // The prototype setter bypasses React's value tracking, as typing does.
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value"
    )?.set?.call(next, field.value);
    next.setSelectionRange(field.selectionStart, field.selectionEnd);
    next.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  }
  if (focused) {
    next.focus({ preventScroll: true });
    next.setSelectionRange(field.selectionStart, field.selectionEnd);
  }
}

/** Apply recorded input to the live page, then reveal it. */
export async function replayEarlyInput(): Promise<void> {
  const early = window.__earlyInput;
  if (early) {
    window.__earlyInput = undefined;
    early.stop();
    await restoreField(early);
    for (const { region, index } of early.clicks) {
      document
        .querySelector(`#root ${region}`)
        ?.querySelectorAll<HTMLElement>(early.controls)
        [index]?.click();
      await settle();
    }
  }
  document.documentElement.removeAttribute("data-restoring");
}
