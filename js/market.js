import { ASSETS, COMPANIES, MARKET_NEWS, MONTHS, SECTORS } from "./data.js";
import { createRandom } from "./random.js";

// Months before the first turn, so the charts have something to show.
export const HISTORY_MONTHS = 12;

const CALM_RETURN = 0.013;   // monthly return without any extra risk
const RISK_REWARD = 0.006;   // extra monthly return for carrying the risk of the market
const MARKET_RISK = 0.05;
const FUND_FEE = 0.001;      // monthly management fee of the fund

const NEWS_KINDS = [
  { kind: "fresh", share: 0.2 },
  { kind: "priced", share: 0.4 },
  { kind: "overreaction", share: 0.2 },
  { kind: "empty", share: 0.2 },
];

function pickKind(random) {
  let left = random.next();
  for (const { kind, share } of NEWS_KINDS) {
    left -= share;
    if (left < 0) return kind;
  }
  return NEWS_KINDS.at(-1).kind;
}

// One company from every sector, so each game feels different.
const pickCompanies = (random) =>
  Object.keys(SECTORS).map((sector) =>
    random.pick(Object.keys(COMPANIES).filter((id) => COMPANIES[id].sector === sector)));

const newsAbout = (about, { good, bad }) => [
  ...good.map((text) => ({ about, up: true, text })),
  ...bad.map((text) => ({ about, up: false, text })),
];

// Creates one news item per month and notes how it moves the prices.
// The effects are keyed by the step that ends in a given month.
function createNews(random, stockIds) {
  const unused = [
    ...[...stockIds, "gold"].flatMap((id) => newsAbout(id, ASSETS[id])),
    ...newsAbout("market", MARKET_NEWS),
  ];
  const effects = {};
  const addEffect = (step, about, size) => {
    effects[step] ??= {};
    effects[step][about] = (effects[step][about] ?? 0) + size;
  };
  const news = [];
  for (let month = 0; month < MONTHS; month++) {
    const [item] = unused.splice(Math.floor(random.next() * unused.length), 1);
    const kind = pickKind(random);
    const step = HISTORY_MONTHS + month;
    const strength = random.between(0.03, 0.07) * (item.about === "market" ? 0.7 : 1);
    const size = item.up ? strength : -strength;
    if (kind === "fresh") addEffect(step + 1, item.about, size);
    if (kind === "priced") addEffect(step, item.about, size);
    if (kind === "overreaction") {
      addEffect(step, item.about, size * 1.5);
      addEffect(step + 1, item.about, -size * 0.75);
    }
    news.push({ ...item, kind });
  }
  return { news, effects };
}

export function createMarket(seed) {
  const random = createRandom(seed);
  const stockIds = pickCompanies(random);
  const tradedIds = [...stockIds, "fund", "gold"];
  const { news, effects } = createNews(random, stockIds);
  const prices = Object.fromEntries(tradedIds.map((id) => [id, [ASSETS[id].start]]));
  // Exact values without rounding, so small rounding errors do not add up.
  const exact = Object.fromEntries(tradedIds.map((id) => [id, ASSETS[id].start]));

  for (let step = 1; step <= HISTORY_MONTHS + MONTHS; step++) {
    const effect = effects[step] ?? {};
    const mood = random.normal(0, MARKET_RISK) + (effect.market ?? 0);
    const returns = {};
    for (const id of stockIds) {
      const { beta, risk } = COMPANIES[id];
      returns[id] = CALM_RETURN + beta * (RISK_REWARD + mood) + random.normal(0, risk) + (effect[id] ?? 0);
      returns[id] = Math.max(returns[id], -0.4);
    }
    const average = stockIds.reduce((sum, id) => sum + returns[id], 0) / stockIds.length;
    returns.fund = average - FUND_FEE;
    returns.gold = CALM_RETURN + 0.001 - 0.2 * mood + random.normal(0, 0.035) + (effect.gold ?? 0);

    for (const id of tradedIds) {
      exact[id] *= 1 + returns[id];
      prices[id].push(Math.max(1, Math.round(exact[id])));
    }
  }

  // Inflation and the deposit rate drift slowly from month to month.
  const priceLevel = [1];
  const depositRate = [];
  let inflation = random.between(0.01, 0.016);
  let rate = random.between(0.01, 0.015);
  for (let month = 0; month < MONTHS; month++) {
    inflation = Math.min(0.025, Math.max(0.004, inflation + random.normal(0, 0.0015)));
    rate = Math.min(0.02, Math.max(0.005, rate + random.normal(0, 0.0007)));
    priceLevel.push(priceLevel[month] * (1 + inflation));
    depositRate.push(Math.round(rate * 1000) / 1000);
  }

  return { seed, stockIds, tradedIds, prices, news, priceLevel, depositRate };
}
