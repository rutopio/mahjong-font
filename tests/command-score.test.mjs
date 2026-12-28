import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

const { commandScore } = await loadSource(
  new URL("../src/lib/command-score.ts", import.meta.url)
);

const matches = (labels, query) =>
  labels
    .map((label) => ({ label, score: commandScore(label, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ label }) => label);

test("whole labels score highest and unrelated ones do not match", () => {
  assert.equal(commandScore("Pinfu", "Pinfu"), 1);
  assert.equal(commandScore("Pinfu", "x"), 0);
  assert.equal(commandScore("Pinfu", "Pin"), 0.99);
  assert.ok(commandScore("Pinfu", "pin") < commandScore("Pinfu", "Pin"));
});

test("the start of a word beats letters inside one", () => {
  assert.deepEqual(matches(["Toitoi", "Chanta (Triplets)", "Tanyao"], "t"), [
    "Toitoi",
    "Tanyao",
    "Chanta (Triplets)",
  ]);
});

test("every example is found by its own label", async () => {
  const folder = new URL("../src/locales/", import.meta.url);
  for (const file of await readdir(folder)) {
    const { yaku } = JSON.parse(await readFile(new URL(file, folder), "utf8"));
    if (!yaku) continue;
    for (const label of Object.values(yaku)) {
      if (typeof label === "string")
        assert.equal(commandScore(label, label), 1);
    }
  }
});
