// The hands of the manga "Mudazumo Naki Kaikaku", as notation and points settings.
// No source spells out most hands tile by tile: unless `recorded`, the tiles are
// made up to fit the yaku, the wait and the points that are on record.

/** Rule digits in the order of score-url.ts. */
const RULES = {
  normal: "01010110",
  double: "01011110",
  noLimit: "11010110",
  koizumi: "11010111",
};

interface Player {
  ja: string;
  en: string;
}

export interface MudazumoHand {
  id: string;
  name: string;
  english: string;
  player: Player;
  tiles: string;
  /** Points settings as in a link, without the tab and the rules. */
  score: string;
  rules?: keyof typeof RULES;
  recorded?: boolean;
  /** The manga's own total, where it is not what the calculator says. */
  points?: bigint;
  /** Has a text in `mudazumo.notes`. */
  note?: boolean;
}

export interface MudazumoGroup {
  id: "impossible" | "yakuman" | "signature";
  hands: MudazumoHand[];
}

const KOIZUMI = { ja: "小泉ジュンイチロー", en: "Junichiro Koizumi" };
const MAO = { ja: "毛沢東", en: "Mao Zedong" };
const PUTIN = { ja: "ウラジーミル・プーチン", en: "Vladimir Putin" };
const BENEDICT = { ja: "ベネディクト16世", en: "Benedict XVI" };
const TAIZO = { ja: "杉村タイゾー", en: "Taizo Sugimura" };
const SANADA = { ja: "真田又次郎", en: "Matajiro Sanada" };
const WAGNER = { ja: "リヒャルト・ワーグナー", en: "Richard Wagner" };
const MENGELE = { ja: "ヨーゼフ・メンゲレ", en: "Josef Mengele" };
const SKORZENY = { ja: "オットー・スコルツェニー", en: "Otto Skorzeny" };
const RUDEL = { ja: "ハンス・ウルリッヒ・ルーデル", en: "Hans-Ulrich Rudel" };
const BUSH = { ja: "ジョージ・W・ブッシュ", en: "George W. Bush" };
const PAPA_BUSH = { ja: "パパ・ブッシュ", en: "Papa Bush" };
const HITLER = { ja: "アドルフ・ヒトラー", en: "Adolf Hitler" };
const STALIN = { ja: "ヨシフ・スターリン", en: "Joseph Stalin" };
const INUI = { ja: "乾怜視", en: "Reiji Inui" };
const YALTA = { ja: "ヤルタ三首脳", en: "The Yalta three" };
const USAGI = { ja: "蒼井うさぎ", en: "Usagi Aoi" };

export const MUDAZUMO_GROUPS: MudazumoGroup[] = [
  {
    id: "impossible",
    hands: [
      {
        id: "genesis",
        name: "天地創世（ビギニング・オブ・ザ・コスモス）",
        english: "Beginning of the Cosmos",
        player: KOIZUMI,
        tiles: "5555z 5555z 5555z 5z-555z 55z",
        score: "rinshan.d7z7z7z7z",
        rules: "koizumi",
        recorded: true,
        points: 90865195024359483499283685761351700n,
        note: true,
      },
      {
        id: "yggdrasil",
        name: "字一色緑一色（ユグドラシル）",
        english: "Yggdrasil",
        player: MAO,
        tiles: "66666666666z 6z-66z",
        score: "ron.s1",
        rules: "koizumi",
        recorded: true,
        note: true,
      },
      {
        id: "nirvana",
        name: "清老頭四暗刻単騎（ニルヴァーナ）",
        english: "Nirvana",
        player: { ja: "ダライ・ラマ14世", en: "The 14th Dalai Lama" },
        tiles: "11111111111111p",
        score: "ron.s1",
        rules: "koizumi",
        recorded: true,
        note: true,
      },
      {
        id: "hatsuHatsu",
        name: "發發ホンイツ",
        english: "Hatsu Hatsu Honitsu",
        player: MAO,
        tiles: "234s678s88s666666z",
        score: "ron.s1.w8s",
        rules: "koizumi",
        note: true,
      },
      {
        id: "finalRisingSun",
        name: "ファイナルライジングサン",
        english: "Final Rising Sun",
        player: KOIZUMI,
        tiles: "19m19p19s1234567z_9s",
        score: "ron.s1.w9s",
        rules: "double",
        note: true,
      },
      {
        id: "emeraldGreen",
        name: "緑一色（エメラルド・グリーン）",
        english: "Emerald Green",
        player: KOIZUMI,
        tiles: "22334s666s888s66z_4s",
        score: "s1.w4s",
        note: true,
      },
    ],
  },
  {
    id: "yakuman",
    hands: [
      {
        id: "risingSun",
        name: "国士無双十三面（ライジングサン）",
        english: "Rising Sun",
        player: KOIZUMI,
        tiles: "19m19p19s1234567z_1p",
        score: "s1.w1p",
        rules: "double",
        recorded: true,
        note: true,
      },
      {
        id: "balticFleet",
        name: "バルチックフリート",
        english: "Baltic Fleet",
        player: PUTIN,
        tiles: "2222s 4444s 6666s 9s-999s 77s",
        score: "ron.s1.d1s3s3s5s8s.h1",
        rules: "noLimit",
        note: true,
      },
      {
        id: "siberianExpress",
        name: "九蓮宝燈（シベリアンエクスプレス）",
        english: "Siberian Express",
        player: PUTIN,
        tiles: "1112345678999p_5p",
        score: "ron.s1.w5p",
        rules: "double",
      },
      {
        id: "trinity",
        name: "大三元（サントリニテ）",
        english: "Sainte Trinité",
        player: BENEDICT,
        tiles: "666777z222m3m 5z-555z _3m",
        score: "s1.rinshan.w3m",
        note: true,
      },
      {
        id: "logos",
        name: "字一色（ロゴス）",
        english: "Logos",
        player: BENEDICT,
        tiles: "111555666z77z44z_4z",
        score: "ron.s1.w4z",
        note: true,
      },
      {
        id: "thousandWinds",
        name: "裸単騎大四喜（サウザンドウインド）",
        english: "Thousand Winds",
        player: TAIZO,
        tiles: "1z-11z 2z-22z 3z-33z 4z-44z 2p_2p",
        score: "ron.s1.w2p",
        rules: "double",
        recorded: true,
        note: true,
      },
      {
        id: "doubleThousandWinds",
        name: "裸単騎大四喜字一色（ダブルサウザンドウインド）",
        english: "Double Thousand Winds",
        player: TAIZO,
        tiles: "1z-11z 2z-22z 3z-33z 4z-44z 6z_6z",
        score: "ron.s1.w6z",
        rules: "double",
        recorded: true,
      },
      {
        id: "ringOfNibelung",
        name: "四槓子（リングオブニーベルング）",
        english: "Ring of the Nibelung",
        player: WAGNER,
        tiles: "2m-222m 3p-333p 8s-888s 7777z 9m_9m",
        score: "ron.s1.w9m",
        note: true,
      },
      {
        id: "gungnir",
        name: "字一色大三元（グングニル）",
        english: "Gungnir",
        player: HITLER,
        tiles: "6z-666z 5555z 7z-77z 333z4z_4z",
        score: "ron.w4z",
        note: true,
      },
      {
        id: "powerOfDreams",
        name: "大竹林（パワーオブドリームス）",
        english: "Power of Dreams",
        player: KOIZUMI,
        tiles: "2233445566778s_8s",
        score: "ron.s1.riichi.u4s.w8s",
        note: true,
      },
      {
        id: "yaltaOne",
        name: "三家和（ヤルティックキャノン）①",
        english: "Yaltic Cannon 1",
        player: YALTA,
        tiles: "333m777p222s555s9p_9p",
        score: "ron.s1.w9p",
        rules: "double",
        note: true,
      },
      {
        id: "yaltaTwo",
        name: "三家和（ヤルティックキャノン）②",
        english: "Yaltic Cannon 2",
        player: YALTA,
        tiles: "5z-55z 6z-66z 777z44m78p_9p",
        score: "ron.s2.w9p",
      },
      {
        id: "yaltaThree",
        name: "三家和（ヤルティックキャノン）③",
        english: "Yaltic Cannon 3",
        player: YALTA,
        tiles: "1z-11z 2z-22z 3z-33z 444z9p_9p",
        score: "ron.s3.w9p",
        rules: "double",
      },
      {
        id: "blossomQuartet",
        name: "嶺上開花四重奏（ブロッサムカルテット）",
        english: "Blossom Quartet",
        player: USAGI,
        tiles: "1z-111z 2z-222z 6z-666z 7z-777z 5z_5z",
        score: "s1.rinshan.w5z",
      },
      {
        id: "halo",
        name: "大四喜（ヘイロー）",
        english: "HALO",
        player: { ja: "奥村", en: "Okumura" },
        tiles: "1z-11z 2z-22z 3z-33z 44z55p_4z",
        score: "ron.s1.w4z",
        rules: "double",
        note: true,
      },
      {
        id: "littleWind",
        name: "小四喜（リトル・ウインド）",
        english: "Little Wind",
        player: KOIZUMI,
        tiles: "111222333z44z67m_8m",
        score: "ron.s1.w8m",
      },
      {
        id: "eclipse",
        name: "準国士無双（エクリプス）",
        english: "Eclipse",
        player: SANADA,
        tiles: "199m19p19s124567z_3z",
        score: "ron.s1.w3z",
      },
      {
        id: "cosmicCycler",
        name: "ツモり四暗刻（コズミックサイクラー）",
        english: "Cosmic Cycler",
        player: { ja: "谷垣サダカズ", en: "Sadakazu Tanigaki" },
        tiles: "111m444p777s99m22z_2z",
        score: "s2.w2z",
      },
      {
        id: "electrigger",
        name: "四暗刻（エレクトリッガー）",
        english: "Electrigger",
        player: INUI,
        tiles: "222m888m555p33s77s_7s",
        score: "s1.w7s",
        note: true,
      },
      {
        id: "noseDiveTwo",
        name: "急降下爆撃II（ノーズダイブボンバーツヴァイ）",
        english: "Nosedive Bomber Zwei",
        player: RUDEL,
        tiles: "234567m345p88s67s_5s",
        score: "s1.firstTurn.w5s",
      },
      {
        id: "balkenkreuzOne",
        name: "鉄十字砲火（バルケンクロイツ）①",
        english: "Balkenkreuz 1",
        player: SKORZENY,
        tiles: "1112345678999p_2p",
        score: "ron.s1.riichi.w2p",
        note: true,
      },
    ],
  },
  {
    id: "signature",
    hands: [
      {
        id: "balkenkreuzTwo",
        name: "鉄十字砲火（バルケンクロイツ）②",
        english: "Balkenkreuz 2",
        player: RUDEL,
        tiles: "234567m345s34p77z_2p",
        score: "ron.s2.riichi.ippatsu.w2p",
      },
      {
        id: "designerChildren",
        name: "清一七対子（デザインドチルドレン）",
        english: "Designer Children",
        player: MENGELE,
        tiles: "1122445577889p_9p",
        score: "ron.s1.w9p",
        note: true,
      },
      {
        id: "twins",
        name: "七対子（双子はどこだ）",
        english: "Where Are the Twins?",
        player: MENGELE,
        tiles: "1133m4477p2266s3z_3z",
        score: "ron.riichi.ippatsu.d2m.w3z",
      },
      {
        id: "tannhauser",
        name: "七対子（タンホイザー）",
        english: "Tannhäuser",
        player: WAGNER,
        tiles: "1133m4477p2266s3z_3z",
        score: "ron.s1.w3z",
      },
      {
        id: "meistersinger",
        name: "断么平和三色裏三（マイスタージンガー）",
        english: "Meistersinger",
        player: WAGNER,
        tiles: "34m234p234567s88s_2m",
        score: "ron.s1.riichi.ippatsu.u7s1m.w2m",
      },
      {
        id: "threeStrikes",
        name: "三色三暗刻ドラ3（スリーストライクアウト）",
        english: "Three Strikes, You're Out",
        player: BUSH,
        tiles: "333m333p333s78s99m_6s",
        score: "ron.s1.riichi.ippatsu.d2m.w6s",
        note: true,
      },
      {
        id: "dDay",
        name: "清一三暗刻ドラ4（D-DAY）",
        english: "D-Day",
        player: BUSH,
        tiles: "111333555p78p99p_9p",
        score: "ron.s1.d2p7p.w9p",
      },
      {
        id: "patriot",
        name: "パトリオットツモ",
        english: "Patriot Tsumo",
        player: BUSH,
        tiles: "2p-34p 5p-67p 8p-88p 34p99p_5p",
        score: "s1.w5p",
        note: true,
      },
      {
        id: "apocalypseSevenPairs",
        name: "地獄の黙示録（アポカリプス・ナウ）①",
        english: "Apocalypse Now 1",
        player: PAPA_BUSH,
        tiles: "113355779m2266z_9m",
        score: "ron.s1.w9m",
      },
      {
        id: "apocalypseBaiman",
        name: "地獄の黙示録（アポカリプス・ナウ）②",
        english: "Apocalypse Now 2",
        player: PAPA_BUSH,
        tiles: "1112233445566s_1s",
        score: "ron.s1.w1s",
      },
      {
        id: "kolkhoz",
        name: "コルホーズリーチ",
        english: "Kolkhoz Riichi",
        player: PUTIN,
        tiles: "123456s99s88s555z_9s",
        score: "ron.s1.double.ippatsu.u8s3s.w9s",
      },
      {
        id: "greif",
        name: "混老頭（オペレーショングライフ）",
        english: "Operation Greif",
        player: SKORZENY,
        tiles: "9p 5z-55z 7z-77z 3z-33z 4z-44z _9p",
        score: "s1.w9p",
      },
      {
        id: "panzerfaust",
        name: "三色同刻（オペレーションパンツァーファウスト）",
        english: "Operation Panzerfaust",
        player: SKORZENY,
        tiles: "444m444p13s99s 4s-44s _2s",
        score: "ron.s1.d3s.w2s",
      },
      {
        id: "noseDive",
        name: "一気通貫（ノーズダイブボンバー）",
        english: "Nosedive Bomber",
        player: RUDEL,
        tiles: "12345679s111z55p_8s",
        score: "ron.s1.d4z.w8s",
      },
      {
        id: "purge",
        name: "大粛清（ポリティカルパージ）",
        english: "Political Purge",
        player: STALIN,
        tiles: "3344555566778p_8p",
        score: "ron.s1.w8p",
      },
      {
        id: "declarationOfWar",
        name: "三暗刻ドラ6（対日宣戦布告）",
        english: "Declaration of War on Japan",
        player: STALIN,
        tiles: "222m666s999p34p77z_5p",
        score: "ron.s1.d1m5s.w5p",
      },
      {
        id: "unionJack",
        name: "三色同刻（ユニオンジャック）",
        english: "Union Jack",
        player: { ja: "ウィンストン・チャーチル", en: "Winston Churchill" },
        tiles: "444m444p444s67m99p_8m",
        score: "ron.s1.w8m",
        note: true,
      },
      {
        id: "valkyrie",
        name: "戦乙女（ワルキューレ）",
        english: "Valkyrie",
        player: { ja: "イゾルデ", en: "Isolde" },
        tiles: "12346789p234m11s_5p",
        score: "ron.s1.d1m.w5p",
      },
      {
        id: "pleiades",
        name: "三色三暗刻ドラ4（プレアデススタークラスター）",
        english: "Pleiades Star Cluster",
        player: { ja: "鳩山ユキヲ", en: "Yukio Hatoyama" },
        tiles: "777m777p777s45m66s_3m",
        score: "ron.s1.d6m3m.w3m",
        note: true,
      },
      {
        id: "lastChance",
        name: "純全三色一盃口（ラストチャンス）",
        english: "Last Chance",
        player: INUI,
        tiles: "112233m123p12s99p_3s",
        score: "ron.s1.w3s",
      },
      {
        id: "tomahawk",
        name: "立直一発（トマホークアタック）",
        english: "Tomahawk Attack",
        player: SANADA,
        tiles: "234m345p678s99m55z_5z",
        score: "ron.s1.riichi.ippatsu.w5z",
        note: true,
      },
      {
        id: "cutieBlossom",
        name: "嶺上開花（キューティーブロッサム）",
        english: "Cutie Blossom",
        player: USAGI,
        tiles: "234m567p88s45s 6666m _3s",
        score: "s1.rinshan.w3s",
        note: true,
      },
      {
        id: "revolutionaryBlossom",
        name: "紅中嶺上開花（レボリューショナリーブロッサム）",
        english: "Revolutionary Blossom",
        player: { ja: "江青", en: "Jiang Qing" },
        tiles: "222m567p88s45s 7z-777z _3s",
        score: "s1.rinshan.d1m.w3s",
      },
      {
        id: "pirates",
        name: "立直ドラ3（パイレーツオブアフリカン）",
        english: "Pirates of African",
        player: { ja: "海賊頭領", en: "The pirate captain" },
        tiles: "234p567s999s67m33p_8m",
        score: "ron.s1.riichi.d8s.w8m",
      },
    ],
  },
];

/** The points settings of a link that opens a hand on the points tab. */
export const mudazumoScoreParam = ({ score, rules = "normal" }: MudazumoHand) =>
  `tab.${score}.o${RULES[rules]}`;
