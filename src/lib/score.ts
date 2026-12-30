// Riichi scoring for four or three players. Red fives count, and different yakuman add up.

import {
  countTiles,
  type Hand,
  MAX_COPIES,
  type Meld,
  type Players,
  type TileKind,
} from "./score-hand";

export interface Rules {
  /**
   * Aotenjou: no mangan or yakuman ceiling. A yakuman is 13 han that the other
   * yaku and dora add to.
   */
  noLimit: boolean;
  /**
   * Koizumi, after the manga "Mudazumo Naki Kaikaku": aotenjou in which a tile
   * can have more than four copies. Only set together with `noLimit`.
   */
  koizumi: boolean;
  /** Tanyao counts in an open hand. */
  openTanyao: boolean;
  /** 4 han 30 fu and 3 han 60 fu become a mangan. */
  roundUpMangan: boolean;
  /** 13 han is a yakuman instead of a sanbaiman. */
  countedYakuman: boolean;
  /** Big four winds and the hardest waits are worth two yakuman. */
  doubleYakuman: boolean;
  /** A pair of the wind that is both round and seat is 4 fu, not 2. */
  doubleWindFu: boolean;
  /**
   * Three players: a self-draw simply lacks the share of the missing north
   * player. Otherwise the two who pay split that share.
   */
  tsumoLoss: boolean;
}

export interface Conditions {
  players: Players;
  tsumo: boolean;
  /** 0 east, 1 south, 2 west, 3 north. */
  roundWind: number;
  /** East is the dealer. */
  seatWind: number;
  riichi: "none" | "riichi" | "double";
  ippatsu: boolean;
  /** Haitei on a self-draw, houtei on a discard. */
  lastTile: boolean;
  rinshan: boolean;
  chankan: boolean;
  /** Tenhou for the dealer, chiihou otherwise. */
  firstTurn: boolean;
  doraIndicators: TileKind[];
  uraIndicators: TileKind[];
  /** North tiles set aside as dora, three players only. */
  kita: number;
  honba: number;
  /** Riichi deposits on the table, 1000 points each. */
  riichiSticks: number;
  rules: Rules;
}

export const DEFAULT_CONDITIONS: Conditions = {
  players: 4,
  tsumo: true,
  roundWind: 0,
  seatWind: 0,
  riichi: "none",
  ippatsu: false,
  lastTile: false,
  rinshan: false,
  chankan: false,
  firstTurn: false,
  doraIndicators: [],
  uraIndicators: [],
  kita: 0,
  honba: 0,
  riichiSticks: 0,
  rules: {
    noLimit: false,
    koizumi: false,
    openTanyao: true,
    roundUpMangan: false,
    countedYakuman: true,
    doubleYakuman: false,
    doubleWindFu: true,
    tsumoLoss: true,
  },
};

export type SituationalYaku =
  | "menzen_tsumo"
  | "riichi"
  | "double_riichi"
  | "ippatsu"
  | "haitei"
  | "houtei"
  | "rinshan"
  | "chankan"
  | "round_wind"
  | "seat_wind"
  | "haku"
  | "hatsu"
  | "chun"
  | "tenhou"
  | "chiihou"
  | "dora"
  | "aka_dora"
  | "ura_dora"
  | "kita";

export interface Yaku {
  /** i18n key. */
  key: string;
  /** 13 for a yakuman, 26 for a double one. */
  han: number;
}

export interface FuItem {
  type:
    | "base"
    | "sevenPairs"
    | "closedRon"
    | "tsumo"
    | "openPinfu"
    | "wait"
    | "pair"
    | "set";
  fu: number;
  /** Notation of the tiles that earn it. */
  tiles?: string;
}

export type Limit =
  "none" | "mangan" | "haneman" | "baiman" | "sanbaiman" | "yakuman";

/** Bigint because hands without a limit outgrow what a number holds exactly. */
export type Payment =
  | { type: "ron"; points: bigint }
  | { type: "all"; points: bigint }
  | { type: "split"; dealer: bigint; others: bigint };

export interface Score {
  yaku: Yaku[];
  han: number;
  /** Rounded up; 0 for a yakuman with fixed points, which does not use it. */
  fu: number;
  fuItems: FuItem[];
  limit: Limit;
  /** How many yakuman the hand is worth; 0 when it has none. */
  yakuman: number;
  /** Honba included, riichi deposits not. */
  payment: Payment;
  /** Everything the winner receives. */
  total: bigint;
}

export type ScoreOutcome =
  | { score: Score; hand: Hand; problem?: undefined }
  | { score?: undefined; hand: Hand; problem: "notWinning" | "noYaku" };

type TileSet = Meld;

interface Shape {
  sets: TileSet[];
  pair: TileKind;
}

type Wait = "open" | "closed" | "edge" | "pair" | "triplets";

const HONORS = 27;
const NORTH = 30;
const HAKU = 31;
const HATSU = 32;
const CHUN = 33;
const YAKUMAN_HAN = 13;

const number = (kind: TileKind) => kind % 9;
const isHonor = (kind: TileKind) => kind >= HONORS;
const isTerminal = (kind: TileKind) =>
  !isHonor(kind) && (number(kind) === 0 || number(kind) === 8);
const isOrphan = (kind: TileKind) => isHonor(kind) || isTerminal(kind);
const isGreen = (kind: TileKind) => [19, 20, 21, 23, 25, HATSU].includes(kind);

/**
 * Leaves out indicators that there is no tile left for, which happens when the
 * hand or the rules change after they were picked. `copies` are the hand's.
 */
export function possibleIndicators(
  copies: number[],
  {
    doraIndicators,
    uraIndicators,
    rules,
  }: Pick<Conditions, "doraIndicators" | "uraIndicators" | "rules">
) {
  if (rules.koizumi) return { doraIndicators, uraIndicators };
  const used = [...copies];
  const take = (kind: TileKind) => {
    const count = (used[kind] ?? 0) + 1;
    if (count > MAX_COPIES) return false;
    used[kind] = count;
    return true;
  };
  return {
    doraIndicators: doraIndicators.filter(take),
    uraIndicators: uraIndicators.filter(take),
  };
}

/** Which conditions this hand and the other conditions allow. */
export function allowedConditions(
  hand: Hand,
  winningTile: TileKind,
  conditions: Conditions
) {
  const closed = hand.melds.every((meld) => meld.concealed);
  const riichi = closed;
  const hasRiichi = riichi && conditions.riichi !== "none";
  const { koizumi } = conditions.rules;
  const norths = koizumi
    ? 0
    : (countTiles(hand)[NORTH] ?? 0) +
      [
        ...conditions.doraIndicators,
        ...(hasRiichi ? conditions.uraIndicators : []),
      ].filter((kind) => kind === NORTH).length;
  const maxKita =
    conditions.players === 3 ? Math.max(MAX_COPIES - norths, 0) : 0;
  const hasKita = Math.min(conditions.kita, maxKita) > 0;
  // A north set aside is replaced from the dead wall, as a quad is.
  const rinshan =
    conditions.tsumo &&
    (hasKita || hand.melds.some((meld) => meld.type === "quad"));
  // The other three copies are in the quad being robbed.
  const chankan =
    !conditions.tsumo && (koizumi || countTiles(hand)[winningTile] === 1);
  const firstTurn =
    conditions.tsumo && hand.melds.length === 0 && !hasRiichi && !hasKita;
  const usesRinshan = rinshan && conditions.rinshan;
  return {
    riichi,
    maxKita,
    // A quad or a north set aside ends ippatsu.
    ippatsu: hasRiichi && !usesRinshan,
    rinshan,
    chankan,
    firstTurn,
    lastTile:
      !usesRinshan &&
      !(chankan && conditions.chankan) &&
      !(firstTurn && conditions.firstTurn),
    uraIndicators: hasRiichi,
  };
}

function applyAllowed(
  hand: Hand,
  winningTile: TileKind,
  requested: Conditions
): Conditions {
  const conditions = {
    ...requested,
    ...possibleIndicators(countTiles(hand), requested),
  };
  const allowed = allowedConditions(hand, winningTile, conditions);
  return {
    ...conditions,
    kita: Math.min(conditions.kita, allowed.maxKita),
    riichi: allowed.riichi ? conditions.riichi : "none",
    ippatsu: allowed.ippatsu && conditions.ippatsu,
    rinshan: allowed.rinshan && conditions.rinshan,
    chankan: allowed.chankan && conditions.chankan,
    firstTurn: allowed.firstTurn && conditions.firstTurn,
    lastTile: allowed.lastTile && conditions.lastTile,
    uraIndicators: allowed.uraIndicators ? conditions.uraIndicators : [],
  };
}

export function doraFromIndicator(
  indicator: TileKind,
  players: Players = 4
): TileKind {
  // Without 2m to 8m, 9m follows 1m.
  if (players === 3 && indicator === 0) return 8;
  if (indicator >= HAKU) return HAKU + ((indicator - HAKU + 1) % 3);
  if (indicator >= HONORS) return HONORS + ((indicator - HONORS + 1) % 4);
  return indicator - number(indicator) + ((number(indicator) + 1) % 9);
}

/** Every way to split the concealed tiles into sets and one pair. */
function findShapes(concealed: TileKind[]): Shape[] {
  const counts = countTiles({ concealed, melds: [] });
  const shapes: Shape[] = [];
  const count = (kind: TileKind) => counts[kind] ?? 0;
  const take = (kinds: TileKind[], n: number) => {
    for (const kind of kinds) counts[kind] = count(kind) - n;
  };
  const visit = (kind: TileKind, sets: TileSet[], pair: TileKind) => {
    let next = kind;
    while (next < 34 && count(next) === 0) next++;
    if (next === 34) {
      shapes.push({ sets, pair });
      return;
    }
    if (count(next) >= 3) {
      take([next], 3);
      visit(
        next,
        [...sets, { type: "triplet", kind: next, concealed: true }],
        pair
      );
      take([next], -3);
    }
    if (
      !isHonor(next) &&
      number(next) <= 6 &&
      count(next + 1) > 0 &&
      count(next + 2) > 0
    ) {
      const run = [next, next + 1, next + 2];
      take(run, 1);
      visit(
        next,
        [...sets, { type: "sequence", kind: next, concealed: true }],
        pair
      );
      take(run, -1);
    }
  };
  for (let pair = 0; pair < 34; pair++) {
    if (count(pair) < 2) continue;
    take([pair], 2);
    visit(0, [], pair);
    take([pair], -2);
  }
  return shapes;
}

const yaku = (key: string, han: number): Yaku => ({ key: `yaku.${key}`, han });
const situational = (key: SituationalYaku, han: number): Yaku => ({
  key: `score.yaku.${key}`,
  han,
});
const yakuman = (key: string, double = false) =>
  yaku(`yakuman.${key}`, double ? YAKUMAN_HAN * 2 : YAKUMAN_HAN);

function situationalYaku(conditions: Conditions, closed: boolean): Yaku[] {
  const { tsumo } = conditions;
  const found: Yaku[] = [];
  if (conditions.riichi === "riichi") found.push(situational("riichi", 1));
  if (conditions.riichi === "double") {
    found.push(situational("double_riichi", 2));
  }
  if (conditions.ippatsu) found.push(situational("ippatsu", 1));
  if (tsumo && closed) found.push(situational("menzen_tsumo", 1));
  if (conditions.rinshan) found.push(situational("rinshan", 1));
  if (conditions.chankan) found.push(situational("chankan", 1));
  if (conditions.lastTile) {
    found.push(situational(tsumo ? "haitei" : "houtei", 1));
  }
  return found;
}

/** Yaku that depend only on which tiles there are. */
function tileYaku(
  kinds: TileKind[],
  closed: boolean,
  { openTanyao }: Rules
): Yaku[] {
  const found: Yaku[] = [];
  if ((closed || openTanyao) && kinds.every((kind) => !isOrphan(kind))) {
    found.push(yaku("one_han.tanyao", 1));
  }
  const suits = new Set(
    kinds.filter((kind) => !isHonor(kind)).map((kind) => Math.floor(kind / 9))
  );
  if (suits.size === 1) {
    found.push(
      kinds.some(isHonor)
        ? yaku("three_han.honiso", closed ? 3 : 2)
        : yaku("six_han.chiniso", closed ? 6 : 5)
    );
  }
  if (kinds.every(isOrphan)) found.push(yaku("two_han.honro", 2));
  return found;
}

function tileYakuman(kinds: TileKind[]): Yaku[] {
  const found: Yaku[] = [];
  if (kinds.every(isHonor)) found.push(yakuman("tsuiso"));
  if (kinds.every(isTerminal)) found.push(yakuman("chinroo"));
  if (kinds.every(isGreen)) found.push(yakuman("ryuiso"));
  return found;
}

/** The extra tile over 1112345678999, or null when it is another hand. */
function nineGatesExtra(counts: number[]): TileKind | null {
  const suit = counts.findIndex((count) => count > 0);
  if (suit < 0 || suit >= HONORS) return null;
  const start = suit - number(suit);
  const own = counts.slice(start, start + 9);
  const needed = (i: number) => (i === 0 || i === 8 ? 3 : 1);
  if (
    own.reduce((sum, count) => sum + count, 0) !== 14 ||
    own.some((count, i) => count < needed(i))
  ) {
    return null;
  }
  return start + own.findIndex((count, i) => count > needed(i));
}

function setYaku(
  { sets, pair }: Shape,
  wait: Wait,
  closed: boolean,
  { roundWind, seatWind, rules }: Conditions
): Yaku[] {
  const found: Yaku[] = [];
  const sequences = sets.filter((set) => set.type === "sequence");
  const triplets = sets.filter((set) => set.type !== "sequence");
  // More than one of a kind only without a limit on copies; each one counts.
  const countTriplets = (kind: TileKind) =>
    triplets.filter((set) => set.kind === kind).length;
  const hasTriplet = (kind: TileKind) => countTriplets(kind) > 0;
  const hasSequence = (kind: TileKind) =>
    sequences.some((set) => set.kind === kind);

  for (const [key, kind] of [
    ["round_wind", HONORS + roundWind],
    ["seat_wind", HONORS + seatWind],
    ["haku", HAKU],
    ["hatsu", HATSU],
    ["chun", CHUN],
  ] as const) {
    const han = countTriplets(kind);
    if (han > 0) found.push(situational(key, han));
  }

  if (
    closed &&
    sequences.length === 4 &&
    wait === "open" &&
    pairFu(pair, roundWind, seatWind, rules) === 0
  ) {
    found.push(yaku("one_han.pinfu", 1));
  }

  if (closed) {
    const perSequence = new Map<TileKind, number>();
    for (const { kind } of sequences) {
      perSequence.set(kind, (perSequence.get(kind) ?? 0) + 1);
    }
    const twins = [...perSequence.values()].reduce(
      (sum, count) => sum + Math.floor(count / 2),
      0
    );
    if (twins === 2) found.push(yaku("three_han.ryopee", 3));
    if (twins === 1) found.push(yaku("one_han.ipeiko", 1));
  }

  const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  if (numbers.some((n) => [n, n + 9, n + 18].every(hasSequence))) {
    found.push(yaku("two_han.sanshoku_doujun", closed ? 2 : 1));
  }
  if (numbers.some((n) => [n, n + 9, n + 18].every(hasTriplet))) {
    found.push(yaku("two_han.sanshoku_douko", 2));
  }
  if ([0, 9, 18].some((s) => [s, s + 3, s + 6].every(hasSequence))) {
    found.push(yaku("two_han.ikki_tsuukan", closed ? 2 : 1));
  }

  const outside =
    sequences.length > 0 &&
    isOrphan(pair) &&
    triplets.every((set) => isOrphan(set.kind)) &&
    sequences.every((set) => number(set.kind) === 0 || number(set.kind) === 6);
  if (outside) {
    found.push(
      isHonor(pair) || triplets.some((set) => isHonor(set.kind))
        ? yaku("two_han.chanta", closed ? 2 : 1)
        : yaku("three_han.jyunchan", closed ? 3 : 2)
    );
  }

  if (triplets.length === 4) found.push(yaku("two_han.toitoi", 2));
  if (triplets.filter((set) => set.concealed).length === 3) {
    found.push(yaku("two_han.sananko", 2));
  }
  if (sets.filter((set) => set.type === "quad").length === 3) {
    found.push(yaku("two_han.sankantsu", 2));
  }
  const dragons = [HAKU, HATSU, CHUN];
  if (
    dragons.filter(hasTriplet).length === 2 &&
    dragons.includes(pair) &&
    !hasTriplet(pair)
  ) {
    found.push(yaku("two_han.shosangen", 2));
  }
  return found;
}

function setYakuman(
  { sets, pair }: Shape,
  wait: Wait,
  { doubleYakuman }: Rules
): Yaku[] {
  const found: Yaku[] = [];
  const triplets = sets.filter((set) => set.type !== "sequence");
  const tripletKinds = [...new Set(triplets.map((set) => set.kind))];
  const winds = tripletKinds.filter(
    (kind) => kind >= HONORS && kind < HAKU
  ).length;
  if (triplets.filter((set) => set.concealed).length === 4) {
    found.push(yakuman("suanko", doubleYakuman && wait === "pair"));
  }
  if (tripletKinds.filter((kind) => kind >= HAKU).length === 3) {
    found.push(yakuman("daisangen"));
  }
  if (winds === 4) found.push(yakuman("daishushi", doubleYakuman));
  if (
    winds === 3 &&
    pair >= HONORS &&
    pair < HAKU &&
    !tripletKinds.includes(pair)
  ) {
    found.push(yakuman("syoushushi"));
  }
  if (sets.filter((set) => set.type === "quad").length === 4) {
    found.push(yakuman("suukantsu"));
  }
  return found;
}

function pairFu(
  pair: TileKind,
  roundWind: number,
  seatWind: number,
  { doubleWindFu }: Rules
): number {
  if (pair >= HAKU) return 2;
  const matches =
    (pair === HONORS + roundWind ? 1 : 0) +
    (pair === HONORS + seatWind ? 1 : 0);
  return 2 * (doubleWindFu ? matches : Math.min(matches, 1));
}

const tileText = (kind: TileKind, copies = 1) =>
  `${number(kind) + 1}${"mpsz"[Math.floor(kind / 9)]}`.repeat(copies);

function setFu(
  { sets, pair }: Shape,
  wait: Wait,
  winningTile: TileKind,
  closed: boolean,
  isPinfu: boolean,
  { tsumo, roundWind, seatWind, rules }: Conditions
): FuItem[] {
  const items: FuItem[] = [{ type: "base", fu: 20 }];
  if (closed && !tsumo) items.push({ type: "closedRon", fu: 10 });
  for (const set of sets) {
    if (set.type === "sequence") continue;
    const quad = set.type === "quad";
    items.push({
      type: "set",
      fu:
        2 *
        (set.concealed ? 2 : 1) *
        (isOrphan(set.kind) ? 2 : 1) *
        (quad ? 4 : 1),
      tiles: tileText(set.kind, quad ? 4 : 3),
    });
  }
  const fromPair = pairFu(pair, roundWind, seatWind, rules);
  if (fromPair > 0) {
    items.push({ type: "pair", fu: fromPair, tiles: tileText(pair, 2) });
  }
  if (wait === "closed" || wait === "edge" || wait === "pair") {
    items.push({ type: "wait", fu: 2, tiles: tileText(winningTile) });
  }
  if (tsumo && !isPinfu) items.push({ type: "tsumo", fu: 2 });
  // An open hand never scores 20 fu on a discard.
  if (!closed && !tsumo && items.length === 1) {
    items.push({ type: "openPinfu", fu: 2 });
  }
  return items;
}

function limitFor(
  han: number,
  fu: number,
  { countedYakuman, roundUpMangan }: Rules
): { limit: Limit; base: number } {
  if (han >= 13 && countedYakuman) return { limit: "yakuman", base: 8000 };
  if (han >= 11) return { limit: "sanbaiman", base: 6000 };
  if (han >= 8) return { limit: "baiman", base: 4000 };
  if (han >= 6) return { limit: "haneman", base: 3000 };
  const base = fu * 2 ** (2 + han);
  return han >= 5 || base >= (roundUpMangan ? 1920 : 2000)
    ? { limit: "mangan", base: 2000 }
    : { limit: "none", base };
}

export function pay(
  base: bigint,
  {
    tsumo,
    seatWind,
    honba,
    riichiSticks,
    players,
    rules,
  }: Pick<
    Conditions,
    "tsumo" | "seatWind" | "honba" | "riichiSticks" | "players"
  > & { rules: Pick<Rules, "tsumoLoss"> }
): { payment: Payment; total: bigint } {
  const isDealer = seatWind === 0;
  const deposits = BigInt(riichiSticks) * 1000n;
  // In halves, since two players may split the share of a third.
  const share = (halves: bigint, bonus: bigint) =>
    ((base * halves + 199n) / 200n) * 100n + BigInt(honba) * bonus;
  const isThree = players === 3;
  if (!tsumo) {
    const points = share(isDealer ? 12n : 8n, isThree ? 200n : 300n);
    return { payment: { type: "ron", points }, total: points + deposits };
  }
  const splitsNorth = isThree && !rules.tsumoLoss;
  const double = share(4n + (splitsNorth ? (isDealer ? 2n : 1n) : 0n), 100n);
  if (isDealer) {
    return {
      payment: { type: "all", points: double },
      total: double * BigInt(players - 1) + deposits,
    };
  }
  const single = share(splitsNorth ? 3n : 2n, 100n);
  return {
    payment: { type: "split", dealer: double, others: single },
    total: double + single * BigInt(players - 2) + deposits,
  };
}

/** Yaku that a yakuman already contains, for when the two add up. */
const CONTAINED_YAKU: Record<string, string[]> = {
  "yaku.yakuman.daisangen": [
    "score.yaku.haku",
    "score.yaku.hatsu",
    "score.yaku.chun",
    "yaku.two_han.shosangen",
  ],
  "yaku.yakuman.tsuiso": ["yaku.two_han.toitoi", "yaku.two_han.honro"],
  "yaku.yakuman.chinroo": ["yaku.two_han.toitoi", "yaku.two_han.honro"],
  "yaku.yakuman.daishushi": ["yaku.two_han.toitoi"],
  "yaku.yakuman.suanko": ["yaku.two_han.toitoi"],
  "yaku.yakuman.suukantsu": ["yaku.two_han.toitoi"],
  "yaku.yakuman.chulen": ["yaku.six_han.chiniso"],
  "yaku.yakuman.ryuiso": ["yaku.three_han.honiso"],
};

const sumHan = (items: Yaku[]) => items.reduce((sum, { han }) => sum + han, 0);

function buildScore(
  regular: Yaku[],
  yakumanFound: Yaku[],
  bonus: Yaku[],
  fuItems: FuItem[],
  conditions: Conditions
): Score | null {
  const { rules } = conditions;
  if (yakumanFound.length > 0 && !rules.noLimit) {
    const han = sumHan(yakumanFound);
    const count = han / YAKUMAN_HAN;
    return {
      yaku: yakumanFound,
      han,
      fu: 0,
      fuItems: [],
      limit: "yakuman",
      yakuman: count,
      ...pay(BigInt(8000 * count), conditions),
    };
  }
  if (regular.length + yakumanFound.length === 0) return null;
  const contained = new Set(
    yakumanFound.flatMap(({ key }) => CONTAINED_YAKU[key] ?? [])
  );
  const all = [
    ...yakumanFound,
    ...regular.filter(({ key }) => !contained.has(key)),
    ...bonus,
  ];
  const han = sumHan(all);
  const rawFu = fuItems.reduce((sum, item) => sum + item.fu, 0);
  const fu = rawFu === 25 ? 25 : Math.ceil(rawFu / 10) * 10;
  const { limit, base } = rules.noLimit
    ? { limit: "none" as const, base: BigInt(fu) << BigInt(han + 2) }
    : limitFor(han, fu, rules);
  return {
    yaku: all,
    han,
    fu,
    fuItems,
    limit,
    yakuman: limit === "yakuman" ? 1 : 0,
    ...pay(BigInt(base), conditions),
  };
}

/** The sets and waits the winning tile could have completed. */
function completions(
  shape: Shape,
  melds: Meld[],
  winningTile: TileKind,
  tsumo: boolean
): { shape: Shape; wait: Wait }[] {
  const results: { shape: Shape; wait: Wait }[] = [];
  const whole = { sets: [...shape.sets, ...melds], pair: shape.pair };
  if (shape.pair === winningTile) results.push({ shape: whole, wait: "pair" });
  shape.sets.forEach((set, index) => {
    if (set.type === "sequence") {
      const position = winningTile - set.kind;
      if (position < 0 || position > 2) return;
      const wait =
        position === 1
          ? "closed"
          : (position === 2 && number(set.kind) === 0) ||
              (position === 0 && number(set.kind) === 6)
            ? "edge"
            : "open";
      results.push({ shape: whole, wait });
    } else if (set.kind === winningTile) {
      // A triplet finished by a discard counts as open.
      const sets = whole.sets.map((other, i) =>
        i === index ? { ...other, concealed: tsumo } : other
      );
      results.push({ shape: { sets, pair: shape.pair }, wait: "triplets" });
    }
  });
  return results;
}

function isBetter(a: Score, b: Score | null): boolean {
  if (!b) return true;
  if (a.total !== b.total) return a.total > b.total;
  // Name the yakuman rather than an equal pile of han; only its fu is 0.
  if ((a.fu === 0) !== (b.fu === 0)) return a.fu === 0;
  return a.han > b.han || (a.han === b.han && a.fu > b.fu);
}

export function scoreHand(
  hand: Hand,
  winningTile: TileKind,
  requested: Conditions
): ScoreOutcome {
  const conditions = applyAllowed(hand, winningTile, requested);
  const { tsumo, rules } = conditions;
  const closed = hand.melds.every((meld) => meld.concealed);
  const counts = countTiles(hand);
  const kinds = counts.flatMap((count, kind) => (count > 0 ? [kind] : []));

  const luck = situationalYaku(conditions, closed);
  const luckYakuman = conditions.firstTurn
    ? [
        situational(
          conditions.seatWind === 0 ? "tenhou" : "chiihou",
          YAKUMAN_HAN
        ),
      ]
    : [];
  const countDora = (indicators: TileKind[]) =>
    indicators.reduce((sum, indicator) => {
      const dora = doraFromIndicator(indicator, conditions.players);
      return sum + (counts[dora] ?? 0) + (dora === NORTH ? conditions.kita : 0);
    }, 0);
  const bonus = [
    situational("dora", countDora(conditions.doraIndicators)),
    situational("aka_dora", hand.redFives),
    situational("kita", conditions.kita),
    situational("ura_dora", countDora(conditions.uraIndicators)),
  ].filter((item) => item.han > 0);

  let best: Score | null = null;
  let isWinning = false;
  const consider = (
    regular: Yaku[],
    yakumanFound: Yaku[],
    fuItems: FuItem[]
  ) => {
    isWinning = true;
    const score = buildScore(
      [...luck, ...regular],
      [...luckYakuman, ...yakumanFound],
      bonus,
      fuItems,
      conditions
    );
    if (score && isBetter(score, best)) best = score;
  };

  if (hand.melds.length === 0) {
    if (kinds.length === 13 && kinds.every(isOrphan)) {
      const waitedOnAll = rules.doubleYakuman && counts[winningTile] === 2;
      consider(
        [],
        [yakuman("kokushi", waitedOnAll)],
        [
          { type: "base", fu: 20 },
          tsumo ? { type: "tsumo", fu: 2 } : { type: "closedRon", fu: 10 },
          { type: "wait", fu: 2, tiles: tileText(winningTile) },
        ]
      );
    }
    if (kinds.length === 7 && counts.every((count) => count % 2 === 0)) {
      consider(
        [yaku("two_han.chitoi", 2), ...tileYaku(kinds, true, rules)],
        tileYakuman(kinds),
        [{ type: "sevenPairs", fu: 25 }]
      );
    }
  }

  const extra = hand.melds.length === 0 ? nineGatesExtra(counts) : null;
  const nineGates =
    extra === null
      ? []
      : [yakuman("chulen", rules.doubleYakuman && extra === winningTile)];
  for (const found of findShapes(hand.concealed)) {
    for (const { shape, wait } of completions(
      found,
      hand.melds,
      winningTile,
      tsumo
    )) {
      const fromSets = setYaku(shape, wait, closed, conditions);
      const isPinfu = fromSets.some((item) => item.key.endsWith(".pinfu"));
      consider(
        [...fromSets, ...tileYaku(kinds, closed, rules)],
        [
          ...setYakuman(shape, wait, rules),
          ...tileYakuman(kinds),
          ...nineGates,
        ],
        setFu(shape, wait, winningTile, closed, isPinfu, conditions)
      );
    }
  }

  if (best) return { score: best, hand };
  return { hand, problem: isWinning ? "noYaku" : "notWinning" };
}

/** Score the best reading; `winningTile` defaults to the last loose tile. */
export function scoreBestHand(
  hands: Hand[],
  winningTile: TileKind | null,
  conditions: Conditions
): ScoreOutcome & { winningTile: TileKind } {
  const outcomes = hands.map((hand) => {
    const tile =
      winningTile !== null && hand.concealed.includes(winningTile)
        ? winningTile
        : (hand.concealed.at(-1) ?? 0);
    return { ...scoreHand(hand, tile, conditions), winningTile: tile };
  });
  const rank = (outcome: ScoreOutcome) =>
    outcome.score
      ? outcome.score.total
      : outcome.problem === "noYaku"
        ? 0n
        : -1n;
  return outcomes.reduce((best, outcome) =>
    rank(outcome) > rank(best) ? outcome : best
  );
}
