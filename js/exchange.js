import { STEPS } from "./calendar.js";
import { COMPANIES, RULES, typeOf } from "./data.js";
import { randomFor } from "./random.js";

// How prices behave inside one trading day: price steps, limits, halts and the order book.

// The smallest price change of a share (kuruş), by price level.
const STOCK_TICKS = [[2000, 1], [5000, 2], [10000, 5], [25000, 10], [50000, 25], [100000, 50], [250000, 100], [Infinity, 250]];
const ETF_TICKS = [[5000, 1], [10000, 2], [25000, 5], [50000, 10], [100000, 25], [250000, 50], [Infinity, 100]];

export function tickSize(id, price) {
  const type = typeOf(id);
  if (type !== "stock" && type !== "etf") return 1;
  return (type === "etf" ? ETF_TICKS : STOCK_TICKS).find(([below]) => price < below)[1];
}

export function roundToTick(id, price, round = Math.round) {
  const tick = tickSize(id, price);
  return Math.max(tick, round(price / tick) * tick);
}

// The limits are rounded inwards, like on the real exchange.
export const limitsFrom = (id, base) => ({
  floor: roundToTick(id, base * (1 - RULES.dailyLimit) - 1e-6, Math.ceil),
  ceiling: roundToTick(id, base * (1 + RULES.dailyLimit) + 1e-6, Math.floor),
});

// Creates the 49 prices of a day (10:00, 10:10, ... 18:00) between a known open and close.
export function createPath({ id, seed, time, open, close, base, jumps = [], volatility, exact = false }) {
  const random = randomFor(seed, id, time, "path");
  const walk = [0];
  for (let step = 1; step <= STEPS; step++) walk.push(walk[step - 1] + random.normal(0, 1));
  const jumped = jumps.reduce((sum, { size }) => sum + size, 0);
  const drift = Math.log(close / open) - jumped;
  const { floor, ceiling } = limitsFrom(id, base);

  const prices = [open];
  const halted = new Set();
  let reference = open; // the halt looks at the last single price, not at yesterday's close
  for (let step = 1; step < STEPS; step++) {
    if (halted.has(step)) {
      prices.push(prices[step - 1]);
      continue;
    }
    const part = step / STEPS;
    const bridge = (walk[step] - part * walk[STEPS]) * (volatility / Math.sqrt(STEPS));
    const news = jumps.reduce((sum, jump) => sum + (jump.step <= step ? jump.size : 0), 0);
    let price = open * Math.exp(drift * part + bridge + news);
    if (exact) {
      prices.push(price);
      continue;
    }
    price = Math.min(ceiling, Math.max(floor, roundToTick(id, price)));
    const move = price / reference - 1;
    if (Math.abs(move) >= RULES.haltMove && step < STEPS - 1) {
      price = roundToTick(id, reference * (1 + Math.sign(move) * RULES.haltMove));
      price = Math.min(ceiling, Math.max(floor, price));
      reference = price;
      halted.add(step + 1);
    }
    prices.push(price);
  }
  prices.push(close);
  return { prices, halted };
}

// The waiting orders of other people: ten prices on both sides.
export function orderBook(market, id, day, step) {
  const { prices } = market.path(id, day);
  const price = prices[step];
  const { floor, ceiling } = market.limits(id, day);
  const random = randomFor(market.seed, id, day, step, "book");
  const depth = typeOf(id) === "etf" ? 90000 : COMPANIES[id].depth;
  const lots = (level) => Math.max(1, Math.round(((depth * 100) / price) * random.between(0.35, 1.3) * (1 + level * 0.12)));
  const buyerLast = random.next() < 0.5; // was the last trade at the buying or the selling price?
  const side = (start, direction, edge) => {
    const levels = [];
    let at = start;
    while (levels.length < 10 && (edge - at) * direction >= 0) {
      levels.push({ price: at, lots: lots(levels.length) });
      at = roundToTick(id, at + direction * tickSize(id, direction < 0 ? at - 1 : at));
    }
    return levels;
  };
  // At the ceiling nobody sells and at the floor nobody buys.
  const atCeiling = price >= ceiling;
  const atFloor = price <= floor;
  const tick = tickSize(id, price);
  const bid = atCeiling || (buyerLast && !atFloor) ? price : price - tick;
  const ask = atFloor || !(buyerLast && !atFloor) ? price : price + tick;
  return {
    bids: atFloor ? [] : side(bid, -1, floor),
    asks: atCeiling ? [] : side(ask, 1, ceiling),
  };
}

// Traded lots of every ten minutes, busier in the morning, near the close and on wild days.
export function volumes(market, id, day) {
  const { prices } = market.path(id, day);
  const random = randomFor(market.seed, id, day, "volume");
  const depth = (typeOf(id) === "etf" ? 90000 : COMPANIES[id].depth) * 100;
  return prices.slice(1).map((price, i) => {
    const rush = 1 + 1.4 * Math.abs(i / (STEPS - 1) - 0.5);
    const move = 1 + 60 * Math.abs(price / prices[i] - 1);
    return Math.round((depth / price) * 6 * rush * move * random.between(0.5, 1.5));
  });
}

