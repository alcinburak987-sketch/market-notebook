// Plays many games with simple habits to check that the game teaches the right lessons.
// Run: node tools/balance.js [number of markets]
import * as game from "../js/game.js";
import { createMarket } from "../js/market.js";
import { playStrategy, STRATEGIES } from "../js/report.js";

const sellAll = (state, except) => {
  for (const id of state.market.tradedIds) if (id !== except) game.sell(state, id, state.holdings[id].shares);
};
const target = (about) => (about === "market" ? "fund" : about);

export const HABITS = {
  "buy the fund and wait": STRATEGIES.fund,
  "deposit account": STRATEGIES.deposit,
  "buy gold and wait": STRATEGIES.gold,
  "keep cash": () => {},
  "one company and wait": (state) => {
    const { stockIds, seed } = state.market;
    const id = stockIds[seed % stockIds.length];
    game.buy(state, id, game.maxBuy(state, id));
  },
  // Moves everything into whatever today's good news is about.
  "chase every good news": (state) => {
    const { about, up } = state.market.news[state.month];
    const id = target(about);
    if (!up) return sellAll(state);
    sellAll(state, id);
    game.buy(state, id, game.maxBuy(state, id));
  },
  // The same, but only when the price has not moved yet.
  "good news, price still calm": (state) => {
    const { about, up } = state.market.news[state.month];
    const id = target(about);
    const change = game.priceOf(state, id) / game.priceOf(state, id, 1) - 1;
    if (up && change < 0.02) {
      sellAll(state, id);
      game.buy(state, id, game.maxBuy(state, id));
    } else {
      sellAll(state);
      game.buy(state, "fund", game.maxBuy(state, "fund"));
    }
  },
};

export function measure(markets) {
  const results = {};
  const fund = [];
  const inflation = [];
  for (let seed = 1; seed <= markets; seed++) {
    const market = createMarket(seed);
    inflation.push(market.priceLevel.at(-1) - 1);
    for (const [habit, act] of Object.entries(HABITS)) {
      const real = game.realReturn(playStrategy(market, act));
      (results[habit] ??= []).push(real);
    }
    fund.push(results["buy the fund and wait"].at(-1));
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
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
        beatsFund: mean(list.map((x, i) => (x > fund[i] ? 1 : 0))),
      };
    }),
  };
}

if (process.argv[1]?.endsWith("balance.js")) {
  const markets = Number(process.argv[2] ?? 2000);
  const { inflation, habits } = measure(markets);
  const percent = (x) => `${(x * 100).toFixed(1)}%`;
  console.log(`${markets} markets, average inflation ${percent(inflation)}. Returns are after inflation.`);
  console.table(Object.fromEntries(habits.map(({ habit, ...row }) =>
    [habit, Object.fromEntries(Object.entries(row).map(([key, value]) => [key, percent(value)]))])));
}
