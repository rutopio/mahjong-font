import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { tonette } from "tonette/vite";
import { defineConfig, type Plugin } from "vite";
import { tilesPartsPlugin } from "./scripts/tiles-parts-plugin.ts";
import type { TilesData } from "./src/lib/tiles-data";

// Vite does not run Pages Functions, so mirror the Image API during development.
// The render module imports @resvg/resvg-wasm which requires Vite's transform
// pipeline (not jiti), so it is loaded lazily via server.ssrLoadModule.
function imgBadgePlugin(): Plugin {
  const data = JSON.parse(
    readFileSync(
      path.resolve(import.meta.dirname, "src/data/tiles-data.json"),
      "utf8"
    )
  ) as TilesData;
  const wasmModule = new Uint8Array(
    readFileSync(
      path.resolve(
        import.meta.dirname,
        "node_modules/@resvg/resvg-wasm/index_bg.wasm"
      )
    )
  );

  return {
    name: "img-badge-dev",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void (async () => {
          const url = new URL(req.url ?? "", "http://localhost");
          if (!url.pathname.startsWith("/img/")) return next();

          const segment = url.pathname.slice("/img/".length);
          if (!segment) return next();
          try {
            const { handleImageRequest } = (await server.ssrLoadModule(
              "./src/lib/image-api-request"
            )) as typeof import("./src/lib/image-api-request");
            const response = await handleImageRequest({
              request: new Request(url, {
                method: req.method,
                headers: {
                  "if-none-match": req.headers["if-none-match"] ?? "",
                },
              }),
              segment,
              data,
              wasmModule,
            });
            res.statusCode = response.status;
            response.headers.forEach((value, name) => {
              res.setHeader(name, value);
            });
            res.end(new Uint8Array(await response.arrayBuffer()));
          } catch {
            res.statusCode = 500;
            res.end("Image render failed");
          }
        })();
      });
    },
  };
}

// Preload core fonts; the CJK subsets load on demand.
const PUBLIC_PRELOAD_FONTS = [
  "/fonts/ui/inter-normal-core.woff2",
  "/fonts/PaperMono%5Bwght%5D.woff2?v=8b020518",
];

const ICON_DEFINITION_RE = /@phosphor-icons\/react\/dist\/defs\/\w+\.es\.js$/;
const ICON_WEIGHT_RE =
  /\[\s*"(bold|duotone|fill|light|regular|thin)",[\s\S]*?\n {2}\],?/g;

// Every icon comes in six weights; the site and its shared parts draw two.
const ICON_WEIGHTS = ["regular", "bold"];

function iconWeightsPlugin(): Plugin {
  return {
    name: "icon-weights",
    apply: "build",
    transform: {
      filter: { id: ICON_DEFINITION_RE },
      handler(code) {
        const weights = [...code.matchAll(ICON_WEIGHT_RE)];
        if (weights.length !== 6) this.error("Icon definitions have changed");
        return {
          code: code.replace(ICON_WEIGHT_RE, (entry, weight) =>
            ICON_WEIGHTS.includes(weight) ? entry : ""
          ),
          map: null,
        };
      },
    },
  };
}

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
    iconWeightsPlugin(),
    // Development only: lets the sound panel save into the source.
    tonette(),
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
});
