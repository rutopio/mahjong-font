import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const load = (path) => loadSource(new URL(path, import.meta.url));
const { foldKanji } = await load("../src/lib/kanji-variants.ts");
const { commandScore } = await load("../src/lib/command-score.ts");
const { yaku } = JSON.parse(
  await readFile(new URL("../src/locales/zh-TW.json", import.meta.url), "utf8")
);
const labels = Object.values(yaku).flatMap((group) => Object.values(group));

const best = (query) =>
  labels
    .map((label) => ({
      label,
      score: commandScore(foldKanji(label), foldKanji(query)),
    }))
    .sort((a, b) => b.score - a.score)[0];

test("Traditional, Simplified and Japanese forms find the same yaku", () => {
  for (const [label, ...queries] of [
    ["国士無双", "國士無雙", "国士无双"],
    ["断么九", "斷么九", "斷幺九", "断幺九"],
    ["対々和", "對對和", "对对和", "對々和", "対対和"],
    ["七対子", "七對子", "七对子"],
    ["一気通貫", "一氣通貫", "一气通贯"],
    ["混全帯么九", "混全帶么九", "混全带幺九"],
    ["純全帯么九", "純全帶么九", "纯全带幺九"],
    ["九蓮宝燈", "九蓮寶燈", "九莲宝灯"],
    ["緑一色", "綠一色", "绿一色"],
    ["清老頭", "清老头"],
    ["四槓子", "四杠子"],
    ["三色同順", "三色同顺"],
    ["一盃口", "一杯口"],
  ]) {
    for (const query of [label, ...queries]) {
      assert.deepEqual(best(query), { label, score: 1 }, query);
    }
  }
});

test("folding keeps labels apart and leaves other text alone", () => {
  assert.equal(new Set(labels.map(foldKanji)).size, labels.length);
  assert.equal(foldKanji("Pinfu (平和) 핑후"), "Pinfu (平和) 핑후");
  assert.equal(foldKanji("々"), "々");
});
