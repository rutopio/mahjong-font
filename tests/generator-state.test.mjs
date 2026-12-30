import assert from "node:assert/strict";
import { test } from "node:test";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { Window } from "happy-dom";
import * as React from "react";
import { loadSource } from "./helpers/load-source.mjs";

const libSource = (path, imports, globals) =>
  loadSource(new URL(`../src/lib/${path}`, import.meta.url), {
    imports,
    globals,
  });

async function scoreModules(window) {
  const notation = await libSource("mahjong-notation.ts");
  const hand = await libSource("score-hand.ts", {
    "./mahjong-notation": notation,
  });
  const score = await libSource("score.ts", { "./score-hand": hand });
  const input = await libSource("score-input.ts", {
    "./mahjong-notation": notation,
    "./score": score,
    "./score-hand": hand,
    "./tile-rows": await libSource("tile-rows.ts", {
      "@/lib/mahjong-notation": notation,
    }),
  });
  return {
    "@/lib/saved-rules": await libSource(
      "saved-rules.ts",
      { "./score": score },
      { window }
    ),
    "@/lib/score-input": input,
    "@/lib/last-page": await libSource("last-page.ts", {}, { window }),
    "@/lib/locale": await libSource("locale.ts"),
    "@/lib/score-url": await libSource("score-url.ts", {
      "./score": score,
      "./score-hand": hand,
      "./score-input": input,
    }),
  };
}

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
        ...(await scoreModules(window)),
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

    // The back button changes the address before the generator is gone.
    window.history.replaceState(null, "", "/zh_tw/mudazumo");
    await React.act(() =>
      root.render(
        React.createElement(Probe, {
          key: "leaving",
          useValue: useMahjongState,
          publish: () => {},
        })
      )
    );
    assert.equal(window.location.search, "");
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
        ...(await scoreModules(window)),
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
        ...(await scoreModules(window)),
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

async function mountGenerator(window) {
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  const constants = await libSource("constants.ts");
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
        "@/lib/mahjong-notation": await libSource("mahjong-notation.ts"),
        "@/lib/url-state": await libSource("url-state.ts", {
          "./constants": constants,
        }),
        ...(await scoreModules(window)),
      },
    }
  );
  const root = createRoot(document.createElement("div"));
  const latest = {};
  await React.act(() =>
    root.render(
      React.createElement(Probe, {
        useValue: useMahjongState,
        publish: (state) => {
          latest.state = state;
        },
      })
    )
  );
  return { root, latest, act: (run) => React.act(() => run(latest.state)) };
}

const withConditions = (settings, change) => ({
  ...settings,
  conditions: { ...settings.conditions, ...change },
});

test("a bare address continues where the generator was left", async () => {
  const origin = "https://mahjong.chingru.com/";
  const window = new Window({ url: `${origin}?tile=1m9m&theme=mono` });
  const saved = () => window.localStorage.getItem("mahjong-last-page");
  /** Loads the app anew, as another visit to the address would. */
  const visit = async (url, run) => {
    window.happyDOM.setURL(url);
    const { root, latest, act } = await mountGenerator(window);
    await run?.(act);
    const { input, panel, players, theme } = latest.state;
    await React.act(() => root.unmount());
    return { input, panel, players, theme, href: window.location.href };
  };
  try {
    // A link that is only looked at is not remembered.
    await visit(window.location.href);
    assert.equal(saved(), null);

    const left = await visit(window.location.href, async (act) => {
      await act((s) => s.setInput("5z5z"));
      await act((s) => s.setPlayers(3));
      await act((s) => s.setPanel("notation"));
    });
    assert.equal(left.panel, "notation");
    assert.deepEqual(await visit(origin), left);
    assert.deepEqual(await visit(left.href), left);

    // Someone else's link still shows what it says.
    const link = await visit(`${origin}?tile=3p&theme=color`);
    assert.deepEqual(
      [link.input, link.panel, link.players, link.theme],
      ["3p", "keyboard", 4, "colorful"]
    );
    assert.deepEqual(await visit(origin), left);

    window.localStorage.setItem("mahjong-last-page", '{"query":1}');
    assert.equal((await visit(origin)).panel, "keyboard");
  } finally {
    await window.happyDOM.abort();
  }
});

test("a link carries the points settings, and undo takes changes back", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m9m&theme=color",
  });
  const { root, latest, act } = await mountGenerator(window);
  const param = () => new URLSearchParams(window.location.search).get("score");
  try {
    assert.equal(param(), null);
    await act((s) => s.setPanel("score"));
    await act((s) =>
      s.setScoreSettings({
        input: "1m9m",
        row: 0,
        winningTile: 8,
        conditions: {
          ...s.settings.conditions,
          tsumo: false,
          riichi: "double",
          seatWind: 1,
          honba: 2,
          riichiSticks: 1,
          doraIndicators: [0, 27],
          rules: { ...s.settings.conditions.rules, openTanyao: false },
        },
      })
    );
    const shared = latest.state.settings;
    const link = window.location.href;
    assert.equal(param(), "tab.ron.double.s1.h2.k1.d1m1z.w9m.o00010110");

    // Undo restores the settings, the remembered rules and the URL.
    await act((s) => s.undo());
    assert.equal(latest.state.settings.conditions.tsumo, true);
    assert.equal(window.localStorage.getItem("mahjong-score-rules"), "{}");
    assert.equal(param(), "tab.o01010110");
    assert.equal(latest.state.canUndo, false);

    const other = new Window({ url: link });
    const copy = await mountGenerator(other);
    assert.deepEqual(
      structuredClone(copy.latest.state.settings),
      structuredClone(shared)
    );
    assert.equal(copy.latest.state.panel, "score");
    // Rules from someone else's link are not remembered.
    assert.equal(other.localStorage.getItem("mahjong-score-rules"), null);
    await React.act(() => copy.root.unmount());
    await other.happyDOM.abort();
  } finally {
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});

test("quick typing is one undo step, clearing is its own", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=&theme=color",
  });
  const { root, latest, act } = await mountGenerator(window);
  try {
    for (const value of ["1", "1m", "1m2", "1m2m", ""])
      await act((s) => s.typeInput(value));
    await act((s) => s.undo());
    assert.equal(latest.state.input, "1m2m");
    await act((s) => s.setPlayers(3));
    await act((s) => s.undo());
    assert.equal(latest.state.players, 4);
    // Even an example stays, whether or not three players can hold it.
    await act((s) => s.handleOptionChange("yaku.one_han.tanyao"));
    const { input } = latest.state;
    await act((s) => s.setPlayers(3));
    assert.deepEqual([latest.state.players, latest.state.input], [3, input]);
    await act((s) => s.undo());
    await act((s) => s.undo());
    await act((s) => s.undo());
    assert.equal(latest.state.input, "");
  } finally {
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});

test("free editing keeps the text, is shared by link and can be undone", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m9m&theme=color&score=p3",
  });
  const { root, latest, act } = await mountGenerator(window);
  assert.equal(latest.state.isFree, false);
  await act((s) => s.setFree());
  assert.deepEqual(
    [latest.state.isFree, latest.state.players, latest.state.input],
    [true, 4, "1m9m"]
  );
  assert.match(window.location.search, /score=free\./);
  await act((s) => s.undo());
  assert.deepEqual([latest.state.isFree, latest.state.players], [false, 3]);
  await act((s) => s.redo());
  await act((s) => s.setPlayers(4));
  assert.equal(latest.state.isFree, false);
  await React.act(() => root.unmount());

  window.history.replaceState(null, "", "/?tile=1m&score=free");
  const linked = await mountGenerator(window);
  assert.equal(linked.latest.state.isFree, true);
  await React.act(() => linked.root.unmount());
  await window.happyDOM.abort();
});

test("the koizumi mode is shared by link but not remembered", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m&theme=color",
  });
  const first = await mountGenerator(window);
  await first.act((s) =>
    s.setScoreSettings(
      withConditions(s.settings, {
        rules: { ...s.settings.conditions.rules, noLimit: true, koizumi: true },
      })
    )
  );
  assert.match(window.location.search, /score=o11010111/);
  assert.equal(window.localStorage.getItem("mahjong-score-rules"), null);
  await React.act(() => first.root.unmount());

  for (const [flags, expected] of [
    ["11010111", true],
    // Without the limits lifted the flag means nothing.
    ["01010111", false],
    ["1101011", false],
  ]) {
    window.history.replaceState(null, "", `/?tile=1m&score=o${flags}`);
    const { latest, root } = await mountGenerator(window);
    const { rules } = latest.state.settings.conditions;
    assert.equal(rules.koizumi, expected, flags);
    await React.act(() => root.unmount());
  }
  await window.happyDOM.abort();
});

test("changed rules are remembered, but a mangled link is not trusted", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m&theme=color",
  });
  const first = await mountGenerator(window);
  await first.act((s) =>
    s.setScoreSettings(
      withConditions(s.settings, {
        rules: {
          ...s.settings.conditions.rules,
          roundUpMangan: true,
          noLimit: true,
        },
      })
    )
  );
  assert.equal(
    window.localStorage.getItem("mahjong-score-rules"),
    '{"roundUpMangan":true}'
  );
  await React.act(() => first.root.unmount());

  window.history.replaceState(
    null,
    "",
    "/?tile=1m&theme=color&score=p3.s9.n99.d5m9z1m.h100.wxx.zzz"
  );
  const second = await mountGenerator(window);
  const { players, settings } = second.latest.state;
  const { conditions } = settings;
  assert.equal(players, 3);
  assert.equal(conditions.rules.roundUpMangan, true);
  assert.equal(conditions.rules.noLimit, false);
  assert.equal(conditions.seatWind, 2);
  assert.equal(conditions.kita, 4);
  assert.equal(conditions.honba, 0);
  assert.deepEqual([...conditions.doraIndicators], [0]);
  assert.equal(settings.winningTile, null);

  await second.act((s) => s.resetScore());
  assert.equal(
    second.latest.state.settings.conditions.rules.roundUpMangan,
    false
  );
  assert.equal(window.localStorage.getItem("mahjong-score-rules"), "{}");
  await React.act(() => second.root.unmount());
  await window.happyDOM.abort();
});

test("undo skips changes that change nothing", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m9m&theme=color",
  });
  const { root, latest, act } = await mountGenerator(window);
  await act((s) => s.resetScore());
  await act((s) => s.setAutoSort(true));
  await act((s) => s.setScoreSettings({ ...s.settings, input: "1m9m" }));
  assert.equal(latest.state.canUndo, false);
  await act((s) =>
    s.setScoreSettings(withConditions(s.settings, { honba: 1 }))
  );
  await act((s) => s.resetScore());
  await act((s) => s.resetScore());
  await act((s) => s.undo());
  assert.equal(latest.state.settings.conditions.honba, 1);
  await React.act(() => root.unmount());
  await window.happyDOM.abort();
});

test("opening the points leaves free editing", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m9m&theme=color&score=free",
  });
  const first = await mountGenerator(window);
  await first.act((s) => s.setPanel("score"));
  assert.equal(first.latest.state.isFree, false);
  assert.doesNotMatch(window.location.search, /free/);
  await React.act(() => first.root.unmount());

  window.history.replaceState(null, "", "/?tile=1m&score=tab.free");
  const second = await mountGenerator(window);
  assert.deepEqual(
    [second.latest.state.isFree, second.latest.state.panel],
    [false, "score"]
  );
  await React.act(() => second.root.unmount());
  await window.happyDOM.abort();
});

test("a link's rules stay in the URL where they differ from the reader's", async () => {
  for (const [saved, flags] of [
    ["{}", "00010110"],
    ['{"openTanyao":false}', "01010110"],
  ]) {
    const window = new Window({
      url: `https://mahjong.chingru.com/?tile=1m&theme=color&score=o${flags}`,
    });
    window.localStorage.setItem("mahjong-score-rules", saved);
    const { root } = await mountGenerator(window);
    const params = new URLSearchParams(window.location.search);
    assert.equal(params.get("score"), `o${flags}`);
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});

test("the picked row stays picked while it is edited", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m9m~2p3p~4s&theme=color",
  });
  const { root, latest, act } = await mountGenerator(window);
  await act((s) =>
    s.setScoreSettings({ ...s.settings, input: "1m9m\n2p3p\n4s", row: 1 })
  );
  const row = () => {
    const { input, settings } = latest.state;
    return settings.input === input ? settings.row : 0;
  };
  await act((s) => s.typeInput("1m9m\n2p3p4p\n4s"));
  assert.equal(row(), 1);
  await act((s) => s.setInput("1m9m\n2p3p4p"));
  assert.equal(row(), 1);
  // Another hand altogether starts from its first row.
  await act((s) => s.setInput("5z~6z~7z~7z"));
  assert.deepEqual([row(), latest.state.input], [0, "5z\n6z\n7z\n7z"]);
  await React.act(() => root.unmount());
  await window.happyDOM.abort();
});

test("tabs keep the rules that were changed in each other", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m&theme=color",
  });
  const saved = () =>
    JSON.parse(window.localStorage.getItem("mahjong-score-rules"));
  const changeRule = (s, rule) =>
    s.setScoreSettings(
      withConditions(s.settings, {
        rules: { ...s.settings.conditions.rules, ...rule },
      })
    );
  const { root, latest, act } = await mountGenerator(window);
  await act((s) => changeRule(s, { roundUpMangan: true }));
  // Another tab.
  await React.act(() => {
    window.localStorage.setItem(
      "mahjong-score-rules",
      '{"roundUpMangan":true,"openTanyao":false}'
    );
    window.dispatchEvent(
      new window.StorageEvent("storage", { key: "mahjong-score-rules" })
    );
  });
  // The points on screen do not change, and a reload keeps them.
  assert.equal(latest.state.settings.conditions.rules.openTanyao, true);
  assert.match(window.location.search, /score=o01110110/);

  await act((s) => changeRule(s, { doubleYakuman: true }));
  assert.deepEqual(saved(), {
    roundUpMangan: true,
    openTanyao: false,
    doubleYakuman: true,
  });
  await act((s) => s.undo());
  await act((s) => s.undo());
  assert.deepEqual(saved(), { openTanyao: false });
  await act((s) => s.redo());
  assert.deepEqual(saved(), { openTanyao: false, roundUpMangan: true });
  await React.act(() => root.unmount());
  await window.happyDOM.abort();
});

test("the color comes back after black and white", async () => {
  const window = new Window({
    url: "https://mahjong.chingru.com/?tile=1m&theme=color&color=336699",
  });
  const first = await mountGenerator(window);
  await first.act((s) => s.setTheme("monochrome"));
  assert.equal(window.location.search, "?tile=1m&theme=mono&color=336699");
  await React.act(() => first.root.unmount());
  const second = await mountGenerator(window);
  await second.act((s) => s.setTheme("colorful"));
  assert.equal(second.latest.state.tileColor, "#336699");
  await React.act(() => second.root.unmount());
  await window.happyDOM.abort();
});
