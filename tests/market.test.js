import assert from "node:assert/strict";
import { test } from "node:test";
import { DAYS, MONTH_STARTS, STEPS } from "../js/calendar.js";
import { COMPANIES, STOCK_IDS } from "../js/data.js";
import { limitsFrom, orderBook, roundToTick, tickSize } from "../js/exchange.js";
import { createMarket, HISTORY } from "../js/market.js";

const market = createMarket(7);

test("the same seed creates the same market", () => {
  const again = createMarket(7);
  assert.deepEqual(again.series, market.series);
  assert.deepEqual(again.feed, market.feed);
  assert.deepEqual(again.path("bolsepet", 30), market.path("bolsepet", 30));
  assert.notDeepEqual(createMarket(8).series.usd.close, market.series.usd.close);
});

test("price steps follow the table of the exchange", () => {
  const ticks = [1999, 2000, 4999, 5000, 9999, 10000, 25000, 50000, 100000, 250000].map((price) => tickSize("bolsepet", price));
  assert.deepEqual(ticks, [1, 2, 2, 5, 5, 10, 25, 50, 100, 250]);
  assert.equal(roundToTick("bolsepet", 8462), 8460);
});

test("the daily limits are ten percent, rounded inwards", () => {
  assert.deepEqual(limitsFrom("bolsepet", 8460), { floor: 7615, ceiling: 9305 });
  assert.deepEqual(limitsFrom("bolsepet", 10000), { floor: 9000, ceiling: 11000 });
});

test("prices of a day stay on the price steps and inside the limits", () => {
  for (const id of STOCK_IDS) {
    for (let day = 0; day < DAYS; day += 5) {
      if (!market.isListed(id, day)) continue;
      const { floor, ceiling } = market.limits(id, day);
      const { prices } = market.path(id, day);
      assert.equal(prices.length, STEPS + 1);
      assert.equal(prices[STEPS], market.series[id].close[HISTORY + day]);
      for (const price of prices) {
        assert.ok(price >= floor && price <= ceiling, `${id} ${day} ${price}`);
        assert.equal(price % tickSize(id, price), 0);
      }
    }
  }
});

test("trading in a share stops for a moment after a move of five percent", () => {
  let halts = 0;
  for (const id of STOCK_IDS) {
    for (let day = 0; day < DAYS; day++) {
      if (!market.isListed(id, day)) continue;
      const { prices, halted } = market.path(id, day);
      for (const step of halted) assert.equal(prices[step], prices[step - 1]);
      halts += halted.size;
    }
  }
  assert.ok(halts > 0);
});

test("buyers wait below sellers", () => {
  for (let step = 0; step <= STEPS; step += 4) {
    const { bids, asks } = orderBook(market, "gunesgucu", 40, step);
    assert.ok(bids[0].price < asks[0].price);
    assert.ok(bids.every((level, i) => i === 0 || level.price < bids[i - 1].price));
    assert.ok(asks.every((level, i) => i === 0 || level.price > asks[i - 1].price));
  }
});

test("a dividend lowers the price of that morning by the same amount", () => {
  const { id, day, gross } = market.dividends[0];
  const before = market.series[id].close[HISTORY + day - 1];
  assert.equal(market.series[id].base[HISTORY + day], roundToTick(id, before - gross));
});

test("a share split halves the price", () => {
  const { id, day } = market.split;
  assert.equal(market.series[id].base[HISTORY + day], roundToTick(id, market.series[id].close[HISTORY + day - 1] / 2));
});

test("two companies join the exchange during the year", () => {
  assert.equal(market.ipos.length, 2);
  for (const { id, day, opens, allocated } of market.ipos) {
    assert.ok(opens > 0 && allocated < day && day < DAYS);
    assert.equal(market.isListed(id, day - 1), false);
    assert.equal(market.isListed(id, day), true);
  }
});

test("every kind of news appears and all news is inside the year", () => {
  const news = market.feed.filter((item) => item.type === "news");
  assert.deepEqual([...new Set(news.map((item) => item.kind))].sort(), ["empty", "fresh", "overreaction", "priced"]);
  assert.ok(market.feed.every((item) => item.day >= 0 && item.day < DAYS));
  assert.equal(MONTH_STARTS.length, 11);
});

test("every company is described completely", () => {
  for (const id of STOCK_IDS) {
    const { name, code, pe, shares, depth, color, about } = COMPANIES[id];
    assert.ok(name && code && pe && shares && depth && color && about, id);
  }
});
