import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { tilesPartsPlugin } from "./scripts/tiles-parts-plugin";
import { readImageApiOptions } from "./src/lib/image-api-params";
import { decodeImageTilePath } from "./src/lib/image-input";
import type { TilesData } from "./src/lib/tiles-data";
import { decodeFromQuery } from "./src/lib/url-state";

// Vite does not run Pages Functions, so mirror the Image API during development.
// The render module imports @resvg/resvg-wasm which requires Vite's transform
// pipeline (not jiti), so it is loaded lazily via server.ssrLoadModule.
function imgBadgePlugin(): Plugin {
  const data = JSON.parse(
    readFileSync(path.resolve(__dirname, "src/data/tiles-data.json"), "utf8")
  ) as TilesData;
  const wasmModule = new Uint8Array(
    readFileSync(
      path.resolve(__dirname, "node_modules/@resvg/resvg-wasm/index_bg.wasm")
    )
  );

  return {
    name: "img-badge-dev",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void (async () => {
          const url = new URL(req.url ?? "", "http://localhost");
          if (!url.pathname.startsWith("/img/")) return next();

          const rawTile = url.pathname.slice("/img/".length);
          if (!rawTile) return next();
          const tile = decodeImageTilePath(rawTile);
          if (tile === null) {
            res.statusCode = 400;
            res.end("Invalid tile path");
            return;
          }
          const state = decodeFromQuery(url.search, tile);
          const { size, format } = readImageApiOptions(url.searchParams);
          try {
            const { renderImageApiResponse } = (await server.ssrLoadModule(
              "./src/lib/image-api-render"
            )) as typeof import("./src/lib/image-api-render");
            const rendered = await renderImageApiResponse({
              text: state.input,
              theme: state.theme,
              tileColor: state.tileColor,
              size,
              format,
              data,
              wasmModule,
            });
            if (!rendered) {
              res.statusCode = 400;
              res.end("No tiles to render");
              return;
            }
            res.setHeader("content-type", rendered.contentType);
            res.end(rendered.body);
          } catch {
            res.statusCode = 500;
            res.end("Image render failed");
          }
        })();
      });
    },
  };
}

// Preload core fonts; CJK subsets load on demand.
const PUBLIC_PRELOAD_FONTS = [
  "/fonts/ui/inter-normal-core.woff2",
  "/fonts/PaperMono%5Bwght%5D.woff2?v=fb6978c5",
];

function fontPreloadPlugin(): Plugin {
  return {
    name: "font-preload",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const tags = PUBLIC_PRELOAD_FONTS.map(
          (href) =>
            `    <link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`
        ).join("\n");
        return html.replace("</head>", `${tags}\n  </head>`);
      },
    },
  };
}

const FONT_FACE_RE = /@font-face\s*\{[^}]*\}/g;

// CJK packages declare hundreds of unicode-range faces that would block the
// first paint. Serve them as a separate stylesheet that loads after the app.
// It precedes the main one so the site's own subsets keep taking priority.
function cjkFontFacesPlugin(): Plugin {
  return {
    name: "cjk-font-faces",
    enforce: "post",
    generateBundle(_options, bundle) {
      const html = bundle["index.html"];
      const css = Object.values(bundle).find(
        (file) => file.type === "asset" && file.fileName.endsWith(".css")
      );
      if (html?.type !== "asset" || css?.type !== "asset") return;
      const moved: string[] = [];
      css.source = css.source.toString().replace(FONT_FACE_RE, (face) => {
        // Only package fonts are bundled; the site's own are under /fonts/.
        if (!face.includes("/assets/")) return face;
        moved.push(face);
        return "";
      });
      const id = this.emitFile({
        type: "asset",
        name: "cjk.css",
        source: moved.join(""),
      });
      const href = `/${this.getFileName(id)}`;
      html.source = html.source
        .toString()
        .replace(
          '<link rel="stylesheet"',
          `<link rel="stylesheet" data-href="${href}"><script>addEventListener("load",()=>{const l=document.querySelector("link[data-href]");l.href=l.dataset.href})</script><noscript><link rel="stylesheet" href="${href}"></noscript>$&`
        );
    },
  };
}

export default defineConfig({
  // scripts/prerender.mjs reads the manifest, then deletes it.
  build: {
    manifest: true,
    rolldownOptions: {
      output: {
        // Longer hashes than Vite's default 8 characters: edge caches may hold
        // an HTML fallback under the shorter names, stored as immutable.
        entryFileNames: "assets/[name]-[hash:10].js",
        chunkFileNames: "assets/[name]-[hash:10].js",
        assetFileNames: ({ names }) =>
          names.some((name) => name.endsWith(".css"))
            ? "assets/[name]-[hash:10][extname]"
            : "assets/[name]-[hash][extname]",
      },
    },
  },
  plugins: [
    imgBadgePlugin(),
    tilesPartsPlugin(),
    tailwindcss(),
    tanstackRouter(),
    react(),
    fontPreloadPlugin(),
    cjkFontFacesPlugin(),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
