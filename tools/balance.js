// Plays many years with simple habits to check that the game teaches the right lessons.
// Run: node tools/balance.js [number of markets] [first seed]
import { STOCK_IDS } from "../js/data.js";
import { HISTORY, createMarket } from "../js/market.js";
import * as game from "../js/game.js";
import { playStrategy, STRATEGIES } from "../js/report.js";

const buyAll = (state, id) => {
  const shares = game.maxShares(state, id, "buy");
  if (shares > 0) game.placeOrder(state, { id, side: "buy", type: "market", shares });
};
const sellAll = (state, except) => {
  for (const id of Object.keys(state.holdings)) {
    const shares = game.freeShares(state, id);
    if (id !== except && shares > 0) game.placeOrder(state, { id, side: "sell", type: "market", shares });
  }
};
// Good news of this morning or yesterday about something on the exchange.
const goodNews = (state) =>
  [...state.market.newsOf(state.day).filter((item) => item.step <= 0), ...state.market.newsOf(state.day - 1).filter((item) => item.step > 0)]
    .filter((item) => ["news", "earnings"].includes(item.type) && item.up && (item.about === "market" || (STOCK_IDS.includes(item.about) && state.market.isListed(item.about, state.day))));
const target = (item) => (item.about === "market" ? "etf" : item.about);
const oldCompanies = (market) => STOCK_IDS.filter((id) => market.listedDay[id] === 0);

const monthly = (act) => ({ act, everyDay: false });
const daily = (act) => ({ act, everyDay: true });
export const HABITS = {
  "etf": monthly(STRATEGIES.etf.act),
  "stock fund": monthly((state) => game.orderFund(state, "hsf", "buy", game.settledCash(state))),
  "money market fund": monthly(STRATEGIES.ppf.act),
  "deposit": monthly(STRATEGIES.deposit.act),
  "bond": monthly((state) => game.tradeDirect(state, "bond", "buy", game.maxDirect(state, "bond", "buy"))),
  "gold": monthly(STRATEGIES.gold.act),
  "dollar": monthly((state) => game.tradeDirect(state, "usd", "buy", game.maxDirect(state, "usd", "buy"))),
  "cash": monthly(STRATEGIES.cash.act),
  "one company": monthly((state) => {
    const old = oldCompanies(state.market);
    buyAll(state, old[state.seed % old.length]);
  }),
  "ten companies": monthly((state) => {
    const old = oldCompanies(state.market).slice(0, 10);
    const part = game.buyingPower(state) / 10.2;
    for (const id of old) {
      const shares = Math.floor(part / (game.priceOf(state, id) * 1.003));
      if (shares > 0) game.placeOrder(state, { id, side: "buy", type: "market", shares });
    }
  }),
  "chase every good news": daily((state) => {
    const [item] = goodNews(state);
    if (!item) return;
    sellAll(state, target(item));
    buyAll(state, target(item));
  }),
  // The same, but only when the price has not moved much yet.
  "good news, calm price": daily((state) => {
    const item = goodNews(state).find((entry) => {
      const id = target(entry);
      const { market, day } = state;
      const before = id === "etf" ? market.etf.close : market.series[id].close;
      return game.priceOf(state, id) / before[Math.max(0, HISTORY + day - 7)] - 1 < 0.02 && game.dayChange(state, id) < 0.03 && game.dayChange(state, id) > 0.003;
    });
    if (item) {
      sellAll(state, target(item));
      buyAll(state, target(item));
    }
  }),
  "cash and every public offering": daily((state) => {
    const ipo = game.openIpo(state);
    if (ipo && !state.ipoRequests.length) game.requestIpo(state, ipo.id, Math.min(ipo.lots, Math.floor(game.settledCash(state) / ipo.price)));
  }),
};

export function measure(markets, first = 1) {
  const results = {};
  const inflation = [];
  for (let seed = first; seed < first + markets; seed++) {
    const market = createMarket(seed);
    inflation.push(market.priceLevel.at(-1) - 1);
    for (const [habit, { act, everyDay }] of Object.entries(HABITS)) {
      (results[habit] ??= []).push(game.realReturn(playStrategy(market, act, everyDay)));
    }
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const { etf } = results;
  return {
    inflation: mean(inflation),
    habits: Object.entries(results).map(([habit, list]) => {
      const sorted = [...list].sort((a, b) => a - b);
      return {
        habit,
        average: mean(list),
        bad: sorted[Math.floor(list.length * 0.1)],
        good: sorted[Math.floor(list.length * 0.9)],
        beatsInflation: mean(list.map((x) => (x > 0 ? 1 : 0))),
        beatsEtf: mean(list.map((x, i) => (x > etf[i] ? 1 : 0))),
      };
    }),
  };
}

if (process.argv[1]?.endsWith("balance.js")) {
  const markets = Number(process.argv[2] ?? 200);
  const { inflation, habits } = measure(markets, Number(process.argv[3] ?? 1));
  const percent = (x) => `${(x * 100).toFixed(1)}%`;
  console.log(`${markets} markets, average inflation ${percent(inflation)}. Returns are after inflation.`);
  console.table(Object.fromEntries(habits.map(({ habit, ...row }) =>
    [habit, Object.fromEntries(Object.entries(row).map(([key, value]) => [key, percent(value)]))])));
}
