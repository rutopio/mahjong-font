import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

const DIR = new URL("../src/locales/", import.meta.url);

/** An empty text shows its key on the page. */
function emptyKeys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? emptyKeys(child, `${prefix}${key}.`)
      : String(child).trim()
        ? []
        : `${prefix}${key}`
  );
}

function keys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keys(child, `${prefix}${key}.`)
      : `${prefix}${key}`
  );
}

test("every locale defines every key, since no fallback locale is loaded", async () => {
  const files = (await readdir(DIR)).filter((file) => file.endsWith(".json"));
  assert.equal(files.length, 12);
  const reference = JSON.parse(await readFile(new URL("ja.json", DIR)));
  for (const file of files) {
    const messages = JSON.parse(await readFile(new URL(file, DIR)));
    assert.deepEqual(emptyKeys(messages), [], file);
    assert.deepEqual(keys(messages).sort(), keys(reference).sort(), file);
  }
});
