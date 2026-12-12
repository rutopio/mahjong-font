import assert from "node:assert/strict";
import { test } from "node:test";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { Window } from "happy-dom";
import * as React from "react";
import { loadSource } from "./helpers/load-source.mjs";

function Probe({ useValue, publish }) {
  publish(useValue());
  return null;
}

test("a first visit without a query string syncs the default state into the URL", async () => {
  const window = new Window({ url: "https://mahjong.chingru.com/#top" });
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const notation = await loadSource(
    new URL("../src/lib/mahjong-notation.ts", import.meta.url)
  );
  const urlState = await loadSource(
    new URL("../src/lib/url-state.ts", import.meta.url),
    { imports: { "./constants": constants } }
  );
  const { useMahjongState } = await loadSource(
    new URL("../src/hooks/use-mahjong-state.ts", import.meta.url),
    {
      globals: { window },
      imports: {
        react: React,
        "@rutopio/ui/use-mount-effect": { useMountEffect },
        "@tanstack/react-router": {
          useNavigate:
            () =>
            ({ href }) =>
              window.history.replaceState(null, "", href),
        },
        "@/lib/constants": constants,
        "@/lib/mahjong-notation": notation,
        "@/lib/url-state": urlState,
      },
    }
  );
  const root = createRoot(document.createElement("div"));
  try {
    await React.act(() =>
      root.render(
        React.createElement(Probe, {
          useValue: useMahjongState,
          publish: () => {},
        })
      )
    );
    const params = new URLSearchParams(window.location.search);
    assert.equal(params.get("tile"), urlState.decodeFromQuery("").input);
    assert.ok(params.get("theme"));
    assert.equal(window.location.hash, "#top");
  } finally {
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});

test("clearing the generator updates its URL and an explicit empty value round-trips", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m&theme=color&color=123456#preview",
  });
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const notation = await loadSource(
    new URL("../src/lib/mahjong-notation.ts", import.meta.url)
  );
  const urlState = await loadSource(
    new URL("../src/lib/url-state.ts", import.meta.url),
    { imports: { "./constants": constants } }
  );
  const { useMahjongState } = await loadSource(
    new URL("../src/hooks/use-mahjong-state.ts", import.meta.url),
    {
      globals: { window },
      imports: {
        react: React,
        "@rutopio/ui/use-mount-effect": { useMountEffect },
        "@tanstack/react-router": {
          useNavigate:
            () =>
            ({ href }) =>
              window.history.replaceState(null, "", href),
        },
        "@/lib/constants": constants,
        "@/lib/mahjong-notation": notation,
        "@/lib/url-state": urlState,
      },
    }
  );
  const root = createRoot(document.createElement("div"));
  let state;
  try {
    await React.act(() =>
      root.render(
        React.createElement(Probe, {
          useValue: useMahjongState,
          publish: (next) => {
            state = next;
          },
        })
      )
    );
    assert.equal(state.input, "1m");
    await React.act(() => state.setInput(""));
    assert.equal(new URLSearchParams(window.location.search).get("tile"), "");
    assert.equal(window.location.hash, "#preview");
    assert.equal(urlState.decodeFromQuery(window.location.search).input, "");
    assert.equal(
      urlState.decodeFromQuery(window.location.search).tileColor,
      "#123456"
    );
    assert.notEqual(urlState.decodeFromQuery("").input, "");
    await React.act(() => state.setInput("2m3m"));
    assert.equal(
      urlState.decodeFromQuery(window.location.search).input,
      "2m3m"
    );
  } finally {
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});

test("red indicator preference persists while explicit URL themes take priority", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m",
  });
  window.localStorage.setItem("mahjong-show-red-indicator", "true");
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  const constants = await loadSource(
    new URL("../src/lib/constants.ts", import.meta.url)
  );
  const notation = await loadSource(
    new URL("../src/lib/mahjong-notation.ts", import.meta.url)
  );
  const urlState = await loadSource(
    new URL("../src/lib/url-state.ts", import.meta.url),
    { imports: { "./constants": constants } }
  );
  const { useMahjongState } = await loadSource(
    new URL("../src/hooks/use-mahjong-state.ts", import.meta.url),
    {
      globals: { window },
      imports: {
        react: React,
        "@rutopio/ui/use-mount-effect": { useMountEffect },
        "@tanstack/react-router": {
          useNavigate:
            () =>
            ({ href }) =>
              window.history.replaceState(null, "", href),
        },
        "@/lib/constants": constants,
        "@/lib/mahjong-notation": notation,
        "@/lib/url-state": urlState,
      },
    }
  );
  let state;
  const publish = (next) => {
    state = next;
  };
  const root = createRoot(document.createElement("div"));
  try {
    await React.act(() =>
      root.render(
        React.createElement(Probe, { useValue: useMahjongState, publish })
      )
    );
    assert.equal(state.theme, "colorful-dots");
    await React.act(() => state.setTheme("monochrome"));
    await React.act(() => state.setTheme("colorful"));
    assert.equal(state.theme, "colorful-dots");
    await React.act(() => state.setRedIndicator(false));
    assert.equal(state.theme, "colorful");
    assert.equal(
      window.localStorage.getItem("mahjong-show-red-indicator"),
      "false"
    );
    await React.act(() => root.unmount());

    window.localStorage.setItem("mahjong-show-red-indicator", "true");
    window.history.replaceState(null, "", "/?tile=2m&theme=color");
    const sharedRoot = createRoot(document.createElement("div"));
    try {
      await React.act(() =>
        sharedRoot.render(
          React.createElement(Probe, { useValue: useMahjongState, publish })
        )
      );
      assert.equal(state.theme, "colorful");
      assert.equal(
        window.localStorage.getItem("mahjong-show-red-indicator"),
        "true"
      );
    } finally {
      await React.act(() => sharedRoot.unmount());
    }
    assert.equal(
      urlState.decodeFromQuery("?theme=color-dots").theme,
      "colorful-dots"
    );
  } finally {
    await window.happyDOM.abort();
  }
});
