import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { Window } from "happy-dom";
import { loadSource } from "./helpers/load-source.mjs";

const notation = await loadSource(
  new URL("../src/lib/mahjong-notation.ts", import.meta.url)
);
const breakable = await loadSource(
  new URL("../src/lib/breakable-notation.ts", import.meta.url),
  { imports: { "@/lib/mahjong-notation": notation } }
);

const recorder = await readFile(
  new URL("../scripts/early-input-recorder.js", import.meta.url),
  "utf8"
);

async function setup(t, search = "", lastPage, { retriedAt } = {}) {
  const window = new Window({ url: "https://mahjong.chingru.com/" });
  if (retriedAt) {
    window.sessionStorage.setItem("mahjong-startup-retry", String(retriedAt));
  }
  if (lastPage) {
    window.localStorage.setItem("mahjong-last-page", JSON.stringify(lastPage));
  }
  t.after(() => window.close());
  const { document } = window;
  document.body.innerHTML =
    '<div id="startup-error" hidden><button>Retry</button></div><div id="startup-loading"></div><div id="root"><main></main></div>';
  let retries = 0;
  let timeout;
  let reload;
  let files = 0;
  runInNewContext(
    recorder.replace("__DEFAULT_QUERY__", "tile=1m&theme=color"),
    {
      window,
      document,
      URLSearchParams,
      AbortController: window.AbortController,
      addEventListener: window.addEventListener.bind(window),
      location: { search, reload: () => retries++ },
      localStorage: window.localStorage,
      sessionStorage: window.sessionStorage,
      navigator: { onLine: true },
      setTimeout: (callback, delay) => {
        if (delay === 2000) {
          reload = callback;
          return 2;
        }
        timeout = callback;
        return 1;
      },
      performance: { getEntriesByType: () => ({ length: files }) },
      clearTimeout: () => {
        timeout = undefined;
      },
      __IS_HOME__: true,
      __TILE_CHUNKS__: {
        core: "/core.js",
        "colorful-upright": "/color.js",
        "monochrome-upright": "/mono.js",
        "monochrome-rotated": "/rotated.js",
      },
    }
  );
  const { replayEarlyInput } = await loadSource(
    new URL("../src/lib/early-input.ts", import.meta.url),
    {
      globals: { document, window },
      imports: { "@/lib/breakable-notation": breakable },
    }
  );
  return {
    document,
    window,
    main: document.querySelector("main"),
    replayEarlyInput,
    retries: () => retries,
    expire: () => timeout?.(),
    reload: () => reload?.(),
    failEntry: () => {
      const entry = document.createElement("script");
      entry.type = "module";
      entry.src = "/entry.js";
      document.head.append(entry);
      entry.dispatchEvent(new window.Event("error"));
    },
    download: () => files++,
  };
}

test("early tile taps keep their identity across touch picker and control changes", async (t) => {
  const { main, replayEarlyInput, document, expire } = await setup(t);
  main.innerHTML =
    '<button>Color</button><button title="1m"></button><button title="2m"><span></span></button><button title="3m"></button>';
  main.querySelector("span").click();
  main.querySelector('[title="3m"]').click();
  main.querySelector('[title="2m"]').click();
  main.innerHTML =
    '<label><input type="color"></label><button title="1m"></button><button title="2m"></button><button title="3m"></button>';
  const seen = [];
  main.addEventListener("click", (event) => {
    seen.push(event.target.title);
    main.querySelector('[title="3m"]')?.remove();
  });
  await replayEarlyInput();
  assert.deepEqual(seen, ["2m", "2m"]);
  expire();
  assert.equal(document.getElementById("startup-error"), null);
});

test("custom links offer explicit retry on module failure and recover after a slow start", async (t) => {
  const { document, retries, expire, download, failEntry, replayEarlyInput } =
    await setup(t, "?tile=2m-&theme=mono", undefined, {
      retriedAt: Date.now(),
    });
  const failure = document.getElementById("startup-error");
  assert.equal(document.documentElement.hasAttribute("data-restoring"), true);
  assert.deepEqual(
    [...document.querySelectorAll("link")].map((el) => el.getAttribute("href")),
    ["/core.js", "/mono.js", "/rotated.js"]
  );
  assert.equal(failure.hidden, true);
  failEntry();
  assert.equal(failure.hidden, false);
  assert.equal(retries(), 0);
  failure.querySelector("button").click();
  assert.equal(retries(), 1);
  failure.hidden = true;
  // Slow, but files still arrive.
  for (let i = 0; i < 3; i++) {
    download();
    expire();
    assert.equal(failure.hidden, true);
  }
  // Nothing arrived since the last look.
  expire();
  assert.equal(failure.hidden, false);
  await replayEarlyInput();
  assert.equal(document.documentElement.hasAttribute("data-restoring"), false);
  assert.equal(failure.isConnected, false);
  assert.equal(document.getElementById("startup-loading"), null);
});

test("the first failed download loads the page again by itself", async (t) => {
  const first = await setup(t);
  const failure = first.document.getElementById("startup-error");
  first.failEntry();
  first.failEntry();
  assert.equal(failure.hidden, true);
  first.reload();
  assert.equal(first.retries(), 1);

  // Long after the last one it may do so again.
  const later = await setup(t, "", undefined, { retriedAt: 1 });
  later.failEntry();
  later.reload();
  assert.equal(later.retries(), 1);

  // Loading again would lose what was already pressed.
  const used = await setup(t);
  used.main.innerHTML = '<button title="1m"></button>';
  used.main.querySelector("button").click();
  used.failEntry();
  used.reload();
  assert.equal(used.retries(), 0);
  assert.equal(used.document.getElementById("startup-error").hidden, false);
});

test("a bare address hides the default page when another one comes back", async (t) => {
  const isHidden = async (search, lastPage) => {
    const { document } = await setup(t, search, lastPage);
    return document.documentElement.hasAttribute("data-restoring");
  };
  const query = "tile=1m&theme=color";
  assert.equal(await isHidden(""), false);
  assert.equal(await isHidden("", { query, panel: "keyboard" }), false);
  assert.equal(await isHidden("", { query, panel: "notation" }), true);
  assert.equal(await isHidden(`?${query}`, { query, panel: "notation" }), true);
  const other = { query: "tile=2m&theme=color", panel: "notation" };
  assert.equal(await isHidden("", other), true);
  assert.equal(await isHidden(`?${query}`, other), false);
});
