const TRAILING_SLASHES_RE = /\/+$/;

export type Lang =
  | "ja"
  | "en"
  | "zh-TW"
  | "zh-CN"
  | "ko"
  | "fr"
  | "de"
  | "es"
  | "pt"
  | "nl"
  | "id"
  | "vi";
export type Page = "home" | "api" | "font" | "about" | "mudazumo";

export interface RouteMeta {
  lang: Lang;
  page: Page;
  /** Canonical path (no origin), e.g. "/" or "/en/api". */
  path: string;
}

interface Copy {
  title: string;
  description: string;
}

const COPY: Record<Lang, Record<Page, Copy>> = {
  ja: {
    home: {
      title:
        "麻雀牌図作成・点数計算ツール | Mahjong Hand Diagrams and Score Calculator",
      description:
        "牌譜を入力するだけで、麻雀の牌図を作成し、役・飜数・符・点数を計算できます。四人麻雀と三人麻雀に対応し、画像の保存や共有もできます。",
    },
    api: {
      title: "Image API | 麻雀牌図作成・点数計算ツール",
      description:
        "牌譜を URL に入れるだけで、埋め込める麻雀牌図を SVG・PNG・JPG で取得できます。配色、比率、幅、背景色も指定できます。",
    },
    font: {
      title: "フォント | 麻雀牌図作成・点数計算ツール",
      description:
        "OpenType 麻雀牌フォント 3 種類をダウンロード。インストール方法、ウェブへの埋め込み、CSS での 11 色の切り替えも説明します。",
    },
    about: {
      title: "このツールについて | 麻雀牌図作成・点数計算ツール",
      description:
        "短い文字列で麻雀の牌図を作成し、点数を計算できるサイトです。",
    },
    mudazumo: {
      title: "ムダヅモ無き改革の珍牌譜 | 麻雀牌図作成・点数計算ツール",
      description:
        "漫画『ムダヅモ無き改革』の珍しい牌譜を、牌図・役・点数付きで紹介。点数計算機でも開けます。",
    },
  },
  en: {
    home: {
      title: "Mahjong Hand Diagrams and Score Calculator",
      description:
        "Type a hand to draw its tiles and calculate its yaku, han, fu and points, for four or three players. Save it as an image or share the link.",
    },
    api: {
      title: "Image API | Mahjong Hand Diagrams and Score Calculator",
      description:
        "Put a tile string in a URL to get a mahjong hand as an SVG, PNG or JPG image to embed. Set its colors, proportions, width and background.",
    },
    font: {
      title: "Font | Mahjong Hand Diagrams and Score Calculator",
      description:
        "Download three OpenType mahjong fonts, and see how to install them, embed them in a web page and switch between 11 tile colors in CSS.",
    },
    about: {
      title: "About | Mahjong Hand Diagrams and Score Calculator",
      description:
        "A platform for drawing riichi mahjong hands and calculating their points, all from a short line of notation.",
    },
    mudazumo: {
      title:
        "The outlandish hands of Mudazumo Naki Kaikaku | Mahjong Hand Diagrams and Score Calculator",
      description:
        "The most outlandish hands of the manga Mudazumo Naki Kaikaku, with tiles, yaku and points, ready to open in the calculator.",
    },
  },
  "zh-TW": {
    home: {
      title: "麻將牌圖與點數計算 | Mahjong Hand Diagrams and Score Calculator",
      description:
        "輸入牌譜就能畫出麻將牌圖，並計算役種、飜數、符數與點數。支援四人與三人麻將，也能儲存成圖片或分享連結。",
    },
    api: {
      title: "Image API | 麻將牌圖與點數計算",
      description:
        "把牌譜放進網址，就能得到可直接嵌入的 SVG、PNG 或 JPG 麻將牌圖，並可指定配色、比例、寬度與背景色。",
    },
    font: {
      title: "字型 | 麻將牌圖與點數計算",
      description:
        "下載三款 OpenType 麻將字型，並了解如何安裝、嵌入網頁，以及用 CSS 切換 11 種牌色。",
    },
    about: {
      title: "關於 | 麻將牌圖與點數計算",
      description:
        "這是一個繪製麻將牌譜圖並計算點數的平台，用簡短的牌譜文字就能完成。",
    },
    mudazumo: {
      title: "小泉麻將傳說的奇葩牌譜 | 麻將牌圖與點數計算",
      description:
        "收集漫畫《ムダヅモ無き改革》的奇葩牌譜，附牌圖、役種與點數，並可用計算機開啟。",
    },
  },
  "zh-CN": {
    home: {
      title: "麻将牌图与点数计算 | Mahjong Hand Diagrams and Score Calculator",
      description:
        "输入牌谱就能画出麻将牌图，并计算役种、飜数、符数与点数。支持四人与三人麻将，也能保存成图片或分享链接。",
    },
    api: {
      title: "Image API | 麻将牌图与点数计算",
      description:
        "把牌谱放进网址，就能得到可直接嵌入的 SVG、PNG 或 JPG 麻将牌图，并可指定配色、比例、宽度与背景色。",
    },
    font: {
      title: "字体 | 麻将牌图与点数计算",
      description:
        "下载三款 OpenType 麻将字体，并了解如何安装、嵌入网页，以及用 CSS 切换 11 种牌色。",
    },
    about: {
      title: "关于 | 麻将牌图与点数计算",
      description:
        "这是一个绘制麻将牌谱图并计算点数的平台，用简短的牌谱文字就能完成。",
    },
    mudazumo: {
      title: "小泉麻将传说的奇葩牌谱 | 麻将牌图与点数计算",
      description:
        "收集漫画《ムダヅモ無き改革》的奇葩牌谱，附牌图、役种与点数，并可用计算器打开。",
    },
  },
  ko: {
    home: {
      title:
        "마작 패보 제작·점수 계산 도구 | Mahjong Hand Diagrams and Score Calculator",
      description:
        "패보를 입력하면 마작패 그림을 그리고 역, 판수, 부수와 점수를 계산합니다. 4인·3인 마작을 지원하며 이미지로 저장하거나 링크로 공유할 수 있습니다.",
    },
    api: {
      title: "Image API | 마작 패보 제작·점수 계산 도구",
      description:
        "패보를 URL에 넣으면 바로 삽입할 수 있는 SVG, PNG, JPG 마작패 이미지를 얻을 수 있습니다. 색상, 비율, 너비, 배경색도 지정할 수 있습니다.",
    },
    font: {
      title: "글꼴 | 마작 패보 제작·점수 계산 도구",
      description:
        "OpenType 마작 글꼴 3종을 내려받고, 설치와 웹페이지 삽입, CSS로 11가지 패 색상을 바꾸는 방법을 알아보세요.",
    },
    about: {
      title: "소개 | 마작 패보 제작·점수 계산 도구",
      description:
        "짧은 패보 문자열로 마작 패보를 그리고 점수를 계산하는 플랫폼입니다.",
    },
    mudazumo: {
      title:
        "무다즈모 없는 개혁의 기상천외한 패보 | 마작 패보 제작·점수 계산 도구",
      description:
        "만화 《무다즈모 없는 개혁》의 기상천외한 패보를 패 그림, 역, 점수와 함께 소개합니다. 점수 계산기로도 열 수 있습니다.",
    },
  },
  fr: {
    home: {
      title: "Diagrammes et calcul de points de mahjong",
      description:
        "Saisissez une main pour dessiner ses tuiles et calculer ses yaku, han, fu et points, à quatre ou trois joueurs. Enregistrez-la en image ou partagez le lien.",
    },
    api: {
      title: "Image API | Diagrammes et calcul de points de mahjong",
      description:
        "Placez une notation dans une URL pour obtenir une main de mahjong en SVG, PNG ou JPG à intégrer. Couleurs, proportions, largeur et fond sont réglables.",
    },
    font: {
      title: "Police | Diagrammes et calcul de points de mahjong",
      description:
        "Téléchargez trois polices OpenType de mahjong et découvrez comment les installer, les intégrer à une page web et changer parmi 11 couleurs de tuiles en CSS.",
    },
    about: {
      title: "À propos | Diagrammes et calcul de points de mahjong",
      description:
        "Une plateforme pour dessiner des mains de riichi mahjong et en calculer les points, à partir d'une courte ligne de notation.",
    },
    mudazumo: {
      title:
        "Les mains délirantes de Mudazumo Naki Kaikaku | Diagrammes et calcul de points de mahjong",
      description:
        "Les mains les plus délirantes du manga Mudazumo Naki Kaikaku, avec tuiles, yaku et points, à ouvrir dans le calculateur.",
    },
  },
  de: {
    home: {
      title: "Mahjong-Hände zeichnen und Punkte berechnen",
      description:
        "Gib eine Hand ein, um ihre Steine zu zeichnen und Yaku, Han, Fu und Punkte zu berechnen, für vier oder drei Spieler. Als Bild speichern oder als Link teilen.",
    },
    api: {
      title: "Image API | Mahjong-Hände zeichnen und Punkte berechnen",
      description:
        "Eine Notation in der URL ergibt eine Mahjong-Hand als SVG, PNG oder JPG zum Einbetten. Farben, Seitenverhältnis, Breite und Hintergrund sind wählbar.",
    },
    font: {
      title: "Schrift | Mahjong-Hände zeichnen und Punkte berechnen",
      description:
        "Drei OpenType-Mahjong-Schriften herunterladen, installieren, in Webseiten einbinden und per CSS zwischen 11 Steinfarben wechseln.",
    },
    about: {
      title: "Über | Mahjong-Hände zeichnen und Punkte berechnen",
      description:
        "Eine Plattform, die Riichi-Mahjong-Hände zeichnet und ihre Punkte berechnet, aus einer kurzen Zeile Notation.",
    },
    mudazumo: {
      title:
        "Die verrücktesten Hände aus Mudazumo Naki Kaikaku | Mahjong-Hände zeichnen und Punkte berechnen",
      description:
        "Die verrücktesten Hände des Mangas Mudazumo Naki Kaikaku mit Steinen, Yaku und Punkten, direkt im Rechner zu öffnen.",
    },
  },
  es: {
    home: {
      title: "Diagramas y calculadora de puntos de mahjong",
      description:
        "Escribe una mano para dibujar sus fichas y calcular sus yaku, han, fu y puntos, para cuatro o tres jugadores. Guárdala como imagen o comparte el enlace.",
    },
    api: {
      title: "Image API | Diagramas y calculadora de puntos de mahjong",
      description:
        "Pon una notación en una URL y obtén una mano de mahjong en SVG, PNG o JPG para insertar. Puedes elegir colores, proporción, ancho y fondo.",
    },
    font: {
      title: "Fuente | Diagramas y calculadora de puntos de mahjong",
      description:
        "Descarga tres fuentes OpenType de mahjong y descubre cómo instalarlas, insertarlas en una web y cambiar entre 11 colores de ficha con CSS.",
    },
    about: {
      title: "Acerca de | Diagramas y calculadora de puntos de mahjong",
      description:
        "Una plataforma para dibujar manos de riichi mahjong y calcular sus puntos a partir de una breve línea de notación.",
    },
    mudazumo: {
      title:
        "Las manos más disparatadas de Mudazumo Naki Kaikaku | Diagramas y calculadora de puntos de mahjong",
      description:
        "Las manos más disparatadas del manga Mudazumo Naki Kaikaku, con fichas, yaku y puntos, listas para abrir en la calculadora.",
    },
  },
  pt: {
    home: {
      title: "Diagramas e calculadora de pontos de mahjong",
      description:
        "Escreva uma mão para desenhar as peças e calcular os yaku, han, fu e pontos, para quatro ou três jogadores. Guarde-a como imagem ou partilhe a ligação.",
    },
    api: {
      title: "Image API | Diagramas e calculadora de pontos de mahjong",
      description:
        "Coloque uma notação num URL e obtenha uma mão de mahjong em SVG, PNG ou JPG para incorporar. Pode escolher cores, proporção, largura e fundo.",
    },
    font: {
      title: "Fonte | Diagramas e calculadora de pontos de mahjong",
      description:
        "Descarregue três fontes OpenType de mahjong e veja como instalá-las, incorporá-las numa página web e alternar entre 11 cores de peça com CSS.",
    },
    about: {
      title: "Sobre | Diagramas e calculadora de pontos de mahjong",
      description:
        "Uma plataforma para desenhar mãos de riichi mahjong e calcular os seus pontos a partir de uma curta linha de notação.",
    },
    mudazumo: {
      title:
        "As mãos mais absurdas de Mudazumo Naki Kaikaku | Diagramas e calculadora de pontos de mahjong",
      description:
        "As mãos mais absurdas do mangá Mudazumo Naki Kaikaku, com peças, yaku e pontos, prontas para abrir na calculadora.",
    },
  },
  nl: {
    home: {
      title: "Mahjonghanden tekenen en punten berekenen",
      description:
        "Typ een hand om de stenen te tekenen en de yaku, han, fu en punten te berekenen, voor vier of drie spelers. Sla de hand op als afbeelding of deel de link.",
    },
    api: {
      title: "Image API | Mahjonghanden tekenen en punten berekenen",
      description:
        "Zet een notatie in een URL en krijg een mahjonghand als SVG, PNG of JPG om in te sluiten. Kleuren, verhouding, breedte en achtergrond zijn instelbaar.",
    },
    font: {
      title: "Lettertype | Mahjonghanden tekenen en punten berekenen",
      description:
        "Download drie OpenType-mahjonglettertypen en lees hoe u ze installeert, op een webpagina gebruikt en met CSS wisselt tussen 11 steenkleuren.",
    },
    about: {
      title: "Over | Mahjonghanden tekenen en punten berekenen",
      description:
        "Een platform om riichi-mahjonghanden te tekenen en hun punten te berekenen, met één korte regel notatie.",
    },
    mudazumo: {
      title:
        "De bizarste handen uit Mudazumo Naki Kaikaku | Mahjonghanden tekenen en punten berekenen",
      description:
        "De bizarste handen uit de manga Mudazumo Naki Kaikaku, met stenen, yaku en punten, direct te openen in de rekenmachine.",
    },
  },
  id: {
    home: {
      title: "Diagram dan Kalkulator Poin Mahjong",
      description:
        "Ketik susunan untuk menggambar batunya dan menghitung yaku, han, fu, dan poinnya, untuk empat atau tiga pemain. Simpan sebagai gambar atau bagikan tautannya.",
    },
    api: {
      title: "Image API | Diagram dan Kalkulator Poin Mahjong",
      description:
        "Masukkan notasi ke URL untuk mendapatkan gambar susunan mahjong SVG, PNG, atau JPG yang bisa disematkan. Warna, rasio, lebar, dan latar dapat diatur.",
    },
    font: {
      title: "Font | Diagram dan Kalkulator Poin Mahjong",
      description:
        "Unduh tiga font mahjong OpenType, serta lihat cara memasang, menyematkannya di halaman web, dan mengganti 11 warna batu dengan CSS.",
    },
    about: {
      title: "Tentang | Diagram dan Kalkulator Poin Mahjong",
      description:
        "Platform untuk menggambar susunan riichi mahjong dan menghitung poinnya, cukup dari satu baris notasi singkat.",
    },
    mudazumo: {
      title:
        "Susunan tergila dari Mudazumo Naki Kaikaku | Diagram dan Kalkulator Poin Mahjong",
      description:
        "Susunan tergila dari manga Mudazumo Naki Kaikaku, lengkap dengan ubin, yaku, dan poin, siap dibuka di kalkulator.",
    },
  },
  vi: {
    home: {
      title: "Vẽ bài và tính điểm mạt chược",
      description:
        "Nhập một tay bài để vẽ các quân và tính yaku, han, fu cùng số điểm, cho bốn hoặc ba người chơi. Lưu thành hình ảnh hoặc chia sẻ liên kết.",
    },
    api: {
      title: "Image API | Vẽ bài và tính điểm mạt chược",
      description:
        "Đặt chuỗi ký hiệu vào URL để nhận hình bài mạt chược dạng SVG, PNG hoặc JPG có thể nhúng. Có thể chọn màu, tỉ lệ, chiều rộng và màu nền.",
    },
    font: {
      title: "Phông chữ | Vẽ bài và tính điểm mạt chược",
      description:
        "Tải ba phông chữ mạt chược OpenType, xem cách cài đặt, nhúng vào trang web và đổi giữa 11 màu quân bài bằng CSS.",
    },
    about: {
      title: "Giới thiệu | Vẽ bài và tính điểm mạt chược",
      description:
        "Nền tảng vẽ bài riichi mạt chược và tính điểm, chỉ từ một dòng ký hiệu ngắn.",
    },
    mudazumo: {
      title:
        "Những tay bài kỳ quặc trong Mudazumo Naki Kaikaku | Vẽ bài và tính điểm mạt chược",
      description:
        "Những tay bài kỳ quặc nhất của manga Mudazumo Naki Kaikaku, kèm quân bài, yaku và điểm, mở được trong máy tính điểm.",
    },
  },
};

export const OG_LOCALE: Record<Lang, string> = {
  ja: "ja_JP",
  en: "en_US",
  "zh-TW": "zh_TW",
  "zh-CN": "zh_CN",
  ko: "ko_KR",
  fr: "fr_FR",
  de: "de_DE",
  es: "es_ES",
  pt: "pt_PT",
  nl: "nl_NL",
  id: "id_ID",
  vi: "vi_VN",
};

export const HREFLANG: Record<Lang, string> = {
  ja: "ja",
  en: "en",
  "zh-TW": "zh-Hant",
  "zh-CN": "zh-Hans",
  ko: "ko",
  fr: "fr",
  de: "de",
  es: "es",
  pt: "pt",
  nl: "nl",
  id: "id",
  vi: "vi",
};

const IMAGE_ALT: Record<Lang, string> = {
  ja: "麻雀牌の画像、牌譜：",
  en: "Mahjong tile diagram, notation: ",
  "zh-TW": "麻雀牌圖，牌譜：",
  "zh-CN": "麻将牌图，牌谱：",
  ko: "마작패 이미지, 패보: ",
  fr: "Diagramme de tuiles de mahjong, notation : ",
  de: "Mahjong-Steindiagramm, Notation: ",
  es: "Diagrama de fichas de mahjong, notación: ",
  pt: "Diagrama de peças de mahjong, notação: ",
  nl: "Mahjong-steendiagram, notatie: ",
  id: "Diagram batu mahjong, notasi: ",
  vi: "Sơ đồ quân mạt chược, ký hiệu: ",
};

export function imageAltFor(lang: Lang, tile: string): string {
  return `${IMAGE_ALT[lang]}${tile}`;
}

const PREFIX: Record<Lang, string> = {
  ja: "",
  en: "/en",
  "zh-TW": "/zh_tw",
  "zh-CN": "/zh_cn",
  ko: "/ko",
  fr: "/fr",
  de: "/de",
  es: "/es",
  pt: "/pt",
  nl: "/nl",
  id: "/id",
  vi: "/vi",
};

export const LANGS: Lang[] = [
  "ja",
  "en",
  "zh-TW",
  "zh-CN",
  "ko",
  "fr",
  "de",
  "es",
  "pt",
  "nl",
  "id",
  "vi",
];

export function pathFor(lang: Lang, page: Page): string {
  const base = page === "home" ? "/" : `/${page}`;
  const prefix = PREFIX[lang];
  if (!prefix) return base;
  return page === "home" ? prefix : `${prefix}${base}`;
}

export function resolveRoute(pathname: string): RouteMeta {
  const p =
    pathname.length > 1 ? pathname.replace(TRAILING_SLASHES_RE, "") : pathname;
  let lang: Lang = "ja";
  let bare = p;
  for (const l of LANGS) {
    const prefix = PREFIX[l];
    if (prefix && (p === prefix || p.startsWith(`${prefix}/`))) {
      lang = l;
      bare = p.slice(prefix.length) || "/";
      break;
    }
  }
  const page =
    (["api", "font", "about", "mudazumo"] as const).find(
      (name) => bare === `/${name}`
    ) ?? "home";
  return { lang, page, path: pathFor(lang, page) };
}

export function metaFor(route: RouteMeta): Copy {
  return COPY[route.lang][route.page];
}

const SITE_NAME = COPY.en.home.title;

/** What the site is, for search engines; only its home pages say so. */
export function structuredData(
  origin: string,
  { lang, page, path }: RouteMeta
) {
  if (page !== "home") return null;
  const { title, description } = COPY[lang].home;
  const name = title.split(" | ")[0];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: `${origin}/`,
        name: SITE_NAME,
        alternateName: COPY.ja.home.title.split(" | ")[0],
        inLanguage: LANGS.map((code) => HREFLANG[code]),
      },
      {
        "@type": "WebApplication",
        "@id": `${origin}${path}#app`,
        url: `${origin}${path}`,
        name,
        description,
        inLanguage: HREFLANG[lang],
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        isPartOf: { "@id": `${origin}/#website` },
      },
    ],
  };
}
