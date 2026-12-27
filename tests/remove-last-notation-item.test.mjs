import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("remove last notation item keeps tiles and modifiers together", async () => {
  const { removeLastNotationItem } = await loadSource(
    new URL("../src/lib/mahjong-notation.ts", import.meta.url)
  );

  for (const [input, expected] of [
    ["1m2m", "1m"],
    ["1m5m*", "1m"],
    ["1m5m*-", "1m"],
    ["1z1z=", "1z"],
    ["1z1z!", "1z"],
    ["1m5m*!", "1m"],
    ["1m3.", "1m"],
    ["123m", "12m"],
    ["12m-", "1m"],
    ["1m_", "1m"],
    ["1m ", "1m"],
    ["1m?", "1m"],
    ["", ""],
  ]) {
    assert.equal(removeLastNotationItem(input), expected, input);
  }
});

test("keyboard edits use the caret and replace selected text", async () => {
  const { insertNotationAtSelection, removeNotationAtSelection } =
    await loadSource(
      new URL("../src/lib/mahjong-notation.ts", import.meta.url)
    );

  assert.deepEqual(
    { ...insertNotationAtSelection("1m2m", "3p", { start: 2, end: 2 }) },
    { value: "1m3p2m", caret: 4 }
  );
  assert.deepEqual(
    { ...insertNotationAtSelection("1m2m", "3p", { start: 2, end: 4 }) },
    { value: "1m3p", caret: 4 }
  );
  assert.deepEqual(
    { ...insertNotationAtSelection("1m2m", "3p") },
    { value: "1m2m3p", caret: 6 }
  );
  assert.deepEqual(
    { ...removeNotationAtSelection("1m2m3p", { start: 4, end: 4 }) },
    { value: "1m3p", caret: 2 }
  );
  assert.deepEqual(
    { ...removeNotationAtSelection("1m2m3p", { start: 2, end: 4 }) },
    { value: "1m3p", caret: 2 }
  );
});

test("the face-down key turns the tile before the caret over and back", async () => {
  const { turnTileAtSelection } = await loadSource(
    new URL("../src/lib/mahjong-notation.ts", import.meta.url)
  );
  for (const [face, back] of [
    ["1m2z", "1m2z!"],
    ["5p*", "5p*!"],
    ["123m", "123m!"],
  ]) {
    assert.equal(turnTileAtSelection(face).value, back);
    assert.equal(turnTileAtSelection(back).value, face);
  }
  assert.equal(turnTileAtSelection("5p!*").value, "5p*");
  const { value, caret } = turnTileAtSelection("1m!2m", { start: 3, end: 3 });
  assert.deepEqual([value, caret], ["1m2m", 2]);
});
