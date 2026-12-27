import assert from "node:assert/strict";
import { test } from "node:test";
import * as game from "../js/game.js";
import { createMarket } from "../js/market.js";
import { createReport, playStrategy, STRATEGIES } from "../js/report.js";
import { HABITS, measure } from "../tools/balance.js";

const market = createMarket(11);
const reportOf = (act, everyDay) => createReport(playStrategy(market, act, everyDay));
const markOf = (report, id) => report.marks.find((mark) => mark.id === id).mark;

test("a player with a simple habit gets the same total as that habit", () => {
  const report = reportOf(STRATEGIES.etf.act);
  const same = report.comparison.find((entry) => entry.id === "etf");
  assert.equal(report.total, same.total);
  assert.equal(report.comparison.length, 6);
  assert.deepEqual(report.comparison.map((entry) => entry.total), report.comparison.map((entry) => entry.total).sort((a, b) => b - a));
});

test("keeping cash is advised against first", () => {
  const report = reportOf(() => {});
  assert.equal(report.advice, "idle");
  assert.equal(markOf(report, "idle"), 1);
  assert.equal(markOf(report, "news"), null);
  assert.ok(report.realReturn < 0);
});

test("one company alone gets the advice to spread", () => {
  const report = reportOf(HABITS["one company"].act);
  assert.equal(report.advice, "spread");
});

test("chasing news is seen in the marks for trades and news", () => {
  const report = reportOf(HABITS["chase every good news"].act, true);
  assert.ok(report.chased.length > 5);
  assert.ok(markOf(report, "trades") <= 2);
  assert.ok(markOf(report, "news") <= 3);
});

test("the market teaches the right lessons on average", () => {
  const { habits } = measure(60);
  const of = (habit) => habits.find((entry) => entry.habit === habit);
  assert.ok(of("etf").average > of("money market fund").average, "risk is rewarded on average");
  assert.ok(of("etf").bad < 0, "but not every year");
  assert.ok(of("chase every good news").average < of("etf").average - 0.1, "chasing news costs money");
  assert.ok(of("cash").beatsInflation === 0, "cash loses to inflation");
  assert.ok(of("one company").bad < of("ten companies").bad, "one company is riskier than ten");
});

test("the report compares every habit after the tax still due", () => {
  const report = reportOf(STRATEGIES.ppf.act);
  const state = playStrategy(market, STRATEGIES.ppf.act);
  assert.ok(report.taxDue > 0);
  assert.equal(report.total, game.totalValue(state) - report.taxDue);
  assert.equal(report.comparison.find((entry) => entry.id === "ppf").total, report.total);
  assert.equal(report.realReturn, report.total / report.needed - 1);
});
