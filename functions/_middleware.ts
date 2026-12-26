// Crawlers need localized metadata and tile previews before the SPA runs.

import { isValidImageTile } from "../src/lib/image-input";
import { OG_HEIGHT, OG_WIDTH } from "../src/lib/render-og-image";
import {
  decodeFromQuery,
  encodePageQuery,
  encodeToQuery,
  readScoreParam,
} from "../src/lib/url-state";
import {
  HREFLANG,
  imageAltFor,
  metaFor,
  OG_LOCALE,
  pathFor,
  resolveRoute,
} from "./seo-meta";

const TRAILING_SLASHES_RE = /\/+$/;

class MetaContentRewriter {
  constructor(private readonly content: string) {}
  element(el: Element) {
    el.setAttribute("content", this.content);
  }
}

class MetaHrefRewriter {
  constructor(private readonly href: string) {}
  element(el: Element) {
    el.setAttribute("href", this.href);
  }
}

class TextRewriter {
  constructor(private readonly value: string) {}
  element(el: Element) {
    el.setInnerContent(this.value);
  }
}

class LangRewriter {
  constructor(private readonly lang: string) {}
  element(el: Element) {
    el.setAttribute("lang", this.lang);
  }
}

const setContent = (v: string) => new MetaContentRewriter(v);

export const onRequest: PagesFunction = async ({ request, next }) => {
  const url = new URL(request.url);

  // Keep preview hosts out of search indexes.
  if (url.hostname.endsWith(".pages.dev")) {
    return Response.redirect(
      `https://mahjong.chingru.com${url.pathname}${url.search}`,
      301
    );
  }

  if (url.pathname === "/og" || url.pathname === "/og/") return next();

  const path =
    url.pathname.toLowerCase().replace(TRAILING_SLASHES_RE, "") || "/";
  const route = resolveRoute(path);
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    path !== url.pathname &&
    route.path === path
  ) {
    url.pathname = path;
    return Response.redirect(url.href, 301);
  }
  const response = await next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;

  // Pages answers unknown paths with 404.html.
  if (response.status === 404 || route.path !== path) {
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex");
    return new Response(response.body, { status: 404, headers });
  }
  if (response.status !== 200) return response;

  const { title, description } = metaFor(route);
  const locale = OG_LOCALE[route.lang];

  // Only generator links use a tile preview; content pages use the generic cover.
  const isContentPage = route.page !== "home";

  const state = decodeFromQuery(isContentPage ? "" : url.search);
  const query = encodePageQuery(state, readScoreParam(url.search));
  const imageState = isValidImageTile(state.input)
    ? state
    : decodeFromQuery("");
  const imageUrl = `${url.origin}/og?${encodeToQuery(imageState)}`;
  const imageAlt = imageAltFor(route.lang, imageState.input);
  const pageUrl = `${url.origin}${route.path}${isContentPage || !url.search ? "" : `?${query}`}`;

  // Keep each locale self-canonical so canonical URLs agree with hreflang alternates.
  const canonicalUrl = `${url.origin}${route.path}`;

  const jaAlt = `${url.origin}${pathFor("ja", route.page)}`;
  const enAlt = `${url.origin}${pathFor("en", route.page)}`;
  const zhTwAlt = `${url.origin}${pathFor("zh-TW", route.page)}`;
  const zhCnAlt = `${url.origin}${pathFor("zh-CN", route.page)}`;
  const koAlt = `${url.origin}${pathFor("ko", route.page)}`;
  const frAlt = `${url.origin}${pathFor("fr", route.page)}`;
  const deAlt = `${url.origin}${pathFor("de", route.page)}`;
  const esAlt = `${url.origin}${pathFor("es", route.page)}`;
  const ptAlt = `${url.origin}${pathFor("pt", route.page)}`;
  const nlAlt = `${url.origin}${pathFor("nl", route.page)}`;
  const idAlt = `${url.origin}${pathFor("id", route.page)}`;
  const viAlt = `${url.origin}${pathFor("vi", route.page)}`;

  return new HTMLRewriter()
    .on("html", new LangRewriter(HREFLANG[route.lang]))
    .on("title", new TextRewriter(title))
    .on('meta[name="description"]', setContent(description))
    .on('link[rel="canonical"]', new MetaHrefRewriter(canonicalUrl))
    .on('link[hreflang="ja"]', new MetaHrefRewriter(jaAlt))
    .on('link[hreflang="en"]', new MetaHrefRewriter(enAlt))
    .on('link[hreflang="zh-Hant"]', new MetaHrefRewriter(zhTwAlt))
    .on('link[hreflang="zh-Hans"]', new MetaHrefRewriter(zhCnAlt))
    .on('link[hreflang="ko"]', new MetaHrefRewriter(koAlt))
    .on('link[hreflang="fr"]', new MetaHrefRewriter(frAlt))
    .on('link[hreflang="de"]', new MetaHrefRewriter(deAlt))
    .on('link[hreflang="es"]', new MetaHrefRewriter(esAlt))
    .on('link[hreflang="pt"]', new MetaHrefRewriter(ptAlt))
    .on('link[hreflang="nl"]', new MetaHrefRewriter(nlAlt))
    .on('link[hreflang="id"]', new MetaHrefRewriter(idAlt))
    .on('link[hreflang="vi"]', new MetaHrefRewriter(viAlt))
    .on('link[hreflang="x-default"]', new MetaHrefRewriter(jaAlt))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .on('meta[property="og:locale"]', setContent(locale))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:image"]', setContent(imageUrl))
    .on('meta[property="og:image:alt"]', setContent(imageAlt))
    .on('meta[property="og:image:width"]', setContent(String(OG_WIDTH)))
    .on('meta[property="og:image:height"]', setContent(String(OG_HEIGHT)))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))
    .on('meta[name="twitter:image"]', setContent(imageUrl))
    .on('meta[name="twitter:image:alt"]', setContent(imageAlt))
    .transform(response);
};
