import test from "node:test";
import assert from "node:assert/strict";
import { createMarket, HISTORY_MONTHS } from "../js/market.js";
import { ASSETS, COMPANIES, MONTHS, SECTORS } from "../js/data.js";

test("the same seed always creates the same market", () => {
  assert.deepEqual(createMarket(7), createMarket(7));
  assert.notDeepEqual(createMarket(7).prices, createMarket(8).prices);
});

test("every game has one company from each sector, and all companies appear sooner or later", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const { stockIds } = createMarket(seed);
    assert.deepEqual(stockIds.map((id) => COMPANIES[id].sector), Object.keys(SECTORS));
    stockIds.forEach((id) => seen.add(id));
  }
  assert.equal(seen.size, Object.keys(COMPANIES).length);
});

test("company codes are unique and the news names the company", () => {
  const codes = Object.values(ASSETS).map((asset) => asset.code);
  assert.equal(new Set(codes).size, codes.length);
  for (const company of Object.values(COMPANIES)) {
    assert.equal(company.good.length, 2);
    assert.equal(company.bad.length, 2);
    for (const text of [...company.good, ...company.bad]) assert.ok(text.includes(company.name), text);
  }
});

test("every asset has a whole, positive price for every month", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const market = createMarket(seed);
    for (const id of market.tradedIds) {
      assert.equal(market.prices[id].length, HISTORY_MONTHS + MONTHS + 1);
      assert.ok(market.prices[id].every((price) => Number.isInteger(price) && price > 0));
    }
  }
});

test("every month of the game has one news item about something you can trade", () => {
  const market = createMarket(3);
  assert.equal(market.news.length, MONTHS);
  for (const item of market.news) {
    assert.ok([...market.tradedIds, "market"].includes(item.about));
    assert.ok(["fresh", "priced", "overreaction", "empty"].includes(item.kind));
  }
});

test("the same news text does not appear twice in one game", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const texts = createMarket(seed).news.map((item) => item.text);
    assert.equal(new Set(texts).size, texts.length);
  }
});

test("the fund is less jumpy than an average company", () => {
  const jumpiness = (prices) => {
    const changes = prices.slice(1).map((price, i) => price / prices[i] - 1);
    const mean = changes.reduce((a, b) => a + b) / changes.length;
    return Math.sqrt(changes.reduce((sum, x) => sum + (x - mean) ** 2, 0) / changes.length);
  };
  let fund = 0;
  let stocks = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const { prices, stockIds } = createMarket(seed);
    fund += jumpiness(prices.fund);
    stocks += stockIds.reduce((sum, id) => sum + jumpiness(prices[id]), 0) / stockIds.length;
  }
  assert.ok(fund < stocks * 0.8, `${fund} vs ${stocks}`);
});
