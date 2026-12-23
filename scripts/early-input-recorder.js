// Inlined before the prerendered page; src/lib/early-input.ts consumes it.
(() => {
  // The prerendered generator shows the default tiles. When the URL or a saved
  // preference asks for something else, keep it hidden instead of flashing it.
  if (__IS_HOME__) {
    const params = new URLSearchParams(location.search);
    const defaults = new URLSearchParams("__DEFAULT_QUERY__");
    let custom = [...defaults].some(
      ([key, value]) => params.has(key) && params.get(key) !== value
    );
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

  const controls =
    "button,label,input,[role=button],[role=radio],[role=checkbox]";
  const controller = new AbortController();
  const early = {
    clicks: [],
    controls,
    busy: false,
    field: null,
    edited: false,
    focused: false,
    stop: () => controller.abort(),
  };
  window.__earlyInput = early;

  let lastClick = 0;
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
  on("click", (event) => {
    // A label forwards its click to its input; record the pair once.
    const forwarded = event.timeStamp - lastClick < 5;
    lastClick = event.timeStamp;
    const control = event.target.closest?.(controls);
    const region = control?.closest("header,main,footer");
    if (forwarded || !region) return;
    early.clicks.push({
      region: region.tagName,
      index: [...region.querySelectorAll(controls)].indexOf(control),
    });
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
