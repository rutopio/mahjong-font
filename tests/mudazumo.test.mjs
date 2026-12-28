import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const source = (path, imports) =>
  loadSource(new URL(`../src/lib/${path}`, import.meta.url), { imports });

const notation = await source("mahjong-notation.ts");
const reader = await source("score-hand.ts", {
  "./mahjong-notation": notation,
});
const scorer = await source("score.ts", { "./score-hand": reader });
const input = await source("score-input.ts", {
  "./mahjong-notation": notation,
  "./score": scorer,
  "./score-hand": reader,
  "./tile-rows": await source("tile-rows.ts", {
    "@/lib/mahjong-notation": notation,
  }),
});
const { decodeScore } = await source("score-url.ts", {
  "./score": scorer,
  "./score-hand": reader,
  "./score-input": input,
});
const { MUDAZUMO_GROUPS, mudazumoScoreParam } =
  await source("mudazumo-hands.ts");
const hands = Array.from(MUDAZUMO_GROUPS, ({ hands }) => [...hands]).flat();

// Total points and yaku on record; the points are missing where no source has them.
const RECORD = {
  // 200 more than in the manga, which does not round each payment up.
  genesis: [
    90865195024359483499283685761351900n,
    "suukantsu tsuiso rinshan haku sananko dora",
  ],
  yggdrasil: [null, "tsuiso ryuiso"],
  nirvana: [null, "suanko chinroo"],
  hatsuHatsu: [null, "hatsu honiso"],
  finalRisingSun: [null, "kokushi"],
  emeraldGreen: [null, "ryuiso"],
  risingSun: [null, "kokushi"],
  balticFleet: [1583296743997800, "suukantsu chiniso dora"],
  siberianExpress: [null, "chulen"],
  trinity: [null, "daisangen"],
  logos: [null, "tsuiso"],
  thousandWinds: [null, "daishushi"],
  doubleThousandWinds: [null, "daishushi tsuiso"],
  ringOfNibelung: [null, "suukantsu"],
  gungnir: [96000, "daisangen tsuiso"],
  powerOfDreams: [32000, "chiniso ryopee ura_dora"],
  yaltaOne: [null, "suanko"],
  yaltaTwo: [null, "daisangen"],
  yaltaThree: [null, "daishushi"],
  blossomQuartet: [null, "suukantsu tsuiso"],
  halo: [null, "daishushi"],
  littleWind: [null, "syoushushi"],
  eclipse: [null, "kokushi"],
  cosmicCycler: [null, "suanko"],
  electrigger: [null, "suanko"],
  noseDiveTwo: [null, "chiihou"],
  balkenkreuzOne: [32000, "chulen"],
  balkenkreuzTwo: [2600, "riichi ippatsu"],
  designerChildren: [16000, "chitoi chiniso"],
  twins: [18000, "riichi ippatsu chitoi dora"],
  tannhauser: [1600, "chitoi"],
  meistersinger: [16000, "tanyao pinfu sanshoku_doujun ura_dora"],
  threeStrikes: [16000, "sanshoku_douko sananko dora"],
  dDay: [24000, "chiniso sananko dora"],
  patriot: [null, "chiniso"],
  apocalypseSevenPairs: [null, "honiso chitoi"],
  apocalypseBaiman: [16000, "chiniso ryopee"],
  kolkhoz: [24000, "double_riichi ippatsu ura_dora"],
  greif: [16000, "honro honiso haku chun"],
  panzerfaust: [8000, "sanshoku_douko dora"],
  noseDive: [12000, "ikki_tsuukan"],
  purge: [null, "chiniso tanyao pinfu ryopee"],
  declarationOfWar: [null, "sananko dora"],
  unionJack: [null, "sanshoku_douko"],
  valkyrie: [5200, "ikki_tsuukan dora"],
  pleiades: [null, "sanshoku_douko sananko dora"],
  lastChance: [null, "jyunchan sanshoku_doujun ipeiko"],
  tomahawk: [null, "riichi ippatsu"],
  cutieBlossom: [null, "rinshan"],
  revolutionaryBlossom: [null, "rinshan chun dora"],
  pirates: [null, "riichi dora"],
};

test("the manga's hands score the yaku and points on record", () => {
  assert.deepEqual(
    hands.map(({ id }) => id),
    Object.keys(RECORD)
  );
  for (const hand of hands) {
    const { settings } = decodeScore(
      mudazumoScoreParam(hand),
      hand.tiles,
      scorer.DEFAULT_CONDITIONS.rules
    );
    const { outcome, problem } = input.scoreInput(hand.tiles, settings);
    assert.ok(outcome?.score, `${hand.id}: ${JSON.stringify(problem)}`);
    const [points, yaku] = RECORD[hand.id];
    const names = Array.from(outcome.score.yaku, ({ key }) =>
      key.split(".").at(-1)
    );
    for (const name of yaku.split(" "))
      assert.ok(names.includes(name), `${hand.id} lacks ${name}: ${names}`);
    if (points)
      assert.equal(BigInt(outcome.score.total), BigInt(points), hand.id);
  }
});

test("every note of the manga page belongs to a hand", async () => {
  const { mudazumo } = JSON.parse(
    await readFile(new URL("../src/locales/ja.json", import.meta.url))
  );
  assert.deepEqual(
    Object.keys(mudazumo.notes),
    hands.filter(({ note }) => note).map(({ id }) => id)
  );
});
