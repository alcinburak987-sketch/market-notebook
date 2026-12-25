import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

// The language is chosen when the modules load, so they are imported after this line.
process.env.GAME_LANG = "en";
await import("./screens.test.js");
const { exact, money, percent, readNumber } = await import("../js/format.js");
const { GLOSSARY } = await import("../js/glossary.js");

test("numbers are written and read the English way", () => {
  assert.equal(exact(123456), "₺1,234.56");
  assert.equal(money(5_000_000), "₺50,000");
  assert.equal(percent(0.0425), "+4.25%");
  assert.deepEqual(["1,234.50", "1234.5", "161,8", "5,000", "₺12"].map(readNumber), [1234.5, 1234.5, 161.8, 5000, 12]);
  assert.ok(Number.isNaN(readNumber("abc")) && Number.isNaN(readNumber("")));
});

// A saved game keeps only its seed, so a change of language must not change the market.
test("the same seed makes the same market in both languages", () => {
  const script = `
    const { createMarket } = await import("./js/market.js");
    const { GLOSSARY } = await import("./js/glossary.js");
    const { series, funds, feed, calendar } = createMarket(77);
    const plain = (list) => list.map(({ title, detail, ...rest }) => rest);
    console.log(JSON.stringify([series, funds, plain(feed), plain(calendar), Object.keys(GLOSSARY)]));`;
  const run = (language) => execFileSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: new URL("..", import.meta.url), env: { ...process.env, GAME_LANG: language }, encoding: "utf8", maxBuffer: 1e8,
  });
  assert.ok(run("tr") === run("en"));
  assert.ok(GLOSSARY.hisse[0].startsWith("Share"));
});
