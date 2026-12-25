import assert from "node:assert/strict";
import { test } from "node:test";
import { DAYS } from "../js/calendar.js";
import { ASSETS, STOCK_IDS } from "../js/data.js";
import { percent, price, readNumber } from "../js/format.js";
import * as game from "../js/game.js";
import { GLOSSARY } from "../js/glossary.js";
import { bars, RANGES } from "../js/history.js";
import { logo } from "../js/logos.js";
import { createMarket } from "../js/market.js";
import { createReport } from "../js/report.js";
import * as screens from "../js/screens.js";
import * as tickets from "../js/ticket.js";

const market = createMarket(21);
const ui = { tab: "stocks", sort: "name", sector: "", search: "", range: "1A", candles: false, newsFilter: "all", watch: ["bolsepet"], log: [], goals: [], seen: {} };

function check(html, where) {
  assert.doesNotMatch(html, /undefined|NaN|Infinity|\[object|null/, where);
  for (const [, key] of html.matchAll(/data-do="term" data-key="(\w+)"/g)) assert.ok(GLOSSARY[key], key);
  for (const [, key, id] of html.matchAll(/data-live="(\w+)" data-id="(\w+)"/g)) ui.found.push([key, id]);
}

test("every page can be drawn on every kind of day", () => {
  const state = game.createGame(21, market);
  for (let day = 0; day < DAYS; day++) {
    if (day > 0) game.openDay(state);
    if (day % 9 === 0) {
      const id = STOCK_IDS[day % STOCK_IDS.length];
      if (market.isListed(id, day)) {
        game.placeOrder(state, { id, side: "buy", type: "market", shares: 3 });
        game.placeOrder(state, { id, side: "sell", type: "stop", shares: 1, stop: 100 });
      }
      game.orderFund(state, ["ppf", "hsf", "alf", "brf"][day % 4], "buy", 50_000);
      game.tradeDirect(state, ["gold", "usd", "bond"][day % 3], "buy", 1);
      game.openDeposit(state, 100_000);
    }
    const ipo = game.openIpo(state);
    if (ipo) game.requestIpo(state, ipo.id, 3);
    if (day % 6 === 0 || ipo || day > DAYS - 3) {
      for (const step of [0, 24, 48]) {
        while (state.step < step) game.tick(state);
        ui.found = [];
        for (const page of ["home", "orders", "news", "learn"]) check(screens[page](state, ui), `${page} ${day}`);
        for (const tab of ["stocks", "funds", "spot", "interest", "ipo"]) check(screens.market(state, { ...ui, tab }), `${tab} ${day}`);
        for (const id of Object.keys(ASSETS).filter((_, i) => (i + day) % 5 === 0)) {
          if (!market.isListed(id, day)) continue;
          check(screens.asset(state, { ...ui, id }), `${id} ${day}`);
          if (game.isExchangeTraded(id)) check(screens.book(state, id), `book ${id}`);
          for (const side of ["buy", "sell"]) check(tickets.drawTicket(state, tickets.createTicket(id, side)), `ticket ${id}`);
        }
        for (const [key, id] of ui.found) check(screens.liveValue(state, key, id).text, `${key} ${id}`);
      }
    }
    while (game.isOpen(state)) game.tick(state);
  }
  assert.ok(state.finished);
  check(screens.report(state, createReport(state)), "report");
});

test("charts have bars for every range and no false crash after a share split", () => {
  const { id, day } = market.split;
  const state = game.createGame(21, market);
  while (state.day < day + 3) {
    while (game.isOpen(state)) game.tick(state);
    game.openDay(state);
  }
  for (const range of Object.keys(RANGES)) assert.ok(bars(state, id, range).length > 0);
  const list = bars(state, id, "1A");
  for (let i = 1; i < list.length; i++) assert.ok(list[i].close > list[i - 1].close * 0.8);
});

test("every asset has a drawing", () => {
  for (const id of [...Object.keys(ASSETS), "deposit"]) assert.doesNotMatch(logo(id), /undefined/, id);
});

test("numbers are written and read the Turkish way", () => {
  assert.equal(price(123456), "1.234,56");
  assert.equal(percent(0.0425), "+%4,25");
  assert.equal(percent(-0.5, { places: 0 }), "−%50");
  assert.deepEqual(["1.234,50", "1234,5", "161.8", "5.000", "12 ₺"].map(readNumber), [1234.5, 1234.5, 161.8, 5000, 12]);
  assert.ok(Number.isNaN(readNumber("abc")) && Number.isNaN(readNumber("")));
});
