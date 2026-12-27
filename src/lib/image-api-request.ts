import { readImageApiOptions } from "./image-api-params";
import { renderImageApiResponse } from "./image-api-render";
import { DEFAULT_BACKGROUND } from "./image-background";
import {
  decodeImageTilePath,
  imageCacheUrl,
  splitImageExtension,
} from "./image-input";
import type { TilesData } from "./tiles-data";
import { decodeFromQuery } from "./url-state";

/** Raise this whenever the same URL starts to draw a different image. */
const IMAGE_VERSION = "v7";

const ALLOWED_METHODS = "GET, HEAD, OPTIONS";
/** A week in browsers and a month at the edge: the URL alone sets the image. */
const IMAGE_CACHE_CONTROL = "public, max-age=604800, s-maxage=2592000";

/** Let other sites read the image from scripts and draw it on a canvas. */
const SHARED_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-expose-headers": "ETag",
  "cross-origin-resource-policy": "cross-origin",
  "x-content-type-options": "nosniff",
};

function failure(message: string, status: number, headers = {}): Response {
  return new Response(message, {
    status,
    headers: { ...SHARED_HEADERS, "cache-control": "no-store", ...headers },
  });
}

async function imageEtag(cacheUrl: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(cacheUrl)
  );
  const hash = Array.from(new Uint8Array(digest).subarray(0, 12), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
  // Weak: the edge may compress the body.
  return `W/"${IMAGE_VERSION}-${hash}"`;
}

function matchesEtag(header: string | null, etag: string): boolean {
  const plain = (value: string) => value.trim().replace(/^W\//, "");
  return (
    header?.split(",").some((value) => plain(value) === plain(etag)) ?? false
  );
}

export interface ImageRequestContext {
  request: Request;
  /** The still encoded path segment after `/img/`. */
  segment: string;
  data: TilesData;
  wasmModule: WebAssembly.Module | BufferSource;
  /** Left out during development, where nothing is cached. */
  openCache?: (name: string) => Promise<Cache>;
  waitUntil?: (promise: Promise<unknown>) => void;
}

async function getImage({
  request,
  segment,
  data,
  wasmModule,
  openCache,
  waitUntil,
}: ImageRequestContext): Promise<Response> {
  const url = new URL(request.url);
  const { path, format: extensionFormat } = splitImageExtension(segment);
  const tile = decodeImageTilePath(path);
  if (tile === null) return failure("Invalid tile path", 400);

  const state = decodeFromQuery(url.search, tile);
  const options = readImageApiOptions(url.searchParams);
  const format = extensionFormat ?? options.format;
  const backgroundColor =
    options.backgroundColor ??
    (format === "jpg" ? DEFAULT_BACKGROUND : undefined);
  const image = { ...state, ...options, format, backgroundColor };

  const cacheUrl = imageCacheUrl(url.origin, image);
  const headers = {
    ...SHARED_HEADERS,
    "cache-control": IMAGE_CACHE_CONTROL,
    etag: await imageEtag(cacheUrl),
  };
  if (matchesEtag(request.headers.get("if-none-match"), headers.etag)) {
    return new Response(null, { status: 304, headers });
  }

  const cache = await openCache?.(`mahjong-images-web-${IMAGE_VERSION}`);
  const cached = await cache?.match(cacheUrl);
  if (cached) return cached;

  const rendered = await renderImageApiResponse({
    ...image,
    text: image.input,
    data,
    wasmModule,
  });
  if (!rendered) return failure("No tiles to render", 400);

  const response = new Response(rendered.body as BodyInit, {
    headers: {
      ...headers,
      "content-type": rendered.contentType,
      "content-security-policy":
        format === "svg" ? "sandbox" : "default-src 'none'",
    },
  });
  if (cache) waitUntil?.(cache.put(cacheUrl, response.clone()));
  return response;
}

export async function handleImageRequest(
  context: ImageRequestContext
): Promise<Response> {
  switch (context.request.method) {
    case "GET":
      return getImage(context);
    case "HEAD": {
      const response = await getImage(context);
      return new Response(null, response);
    }
    case "OPTIONS":
      return new Response(null, {
        status: 204,
        headers: {
          ...SHARED_HEADERS,
          "access-control-allow-methods": ALLOWED_METHODS,
          "access-control-allow-headers": "*",
          "access-control-max-age": "86400",
        },
      });
    default:
      return failure("Method not allowed", 405, { allow: ALLOWED_METHODS });
  }
}
