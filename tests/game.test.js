import assert from "node:assert/strict";
import { test } from "node:test";
import { DAYS, MONTH_STARTS, STEPS } from "../js/calendar.js";
import { RULES, SALARY, START_CASH } from "../js/data.js";
import { orderBook, tickSize } from "../js/exchange.js";
import * as game from "../js/game.js";
import { COUPON_DAYS, createMarket } from "../js/market.js";

const market = createMarket(7);
const start = () => game.createGame(7, market);
const ID = "bolsepet";

function endDay(state) {
  const events = [];
  while (game.isOpen(state)) events.push(...game.tick(state));
  return events;
}
function goTo(state, day) {
  const events = [];
  while (state.day < day) events.push(...endDay(state), ...game.openDay(state));
  return events;
}
const order = (state, request) => game.placeOrder(state, { id: ID, side: "buy", type: "market", shares: 10, ...request });

test("a market order buys at the best selling prices and pays commission", () => {
  const state = start();
  const best = orderBook(market, ID, 0, 0).asks[0].price;
  const { error, events } = order(state);
  assert.equal(error, undefined);
  assert.equal(events[0].type, "orderFilled");
  assert.equal(state.cash, START_CASH - 10 * best - game.commission(10 * best));
  assert.equal(game.sharesOf(state, ID), 10);
});

test("a large market order eats through several prices", () => {
  const state = start();
  state.cash = 100_000_000;
  const { asks } = orderBook(market, ID, 0, 0);
  order(state, { shares: asks[0].lots + asks[1].lots });
  const { price } = state.trades.at(-1);
  assert.ok(price > asks[0].price && price < asks[1].price);
});

test("a limit order waits, keeps its money reserved and ends with the day", () => {
  const state = start();
  const { floor } = market.limits(ID, 0);
  order(state, { type: "limit", limit: floor });
  assert.equal(state.orders.length, 1);
  assert.equal(game.buyingPower(state), START_CASH - Math.ceil(10 * floor * (1 + RULES.commission)));
  const events = endDay(state);
  assert.ok(events.some((event) => event.type === "orderExpired"));
  assert.equal(game.buyingPower(state), START_CASH);
});

test("a limit order is never filled at a worse price", () => {
  for (let day = 0; day < 40; day++) {
    const state = start();
    goTo(state, day);
    const now = game.priceOf(state, ID);
    const limit = now - 2 * tickSize(ID, now);
    order(state, { type: "limit", limit });
    endDay(state);
    for (const trade of state.trades) assert.ok(trade.price <= limit);
  }
});

test("orders outside the limits or between price steps are refused", () => {
  const state = start();
  const { floor, ceiling } = market.limits(ID, 0);
  assert.equal(order(state, { type: "limit", limit: ceiling + tickSize(ID, ceiling) }).error, "limits");
  assert.equal(order(state, { type: "limit", limit: floor + 1 }).error, "tick");
  assert.equal(order(state, { shares: 0 }).error, "shares");
  assert.equal(order(state, { shares: 1_000_000 }).error, "noMoney");
  assert.equal(order(state, { side: "sell" }).error, "noShares");
  assert.equal(order(state, { id: market.ipos[0].id }).error, "notListed");
});

test("a stop order sells after the price has fallen to its level", () => {
  let sold = 0;
  for (const id of ["voltapil", "medtech", "norolinka", "pikselvadi"]) {
    if (!market.isListed(id, 0)) continue;
    const state = start();
    order(state, { id });
    const now = game.priceOf(state, id);
    const stop = Math.floor((now * 0.95) / 100) * 100;
    assert.equal(order(state, { id, side: "sell", type: "stop", stop }).error, undefined);
    goTo(state, 120);
    const trade = state.trades.find((item) => item.side === "sell");
    if (!trade) continue;
    sold++;
    assert.ok(market.path(id, trade.day).prices[trade.step] <= stop);
  }
  assert.ok(sold > 0);
});

test("a stop must be below the price and a bracket needs both sides", () => {
  const state = start();
  order(state);
  const now = game.priceOf(state, ID);
  const up = Math.ceil((now * 1.05) / 100) * 100;
  assert.equal(order(state, { side: "sell", type: "stop", stop: up }).error, "stopBelow");
  assert.equal(order(state, { side: "sell", type: "bracket", stop: 5000, take: 5000 }).error, "takeAbove");
  assert.equal(order(state, { side: "sell", type: "bracket", stop: 5000, take: up }).error, undefined);
  assert.equal(game.freeShares(state, ID), 0);
});

test("money of a sale arrives after two trading days but can buy shares at once", () => {
  const state = start();
  order(state, { shares: 100 });
  const cash = state.cash;
  order(state, { side: "sell", shares: 100 });
  assert.equal(state.cash, cash);
  assert.ok(game.buyingPower(state) > cash);
  assert.equal(game.settledCash(state), cash);
  goTo(state, 1);
  assert.equal(state.cash, cash);
  goTo(state, 2);
  assert.ok(state.cash > cash);
  assert.equal(state.pending.length, 0);
});

test("an order given in the evening is filled at the opening price", () => {
  const state = start();
  endDay(state);
  assert.equal(order(state).error, undefined);
  assert.equal(state.trades.length, 0);
  game.openDay(state);
  assert.equal(state.trades[0].price, market.path(ID, 1).prices[0]);
});

test("a fund order gets the next calculated price", () => {
  const state = start();
  game.orderFund(state, "hsf", "buy", 1_000_000);
  assert.equal(game.sharesOf(state, "hsf"), 0);
  const known = game.priceOf(state, "hsf");
  goTo(state, 1);
  assert.notEqual(state.trades[0].price, known);
  assert.equal(state.trades[0].price, game.priceOf(state, "hsf"));

  const late = start();
  for (let i = 0; i < RULES.fundCutoffStep; i++) game.tick(late);
  game.orderFund(late, "hsf", "buy", 1_000_000);
  goTo(late, 1);
  assert.equal(game.sharesOf(late, "hsf"), 0);
  goTo(late, 2);
  assert.ok(game.sharesOf(late, "hsf") > 0);
});

test("the gain of a money market fund is taxed, a stock fund is not", () => {
  const state = start();
  for (const id of ["ppf", "hsf"]) game.orderFund(state, id, "buy", 1_000_000);
  goTo(state, 60);
  for (const id of ["ppf", "hsf"]) game.orderFund(state, id, "sell", game.sharesOf(state, id));
  goTo(state, 61);
  const [ppf, hsf] = ["ppf", "hsf"].map((id) => state.trades.find((trade) => trade.id === id && trade.side === "sell"));
  assert.equal(ppf.tax, Math.round(ppf.profit * RULES.fundTax));
  assert.ok(ppf.tax > 0);
  assert.equal(hsf.tax, 0);
});

test("a deposit pays after 32 days and nothing when broken early", () => {
  const state = start();
  game.openDeposit(state, 1_000_000);
  const { due, number } = game.openDeposit(state, 1_000_000).deposit;
  goTo(state, 5);
  game.breakDeposit(state, number);
  assert.equal(state.cash, START_CASH - 1_000_000);
  goTo(state, due);
  assert.equal(state.deposits.length, 0);
  assert.ok(state.totals.interest > 20_000 && state.totals.interest < 35_000, String(state.totals.interest));
});

test("dividends, share splits and coupons reach the owner", () => {
  const state = start();
  state.cash = 20_000_000;
  const { id, day, gross } = market.dividends[0];
  order(state, { id });
  if (market.split.id !== id) order(state, { id: market.split.id });
  game.tradeDirect(state, "bond", "buy", 5);
  goTo(state, Math.max(day, COUPON_DAYS[0], market.split.day));
  const shares = market.split.id === id && market.split.day < day ? 20 : 10;
  assert.equal(state.totals.dividends >= Math.round(shares * gross * 0.85) - 1, true);
  assert.equal(game.sharesOf(state, market.split.id), 20);
  assert.ok(state.totals.coupons >= Math.floor(5 * market.bond.coupon * 0.9));
});

test("a public offering shares the lots equally and returns the rest", () => {
  const state = start();
  const ipo = market.ipos[0];
  goTo(state, ipo.opens);
  const cash = state.cash;
  const lots = ipo.lots + 5;
  assert.equal(game.requestIpo(state, ipo.id, lots).error, undefined);
  assert.equal(state.cash, cash - lots * ipo.price);
  const before = state.contributions.length;
  goTo(state, ipo.allocated);
  assert.equal(game.sharesOf(state, ipo.id), ipo.lots);
  assert.equal(state.cash, cash - ipo.lots * ipo.price + (state.contributions.length - before) * SALARY);
});

test("gold is bought dearer than it is sold", () => {
  const state = start();
  assert.equal(game.tradeDirect(state, "gold", "buy", 2.5).error, undefined);
  assert.equal(game.tradeDirect(state, "gold", "sell", 2.5).error, undefined);
  assert.ok(state.cash < START_CASH);
  assert.equal(state.totals.spread, START_CASH - state.cash);
});

test("no money appears or disappears when nothing is traded", () => {
  const state = start();
  goTo(state, DAYS - 1);
  endDay(state);
  assert.equal(state.finished, true);
  assert.equal(game.totalValue(state), START_CASH + MONTH_STARTS.length * SALARY);
  assert.equal(state.history.length, DAYS + 1);
  assert.equal(state.step, STEPS);
  assert.deepEqual(game.openDay(state), []);
});

test("cash never becomes negative, whatever the player does", () => {
  const state = start();
  const ids = Object.keys(market.listedDay);
  const types = ["market", "limit", "stop", "stoplimit"];
  let n = 1;
  const next = (max) => (n = (n * 48271) % 2147483647) % max;
  while (!state.finished) {
    if (!game.isOpen(state)) game.openDay(state);
    for (let i = 0; i < 4; i++) {
      const id = ids[next(ids.length)];
      const side = next(2) ? "buy" : "sell";
      if (!market.isListed(id, game.orderDay(state))) continue;
      const { floor, ceiling } = game.orderLimits(state, id);
      const price = [floor, ceiling, game.priceOf(state, id)][next(3)];
      game.placeOrder(state, { id, side, type: types[next(4)], shares: Math.max(1, next(game.maxShares(state, id, side) + 1)), limit: price, stop: [floor, ceiling][next(2)] });
      if (next(5) === 0) game.orderFund(state, "ppf", "buy", next(500_000) + 1000);
      if (next(9) === 0) game.openDeposit(state, 100_000 + next(100_000));
    }
    for (let i = 0; i < 12 && game.isOpen(state); i++) {
      game.tick(state);
      assert.ok(state.cash >= 0, `day ${state.day} cash ${state.cash}`);
    }
  }
  assert.ok(state.trades.length > 100);
  for (const { shares, cost } of Object.values(state.holdings)) assert.ok(shares > 0 && cost >= 0);
});

test("a saved game continues exactly where it stopped", () => {
  const state = start();
  order(state);
  goTo(state, 20);
  const loaded = game.loadGame(JSON.parse(JSON.stringify(state)));
  goTo(state, 40);
  goTo(loaded, 40);
  assert.deepEqual(JSON.parse(JSON.stringify(loaded)), JSON.parse(JSON.stringify(state)));
  assert.equal(game.loadGame({ version: 1 }), null);
});

test("the tax still due at the end is the tax a sale would charge", () => {
  const state = start();
  for (const id of ["ppf", "brf"]) game.orderFund(state, id, "buy", 1_000_000);
  game.tradeDirect(state, "bond", "buy", 50);
  goTo(state, 100);
  const due = game.taxDue(state);
  assert.ok(due > 0);
  assert.equal(game.finalValue(state), game.totalValue(state) - due);
  for (const id of ["ppf", "brf"]) game.orderFund(state, id, "sell", game.sharesOf(state, id));
  goTo(state, 102);
  game.tradeDirect(state, "bond", "sell", game.sharesOf(state, "bond"));
  assert.ok(state.trades.some((trade) => trade.side === "sell" && trade.tax > 0));

  const same = start();
  for (const id of ["ppf", "bond"]) {
    if (id === "ppf") game.orderFund(same, id, "buy", 1_000_000);
    else game.tradeDirect(same, id, "buy", 50);
  }
  goTo(same, 100);
  const expected = game.taxDue(same);
  game.orderFund(same, "ppf", "sell", game.sharesOf(same, "ppf")); // a money market fund is sold at once
  game.tradeDirect(same, "bond", "sell", 50);
  assert.equal(expected, same.trades.filter((trade) => trade.side === "sell").reduce((total, trade) => total + trade.tax, 0));
  assert.equal(game.taxDue(same), 0);
});

test("untaxed products and losses leave no tax due", () => {
  const state = start();
  order(state);
  game.orderFund(state, "hsf", "buy", 1_000_000);
  game.tradeDirect(state, "gold", "buy", 1);
  goTo(state, 60);
  assert.equal(game.taxDue(state), 0);
  state.holdings.ppf = { shares: 100, cost: 100_000_000 };
  state.holdings.bond = { shares: 1, cost: 100_000_000 };
  assert.equal(game.taxDue(state), 0);
});

test("after the last day the return is counted after the tax still due", () => {
  const state = start();
  game.orderFund(state, "ppf", "buy", 1_000_000);
  assert.equal(game.realReturn(state), game.totalValue(state) / game.inflatedInvestment(state) - 1);
  goTo(state, DAYS - 1);
  endDay(state);
  assert.equal(state.history.at(-1), game.totalValue(state));
  assert.ok(game.taxDue(state) > 0);
  assert.equal(game.realReturn(state), game.finalValue(state) / game.inflatedInvestment(state) - 1);
});

test("splitting a large order while the clock waits costs the same as one order", () => {
  const [whole, split] = [start(), start()];
  whole.cash = split.cash = 100_000_000;
  const { asks } = orderBook(market, ID, 0, 0);
  const parts = [asks[0].lots, asks[1].lots, 5];
  order(whole, { shares: parts[0] + parts[1] + parts[2] });
  for (const shares of parts) order(split, { shares });
  assert.equal(split.cash, whole.cash);
  assert.ok(split.trades.at(-1).price > asks[1].price);
  const left = game.openBook(split, ID).asks;
  assert.equal(left[0].price, asks[2].price);
  assert.equal(left[0].lots, asks[2].lots - 5);
});

test("each side of each share has its own book, and it is full again at the next step", () => {
  const state = start();
  state.cash = 100_000_000;
  const before = orderBook(market, ID, 0, 0);
  order(state, { shares: before.asks[0].lots });
  assert.deepEqual(game.openBook(state, ID).bids, before.bids);
  assert.deepEqual(game.openBook(state, "medtech"), orderBook(market, "medtech", 0, 0));
  order(state, { side: "sell", shares: 1 });
  assert.equal(game.openBook(state, ID).bids[0].lots, before.bids[0].lots - 1);
  game.tick(state);
  assert.deepEqual(game.openBook(state, ID), orderBook(market, ID, 0, 1));
});

test("a saved game remembers the used lots, and an old save without them loads", () => {
  const state = start();
  order(state);
  const copy = game.loadGame(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(game.openBook(copy, ID), game.openBook(state, ID));
  const old = JSON.parse(JSON.stringify(state));
  delete old.taken;
  const loaded = game.loadGame(old);
  assert.deepEqual(game.openBook(loaded, ID), orderBook(market, ID, 0, 0));
  assert.equal(order(loaded).error, undefined);
});

test("an order larger than the waiting sellers is refused for that reason", () => {
  const state = start();
  state.cash = 10_000_000_000;
  const all = orderBook(market, ID, 0, 0).asks.reduce((total, level) => total + level.lots, 0);
  order(state, { shares: all - 1 });
  assert.equal(order(state, { shares: 2 }).error, "noDepth");
});
