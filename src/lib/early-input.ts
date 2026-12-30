import {
  offsetWithBreakPoints,
  removeBreakPoints,
} from "@/lib/breakable-notation";

// Input made on the prerendered page before React takes over. The recorder is
// scripts/early-input-recorder.js, which the prerender step inlines.

interface EarlyInput {
  clicks: { region: string; key: string }[];
  find: (region: string, key: string) => HTMLElement | undefined;
  /** Loads the page again once, then offers to. */
  handleFailure: () => void;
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
    const text = removeBreakPoints(field.value);
    const [start, end] = [field.selectionStart, field.selectionEnd].map(
      (offset) =>
        offsetWithBreakPoints(
          text,
          removeBreakPoints(field.value.slice(0, offset)).length
        )
    ) as [number, number];
    next.setSelectionRange(start, end);
  }
}

/** Apply recorded input to the live page, then reveal it. */
export async function replayEarlyInput(): Promise<void> {
  const early = window.__earlyInput;
  if (early) {
    window.__earlyInput = undefined;
    early.stop();
    await restoreField(early);
    for (const { region, key } of early.clicks) {
      early.find(region, key)?.click();
      await settle();
    }
  }
  document.documentElement.removeAttribute("data-restoring");
}
