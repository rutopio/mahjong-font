import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const source = (path, imports) =>
  loadSource(new URL(`../src/lib/${path}`, import.meta.url), { imports });

const notation = await source("mahjong-notation.ts");
const reader = await source("score-hand.ts", {
  "./mahjong-notation": notation,
});
const scorer = await source("score.ts", { "./score-hand": reader });
const tileRows = await source("tile-rows.ts", {
  "@/lib/mahjong-notation": notation,
});
const {
  arrangeInput,
  arrangeRows,
  moveLooseTile,
  moveMeld,
  INITIAL_SCORE_SETTINGS,
} = await source("score-input.ts", {
  "./mahjong-notation": notation,
  "./score": scorer,
  "./score-hand": reader,
  "./tile-rows": tileRows,
});
const { yakuExamples } = await source("constants.ts");
const { DEFAULT_CONDITIONS, scoreBestHand } = scorer;

const EAST = 0;
const kind = (text) => "mpsz".indexOf(text[1]) * 9 + Number(text[0]) - 1;

function score(text, { win, rules, ...conditions } = {}) {
  const reading = reader.readHand(text, conditions.players, rules?.koizumi);
  assert.ok(reading.hands, `${text}: ${JSON.stringify(reading.problem)}`);
  return scoreBestHand(reading.hands, win ? kind(win) : null, {
    ...DEFAULT_CONDITIONS,
    // Hands below are won off a non-dealer discard unless they say otherwise.
    tsumo: false,
    seatWind: 1,
    ...conditions,
    rules: { ...DEFAULT_CONDITIONS.rules, ...rules },
  });
}

const summary = (outcome) => [
  outcome.score?.han,
  outcome.score?.fu,
  Number(outcome.score?.total),
];
const names = (outcome) =>
  Array.from(outcome.score?.yaku ?? [], ({ key }) => key.split(".").at(-1));

test("every example hand of the site scores the yaku it is listed under", () => {
  for (const players of [4, 3]) {
    for (const [key, text] of Object.entries(yakuExamples[players].values)) {
      const name = key.split(".").at(-1);
      if (name === "dice") continue;
      const outcome = score(text, { players });
      const label = `${players} players, ${key}`;
      assert.ok(outcome.score, `${label}: ${outcome.problem}`);
      assert.ok(names(outcome).includes(name), `${label}: ${names(outcome)}`);
    }
  }
  assert.ok(!("yaku.two_han.sanshoku_doujun" in yakuExamples[3].values));
});

test("han, fu and points of known hands", () => {
  const pinfu = "234567m345p678s99p";
  const riichi = { win: "8s", riichi: "riichi", ippatsu: true };
  const openTanyao = "234m66345s567p 2p-34p";
  for (const [text, conditions, expected] of [
    [pinfu, { win: "8s" }, [1, 30, 1000]],
    [pinfu, { win: "8s", tsumo: true }, [2, 20, 1500]],
    [pinfu, { win: "8s", seatWind: EAST }, [1, 30, 1500]],
    [pinfu, { ...riichi, doraIndicators: [kind("8p")] }, [5, 30, 8000]],
    [pinfu, { ...riichi, doraIndicators: [kind("2m")] }, [4, 30, 7700]],
    [
      pinfu,
      {
        ...riichi,
        doraIndicators: [kind("2m")],
        rules: { roundUpMangan: true },
      },
      [4, 30, 8000],
    ],
    [pinfu, { win: "8s", honba: 2, riichiSticks: 1 }, [1, 30, 2600]],
    ["1144m8899m44p22s44z", {}, [2, 25, 1600]],
    ["1144m8899m44p22s44z", { tsumo: true }, [3, 25, 3200]],
    [openTanyao, { win: "5s" }, [1, 30, 1000]],
    ["123m456p789s22p777z", { win: "1m" }, [1, 40, 1300]],
    ["234m567p22s 0990p 777z", { win: "2m" }, [1, 70, 2300]],
  ]) {
    assert.deepEqual(summary(score(text, conditions)), expected, text);
  }
  assert.equal(
    score(openTanyao, { win: "5s", rules: { openTanyao: false } }).problem,
    "noYaku"
  );
});

test("payments split by who wins and how", () => {
  const { pay } = scorer;
  const plain = {
    players: 4,
    honba: 0,
    riichiSticks: 0,
    rules: { tsumoLoss: true },
  };
  const payment = (base, conditions) => ({
    ...pay(base, { ...plain, ...conditions }).payment,
  });
  assert.deepEqual(payment(2000n, { tsumo: true, seatWind: EAST }), {
    type: "all",
    points: 4000n,
  });
  assert.deepEqual(payment(2000n, { tsumo: true, seatWind: 1, honba: 1 }), {
    type: "split",
    dealer: 4100n,
    others: 2100n,
  });
  assert.deepEqual(payment(8000n, { tsumo: false, seatWind: EAST }), {
    type: "ron",
    points: 48000n,
  });
});

// Worked examples whose hands and answers other sites publish.
test("examples from the Japanese Wikipedia article on scoring", () => {
  // https://ja.wikipedia.org/wiki/麻雀の得点計算
  const dealer = { seatWind: EAST };
  const riichi = { riichi: "riichi" };
  const tsumo = { tsumo: true };
  for (const [text, conditions, expected] of [
    [
      "55677m234p66p567s_6m",
      { ...dealer, ...riichi, ...tsumo, doraIndicators: [kind("8p")] },
      [4, 30, 11700],
    ],
    [
      "123789p3467899s_2s",
      { ...riichi, ...tsumo, ippatsu: true, uraIndicators: [kind("3m")] },
      [4, 20, 5200],
    ],
    [
      "456789p34578s22z_6s",
      {
        ...dealer,
        ...riichi,
        doraIndicators: [kind("7s")],
        uraIndicators: [kind("6p")],
      },
      [4, 30, 11600],
    ],
    [
      "123p3z_3z 1s-23s 4s-56s 7s-89s",
      { doraIndicators: [kind("1s")] },
      [2, 30, 2000],
    ],
    [
      "223344s77p5m1177z_5m",
      { ...dealer, ...tsumo, roundWind: 1, doraIndicators: [kind("9s")] },
      [3, 25, 4800],
    ],
    // 110 fu from a single yaku.
    ["345p11z55z_5z 0110m 0110s", dealer, [1, 110, 5300]],
    // The reading with three colors beats the one with pinfu.
    ["2234455m234s234p_3m", {}, [4, 40, 8000]],
  ]) {
    assert.deepEqual(summary(score(text, conditions)), expected, text);
  }

  const limit = (text, conditions) => {
    const { score: result } = score(text, conditions);
    return [result.han, Number(result.total)];
  };
  assert.deepEqual(
    limit("333m777p88p111s77z_7z", {
      ...dealer,
      ...riichi,
      roundWind: 1,
      doraIndicators: [kind("6p")],
      uraIndicators: [kind("8m")],
    }),
    [9, 24000]
  );
  assert.deepEqual(limit("12p99p666z777z_3p 5z-55z", {}), [13, 32000]);
  assert.deepEqual(limit("111s99s555z666z77z_9s", {})[0], 13);
  assert.deepEqual(limit("1122337788999s_9s", tsumo)[0], 14);
  const fourQuads = "0110z 0220z 0330z 0440z 6z_6z";
  assert.equal(limit(fourQuads, {})[1], 128000);
  assert.equal(limit(fourQuads, dealer)[1], 192000);

  const { fuItems } = score("77z12p666z_3p 9m-99m 8p-888p", tsumo).score;
  assert.equal(
    fuItems.reduce((sum, { fu }) => sum + fu, 0),
    46
  );
});

test("examples from the English Wikipedia and Majandofu", () => {
  // https://en.wikipedia.org/wiki/Japanese_mahjong_scoring_rules leaves the
  // sequences open; https://majandofu.com/ca-mahjong-fu-points
  const wikipedia = "123m456p789s222z5z_5z";
  const threeTriplets = "77z666z123p999m22s_2s";
  const middleWait = "11p12345m555z333s_3m";
  const openPinfu = "88s34m567p234s_2m 2p-34p";
  for (const [text, conditions, expected] of [
    [wikipedia, { tsumo: true }, [2, 40, 2700]],
    [wikipedia, {}, [1, 50, 1600]],
    [threeTriplets, { tsumo: true }, [4, 50, 8000]],
    [threeTriplets, { tsumo: true, seatWind: EAST }, [4, 50, 12000]],
    [middleWait, {}, [1, 50, 1600]],
    [middleWait, { seatWind: EAST }, [1, 50, 2400]],
    [openPinfu, {}, [2, 30, 2000]],
    [openPinfu, { seatWind: EAST }, [2, 30, 2900]],
  ]) {
    assert.deepEqual(summary(score(text, conditions)), expected, text);
  }
});

test("aotenjou examples from the Japanese Wikipedia", () => {
  // https://ja.wikipedia.org/wiki/青天井ルール
  const rules = { noLimit: true };
  const south = { roundWind: 1, seatWind: 1, riichi: "riichi" };
  for (const [text, conditions, expected] of [
    [
      "123p999p777z6z_6z 0550z",
      {
        seatWind: 2,
        riichi: "riichi",
        ippatsu: true,
        doraIndicators: [kind("8p"), kind("8p")],
        uraIndicators: [kind("8p"), kind("8p")],
      },
      // The article leaves this one unrounded: 48318382080.
      [25, 90, 48318382100],
    ],
    [
      "345m34p5p*4455s88s3s_3s",
      { seatWind: EAST, riichi: "riichi", tsumo: true },
      [8, 20, 123000],
    ],
    ["111m22p666p222z88s_8s", south, [7, 60, 122900]],
    // A yakuman counts as 13 han that other yaku add to.
    ["111m22p666p222z88s_8s", { ...south, tsumo: true }, [17, 50, 104857600]],
    ["11m222p666p444s88s_8s", { tsumo: true }, [14, 40, 10485900]],
  ]) {
    assert.deepEqual(
      summary(score(text, { ...conditions, rules })),
      expected,
      text
    );
  }
  // 52 han and 40 fu, beyond what a number holds exactly.
  const { payment, total } = scorer.pay(40n << 54n, {
    tsumo: true,
    seatWind: EAST,
    players: 4,
    honba: 0,
    riichiSticks: 0,
    rules: { tsumoLoss: true },
  });
  assert.equal(payment.points, 1441151880758558800n);
  assert.equal(total, 4323455642275676400n);
});

test("koizumi rules lift the limit of four copies", () => {
  const rules = { noLimit: true, koizumi: true };
  // "Tenchi Sousei" of the manga: 18 white dragons with four indicators.
  const white = "5555z 5555z 5555z 5z-555z 55z";
  const creation = score(white, {
    tsumo: true,
    rinshan: true,
    doraIndicators: Array(4).fill(kind("7z")),
    rules,
  });
  assert.deepEqual(names(creation).sort(), [
    "dora",
    "haku",
    "rinshan",
    "sananko",
    "suukantsu",
    "tsuiso",
  ]);
  assert.equal(creation.score.han, 105);
  assert.equal(creation.score.fu, 140);
  // The article's points are those of a discard: the loser pays for it all.
  const discard = { tsumo: false, seatWind: 1, players: 4, honba: 0 };
  assert.equal(
    scorer.pay(140n << 107n, {
      ...discard,
      riichiSticks: 0,
      rules: { tsumoLoss: true },
    }).total,
    90865195024359483499283685761351700n
  );

  // Every triplet of a dragon counts, as in "Hatsu Hatsu Honitsu" with six.
  const hatsu = score("666666z123m456m99m", { rules });
  assert.deepEqual(
    Array.from(hatsu.score.yaku, ({ key, han }) => [
      key.split(".").at(-1),
      han,
    ]),
    [
      ["hatsu", 2],
      ["honiso", 3],
    ]
  );
  const allGreen = names(score("66666666666666z", { tsumo: true, rules }));
  for (const name of ["ryuiso", "tsuiso", "suanko"]) {
    assert.ok(allGreen.includes(name), name);
  }

  // Three triplets of one dragon are not three dragons, nor two and a pair.
  assert.ok(!names(score("55555555566677z", { rules })).includes("daisangen"));
  assert.ok(
    !names(score("55555666z234m234p", { win: "2p", rules })).includes(
      "shosangen"
    )
  );
  assert.ok(
    !names(score("11111222333z234m", { win: "2m", rules })).includes(
      "syoushushi"
    )
  );
  assert.ok(names(score("222333444z111z66z", { rules })).includes("daishushi"));
});

test("hands of the manga that koizumi rules come from", () => {
  // https://ja.wikipedia.org/wiki/ムダヅモ無き改革 gives the yaku and points; the
  // tiles are made up to match them.
  const dora = (text) => text.split(" ").map(kind);
  const lucky = { riichi: "riichi", ippatsu: true };
  const dealer = { seatWind: EAST };
  for (const [name, text, conditions, han, total] of [
    ["Tannhäuser", "1133m4477p2266s3z_3z", {}, 2, 1600],
    [
      "Where are the twins",
      "1133m4477p2266s3z_3z",
      { ...lucky, ...dealer, doraIndicators: dora("2m") },
      6,
      18000,
    ],
    [
      "Meistersinger",
      "34m234p234567s88s_2m",
      { ...lucky, uraIndicators: dora("7s 1m") },
      9,
      16000,
    ],
    ["Designer children", "1122445577889p_9p", {}, 8, 16000],
    [
      "Operation Greif",
      "9p 5z-55z 7z-77z 3z-33z 4z-44z _9p",
      { tsumo: true },
      8,
      16000,
    ],
    [
      "Operation Panzerfaust",
      "444m444p13s99s 4s-44s _2s",
      { doraIndicators: dora("3s") },
      5,
      8000,
    ],
    ["Balkenkreuz, Skorzeny", "1112345678999p_2p", {}, 13, 32000],
    ["Balkenkreuz, Rudel", "234567m345p34s77z_2s", lucky, 2, 2600],
    [
      "Three strikes out",
      "333m333p333s78s99m_6s",
      { ...lucky, doraIndicators: dora("2m") },
      9,
      16000,
    ],
    [
      "D-Day",
      "111333555p78p99p_9p",
      { doraIndicators: dora("2p 7p") },
      12,
      24000,
    ],
    [
      "Valkyrie",
      "12346789p234m11s_5p",
      { doraIndicators: dora("1m") },
      3,
      5200,
    ],
    ["Gungnir", "6z-666z 5555z 7z-77z 333z4z_4z", dealer, 26, 96000],
  ]) {
    const outcome = score(text, conditions);
    assert.deepEqual(
      [outcome.score?.han, Number(outcome.score?.total)],
      [han, total],
      `${name}: ${names(outcome)}`
    );
  }

  // Under aotenjou.
  const rules = { noLimit: true, koizumi: true };
  assert.deepEqual(
    summary(score("19m19p19s1234567z_1m", { ...dealer, rules })),
    [13, 40, 7864400]
  );
  const fleet = score("2222s 4444s 6666s 9s-999s 77s", {
    doraIndicators: dora("1s 3s 3s 5s 8s"),
    honba: 1,
    rules,
  });
  assert.deepEqual(names(fleet).sort(), [
    "chiniso",
    "dora",
    "sananko",
    "suukantsu",
  ]);
  // 300 of the article's points are only explained by one honba.
  assert.deepEqual(summary(fleet), [40, 90, 1583296743997800]);

  // Triple yakuman, since a pair wait on four concealed triplets is double.
  for (const text of ["111999m111p999s1s_1s", "555666777z222m3m_3m"]) {
    const { yakuman } = score(text, { rules: { doubleYakuman: true } }).score;
    assert.equal(yakuman, 3, text);
  }
});

test("a fifth copy is reported before the hand is complete", () => {
  const problem = (text, ...rest) => ({
    ...reader.readHand(text, ...rest).problem,
  });
  assert.deepEqual(problem("11111m"), { type: "fiveOfAKind" });
  assert.deepEqual(problem("5555p5p*"), { type: "fiveOfAKind" });
  assert.deepEqual(problem("0880m 8m"), { type: "fiveOfAKind" });
  assert.deepEqual(problem("11111m", 4, true), { type: "tooFew", tiles: 9 });
  // Every line has its own four.
  assert.deepEqual([...reader.findExtraCopies("1111m\n1111m")], []);
  assert.deepEqual([...reader.findExtraCopies("1111m\n55555z11111m")], [0, 31]);
});

test("optional rules change yakuman and wind pairs", () => {
  const multiple = (text, rules, conditions) =>
    score(text, { ...conditions, rules }).score.yakuman;
  for (const text of [
    "111m111p444p333s1z_1z",
    "19m19p19s1234567z_1m",
    "1112345678999m_2m",
    "11122233344z22s_4z",
  ]) {
    assert.equal(multiple(text, {}), 1, text);
    assert.equal(multiple(text, { doubleYakuman: true }), 2, text);
  }
  const windPair = (doubleWindFu) =>
    score("123m456p789s234p11z", {
      win: "1m",
      seatWind: EAST,
      riichi: "riichi",
      rules: { doubleWindFu },
    }).score.fuItems.find(({ type }) => type === "pair").fu;
  assert.equal(windPair(true), 4);
  assert.equal(windPair(false), 2);
});

test("conditions that cannot hold are ignored", () => {
  const open = "234m66345s567p 2p-34p";
  assert.deepEqual(
    names(
      score(open, {
        riichi: "riichi",
        ippatsu: true,
        rinshan: true,
        tsumo: true,
      })
    ),
    ["tanyao"]
  );
  assert.deepEqual(
    names(score("123m456p789s234p11z", { tsumo: true, chankan: true })),
    ["menzen_tsumo"]
  );
});

test("melds, winning tile and unreadable hands", () => {
  const read = (text) => {
    const { hands, problem } = reader.readHand(text);
    return hands
      ? Array.from(hands[0].melds, ({ type, concealed }) =>
          concealed ? `concealed ${type}` : type
        )
      : { ...problem };
  };
  assert.deepEqual(read("567s99m 0880m 222p-2p= 3s-333s"), [
    "concealed quad",
    "quad",
    "quad",
  ]);
  assert.deepEqual(read("123m456p11z 2s3s-4s 7z7z-7z"), [
    "sequence",
    "triplet",
  ]);
  // Four of a kind set apart is a quad only when the count needs it.
  assert.deepEqual(read("123m456p789s22z 8888m"), ["concealed quad"]);
  assert.deepEqual(read(""), { type: "empty" });
  assert.deepEqual(read("1.2.3."), { type: "empty" });
  assert.deepEqual(read("123m"), { type: "tooFew", tiles: 11 });
  assert.deepEqual(read("123456789m123456p"), { type: "tooMany", tiles: 1 });
  assert.deepEqual(read("111123456m 1m2m3m-22z"), { type: "fiveOfAKind" });
  assert.deepEqual(read("1m-5p9s"), { type: "melds" });

  assert.equal(score("99123m123999p77z_9m").winningTile, kind("9m"));
  assert.equal(
    score("99123m123999p77z_9m", { win: "3p" }).winningTile,
    kind("3p")
  );
  assert.equal(score("13579m2468p1234z4z").problem, "notWinning");
});

test("rows are separate hands unless they only make one together", () => {
  const rows = (text) => Array.from(reader.readRows(text));
  assert.deepEqual(rows("1112345678999m_2m\n\n1.2.\n19m19p19s1234567z_1m"), [
    "1112345678999m_2m",
    "19m19p19s1234567z_1m",
  ]);
  const split = "123m456p789s22z\n7z-7z7z";
  assert.deepEqual(rows(split), [split]);
});

test("called tiles rule riichi out before the hand is complete", () => {
  for (const text of ["777s-", "5z5z5z-5z5z5z", "1m1m-1m1m=", "78p6-s 777s-"]) {
    assert.equal(reader.hasCalls(text), true, text);
  }
  for (const text of ["", "777s", "0z5z5z0z 123m", "5555z 5*m"]) {
    assert.equal(reader.hasCalls(text), false, text);
  }
});

test("the preview sets the winning tile apart from the rest of the hand", () => {
  const arrange = (input, win, row = 0) =>
    arrangeInput(input, {
      ...INITIAL_SCORE_SETTINGS,
      input,
      row,
      winningTile: win ? kind(win) : null,
    });
  const expand = (text) =>
    text.replace(/(\d+)([mpsz])/g, (_, digits, suit) =>
      [...digits].map((digit) => digit + suit).join("")
    );
  for (const [input, win, expected] of [
    ["123m 456p 789s 111z 22z", null, "123m456p789s1112z 2z"],
    ["1112345678999m_2m", null, "1112345678999m 2m"],
    // The old winning tile goes back into the hand.
    ["1112345678999m_2m", "5m", "1112234678999m 5m"],
    ["777m234888p4568s_8s", "7m", "77m234888p45688s 7m"],
    // Red fives and melds stay as written; suits always come in one order.
    ["234m66345s* 567p 2p-34p", "2m", "34m567p345s*66s 2p-34p 2m"],
    ["0110z 0220z 0330z 0440z 6z_6z", null, "6z 0110z 0220z 0330z 0440z 6z"],
    // Incomplete hands are shown as typed.
    ["123m 45p", null, "123m 45p"],
  ]) {
    assert.equal(arrange(input, win), expand(expected), input);
  }
  // A pick only applies to its own row.
  const row = "1112345678999m_2m";
  assert.equal(
    arrange(`${row}\n${row}`, "5m", 1),
    expand("1112345678999m 2m\n1112234678999m 5m")
  );
});

test("three players: payments with and without the north share", () => {
  // Yakuman table of https://ja.wikipedia.org/wiki/三人麻雀
  const total = (tsumoLoss, conditions, base = 8000n) => {
    const { payment, total: sum } = scorer.pay(base, {
      players: 3,
      honba: 0,
      riichiSticks: 0,
      rules: { tsumoLoss },
      ...conditions,
    });
    return [payment.dealer ?? payment.points, payment.others, sum].map((n) =>
      n === undefined ? null : Number(n)
    );
  };
  const child = { tsumo: true, seatWind: 1 };
  const dealer = { tsumo: true, seatWind: EAST };
  assert.deepEqual(total(true, dealer), [16000, null, 32000]);
  assert.deepEqual(total(true, child), [16000, 8000, 24000]);
  assert.deepEqual(total(false, dealer), [24000, null, 48000]);
  assert.deepEqual(total(false, child), [20000, 12000, 32000]);
  const ron = { tsumo: false, seatWind: 1 };
  assert.deepEqual(total(true, ron), [32000, null, 32000]);
  // Each honba is 100 from everyone who pays, 200 from a discarder.
  assert.deepEqual(total(true, { ...ron, honba: 2 }), [32400, null, 32400]);
  assert.deepEqual(total(true, { ...child, honba: 2 }), [16200, 8200, 24400]);
});

test("three players: tiles, calls, dora and norths set aside", () => {
  const read = (text) => ({ ...reader.readHand(text, 3).problem });
  assert.deepEqual(read("777m234888p4568s_8s"), { type: "missingInThree" });
  assert.deepEqual(read("234p66345s567p11z 2s-34s"), {
    type: "tooMany",
    tiles: 2,
  });
  assert.deepEqual(read("66345s567888p 2p-34p"), { type: "chii" });

  const { doraFromIndicator } = scorer;
  assert.equal(doraFromIndicator(kind("1m"), 3), kind("9m"));
  assert.equal(doraFromIndicator(kind("9m"), 3), kind("1m"));
  assert.equal(doraFromIndicator(kind("1m"), 4), kind("2m"));

  const pinfu = "456789p345678s99p";
  const base = { players: 3, win: "8s", riichi: "riichi" };
  const han = (conditions, text = pinfu) =>
    score(text, { ...base, ...conditions }).score.han;
  assert.equal(han({}), 2);
  assert.equal(han({ kita: 2 }), 4);
  // Each is worth another when west is the indicator.
  assert.equal(han({ kita: 2, doraIndicators: [kind("3z")] }), 6);
  assert.equal(han({ kita: 2, players: 4 }), 2);
  // Only the norths that are not in the hand can be set aside.
  assert.equal(han({ kita: 4 }, "456789p345s444z99p"), 2);
  // Drawing the replacement tile allows rinshan, but no longer chiihou.
  const drawn = { players: 3, win: "8s", tsumo: true, rinshan: true };
  assert.ok(!names(score(pinfu, drawn)).includes("rinshan"));
  assert.ok(names(score(pinfu, { ...drawn, kita: 1 })).includes("rinshan"));
  const first = { players: 3, tsumo: true, firstTurn: true };
  assert.ok(names(score(pinfu, first)).includes("chiihou"));
  assert.ok(!names(score(pinfu, { ...first, kita: 1 })).includes("chiihou"));
});

test("a tile turned with ! still counts, and quads may touch", () => {
  const rest = "234567m22s 789p";
  const [plain, named, touching] = ["0110z", "1z!1z1z1z!", "0220z0110z"];
  assert.deepEqual(
    summary(score(`${rest} ${named}`)),
    summary(score(`${rest} ${plain}`))
  );
  // A red five that is face down is still a dora.
  const fives = (quad) =>
    names(score(`234567m22s 789s ${quad}`, { tsumo: true }));
  assert.ok(fives("5p*!5p5p5p!").includes("aka_dora"));
  assert.ok(!fives("0550p").includes("aka_dora"));

  const melds = (text) =>
    Array.from(reader.readHand(text).hands ?? [], ({ melds }) => melds.length);
  assert.deepEqual(melds(`234m22s 789p ${touching}`), [2]);
  assert.deepEqual(melds(`234m22s 789p 2z!2z2z2z!1z!1z1z1z!`), [2]);
  assert.deepEqual(Array.from(reader.findExtraCopies(touching)), []);
  assert.deepEqual(Array.from(reader.findExtraCopies("1z!1z1z1z! 1z")), [27]);
  // Face down has no meaning outside a concealed quad.
  for (const text of ["1z!1z1z1z-", "1z!1z1z", "1z!"]) {
    assert.ok(reader.readHand(`${rest} ${text}`).problem, text);
  }
  assert.equal(reader.hasCalls(named), false);
});

test("a loose tile moves within its hand and the winning tile stays", () => {
  const settings = { ...INITIAL_SCORE_SETTINGS };
  const hand = "1z456p234m678s55s1z 1z";
  const [sorted] = arrangeRows(hand, settings);
  assert.equal(sorted.text, "2m3m4m4p5p6p5s5s6s7s8s1z1z 1z");
  const [written] = arrangeRows(hand, settings, false);
  assert.equal(written.text, "1z4p5p6p2m3m4m6s7s8s5s5s1z 1z");

  const moved = moveLooseTile(hand, settings, true, 0, 0, 2);
  assert.equal(moved.input, "3m4m2m4p5p6p5s5s6s7s8s1z1z 1z");
  assert.equal(arrangeRows(moved.input, moved, false)[0].text, moved.input);

  // A pick for another row and the other rows themselves are kept.
  const two = `${hand}\n\n111m222m333m444m5m 5m`;
  const picked = { ...settings, input: two, row: 1, winningTile: 0 };
  const next = moveLooseTile(two, picked, true, 0, 12, 0);
  assert.equal(
    next.input,
    "1z2m3m4m4p5p6p5s5s6s7s8s1z 1z\n111m222m333m444m5m 5m"
  );
  assert.deepEqual([next.row, next.winningTile], [1, 0]);
});

test("melds move as a whole and leave the score alone", () => {
  const hand = "4s4s 2m-2m2m 2p2p2p2p- 5z5z5z- 3s3s3s-";
  const settings = { ...INITIAL_SCORE_SETTINGS, input: hand };
  const [before] = arrangeRows(hand, settings);
  assert.equal(before.text, "4s 2m-2m2m 2p2p2p2p- 5z5z5z- 3s3s3s- 4s");
  const moved = moveMeld(hand, settings, true, 0, 0, 2);
  assert.equal(moved.input, "4s 2p2p2p2p- 5z5z5z- 2m-2m2m 3s3s3s- 4s");
  assert.equal(arrangeRows(moved.input, moved)[0].text, moved.input);
  const back = moveMeld(moved.input, moved, true, 0, 2, 0);
  assert.equal(back.input, before.text);
  assert.deepEqual(summary(score(moved.input)), summary(score(hand)));
  // What the preview draws while a meld is dragged.
  const runs = [
    { first: 1, count: 3 },
    { first: 4, count: 4 },
    { first: 8, count: 3 },
    { first: 11, count: 3 },
  ];
  assert.equal(tileRows.moveRun(before.text, runs, 0, 2), moved.input);
});

test("tiles that three players do not use are named once each", () => {
  const { findTilesOutOfPlay, tileNotation } = reader;
  const named = (text, players) =>
    [...findTilesOutOfPlay(text, players)].map(tileNotation);
  assert.deepEqual(named("1m2m2m5m*9m5p\n8m-7z", 3), ["2m", "5m", "8m"]);
  assert.deepEqual(named("1m2m2m5m*9m5p", 4), []);
});

test("indicators and norths set aside never exceed four of a tile", () => {
  const riichi = { riichi: "riichi" };
  const dora = (text, conditions) =>
    score(text, conditions).score.yaku.find((item) =>
      item.key.endsWith(".dora")
    )?.han ?? 0;
  const four = Array(5).fill(kind("1m"));
  const hand = "2222m34m567p33s678s";
  // Only four 1m exist, and each makes four dora.
  assert.equal(dora(hand, { ...riichi, doraIndicators: four }), 16);
  assert.equal(
    dora("1111m23m567p33s678s", { ...riichi, doraIndicators: four }),
    0
  );
  const koizumi = { noLimit: true, koizumi: true };
  assert.equal(
    dora(hand, { ...riichi, doraIndicators: four, rules: koizumi }),
    20
  );
  const norths = score("111m123456789p22z", {
    ...riichi,
    players: 3,
    kita: 4,
    doraIndicators: [kind("4z"), kind("4z")],
  });
  assert.equal(
    norths.score.yaku.find((item) => item.key.endsWith(".kita")).han,
    2
  );
});
