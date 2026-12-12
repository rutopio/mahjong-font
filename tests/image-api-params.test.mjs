import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/load-source.mjs";

test("image api query params round-trip size and format", async () => {
  const background = await loadSource(
    new URL("../src/lib/jpg-background.ts", import.meta.url)
  );
  const params = await loadSource(
    new URL("../src/lib/image-api-params.ts", import.meta.url),
    {
      imports: {
        "./render-export-svg": {},
        "./jpg-background": background,
      },
    }
  );

  const storyPng = params.readImageApiOptions(
    new URLSearchParams("size=story&format=png")
  );
  assert.equal(storyPng.size, "story");
  assert.equal(storyPng.format, "png");

  const wideJpg = params.readImageApiOptions(
    new URLSearchParams("size=wide&format=jpg")
  );
  assert.equal(wideJpg.size, "wide");
  assert.equal(wideJpg.format, "jpg");
  assert.equal(wideJpg.backgroundColor, "#ffffff");

  const defaults = params.readImageApiOptions(new URLSearchParams(""));
  assert.equal(defaults.size, "default");
  assert.equal(defaults.format, "svg");
  assert.equal(defaults.backgroundColor, "#ffffff");

  const fallback = params.readImageApiOptions(
    new URLSearchParams("size=unknown&format=svg")
  );
  assert.equal(fallback.size, "default");
  assert.equal(fallback.format, "svg");

  const query = new URLSearchParams("theme=color");
  params.appendImageApiOptions(query, { layout: "square", format: "jpg" });
  assert.equal(query.get("size"), "square");
  assert.equal(query.get("format"), "jpg");
  assert.equal(query.get("bg"), null);

  params.appendImageApiOptions(query, {
    layout: "square",
    format: "jpg",
    backgroundColor: "#ffe2e2",
  });
  assert.equal(query.get("bg"), "ffe2e2");
  assert.equal(params.readImageApiOptions(query).backgroundColor, "#ffe2e2");
  assert.equal(
    params.readImageApiOptions(new URLSearchParams("format=jpg&bg=invalid"))
      .backgroundColor,
    "#ffffff"
  );

  const natural = new URLSearchParams("theme=color");
  params.appendImageApiOptions(natural, {
    layout: "default",
    format: "svg",
  });
  assert.equal(natural.get("size"), "default");
  assert.equal(natural.get("format"), null);
  assert.equal(natural.get("bg"), null);

  const explicitDefault = params.readImageApiOptions(
    new URLSearchParams("size=default")
  );
  assert.equal(explicitDefault.size, "default");
});
