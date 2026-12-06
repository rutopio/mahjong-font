#!/usr/bin/env node
/**
 * Mechanical checks for fleet repository conventions (replaces prose in
 * CLAUDE.md / docs/repository-structure.md). Run from any participating repo:
 *   node scripts/verify-repository-conventions.mjs
 * Sites symlink or copy this file into scripts/.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = process.argv.includes("--root")
  ? process.argv[process.argv.indexOf("--root") + 1]
  : process.cwd();

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}

function readText(path) {
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}

function readJson(path) {
  const text = readText(path);
  if (text == null) return null;
  try {
    return JSON.parse(text);
  } catch {
    fail(`${relative(ROOT, path)}: invalid JSON`);
    return null;
  }
}

function loadFleetProject() {
  return readJson(join(ROOT, "fleet-project.json"));
}

function parseWranglerName() {
  for (const name of ["wrangler.toml", "wrangler.json", "wrangler.jsonc"]) {
    const path = join(ROOT, name);
    const text = readText(path);
    if (!text) continue;
    const m =
      text.match(/^\s*name\s*=\s*"([^"]+)"/m) ??
      text.match(/"name"\s*:\s*"([^"]+)"/);
    if (m) return { path, name: m[1] };
  }
  return null;
}

function semverGte(a, b) {
  const pa = a.split(".").map((x) => Number.parseInt(x, 10));
  const pb = b.split(".").map((x) => Number.parseInt(x, 10));
  for (let i = 0; i < 3; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return true;
    if (da < db) return false;
  }
  return true;
}

function parseNvmrc() {
  const text = readText(join(ROOT, ".nvmrc"));
  if (!text) return null;
  return text.trim().split(/\s+/)[0];
}

function parseEnginesNode(pkg) {
  const eng = pkg?.engines?.node;
  if (!eng || typeof eng !== "string") return null;
  const m = eng.match(/>=\s*([\d.]+)/);
  return m ? m[1] : null;
}

function checkPinnedDeps(pkg, fleet) {
  const strict = fleet?.strictPins !== false;
  if (!strict) return;
  for (const section of ["dependencies", "devDependencies"]) {
    const deps = pkg[section];
    if (!deps) continue;
    for (const [dep, ver] of Object.entries(deps)) {
      if (typeof ver !== "string") continue;
      if (/^[\^~]/.test(ver)) {
        fail(
          `package.json ${section}.${dep}: range "${ver}" must be exact pin`
        );
      }
    }
  }
}

function findCssFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (
      ent.isDirectory() &&
      ent.name !== "node_modules" &&
      ent.name !== "dist"
    ) {
      findCssFiles(p, acc);
    } else if (ent.isFile() && ent.name.endsWith(".css")) {
      acc.push(p);
    }
  }
  return acc;
}

function checkFontDisplay() {
  const cssFiles = [
    ...findCssFiles(join(ROOT, "src")),
    ...findCssFiles(join(ROOT, "public")),
  ];
  const rootCss = [
    "src/styles.css",
    "src/styles/globals.css",
    "src/styles/fonts.css",
  ];
  for (const rel of rootCss) {
    const p = join(ROOT, rel);
    if (existsSync(p)) cssFiles.push(p);
  }
  const seen = new Set();
  for (const file of cssFiles) {
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readText(file);
    if (!text?.includes("@font-face")) continue;
    const fleet = loadFleetProject() ?? {};
    if (
      /font-display\s*:\s*optional/i.test(text) &&
      fleet.fontDisplayPolicy !== "optional-allowed"
    ) {
      fail(
        `${relative(ROOT, file)}: font-display:optional is forbidden (use swap)`
      );
    }
    if (/@font-face/.test(text) && !/font-display\s*:\s*swap/i.test(text)) {
      warn(
        `${relative(ROOT, file)}: @font-face without font-display:swap (verify manually)`
      );
    }
  }
}

function checkViteFontPreload(fleet) {
  if (
    fleet?.kind === "ui" ||
    fleet?.kind === "worker" ||
    fleet?.skipFontPreload
  ) {
    return;
  }
  if (fleet?.fontPreloadInIndexHtml) {
    const html = readText(join(ROOT, "index.html"));
    if (!html?.includes('rel="preload"') || !html.includes('as="font"')) {
      fail(
        'index.html: missing <link rel="preload" as="font"> for first-paint fonts'
      );
    }
    return;
  }
  const vitePath = join(ROOT, "vite.config.ts");
  const text = readText(vitePath);
  if (!text) {
    if (existsSync(join(ROOT, "src/routes"))) {
      warn("vite.config.ts missing; expected fontPreloadPlugin on Vite SPAs");
    }
    return;
  }
  if (!/fontPreloadPlugin|font-preload/.test(text)) {
    fail(
      "vite.config.ts: missing fontPreloadPlugin (first-paint font preload)"
    );
  }
  if (fleet?.fontProfile === "ebbless") {
    if (!/urbanist-latin-wght-normal/.test(text)) {
      fail("vite.config.ts: ebbless must preload urbanist-latin-wght-normal");
    }
    if (!/MonaspaceXenonVar\.woff/.test(text)) {
      fail("vite.config.ts: ebbless must preload MonaspaceXenonVar.woff");
    }
  } else if (fleet?.fontProfile === "standard") {
    if (!/albert-sans-latin-wght-normal|PRELOAD_FONT_MATCHERS/.test(text)) {
      warn(
        "vite.config.ts: expected Albert Sans preload matchers (standard fleet)"
      );
    }
  }
}

function checkPagesMiddleware(fleet) {
  const mw = join(ROOT, "functions/_middleware.ts");
  if (!existsSync(mw)) return;
  const text = readText(mw);
  if (!text.includes(".pages.dev")) {
    fail("functions/_middleware.ts: must redirect *.pages.dev hosts");
  }
  const apex = fleet?.apexDomain;
  if (apex && !text.includes(apex)) {
    fail(`functions/_middleware.ts: must reference apex domain ${apex}`);
  }
}

function checkStructure(fleet) {
  const kind = fleet?.kind ?? "pages-spa";
  if (kind === "pages-spa") {
    if (!existsSync(join(ROOT, "src/routes"))) {
      fail("missing src/routes/ (TanStack Router SPA)");
    }
    if (existsSync(join(ROOT, "static"))) {
      fail("static/ at repo root is forbidden; use public/");
    }
    if (!existsSync(join(ROOT, "public"))) {
      fail("missing public/ for static assets");
    }
    if (existsSync(join(ROOT, "src/locale"))) {
      fail("use src/locales/ (plural), not src/locale/");
    }
  }
  if (kind === "ui") {
    if (existsSync(join(ROOT, "public"))) {
      fail("ui package must not have a site public/ directory");
    }
    if (!existsSync(join(ROOT, "src/entries"))) {
      fail("ui package must have src/entries/");
    }
  }
}

function checkPnpmWorkspace() {
  const yamlPath = join(ROOT, "pnpm-workspace.yaml");
  if (!existsSync(yamlPath)) return;
  const yaml = readText(yamlPath);
  if (
    yaml &&
    existsSync(join(ROOT, "vite.config.ts")) &&
    !/esbuild\s*:\s*true/.test(yaml)
  ) {
    fail(
      "pnpm-workspace.yaml: allowBuilds must include esbuild: true when Vite is used"
    );
  }
  const npmrc = readText(join(ROOT, ".npmrc"));
  if (npmrc) {
    for (const line of npmrc.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const key = t.split("=")[0].trim();
      const allowed =
        key === "registry" ||
        key.endsWith(":registry") ||
        key.startsWith("@") ||
        key.includes(":_authToken") ||
        ["always-auth", "email", "certfile", "keyfile"].includes(key);
      if (!allowed) {
        fail(`.npmrc key "${key}" belongs in pnpm-workspace.yaml (pnpm 11+)`);
      }
    }
  }
}

function checkLicense(fleet) {
  if (fleet?.license === "excluded") return;
  const pkg = readJson(join(ROOT, "package.json"));
  if (!pkg) return;
  if (fleet?.license === "split-emojisalon") {
    if (!existsSync(join(ROOT, "LICENSE-GRAPHICS"))) {
      warn("expected LICENSE-GRAPHICS for graphics split license");
    }
    return;
  }
  if (fleet?.license === "split-mahjong") {
    if (!existsSync(join(ROOT, "LICENSE-FONT"))) {
      fail("mahjong: missing LICENSE-FONT (OFL)");
    }
    return;
  }
  if (pkg.license === "MIT" && pkg.author !== "ChingRu <hello@chingru.com>") {
    warn(`package.json author "${pkg.author}" differs from fleet MIT standard`);
  }
}

function checkCinemaScripts() {
  const pkg = readJson(join(ROOT, "package.json"));
  if (!pkg?.scripts) return;
  const required = ["db:drift", "db:pull", "db:seed"];
  for (const s of required) {
    if (!pkg.scripts[s]) fail(`cinema: package.json missing script "${s}"`);
  }
}

function main() {
  const fleet = loadFleetProject() ?? {};
  const pkg = readJson(join(ROOT, "package.json"));
  if (!pkg) {
    fail("package.json missing");
  } else {
    checkPinnedDeps(pkg, fleet);
    const enginesNode = parseEnginesNode(pkg);
    const nvm = parseNvmrc();
    if (enginesNode && nvm && !semverGte(nvm, enginesNode)) {
      fail(`.nvmrc ${nvm} below package.json engines.node ${enginesNode}`);
    }
  }

  const wr = parseWranglerName();
  if (fleet.cloudflareProject) {
    if (!wr)
      fail(
        "fleet-project.json sets cloudflareProject but no wrangler name found"
      );
    else if (wr.name !== fleet.cloudflareProject) {
      fail(
        `wrangler name "${wr.name}" != fleet-project cloudflareProject "${fleet.cloudflareProject}"`
      );
    }
  }

  checkPnpmWorkspace();
  checkStructure(fleet);
  checkPagesMiddleware(fleet);
  checkViteFontPreload(fleet);
  checkFontDisplay();
  checkLicense(fleet);

  if (fleet.kind === "cinema") checkCinemaScripts();

  if (warnings.length) {
    console.warn(
      "verify-repository-conventions warnings:\n" +
        warnings.map((w) => `  ⚠ ${w}`).join("\n")
    );
  }
  if (errors.length) {
    console.error(
      "verify-repository-conventions failed:\n" +
        errors.map((e) => `  ✗ ${e}`).join("\n")
    );
    process.exit(1);
  }
  console.log(`verify-repository-conventions: OK (${ROOT})`);
}

main();
