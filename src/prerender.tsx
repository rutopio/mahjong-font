// Build-time entry: `vite build --ssr`, run by scripts/prerender.mjs.
import { createMemoryHistory } from "@tanstack/react-router";
import { prerender } from "react-dom/static.edge";
import {
  HREFLANG,
  LANGS,
  type Page,
  pathFor,
  structuredData,
} from "../functions/seo-meta";
import { App, createAppRouter } from "./app";
import i18n, { loadLanguage } from "./lib/i18n";
import { expandMahjongNotation } from "./lib/mahjong-notation";
import { loadTilesData } from "./lib/tiles-data";
import { decodeFromQuery, encodeToQuery } from "./lib/url-state";

const PAGES: Page[] = ["home", "api", "font", "about", "mudazumo"];

export const routes = LANGS.flatMap((lang) =>
  PAGES.map((page) => ({
    lang,
    page,
    path: pathFor(lang, page),
    htmlLang: HREFLANG[lang],
  }))
);

export { structuredData };

export const defaultQuery = encodeToQuery(decodeFromQuery(""));

export async function renderRoute(route: (typeof routes)[number]) {
  await loadLanguage(route.lang);
  await i18n.changeLanguage(route.lang);
  const { input, theme } = decodeFromQuery("");
  await loadTilesData(theme, expandMahjongNotation(input));
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [route.path] })
  );
  await router.load();
  const { prelude } = await prerender(<App router={router} />, {
    // Never move large sections behind a script.
    progressiveChunkSize: Number.POSITIVE_INFINITY,
    onError(error) {
      throw error;
    },
  });
  return new Response(prelude).text();
}
