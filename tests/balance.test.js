import test from "node:test";
import assert from "node:assert/strict";
import { measure } from "../tools/balance.js";

// These are the lessons of the game. If a change to the market breaks one, this test fails.
const { habits } = measure(1500);
const habit = (name) => habits.find((row) => row.habit === name);

test("chasing every good news item loses to inflation and to the fund", () => {
  const chase = habit("chase every good news");
  assert.ok(chase.average < 0);
  assert.ok(chase.average < habit("buy the fund and wait").average - 0.05);
});

test("even careful news trading does not beat the fund on average", () => {
  assert.ok(habit("good news, price still calm").average < habit("buy the fund and wait").average);
});

test("the fund pays off on average but is never a sure win", () => {
  const fund = habit("buy the fund and wait");
  assert.ok(fund.average > 0.02);
  assert.ok(fund.bad < -0.1);
  const deposit = habit("deposit account").beatsFund;
  assert.ok(deposit > 0.25 && deposit < 0.5, `deposit wins ${deposit}`);
});

test("one company is riskier than the fund", () => {
  assert.ok(habit("one company and wait").bad < habit("buy the fund and wait").bad);
});

test("cash always loses buying power", () => {
  assert.equal(habit("keep cash").beatsInflation, 0);
});
