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
      title: "麻雀牌図作成ツール | Mahjong Tile Image Generator",
      description:
        "牌譜から美しい麻雀牌の画像を作成。モノクロとカラーのテーマに対応し、OpenType 機能付きフォントで描画します。",
    },
    api: {
      title: "Image API | 麻雀牌図作成ツール",
      description:
        "牌譜を URL のパスに入れるだけで、そのまま埋め込める SVG 画像が得られます。配色テーマと色の省略時は既定値が適用されます。",
    },
    font: {
      title: "フォント | 麻雀牌図作成ツール",
      description:
        "OpenType 麻雀牌フォント 3 種類をダウンロード。インストール方法、ウェブへの埋め込み、CSS での 11 色の切り替えも説明します。",
    },
    about: {
      title: "このツールについて | 麻雀牌図作成ツール",
      description:
        "短い文字列で麻雀の牌図を作成し、点数を計算できるサイトです。",
    },
    mudazumo: {
      title: "ムダヅモ無き改革の珍牌譜 | 麻雀牌図作成ツール",
      description:
        "漫画『ムダヅモ無き改革』の珍しい牌譜を、牌図・役・点数付きで紹介。点数計算機でも開けます。",
    },
  },
  en: {
    home: {
      title: "Mahjong Tile Image Generator",
      description:
        "Create beautiful mahjong tile images with customizable notation. Supports monochrome and colorful themes.",
    },
    api: {
      title: "Image API | Mahjong Tile Image Generator",
      description:
        "Put a tile string in the URL path to get an SVG image you can embed directly. Omitted theme and color parameters use their defaults.",
    },
    font: {
      title: "Font | Mahjong Tile Image Generator",
      description:
        "Download three OpenType mahjong fonts, and see how to install them, embed them in a web page and switch between 11 tile colors in CSS.",
    },
    about: {
      title: "About | Mahjong Tile Image Generator",
      description:
        "A platform for drawing riichi mahjong hands and calculating their points, all from a short line of notation.",
    },
    mudazumo: {
      title:
        "The outlandish hands of Mudazumo Naki Kaikaku | Mahjong Tile Image Generator",
      description:
        "The most outlandish hands of the manga Mudazumo Naki Kaikaku, with tiles, yaku and points, ready to open in the calculator.",
    },
  },
  "zh-TW": {
    home: {
      title: "麻將牌圖產生器 | Mahjong Tile Image Generator",
      description:
        "用牌譜製作精美的麻將牌圖。支援單色與彩色主題，以 OpenType 機能字型描繪。",
    },
    api: {
      title: "Image API | 麻將牌圖產生器",
      description:
        "把牌譜放進網址路徑就能得到一張可直接內嵌的 SVG 圖片。配色主題與顏色省略時會套用預設值。",
    },
    font: {
      title: "字型 | 麻將牌圖產生器",
      description:
        "下載三款 OpenType 麻將字型，並了解如何安裝、嵌入網頁，以及用 CSS 切換 11 種牌色。",
    },
    about: {
      title: "關於 | 麻將牌圖產生器",
      description:
        "這是一個繪製麻將牌譜圖並計算點數的平台，用簡短的牌譜文字就能完成。",
    },
    mudazumo: {
      title: "小泉麻將傳說的奇葩牌譜 | 麻將牌圖產生器",
      description:
        "收集漫畫《ムダヅモ無き改革》的奇葩牌譜，附牌圖、役種與點數，並可用計算機開啟。",
    },
  },
  "zh-CN": {
    home: {
      title: "麻将牌图生成器 | Mahjong Tile Image Generator",
      description:
        "用牌谱制作精美的麻将牌图。支持单色与彩色主题，以 OpenType 机能字体描绘。",
    },
    api: {
      title: "Image API | 麻将牌图生成器",
      description:
        "把牌谱放进网址路径就能得到一张可直接内嵌的 SVG 图片。配色主题与颜色省略时会套用默认值。",
    },
    font: {
      title: "字体 | 麻将牌图生成器",
      description:
        "下载三款 OpenType 麻将字体，并了解如何安装、嵌入网页，以及用 CSS 切换 11 种牌色。",
    },
    about: {
      title: "关于 | 麻将牌图生成器",
      description:
        "这是一个绘制麻将牌谱图并计算点数的平台，用简短的牌谱文字就能完成。",
    },
    mudazumo: {
      title: "小泉麻将传说的奇葩牌谱 | 麻将牌图生成器",
      description:
        "收集漫画《ムダヅモ無き改革》的奇葩牌谱，附牌图、役种与点数，并可用计算器打开。",
    },
  },
  ko: {
    home: {
      title: "마작패 이미지 제작 도구 | Mahjong Tile Image Generator",
      description:
        "패보로 아름다운 마작패 이미지를 제작합니다. 흑백과 컬러 테마를 지원하며, OpenType 기능이 탑재된 폰트로 렌더링합니다.",
    },
    api: {
      title: "Image API | 마작패 이미지 제작 도구",
      description:
        "패보를 URL 경로에 넣으면 바로 삽입할 수 있는 SVG 이미지를 얻을 수 있습니다. 테마와 색상을 생략하면 기본값이 적용됩니다.",
    },
    font: {
      title: "글꼴 | 마작패 이미지 제작 도구",
      description:
        "OpenType 마작 글꼴 3종을 내려받고, 설치와 웹페이지 삽입, CSS로 11가지 패 색상을 바꾸는 방법을 알아보세요.",
    },
    about: {
      title: "소개 | 마작패 이미지 제작 도구",
      description:
        "짧은 패보 문자열로 마작 패보를 그리고 점수를 계산하는 플랫폼입니다.",
    },
    mudazumo: {
      title: "무다즈모 없는 개혁의 기상천외한 패보 | 마작패 이미지 제작 도구",
      description:
        "만화 《무다즈모 없는 개혁》의 기상천외한 패보를 패 그림, 역, 점수와 함께 소개합니다. 점수 계산기로도 열 수 있습니다.",
    },
  },
  fr: {
    home: {
      title: "Générateur d'images de tuiles de mahjong",
      description:
        "Créez de belles images de tuiles de mahjong à partir de notations personnalisables. Thèmes monochrome et couleur disponibles.",
    },
    api: {
      title: "Image API | Générateur d'images de tuiles de mahjong",
      description:
        "Insérez une notation de tuiles dans le chemin URL pour obtenir une image SVG intégrable. Les paramètres omis utilisent les valeurs par défaut.",
    },
    font: {
      title: "Police | Générateur d'images de tuiles de mahjong",
      description:
        "Téléchargez trois polices OpenType de mahjong et découvrez comment les installer, les intégrer à une page web et changer parmi 11 couleurs de tuiles en CSS.",
    },
    about: {
      title: "À propos | Générateur d'images de tuiles de mahjong",
      description:
        "Une plateforme pour dessiner des mains de riichi mahjong et en calculer les points, à partir d'une courte ligne de notation.",
    },
    mudazumo: {
      title:
        "Les mains délirantes de Mudazumo Naki Kaikaku | Générateur d'images de tuiles de mahjong",
      description:
        "Les mains les plus délirantes du manga Mudazumo Naki Kaikaku, avec tuiles, yaku et points, à ouvrir dans le calculateur.",
    },
  },
  de: {
    home: {
      title: "Mahjong-Stein-Bildgenerator",
      description:
        "Erstellen Sie schöne Mahjong-Stein-Bilder mit anpassbarer Notation. Unterstützt monochrome und farbige Designs.",
    },
    api: {
      title: "Image API | Mahjong-Stein-Bildgenerator",
      description:
        "Geben Sie eine Steinnotation im URL-Pfad ein, um ein einbettbares SVG-Bild zu erhalten. Fehlende Parameter verwenden Standardwerte.",
    },
    font: {
      title: "Schrift | Mahjong-Stein-Bildgenerator",
      description:
        "Drei OpenType-Mahjong-Schriften herunterladen, installieren, in Webseiten einbinden und per CSS zwischen 11 Steinfarben wechseln.",
    },
    about: {
      title: "Über | Mahjong-Stein-Bildgenerator",
      description:
        "Eine Plattform, die Riichi-Mahjong-Hände zeichnet und ihre Punkte berechnet, aus einer kurzen Zeile Notation.",
    },
    mudazumo: {
      title:
        "Die verrücktesten Hände aus Mudazumo Naki Kaikaku | Mahjong-Stein-Bildgenerator",
      description:
        "Die verrücktesten Hände des Mangas Mudazumo Naki Kaikaku mit Steinen, Yaku und Punkten, direkt im Rechner zu öffnen.",
    },
  },
  es: {
    home: {
      title: "Generador de imágenes de fichas de mahjong",
      description:
        "Crea hermosas imágenes de fichas de mahjong con notación personalizable. Compatible con temas monocromo y color.",
    },
    api: {
      title: "Image API | Generador de imágenes de fichas de mahjong",
      description:
        "Introduce una notación de fichas en la ruta URL para obtener una imagen SVG incrustable. Los parámetros omitidos usan valores predeterminados.",
    },
    font: {
      title: "Fuente | Generador de imágenes de fichas de mahjong",
      description:
        "Descarga tres fuentes OpenType de mahjong y descubre cómo instalarlas, insertarlas en una web y cambiar entre 11 colores de ficha con CSS.",
    },
    about: {
      title: "Acerca de | Generador de imágenes de fichas de mahjong",
      description:
        "Una plataforma para dibujar manos de riichi mahjong y calcular sus puntos a partir de una breve línea de notación.",
    },
    mudazumo: {
      title:
        "Las manos más disparatadas de Mudazumo Naki Kaikaku | Generador de imágenes de fichas de mahjong",
      description:
        "Las manos más disparatadas del manga Mudazumo Naki Kaikaku, con fichas, yaku y puntos, listas para abrir en la calculadora.",
    },
  },
  pt: {
    home: {
      title: "Gerador de imagens de peças de mahjong",
      description:
        "Crie belas imagens de peças de mahjong com notação personalizável. Suporta temas a preto e branco e colorido.",
    },
    api: {
      title: "Image API | Gerador de imagens de peças de mahjong",
      description:
        "Insira uma notação de peças no caminho do URL para obter uma imagem SVG incorporável. Parâmetros omitidos utilizam valores predefinidos.",
    },
    font: {
      title: "Fonte | Gerador de imagens de peças de mahjong",
      description:
        "Descarregue três fontes OpenType de mahjong e veja como instalá-las, incorporá-las numa página web e alternar entre 11 cores de peça com CSS.",
    },
    about: {
      title: "Sobre | Gerador de imagens de peças de mahjong",
      description:
        "Uma plataforma para desenhar mãos de riichi mahjong e calcular os seus pontos a partir de uma curta linha de notação.",
    },
    mudazumo: {
      title:
        "As mãos mais absurdas de Mudazumo Naki Kaikaku | Gerador de imagens de peças de mahjong",
      description:
        "As mãos mais absurdas do mangá Mudazumo Naki Kaikaku, com peças, yaku e pontos, prontas para abrir na calculadora.",
    },
  },
  nl: {
    home: {
      title: "Mahjong-stenen afbeeldinggenerator",
      description:
        "Maak prachtige afbeeldingen van mahjong-stenen met aanpasbare notatie. Ondersteunt zwart-wit en gekleurde thema's.",
    },
    api: {
      title: "Image API | Mahjong-stenen afbeeldinggenerator",
      description:
        "Voeg een steennotatie toe aan het URL-pad om een insluitbare SVG-afbeelding te krijgen. Weggelaten parameters gebruiken standaardwaarden.",
    },
    font: {
      title: "Lettertype | Mahjong-stenen afbeeldinggenerator",
      description:
        "Download drie OpenType-mahjonglettertypen en lees hoe u ze installeert, op een webpagina gebruikt en met CSS wisselt tussen 11 steenkleuren.",
    },
    about: {
      title: "Over | Mahjong-stenen afbeeldinggenerator",
      description:
        "Een platform om riichi-mahjonghanden te tekenen en hun punten te berekenen, met één korte regel notatie.",
    },
    mudazumo: {
      title:
        "De bizarste handen uit Mudazumo Naki Kaikaku | Mahjong-stenen afbeeldinggenerator",
      description:
        "De bizarste handen uit de manga Mudazumo Naki Kaikaku, met stenen, yaku en punten, direct te openen in de rekenmachine.",
    },
  },
  id: {
    home: {
      title: "Pembuat Gambar Batu Mahjong",
      description:
        "Buat gambar batu mahjong yang indah dengan notasi yang dapat disesuaikan. Mendukung tema monokrom dan warna.",
    },
    api: {
      title: "Image API | Pembuat Gambar Batu Mahjong",
      description:
        "Masukkan notasi batu di jalur URL untuk mendapatkan gambar SVG yang bisa disematkan. Parameter yang dihilangkan menggunakan nilai default.",
    },
    font: {
      title: "Font | Pembuat Gambar Batu Mahjong",
      description:
        "Unduh tiga font mahjong OpenType, serta lihat cara memasang, menyematkannya di halaman web, dan mengganti 11 warna batu dengan CSS.",
    },
    about: {
      title: "Tentang | Pembuat Gambar Batu Mahjong",
      description:
        "Platform untuk menggambar susunan riichi mahjong dan menghitung poinnya, cukup dari satu baris notasi singkat.",
    },
    mudazumo: {
      title:
        "Susunan tergila dari Mudazumo Naki Kaikaku | Pembuat Gambar Batu Mahjong",
      description:
        "Susunan tergila dari manga Mudazumo Naki Kaikaku, lengkap dengan ubin, yaku, dan poin, siap dibuka di kalkulator.",
    },
  },
  vi: {
    home: {
      title: "Công cụ tạo hình quân mạt chược",
      description:
        "Tạo hình ảnh quân mạt chược đẹp mắt với ký hiệu tùy chỉnh. Hỗ trợ chế độ đen trắng và màu.",
    },
    api: {
      title: "Image API | Công cụ tạo hình quân mạt chược",
      description:
        "Nhập chuỗi ký hiệu vào đường dẫn URL để nhận hình ảnh SVG có thể nhúng. Các tham số bỏ qua sẽ dùng giá trị mặc định.",
    },
    font: {
      title: "Phông chữ | Công cụ tạo hình quân mạt chược",
      description:
        "Tải ba phông chữ mạt chược OpenType, xem cách cài đặt, nhúng vào trang web và đổi giữa 11 màu quân bài bằng CSS.",
    },
    about: {
      title: "Giới thiệu | Công cụ tạo hình quân mạt chược",
      description:
        "Nền tảng vẽ bài riichi mạt chược và tính điểm, chỉ từ một dòng ký hiệu ngắn.",
    },
    mudazumo: {
      title:
        "Những tay bài kỳ quặc trong Mudazumo Naki Kaikaku | Công cụ tạo hình quân mạt chược",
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
