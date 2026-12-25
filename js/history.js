import { STEPS } from "./calendar.js";
import { typeOf } from "./data.js";
import { volumes } from "./exchange.js";
import { HISTORY } from "./market.js";

// Turns the market into bars (open, high, low, close) for the charts.

export const RANGES = { "1G": 1, "1H": 5, "1A": 21, "3A": 63, "6A": 126, "1Y": 252 };
const onePriceADay = (id) => ["fund", "bond"].includes(typeOf(id));
const caches = new WeakMap();

function cached(market, key, create) {
  if (!caches.has(market)) caches.set(market, new Map());
  const cache = caches.get(market);
  if (!cache.has(key)) cache.set(key, create());
  return cache.get(key);
}

// A finished day in one bar.
export function dayBar(market, id, day) {
  return cached(market, `${id}:${day}`, () => {
    const time = HISTORY + day;
    if (onePriceADay(id)) {
      const close = id === "bond" ? market.bond.price[time] : market.funds[id][time - 1];
      return { day, open: close, high: close, low: close, close };
    }
    if (id === "etf" || id === "index") {
      const { open, close } = market[id];
      return { day, open: open[time], high: Math.max(open[time], close[time]), low: Math.min(open[time], close[time]), close: close[time] };
    }
    return { day, ...bar(market.path(id, day).prices, 0, STEPS) };
  });
}

function bar(prices, from, to) {
  const part = prices.slice(from, to + 1);
  return { open: part[0], high: Math.max(...part), low: Math.min(...part), close: part.at(-1) };
}

export const dayVolume = (market, id, day) =>
  cached(market, `volume:${id}:${day}`, () => volumes(market, id, day).reduce((sum, value) => sum + value, 0));

export const firstDay = (market, id) => (market.listedDay[id] > 0 ? market.listedDay[id] : 1 - HISTORY);

// Prices before a share split are divided, so the chart has no false crash.
export const splitFactor = (state, id, day) => {
  const { split } = state.market;
  return split.id === id && day < split.day && state.day >= split.day ? 1 + split.ratio : 1;
};

export function bars(state, id, range, candles = false) {
  const { market, day, step } = state;
  const list = [];
  const push = (item, key) => {
    const factor = splitFactor(state, id, item.day);
    list.push({ ...item, key, open: item.open / factor, high: item.high / factor, low: item.low / factor, close: item.close / factor });
  };
  const days = RANGES[range];
  const start = Math.max(firstDay(market, id), day - days + 1);
  if (days <= 5 && !onePriceADay(id)) {
    const size = days === 1 ? (candles ? 3 : 1) : 8;
    for (let d = start; d <= day; d++) {
      const { prices } = market.path(id, d);
      const last = d === day ? step : STEPS;
      if (size === 1) {
        for (let s = 0; s <= last; s++) push({ day: d, step: s, ...bar(prices, s, s) });
      } else {
        for (let s = 0; s < Math.max(last, 1); s += size) push({ day: d, step: Math.min(s + size, last), ...bar(prices, s, Math.min(s + size, last)) });
      }
    }
    return list;
  }
  for (let d = Math.min(start, day - 1); d < day; d++) if (d >= firstDay(market, id)) push(dayBar(market, id, d));
  if (!onePriceADay(id)) {
    const prices = market.path(id, day).prices;
    push({ day, ...bar(prices, 0, step) });
  } else if (id !== "bond" || step >= 24) push(dayBar(market, id, day));
  return list;
}

// The return of the last days, including today.
export function returnOver(state, id, days) {
  const list = bars(state, id, days > 126 ? "1Y" : days > 63 ? "6A" : days > 21 ? "3A" : "1A");
  return list.at(-1).close / list[0].close - 1;
}
