import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("image cache URLs separate every option that changes the image", async () => {
  const { imageCacheUrl } = await loadSource(
    new URL("../src/lib/image-input.ts", import.meta.url)
  );
  const base = {
    input: "1m2m\n3m",
    theme: "colorful",
    tileColor: "#AA7942",
    size: "default",
    format: "jpg",
    backgroundColor: "#ffffff",
  };
  const url = (changes) =>
    imageCacheUrl("https://example.com", { ...base, ...changes });
  const variants = [
    url({}),
    url({ input: "1m2m3m" }),
    url({ theme: "monochrome" }),
    url({ tileColor: "#112233" }),
    url({ size: "story" }),
    url({ format: "png" }),
    url({ backgroundColor: "#000000" }),
  ];
  assert.equal(new Set(variants).size, variants.length);
  assert.notEqual(
    url({ format: "png" }),
    url({ format: "png", backgroundColor: undefined })
  );
});
