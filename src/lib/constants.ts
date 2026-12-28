import type { Players } from "./score-hand";

const GITHUB_PROFILE_URL = "https://github.com/rutopio";

export const GITHUB_REPO_URL = `${GITHUB_PROFILE_URL}/mahjong-font`;

/** The GitHub release, by its tag, that the font links download from. */
export const FONT_VERSION = "3.0";
const FONT_DOWNLOAD_BASE_URL = `${GITHUB_REPO_URL}/releases/download/${FONT_VERSION}`;

interface LanguageOption {
  value: string;
  label: string;
}

export const languages: LanguageOption[] = [
  { value: "ja", label: "日本語" },
  { value: "en", label: "English" },
  { value: "zh-TW", label: "繁體中文" },
  { value: "zh-CN", label: "简体中文" },
  { value: "ko", label: "한국어" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "es", label: "Español" },
  { value: "pt", label: "Português" },
  { value: "nl", label: "Nederlands" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "vi", label: "Tiếng Việt" },
];

interface FontDownload {
  /** i18n key for the font label. */
  labelKey: string;
  /** The generator theme that draws the same tiles. */
  theme: string;
  /** Without the extension: there is an .otf and a .woff2 of each. */
  url: string;
}

export const fontDownloads: FontDownload[] = [
  {
    labelKey: "ui.monochromeFont",
    theme: "monochrome",
    url: `${FONT_DOWNLOAD_BASE_URL}/Riichi-Mahjong-Monochrome`,
  },
  {
    labelKey: "ui.colorfulFont",
    theme: "colorful",
    url: `${FONT_DOWNLOAD_BASE_URL}/Riichi-Mahjong-Colorful`,
  },
  {
    labelKey: "ui.colorfulDotsFont",
    theme: "colorful-dots",
    url: `${FONT_DOWNLOAD_BASE_URL}/Riichi-Mahjong-Colorful-Dots`,
  },
];

// Han and name form the translation key: yaku.<han>.<name>.
const yakuSource: {
  han: string;
  items: {
    name: string;
    notation: string;
    /** For three players, without 2m to 8m or chii; null when impossible. */
    three?: string | null;
  }[];
}[] = [
  {
    han: "one_han",
    items: [
      {
        name: "tanyao",
        notation: "777m234888p4568s 8s",
        three: "234555p3456788s 8s",
      },
      {
        name: "ipeiko",
        notation: "334455s555m*123p3z 3z",
        three: "334455s555p*123p3z 3z",
      },
      {
        name: "pinfu",
        notation: "45678p123s34599m 9p",
        three: "45678p123345s99m 9p",
      },
    ],
  },
  {
    han: "two_han",
    items: [
      {
        name: "sanshoku_doujun",
        notation: "7z123m123p123s678m 7z",
        three: null,
      },
      {
        name: "sanshoku_douko",
        notation: "666m666p66789s99m 6s",
        three: "111m111p11789s99p 1s",
      },
      {
        name: "sankantsu",
        notation: "567s9m 0880m 222p-2p= 3s-333s 9m",
        three: "567s9m 0110m 222p-2p= 3s-333s 9m",
      },
      {
        name: "shosangen",
        notation: "77666555z678s88m 8m",
        three: "77666555z678s99m 9m",
      },
      {
        name: "ikki_tsuukan",
        notation: "234m123456789s7z 7z",
        three: "234p123456789s7z 7z",
      },
      {
        name: "chanta",
        notation: "99123m123999p77z 9m",
        three: "99m123s123999p77z 9m",
      },
      {
        name: "toitoi",
        notation: "444m222s7z 44z-4z 99m-9m 7z",
        three: "444p222s7z 44z-4z 99m-9m 7z",
      },
      { name: "sananko", notation: "111m111444p34s11z 5s*" },
      {
        name: "chitoi",
        notation: "11448899m44p22s4z 4z",
        three: "1199m4488p2266s4z 4z",
      },
      { name: "honro", notation: "666222z999s1m 1p-11p 1m" },
    ],
  },
  {
    han: "three_han",
    items: [
      { name: "honiso", notation: "11222567p22233z 1p" },
      { name: "jyunchan", notation: "1112378p123999s 9p" },
      { name: "ryopee", notation: "223344s667788p6z 6z" },
    ],
  },
  {
    han: "six_han",
    items: [
      {
        name: "chiniso",
        notation: "2344466777999m 1m",
        three: "2344466777999p 1p",
      },
    ],
  },
  {
    han: "yakuman",
    items: [
      { name: "kokushi", notation: "19m19p19s1234567z 1m" },
      {
        name: "chulen",
        notation: "1112345678999m 2m",
        three: "1112345678999p 2p",
      },
      { name: "suanko", notation: "111m111444p333s1z 1z" },
      {
        name: "suukantsu",
        notation: "4s 2m-222m 2222p- 222s-2s 5555z- 4s",
        three: "4s 9m-999m 2222p- 222s-2s 5555z- 4s",
      },
      {
        name: "daisangen",
        notation: "555666777z678s5m 5m*",
        three: "555666777z678s5p 5p*",
      },
      { name: "daishushi", notation: "11122233344z22s 4z" },
      { name: "syoushushi", notation: "1112223344z333s 3z" },
      { name: "tsuiso", notation: "1133344477755z 5z" },
      { name: "ryuiso", notation: "22234666888s66z 2s" },
      { name: "chinroo", notation: "1119m111999p999s 9m" },
    ],
  },
  {
    han: "others",
    items: [{ name: "dice", notation: "1.2.3.4.5.6." }],
  },
];

interface YakuGroup {
  /** i18n key for the group label (e.g., "groups.one_han"). */
  labelKey: string;
  items: string[];
}

function buildExamples(players: Players) {
  const groups: YakuGroup[] = [];
  const values: Record<string, string> = {};
  for (const { han, items } of yakuSource) {
    const group: YakuGroup = { labelKey: `groups.${han}`, items: [] };
    for (const { name, notation, three = notation } of items) {
      const value = players === 3 ? three : notation;
      if (value === null) continue;
      const key = `yaku.${han}.${name}`;
      group.items.push(key);
      values[key] = value;
    }
    groups.push(group);
  }
  return { groups, values };
}

/** Example hands: how the menu groups them and the notation of each. */
export const yakuExamples = { 4: buildExamples(4), 3: buildExamples(3) };

interface ThemeOption {
  value: string;
  /** i18n key for the theme label. */
  labelKey: string;
}

export const themeOptions: ThemeOption[] = [
  { value: "monochrome", labelKey: "ui.monochrome" },
  { value: "colorful", labelKey: "ui.colorful" },
];

interface NotationExample {
  /** i18n key for the combination description. */
  combination: string;
  notation: string;
}

export const notationExamples: NotationExample[] = [
  { combination: "notation.manzu-examples", notation: "1m2m3m" },
  { combination: "notation.pinzu-aka-dora-examples", notation: "4p5p*6p" },
  { combination: "notation.souzu-fuuro-examples", notation: "6s7s-8s" },
  { combination: "notation.zipai-ka-kan-examples", notation: "1z1z1z-1z=" },
  { combination: "notation.zipai-an-kan-examples", notation: "0z7z7z0z" },
  // The hand, an open meld and the winning tile.
  { combination: "notation.space", notation: "5s5s 3z3z-3z 5s*" },
  { combination: "notation.big-gap-examples", notation: "1m2m3m5s5s*_5s" },
  { combination: "notation.dice-examples", notation: "1.2.3.4.5.6." },
];

export type NotationItem =
  | {
      type: "range";
      titleKey: string;
      start: string;
      end: string;
      suffix?: string;
    }
  | {
      type: "badges";
      titleKey: string;
      descriptionKey: string;
      badges: string[];
    }
  | {
      type: "badges-wrapped";
      titleKey: string;
      /** With `{{tiles}}` where the badges go. */
      descriptionKey: string;
      badges: string[];
    }
  | { type: "description"; titleKey: string; descriptionKey: string };

export const notationItems: NotationItem[] = [
  { type: "range", titleKey: "notation.manzu", start: "1m", end: "9m" },
  { type: "range", titleKey: "notation.pinzu", start: "1p", end: "9p" },
  { type: "range", titleKey: "notation.souzu", start: "1s", end: "9s" },
  {
    type: "range",
    titleKey: "notation.zipai",
    start: "1z",
    end: "7z",
    suffix: "（東南西北白発中）",
  },
  { type: "range", titleKey: "notation.dice", start: "1.", end: "6." },
  {
    type: "badges",
    titleKey: "notation.aka-dora",
    descriptionKey: "notation.explainOfAkaDora",
    badges: ["5m*", "5p*", "5s*"],
  },
  {
    type: "badges",
    titleKey: "notation.fuuro",
    descriptionKey: "notation.explainOfFuuro",
    badges: ["4m-", "6s-", "7z-"],
  },
  {
    type: "badges",
    titleKey: "notation.ka-kan",
    descriptionKey: "notation.explainOfKaKan",
    badges: ["2m=", "5s=", "1z="],
  },
  {
    type: "badges-wrapped",
    titleKey: "notation.an-kan",
    descriptionKey: "notation.explainOfAnKan",
    badges: ["0m", "0p", "0s", "0z"],
  },
  {
    type: "badges",
    titleKey: "notation.face-down",
    descriptionKey: "notation.explainOfFaceDown",
    badges: ["1z!", "5p*!"],
  },
  {
    type: "description",
    titleKey: "notation.space",
    descriptionKey: "notation.explainOfSpace",
  },
  {
    type: "description",
    titleKey: "notation.big-gap",
    descriptionKey: "notation.explainOfBigGap",
  },
];

export const DEFAULT_TILE_COLOR = "#AA7942";

export const PRESET_COLORS = [
  "#AA7942",
  "#0a22c0",
  "#409034",
  "#d4b83d",
  "#ba271a",
  "#51b2f8",
  "#c794e0",
  "#701c31",
  "#edbdde",
  "#c2d7cb",
  "#000000",
];
