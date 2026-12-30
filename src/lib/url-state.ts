import { DEFAULT_TILE_COLOR } from "./constants";

const THEME_URL_MAP: Record<string, string> = {
  mono: "monochrome",
  color: "colorful",
  "color-dots": "colorful-dots",
};
const THEME_INTERNAL_MAP: Record<string, string> = {
  monochrome: "mono",
  colorful: "color",
  "colorful-dots": "color-dots",
};

const DEFAULT_INPUT = "7m7m7m2p3p4p8p8p8p4s5s6s8s 8s";
const DEFAULT_THEME = "colorful";
const HEX_COLOR = /^[0-9a-f]{6}$/i;

interface MahjongUrlState {
  input: string;
  theme: string;
  tileColor: string;
}

export function encodeToQuery(state: MahjongUrlState): string {
  const urlTheme = THEME_INTERNAL_MAP[state.theme] || "color";
  const tile = state.input.replace(/\r\n?|\n/g, "~");
  const params = new URLSearchParams({ tile, theme: urlTheme });
  if (urlTheme !== "mono") {
    params.set("color", state.tileColor.replace("#", ""));
  }
  // URLSearchParams escapes both; keep face-down tiles and line ends readable.
  return params.toString().replaceAll("%7E", "~").replaceAll("%21", "!");
}

/** tileOverride supplies notation from the /img path instead of the query. */
export function decodeFromQuery(
  search: string,
  tileOverride?: string
): MahjongUrlState {
  const params = new URLSearchParams(search);
  const input = tileOverride ?? params.get("tile")?.replaceAll("~", "\n");
  const urlTheme = params.get("theme");
  const theme = urlTheme ? THEME_URL_MAP[urlTheme] : undefined;

  const resolvedTheme = theme || DEFAULT_THEME;
  const urlColor = params.get("color");
  const tileColor =
    resolvedTheme !== "monochrome" && urlColor && HEX_COLOR.test(urlColor)
      ? `#${urlColor}`
      : DEFAULT_TILE_COLOR;

  return { input: input ?? DEFAULT_INPUT, theme: resolvedTheme, tileColor };
}

const SCORE_VALUE = /^[\w.]{1,200}$/;

/** The points settings of a generator link, still encoded. */
export function readScoreParam(search: string): string | undefined {
  const value = new URLSearchParams(search).get("score");
  return value && SCORE_VALUE.test(value) ? value : undefined;
}

/** Whether a query says anything about the generator. */
export function hasPageState(search: string) {
  const params = new URLSearchParams(search);
  return ["tile", "theme", "color", "score"].some((key) => params.has(key));
}

/**
 * The query of a generator page. Images do without the points, and without the
 * color that waits behind black and white tiles.
 */
export function encodePageQuery(state: MahjongUrlState, score?: string) {
  const parts = [encodeToQuery(state)];
  if (state.theme === "monochrome" && state.tileColor !== DEFAULT_TILE_COLOR) {
    parts.push(`color=${state.tileColor.replace("#", "")}`);
  }
  if (score) parts.push(`score=${score}`);
  return parts.join("&");
}

/** The color of a generator page, in use or not. */
export function readPageColor(search: string) {
  const color = new URLSearchParams(search).get("color");
  return color && HEX_COLOR.test(color) ? `#${color}` : DEFAULT_TILE_COLOR;
}
