import test from "node:test";
import assert from "node:assert/strict";
import { createMarket } from "../js/market.js";
import * as game from "../js/game.js";
import { MONTHS, SALARY, START_CASH } from "../js/data.js";

const newGame = (seed = 1) => game.createGame(createMarket(seed));

test("buying costs the price plus the commission", () => {
  const state = newGame();
  const price = game.priceOf(state, "fund");
  assert.ok(game.buy(state, "fund", 10));
  assert.equal(state.holdings.fund.shares, 10);
  assert.equal(state.cash, START_CASH - price * 10 - game.commission(price * 10));
  assert.equal(state.commissionPaid, game.commission(price * 10));
});

test("selling pays the price minus the commission", () => {
  const state = newGame();
  game.buy(state, "gold", 2);
  const cash = state.cash;
  const value = game.priceOf(state, "gold") * 2;
  assert.ok(game.sell(state, "gold", 2));
  assert.equal(state.cash, cash + value - game.commission(value));
  assert.equal(state.holdings.gold.shares, 0);
  assert.equal(state.holdings.gold.cost, 0);
});

test("impossible trades are refused and change nothing", () => {
  const state = newGame();
  const before = structuredClone(state);
  const tooMany = game.maxBuy(state, "fund") + 1;
  for (const amount of [tooMany, 0, -1, 1.5, NaN]) assert.equal(game.buy(state, "fund", amount), false);
  assert.equal(game.sell(state, "fund", 1), false);
  assert.equal(game.deposit(state, state.cash + 1), false);
  assert.equal(game.withdraw(state, 1), false);
  assert.deepEqual(state, before);
});

test("maxBuy is affordable and one more is not", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const state = newGame(seed);
    for (const id of Object.keys(state.holdings)) {
      const most = game.maxBuy(state, id);
      assert.ok(game.buyCost(state, id, most) <= state.cash);
      assert.ok(game.buyCost(state, id, most + 1) > state.cash);
    }
  }
});

test("selling a part keeps the average cost of the rest", () => {
  const state = newGame();
  game.buy(state, "fund", 10);
  const cost = state.holdings.fund.cost;
  game.sell(state, "fund", 4);
  assert.equal(state.holdings.fund.cost, Math.round(cost * 0.6));
});

test("a month brings savings and deposit interest", () => {
  const state = newGame();
  game.deposit(state, 500_000);
  const rate = state.market.depositRate[0];
  game.nextMonth(state);
  assert.equal(state.month, 1);
  assert.equal(state.deposit, 500_000 + Math.round(500_000 * rate));
  assert.equal(state.cash, START_CASH - 500_000 + SALARY);
  assert.equal(state.invested, START_CASH + SALARY);
});

test("the game ends after the last month and then stops", () => {
  const state = newGame();
  for (let i = 0; i < MONTHS; i++) game.nextMonth(state);
  assert.ok(state.finished);
  assert.equal(state.invested, START_CASH + SALARY * (MONTHS - 1));
  assert.equal(state.history.length, MONTHS + 1);
  const total = game.totalValue(state);
  game.nextMonth(state);
  assert.equal(state.month, MONTHS);
  assert.equal(game.totalValue(state), total);
  assert.equal(game.buy(state, "fund", 1), false);
});

test("money kept as cash loses buying power", () => {
  const state = newGame();
  for (let i = 0; i < MONTHS; i++) game.nextMonth(state);
  assert.equal(game.totalValue(state), state.invested);
  assert.ok(game.inflatedInvestment(state) > state.invested);
});
