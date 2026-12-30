// Inlined before the prerendered page; src/lib/early-input.ts consumes it.
(() => {
  // The prerendered generator shows the default tiles. When the URL or a saved
  // preference asks for something else, keep it hidden instead of flashing it.
  if (__IS_HOME__) {
    let params = new URLSearchParams(location.search);
    let isElsewhere = false;
    try {
      // Mirrors src/lib/last-page.ts.
      const last = JSON.parse(localStorage.getItem("mahjong-last-page"));
      const isBare = !["tile", "theme", "color", "score"].some((key) =>
        params.has(key)
      );
      if (last && (isBare || last.query === location.search.slice(1))) {
        params = new URLSearchParams(last.query);
        isElsewhere = last.panel !== "keyboard";
      }
    } catch {
      // Storage is unavailable, so there is no page to come back to.
    }
    const defaults = new URLSearchParams("__DEFAULT_QUERY__");
    let custom = [...defaults].some(
      ([key, value]) => params.has(key) && params.get(key) !== value
    );
    custom ||= isElsewhere || params.has("score");
    try {
      custom ||=
        !params.has("theme") &&
        localStorage.getItem("mahjong-show-red-indicator") === "true";
    } catch {
      // Storage is unavailable, so there is no saved preference.
    }
    if (custom) document.documentElement.setAttribute("data-restoring", "");

    // Start the outlines this URL needs while the app itself downloads.
    const family = params.get("theme") === "mono" ? "monochrome" : "colorful";
    const parts = ["core", `${family}-upright`];
    if (/[-=]/.test(params.get("tile") ?? "")) parts.push(`${family}-rotated`);
    for (const part of parts) {
      const link = document.createElement("link");
      link.rel = "modulepreload";
      link.crossOrigin = "";
      link.href = __TILE_CHUNKS__[part];
      document.head.append(link);
    }
  }

  // Touch pickers and desktop popovers have different DOM shapes. Match
  // stable actions, tile titles and accessible names, never sibling positions.
  const controls = "[data-early-action],button,input[type=color],[role=button]";
  const keyFor = (el) =>
    el.dataset.earlyAction ||
    el.title ||
    el.getAttribute("aria-label") ||
    el.textContent.trim();
  const failure = document.getElementById("startup-error");
  const showError = () => {
    failure.hidden = false;
  };
  // Right after a deployment a page and its files can briefly not match, so
  // the first failure within a minute loads the page again by itself.
  const RETRY_KEY = "mahjong-startup-retry";
  let isRetrying = false;
  const canRetry = () => {
    // A new page would lose what was typed or pressed on this one.
    if (early.edited || early.clicks.length > 0 || !navigator.onLine)
      return false;
    try {
      const last = Number(sessionStorage.getItem(RETRY_KEY));
      if (Date.now() - last < 60000) return false;
      sessionStorage.setItem(RETRY_KEY, String(Date.now()));
      return true;
    } catch {
      // Without storage nothing would stop it from loading again and again.
      return false;
    }
  };
  const handleFailure = () => {
    if (isRetrying) return;
    if (!canRetry()) return showError();
    isRetrying = true;
    setTimeout(() => location.reload(), 2000);
  };
  failure.querySelector("button").onclick = () => location.reload();
  // A failed download reports itself above and below. This is for a connection
  // that hangs: slow ones keep finishing files, and are not an error.
  const STALLED_MS = 30000;
  const countFiles = () => performance.getEntriesByType("resource").length;
  let files = countFiles();
  let timeout;
  const watch = () => {
    timeout = setTimeout(() => {
      const count = countFiles();
      if (count === files) return showError();
      files = count;
      watch();
    }, STALLED_MS);
  };
  watch();
  const controller = new AbortController();
  const early = {
    clicks: [],
    find(region, key) {
      const root = document.querySelector(`#root ${region}`);
      if (!root) return;
      const matches = [...root.querySelectorAll(controls)].filter(
        (el) => keyFor(el) === key
      );
      // Never guess when the action is absent or ambiguous.
      if (matches.length === 1) return matches[0];
    },
    handleFailure,
    busy: false,
    field: null,
    edited: false,
    focused: false,
    stop() {
      controller.abort();
      clearTimeout(timeout);
      failure.remove();
      document.getElementById("startup-loading")?.remove();
    },
  };
  window.__earlyInput = early;

  const on = (type, listener) =>
    addEventListener(type, listener, {
      capture: true,
      passive: true,
      signal: controller.signal,
    });
  const setBusy = (busy) => () => {
    early.busy = busy;
  };
  on("pointerdown", setBusy(true));
  on("pointerup", setBusy(false));
  on("pointercancel", setBusy(false));
  on("compositionstart", setBusy(true));
  on("compositionend", setBusy(false));
  on("error", (event) => {
    if (event.target?.matches?.('script[type="module"][src]')) handleFailure();
  });
  on("click", (event) => {
    // The native input click forwarded by a label is the same action.
    if (event.target.matches?.('input[type="radio"],input[type="checkbox"]'))
      return;
    const control = event.target.closest?.(controls);
    const region = control?.closest("header,main,footer");
    if (!region) return;
    const key = keyFor(control);
    if (key) early.clicks.push({ region: region.tagName, key });
  });
  const isField = (event) => event.target.tagName === "TEXTAREA";
  on("focusin", (event) => {
    if (!isField(event)) return;
    early.field = event.target;
    early.focused = true;
  });
  on("focusout", (event) => {
    // React removing the focused field is not the user leaving it.
    if (!isField(event)) return;
    setTimeout(() => {
      if (event.target.isConnected) early.focused = false;
    });
  });
  on("input", (event) => {
    if (!isField(event)) return;
    early.field = event.target;
    early.edited = true;
  });
})();
