// Write one HTML file per localized page so it displays before the app loads.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const DIST = resolve("dist");
const SERVER = resolve("node_modules/.cache/prerender");
const ORIGIN = "https://mahjong.chingru.com";
const NARROW_HOOK_RE = /use-is-narrow-viewport\.js$/;
const HEADER_RE = /<header[\s\S]*?<\/header>/;

await build({
  logLevel: "warn",
  ssr: { noExternal: true },
  build: {
    ssr: "src/prerender.tsx",
    outDir: SERVER,
    emptyOutDir: true,
    copyPublicDir: false,
    manifest: false,
    rolldownOptions: {
      output: {
        entryFileNames: "[name].mjs",
        chunkFileNames: "chunks/[name]-[hash].mjs",
      },
    },
  },
  plugins: [
    {
      name: "prerender-viewport",
      enforce: "pre",
      load(id) {
        if (NARROW_HOOK_RE.test(id))
          return "export const useIsNarrowViewport = () => globalThis.__narrowViewport;";
      },
    },
  ],
});
const { routes, renderRoute, defaultQuery, structuredData } = await import(
  pathToFileURL(`${SERVER}/prerender.mjs`).href
);
const template = await readFile(`${DIST}/index.html`, "utf8");
const manifest = JSON.parse(
  await readFile(`${DIST}/.vite/manifest.json`, "utf8")
);
const recorder = await readFile("scripts/early-input-recorder.js", "utf8");

function chunkUrl(pattern) {
  const matches = Object.values(manifest).filter((chunk) =>
    pattern.test(chunk.src ?? chunk.name ?? "")
  );
  if (matches.length !== 1)
    throw new Error(`Expected one chunk for ${pattern}, got ${matches.length}`);
  return `/${matches[0].file}`;
}

const tileChunks = Object.fromEntries(
  [
    "core",
    "colorful-upright",
    "colorful-rotated",
    "monochrome-upright",
    "monochrome-rotated",
  ].map((part) => [part, chunkUrl(new RegExp(`tiles/${part}$`))])
);

function replaceOnce(html, target, replacement) {
  if (html.split(target).length !== 2)
    throw new Error(`Expected exactly one ${target}`);
  return html.replace(target, () => replacement);
}

async function renderViewport(route, narrow) {
  globalThis.__narrowViewport = narrow;
  return await renderRoute(route);
}

function escapeText(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}

for (const route of routes) {
  // Outside #root so even a missing entry module leaves a usable retry.
  const { ui } = JSON.parse(
    await readFile(`src/locales/${route.lang}.json`, "utf8")
  );
  const failure = `<div id="startup-error" role="alert" hidden style="padding:1rem;text-align:center">
    ${escapeText(ui.errorOccurred)} <button type="button" style="padding:.75rem;text-decoration:underline">${escapeText(ui.tryAgain)}</button>
  </div>`;
  // Takes the place of a page that stays hidden until its own tiles are ready.
  const loading = `<div id="startup-loading" role="status">${escapeText(ui.loading)}…</div>`;
  const narrow = await renderViewport(route, true);
  const wide = await renderViewport(route, false);
  // Only the header differs by viewport; include both and let CSS pick one.
  const narrowHeader = narrow.match(HEADER_RE)?.[0];
  if (!narrowHeader) throw new Error(`No header in ${route.path}`);
  const body = wide.replace(
    HEADER_RE,
    (wideHeader) =>
      `<div class="contents max-md:hidden">${wideHeader}</div><div class="contents md:hidden">${narrowHeader}</div>`
  );
  const isHome = route.page === "home";
  const script = recorder
    .replace("__IS_HOME__", String(isHome))
    .replace("__DEFAULT_QUERY__", defaultQuery)
    .replace("__TILE_CHUNKS__", JSON.stringify(tileChunks));
  const data = structuredData(ORIGIN, route);
  const head = [
    `<style>html[data-restoring] :is(main,footer){visibility:hidden}
#startup-loading{display:none}
html[data-restoring] #startup-error[hidden]~#startup-loading{display:grid;place-items:center;position:fixed;inset:0;z-index:10;pointer-events:none;color:var(--muted-foreground);animation:startup-loading .2s .6s backwards}
@keyframes startup-loading{from{opacity:0}}</style>`,
    `<link rel="modulepreload" crossorigin href="${chunkUrl(new RegExp(`locales/${route.lang}\\.json$`))}">`,
    data &&
      `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`,
  ]
    .filter(Boolean)
    .join("");
  let html = replaceOnce(template, "</head>", `${head}</head>`);
  html = replaceOnce(
    html,
    '<html lang="ja">',
    `<html lang="${route.htmlLang}">`
  );
  html = replaceOnce(
    html,
    '<div id="root"></div>',
    `${failure}${isHome ? loading : ""}<script>${script}</script><div id="root">${body}</div>`
  );
  const file = `${DIST}${route.path === "/" ? "/index" : route.path}.html`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

// Unknown paths get the empty shell; Pages serves this file with status 404.
await writeFile(`${DIST}/404.html`, template);
await Promise.all([
  rm(`${DIST}/.vite`, { recursive: true }),
  rm(SERVER, { recursive: true }),
]);
console.log(`Prerendered ${routes.length} pages.`);
process.exit(0);
