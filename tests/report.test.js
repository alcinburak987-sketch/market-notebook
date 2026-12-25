import test from "node:test";
import assert from "node:assert/strict";
import { createMarket } from "../js/market.js";
import * as game from "../js/game.js";
import { createReport, playStrategy, STRATEGIES } from "../js/report.js";

const subject = (report, id) => report.marks.find((mark) => mark.id === id).mark;

test("a player who does the same as a comparison gets the same result", () => {
  const state = playStrategy(createMarket(5), STRATEGIES.fund);
  const report = createReport(state);
  assert.equal(report.total, report.comparisons.find((c) => c.id === "fund").total);
});

test("buying the fund every month is patient and spreads the risk", () => {
  const report = createReport(playStrategy(createMarket(5), STRATEGIES.fund));
  assert.equal(subject(report, "patience"), 5);
  assert.equal(subject(report, "spread"), 5);
  assert.equal(subject(report, "idle"), 5);
});

test("leaving everything in cash gets the lowest mark for idle money", () => {
  const report = createReport(playStrategy(createMarket(5), () => {}));
  assert.equal(subject(report, "idle"), 1);
  assert.ok(report.realReturn < 0);
});

test("one company only gets the lowest mark for spreading risk", () => {
  const allInOne = (state) => {
    const [id] = state.market.stockIds;
    game.buy(state, id, game.maxBuy(state, id));
  };
  assert.equal(subject(createReport(playStrategy(createMarket(5), allInOne)), "spread"), 1);
});

test("selling and buying everything each month gets the lowest mark for patience", () => {
  const restless = (state) => {
    game.sell(state, "fund", state.holdings.fund.shares);
    game.buy(state, "fund", game.maxBuy(state, "fund"));
  };
  const report = createReport(playStrategy(createMarket(5), restless));
  assert.equal(subject(report, "patience"), 1);
  assert.ok(report.total < report.comparisons.find((c) => c.id === "fund").total);
});

test("the note talks about the weakest subject", () => {
  const report = createReport(playStrategy(createMarket(5), () => {}));
  const lowest = Math.min(...report.marks.map((mark) => mark.mark));
  assert.equal(report.marks.find((mark) => mark.id === report.weakest).mark, lowest);
});

test("with everything in cash, the note is about idle money and not about risk", () => {
  const report = createReport(playStrategy(createMarket(4), () => {}));
  assert.equal(report.weakest, "idle");
});
