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
