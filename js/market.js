import { DAYS, MONTH_STARTS, STEPS } from "./calendar.js";
import { COMPANIES, FUND_IDS, GOLD_NEWS, MARKET_NEWS, PRODUCTS, STOCK_IDS } from "./data.js";
import { count, exact, lira, percent } from "./format.js";
import { t } from "./lang.js";
import { createPath, limitsFrom, roundToTick } from "./exchange.js";
import { createRandom } from "./random.js";

// The whole year is created from one seed before the game starts. The player cannot move
// prices, and the comparison portfolios of the report live in exactly the same market.

export const HISTORY = 252; // trading days before the game, for the charts
const TOTAL = HISTORY + DAYS;

const CALM_RETURN = 0.24 / 252;  // daily return without the risk of shares
const RISK_REWARD = 0.08 / 252;  // extra daily return for carrying the risk of the market
const MARKET_RISK = 0.0125;
const SECTOR_RISK = 0.005;

const FUND_FEES = { ppf: 0.012 / 252, hsf: 0.022 / 252, alf: 0.012 / 252, brf: 0.012 / 252 };
const ETF_FEE = 0.003 / 252;

const NEWS_KINDS = [["fresh", 0.2], ["priced", 0.4], ["overreaction", 0.2], ["empty", 0.2]];
export const REVEAL_DAYS = 8; // after so many days the game tells what a news item really was

const at = (day) => HISTORY + day;
const roundTo = (value, step) => Math.round(value / step) * step;

function pickKind(random) {
  let left = random.next();
  return (NEWS_KINDS.find(([, share]) => (left -= share) < 0) ?? NEWS_KINDS.at(-1))[0];
}

function shuffle(random, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random.next() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Remembers how events move prices. gap: before the opening. jump: at one moment of the day.
// drift: slowly over the day.
function createEffects() {
  const effects = new Map();
  const cell = (about, time) => {
    const key = `${about}:${time}`;
    if (!effects.has(key)) effects.set(key, { gap: 0, drift: 0, jumps: [] });
    return effects.get(key);
  };
  return {
    gap: (about, time, size) => { cell(about, time).gap += size; },
    drift: (about, time, size) => { cell(about, time).drift += size; },
    jump: (about, time, step, size) => { cell(about, time).jumps.push({ step, size }); },
    of: (about, time) => effects.get(`${about}:${time}`) ?? { gap: 0, drift: 0, jumps: [] },
  };
}

// Interest rate, inflation and the wording of their announcements.
function createEconomy(random, effects, feed, calendar) {
  const policy = new Array(TOTAL).fill(0.36);
  for (let time = 0; time < HISTORY; time++) policy[time] = 0.36 + 0.01 * Math.max(0, Math.ceil((HISTORY - 40 - time) / 60));
  const surprises = new Map();
  const mood = random.pick(["cut", "cut", "hold", "hike"]);
  const steps = { cut: [-2.5, -2, -1.5, -1, -1, 0], hold: [-1, -0.5, 0, 0, 0.5, 1], hike: [2.5, 1.5, 1, 0, 0] }[mood];
  for (let day = 14; day < DAYS - 5; day += 31) {
    const before = policy[at(day) - 1];
    const change = random.pick(steps) / 100;
    const expected = change + random.pick([-1, -0.5, 0, 0, 0, 0, 0.5, 1]) / 100;
    const surprise = change - expected;
    for (let time = at(day); time < TOTAL; time++) policy[time] = roundTo(before + change, 0.0001);
    surprises.set(at(day), surprise);
    effects.jump("market", at(day), 24, -surprise * 1.6);
    effects.jump("usd", at(day), 24, -surprise * 0.4);
    calendar.push({ day, type: "rate", title: t("Merkez bankası faiz kararı", "Central bank rate decision"), time: "14:00" });
    feed.push({
      day, step: 24, type: "rate", about: "market", up: surprise < 0,
      title: change === 0 ? t(`Merkez bankası faizi değiştirmedi: ${rateText(before)}`, `The central bank kept its rate at ${rateText(before)}`)
        : t(`Merkez bankası faizi ${rateText(before)} seviyesinden ${rateText(before + change)} seviyesine ${change < 0 ? "indirdi" : "yükseltti"}`, `The central bank ${change < 0 ? "cut" : "raised"} its rate from ${rateText(before)} to ${rateText(before + change)}`),
      detail: `${t(`Beklenti ${rateText(before + expected)} idi.`, `The market expected ${rateText(before + expected)}.`)} ${surprise === 0 ? t("Karar beklendiği gibi geldi, bu yüzden piyasa pek oynamadı.", "The decision was as expected, so the market hardly moved.") : surprise < 0 ? t("Faiz beklenenden düşük kaldı. Bu, hisse ve tahvil için olumlu, lira için olumsuz sayılır.", "The rate came out lower than expected. That is seen as good for shares and bonds and bad for the lira.") : t("Faiz beklenenden yüksek kaldı. Bu, hisse ve tahvil için olumsuz, lira için olumlu sayılır.", "The rate came out higher than expected. That is seen as bad for shares and bonds and good for the lira.")}`,
    });
  }

  // monthly[0..11]: before the game, monthly[12..23]: the months of the game
  const monthly = [];
  let base = random.between(0.02, 0.025);
  for (let month = 0; month < 24; month++) {
    if (month >= 12) base = Math.max(0.006, base + random.normal(-0.0004, 0.001));
    monthly.push(roundTo(Math.max(0.002, base + random.normal(0, 0.003)), 0.0001));
  }
  const yearly = (month) => monthly.slice(month - 11, month + 1).reduce((level, rate) => level * (1 + rate), 1) - 1;
  const starts = [0, ...MONTH_STARTS];
  const priceLevel = [1];
  for (let day = 1; day < DAYS; day++) {
    const month = starts.findLastIndex((start) => start <= day);
    priceLevel.push(priceLevel[day - 1] * (1 + monthly[12 + month]) ** (1 / 21));
  }
  const releases = [];
  starts.forEach((start, month) => {
    const day = start + 1;
    const actual = monthly[11 + month];
    const expected = roundTo(actual + random.normal(0, 0.0015), 0.0001);
    releases.push({ day, yearly: yearly(11 + month) });
    effects.gap("market", at(day), -(actual - expected) * 3.5);
    calendar.push({ day, type: "inflation", title: t("Enflasyon açıklanıyor", "Inflation is announced"), time: "10:00" });
    feed.push({
      day, step: 0, type: "inflation", about: "market", up: actual < expected,
      title: t(`Aylık enflasyon ${rateText(actual, 2)}, yıllık ${rateText(yearly(11 + month))}`, `Inflation was ${rateText(actual, 2)} for the month and ${rateText(yearly(11 + month))} for the year`),
      detail: t(`Aylık beklenti ${rateText(expected, 2)} idi. Enflasyon, paranın alım gücünün ne kadar azaldığını gösterir.`, `The market expected ${rateText(expected, 2)} for the month. Inflation shows how much buying power your money lost.`),
    });
  });
  return { policy, surprises, priceLevel, releases };
}

const rateText = (rate, places = 1) => percent(rate, { sign: false, places });

function createNews(random, effects, feed, listedFrom) {
  const schedule = (about, items, first, strength) => {
    const span = (DAYS - 4 - first) / items.length;
    shuffle(random, items).forEach((item, i) => {
      const day = Math.floor(first + (i + random.next()) * span);
      const early = random.next() < 0.5;
      const step = early ? -1 : Math.floor(random.between(2, 40));
      const kind = pickKind(random);
      const size = random.between(0.5, 1.1) * strength * (item.up ? 1 : -1);
      const now = (part) => (early ? effects.gap(about, at(day), size * part) : effects.jump(about, at(day), step, size * part));
      if (kind === "fresh") {
        now(0.35);
        effects.drift(about, at(day + 1), size * 0.4);
        effects.drift(about, at(day + 2), size * 0.25);
      }
      if (kind === "priced") for (let i = 1; i <= 6; i++) effects.drift(about, at(day - i), size / 6);
      if (kind === "overreaction") {
        now(1.4);
        for (let i = 1; i <= REVEAL_DAYS; i++) effects.drift(about, at(day + i), (-size * 0.8) / REVEAL_DAYS);
      }
      if (kind === "empty") now(0.08);
      feed.push({ day, step, type: "news", about, up: item.up, title: item.text, kind });
    });
  };
  const asItems = ({ good, bad }) => [...good.map((text) => ({ text, up: true })), ...bad.map((text) => ({ text, up: false }))];
  for (const [id, first] of listedFrom) schedule(id, asItems(COMPANIES[id]), first === 0 ? 1 : first + 8, 0.03 + COMPANIES[id].risk * 0.6);
  schedule("market", asItems(MARKET_NEWS), 2, 0.03);
  schedule("gold", asItems(GOLD_NEWS), 5, 0.035);
}

// Quarterly results. The price reacts to the surprise, not to the profit itself.
function planEarnings(random, effects, listedFrom) {
  const plans = [];
  for (const [id, listed] of listedFrom) {
    let quarter = 0;
    for (const first of [24, 87, 149, 211]) {
      const day = first + Math.floor(random.next() * 22);
      const surprise = random.normal(0, 0.12);
      const growth = (1 + 0.055 * quarter++) * (1 + random.normal(0, 0.05));
      if (day < listed + 15) continue;
      const priced = random.next() < 0.4;
      if (priced) {
        for (let i = 1; i <= 6; i++) effects.drift(id, at(day - i), (surprise * 0.4) / 6);
        effects.gap(id, at(day + 1), -surprise * 0.08);
      } else effects.gap(id, at(day + 1), surprise * 0.4);
      plans.push({ id, day, surprise, growth, kind: priced ? "priced" : "fresh" });
    }
  }
  return plans;
}

function createStock({ random, id, first, mood, sectorMood, effects, dividend, split, pop }) {
  const { start, beta, risk } = COMPANIES[id];
  const own = risk / Math.sqrt(21);
  const open = new Array(TOTAL);
  const close = new Array(TOTAL);
  const base = new Array(TOTAL);
  const jumps = new Array(TOTAL);
  const drift = CALM_RETURN + beta * RISK_REWARD - 0.5 * (beta ** 2 * MARKET_RISK ** 2 + SECTOR_RISK ** 2 + own ** 2);
  let carry = pop; // what the daily limit did not allow yet moves on to the next day
  for (let time = first; time < TOTAL; time++) {
    let reference = time === first ? start : close[time - 1];
    if (dividend && time === at(dividend.announced)) dividend.gross = Math.max(1, Math.round(reference * COMPANIES[id].yield));
    if (dividend && time === at(dividend.day)) reference -= dividend.gross;
    if (split && time === at(split.day)) reference /= 1 + split.ratio;
    base[time] = roundToTick(id, reference);
    const { floor, ceiling } = limitsFrom(id, base[time]);
    const market = effects.of("market", time);
    const mine = effects.of(id, time);
    const noise = beta * mood[time] + sectorMood[time] + random.normal(0, own);
    const overnight = carry + beta * market.gap + mine.gap + 0.3 * noise;
    jumps[time] = [...market.jumps.map(({ step, size }) => ({ step, size: beta * size })), ...mine.jumps];
    const day = overnight + 0.7 * noise + drift + beta * market.drift + mine.drift
      + jumps[time].reduce((sum, jump) => sum + jump.size, 0);
    const fit = (price) => Math.min(ceiling, Math.max(floor, roundToTick(id, price)));
    const wanted = reference * Math.exp(day);
    open[time] = fit(reference * Math.exp(overnight));
    close[time] = fit(wanted);
    carry = wanted > ceiling || wanted < floor ? Math.log(wanted / close[time]) : 0;
  }
  return { open, close, base, jumps, first, volatility: Math.hypot(own, beta * MARKET_RISK) * 0.75 };
}

function createSpot({ random, id, mood, effects, follow }) {
  const open = new Array(TOTAL);
  const close = new Array(TOTAL);
  const jumps = new Array(TOTAL);
  const settings = {
    usd: { drift: 0.17 / 252, own: 0.0025, market: -0.03 },
    eur: { drift: 0, own: 0.0035, market: 0 },
    gold: { drift: 0.09 / 252, own: 0.0095, market: -0.12 },
  }[id];
  let price = PRODUCTS[id].start;
  for (let time = 0; time < TOTAL; time++) {
    const mine = effects.of(id, time);
    const followed = follow ? { gap: Math.log(follow.open[time] / (follow.close[time - 1] ?? follow.open[time])), day: Math.log(follow.close[time] / (follow.close[time - 1] ?? follow.open[time])), jumps: follow.jumps[time] } : { gap: 0, day: 0, jumps: [] };
    const noise = random.normal(0, settings.own) + settings.market * mood[time];
    const gap = followed.gap + mine.gap + 0.4 * noise;
    jumps[time] = [...mine.jumps, ...followed.jumps];
    open[time] = price * Math.exp(gap);
    close[time] = price * Math.exp(followed.day + mine.gap + mine.drift + noise + settings.drift + mine.jumps.reduce((sum, jump) => sum + jump.size, 0));
    price = close[time];
  }
  return { open, close, jumps, first: 0, volatility: settings.own };
}

// A bond with two coupons a year. Its price is today's value of everything it still pays.
export const COUPON_DAYS = [62, 188, 314, 440];
function createBond(random, economy) {
  const start = economy.policy[HISTORY] - 0.045;
  const coupon = Math.round(PRODUCTS.bond.start * ((1 + start) ** 0.5 - 1));
  const yields = [];
  const price = [];
  let rate = economy.policy[0] - 0.045;
  for (let time = 0; time < TOTAL; time++) {
    const target = economy.policy[time] - 0.045;
    rate += 0.03 * (target - rate) + random.normal(0, 0.0022) + 0.5 * (economy.surprises.get(time) ?? 0);
    yields.push(rate);
    const value = (days, amount) => amount / (1 + rate) ** (days / 252);
    // before the game the same bond is shown as if it had always two years left
    const day = Math.max(0, time - HISTORY);
    const flows = COUPON_DAYS.filter((payday) => payday > day);
    price.push(Math.round(flows.reduce((sum, payday) => sum + value(payday - day, coupon), 0) + value(COUPON_DAYS.at(-1) - day, PRODUCTS.bond.start)));
  }
  return { yields, price, coupon };
}

export function createMarket(seed) {
  const random = createRandom(seed);
  const effects = createEffects();
  const feed = [];
  const calendar = [];

  // Two companies are not on the exchange yet.
  const newcomers = shuffle(random, STOCK_IDS).slice(0, 2);
  const ipos = newcomers.map((id, i) => {
    const day = Math.floor(i === 0 ? random.between(45, 80) : random.between(130, 185));
    const price = roundToTick(id, COMPANIES[id].start);
    const lots = Math.max(5, Math.round(random.between(150_000, 500_000) / price));
    return { id, day, price, lots, opens: day - 6, closes: day - 4, allocated: day - 2 };
  });
  const listedFrom = STOCK_IDS.map((id) => [id, ipos.find((ipo) => ipo.id === id)?.day ?? 0]);
  const listedDay = Object.fromEntries(listedFrom);

  const economy = createEconomy(random, effects, feed, calendar);
  createNews(random, effects, feed, listedFrom);
  const earnings = planEarnings(random, effects, listedFrom);

  const mood = Array.from({ length: TOTAL }, () => random.normal(0, MARKET_RISK) * (random.next() < 0.04 ? 2.2 : 1));
  const sectorMoods = {};
  const old = STOCK_IDS.filter((id) => listedDay[id] === 0);
  const splitId = random.pick(old);
  const split = { id: splitId, ratio: 1, day: Math.floor(random.between(95, 190)) };
  split.announced = split.day - 12;

  const series = {};
  const dividends = [];
  for (const [id, listed] of listedFrom) {
    const { sector } = COMPANIES[id];
    sectorMoods[sector] ??= Array.from({ length: TOTAL }, () => random.normal(0, SECTOR_RISK));
    let dividend = null;
    if (COMPANIES[id].yield > 0 && listed === 0) {
      const day = Math.floor(random.between(50, 120));
      dividend = { id, day, announced: day - 18 };
      dividends.push(dividend);
    }
    series[id] = createStock({
      random, id, mood, effects, dividend, sectorMood: sectorMoods[sector],
      first: listed === 0 ? 0 : at(listed),
      split: id === splitId ? split : null,
      pop: listed === 0 ? 0 : Math.max(-0.25, Math.min(0.6, random.normal(0.12, 0.22))),
    });
  }
  series.usd = createSpot({ random, id: "usd", mood, effects });
  series.eur = createSpot({ random, id: "eur", mood, effects, follow: series.usd });
  series.gold = createSpot({ random, id: "gold", mood, effects, follow: series.usd });
  const bond = createBond(random, economy);

  // The index and the fund that follows it: every company counts the same.
  const members = (time) => STOCK_IDS.filter((id) => series[id].first === 0 || time >= series[id].first + 5);
  const averageMove = (time, priceOf) => {
    const ids = members(time);
    return ids.reduce((sum, id) => sum + priceOf(id) / series[id].base[time], 0) / ids.length;
  };
  const index = { open: [], close: [] };
  const etf = { open: [], close: [] };
  const funds = Object.fromEntries(FUND_IDS.map((id) => [id, [PRODUCTS[id].start]]));
  for (let time = 0; time < TOTAL; time++) {
    const opened = averageMove(time, (id) => series[id].open[time]);
    const closed = averageMove(time, (id) => series[id].close[time]);
    index.open.push((index.close[time - 1] ?? 10000) * opened);
    index.close.push((index.close[time - 1] ?? 10000) * closed);
    etf.open.push((etf.close[time - 1] ?? PRODUCTS.etf.start) * opened);
    etf.close.push((etf.close[time - 1] ?? PRODUCTS.etf.start) * (closed - ETF_FEE));
    if (time === 0) continue;
    const grow = (id, move) => funds[id].push(funds[id][time - 1] * (move - FUND_FEES[id]));
    grow("ppf", 1 + (economy.policy[time] * 0.94) / 252);
    grow("hsf", closed + random.normal(0, 0.002));
    grow("alf", series.gold.close[time] / series.gold.close[time - 1]);
    const paid = COUPON_DAYS.includes(time - HISTORY) ? bond.coupon : 0;
    grow("brf", (bond.price[time] + paid) / bond.price[time - 1]);
  }

  // Profit numbers need the finished prices.
  const profits = Object.fromEntries(listedFrom.map(([id, listed]) => {
    const { pe } = COMPANIES[id];
    const yearly = series[id].close[Math.max(series[id].first, HISTORY - 1)] / pe;
    return [id, [{ day: listed, perShare: yearly }]];
  }));
  for (const plan of earnings.sort((a, b) => a.day - b.day)) {
    const { id, day, surprise, growth, kind } = plan;
    const list = profits[id];
    const quarterly = list[0].perShare / 4;
    const expected = quarterly * growth;
    const actual = expected * (1 + surprise);
    list.push({ day: day + 1, perShare: list.at(-1).perShare - quarterly + actual });
    const millions = (perShare) => lira(t(`${count(Math.round((perShare / 100) * COMPANIES[id].shares))} milyon`, `${count(Math.round((perShare / 100) * COMPANIES[id].shares))} million`));
    calendar.push({ day, type: "earnings", about: id, title: t(`${COMPANIES[id].name} bilançosu`, `${COMPANIES[id].name} quarterly results`), time: "18:40" });
    feed.push({
      day: day + 1, step: -1, type: "earnings", about: id, up: surprise > 0, kind,
      title: t(`${COMPANIES[id].name} çeyrek kârını ${millions(actual)} açıkladı`, `${COMPANIES[id].name} reported a quarterly profit of ${millions(actual)}`),
      detail: t(`Beklenti ${millions(expected)} idi. Fiyat, kârın büyüklüğüne değil beklentiden ne kadar farklı olduğuna tepki verir.`, `The market expected ${millions(expected)}. The price reacts to the difference from what was expected, not to the size of the profit.`),
    });
  }
  for (const { id, day, announced, gross } of dividends) {
    calendar.push({ day, from: announced, type: "dividend", about: id, title: t(`${COMPANIES[id].name} temettü günü: hisse başına ${exact(gross)}`, `${COMPANIES[id].name} dividend day: ${exact(gross)} per share`), time: "10:00" });
    feed.push({ day: announced, step: -1, type: "dividend", about: id, up: null, title: t(`${COMPANIES[id].name} hisse başına brüt ${exact(gross)} temettü dağıtacak`, `${COMPANIES[id].name} will pay a dividend of ${exact(gross)} per share before tax`),
      detail: t("Temettü gününden önceki akşam hisseye sahip olanlar parayı alır. O sabah fiyat, dağıtılan tutar kadar düşük başlar.", "Everyone who owns the share on the evening before the dividend day gets the money. That morning the price starts lower by the same amount.") });
  }
  {
    const { id, day, announced } = split;
    calendar.push({ day, from: announced, type: "split", about: id, title: t(`${COMPANIES[id].name} bedelsiz: 1 hisse 2 olur`, `${COMPANIES[id].name} stock split: 1 share becomes 2`), time: "10:00" });
    feed.push({ day: announced, step: -1, type: "split", about: id, up: null, title: t(`${COMPANIES[id].name} %100 bedelsiz sermaye artırımı yapacak`, `${COMPANIES[id].name} will split its shares: every share becomes two`),
      detail: t("Hisse sayın iki katına çıkar, fiyat yarıya iner. Toplam değerin değişmez, yani bu tek başına kazanç değildir.", "You own twice as many shares at half the price. Their total value does not change, so this alone is not a gain.") });
  }
  for (const { id, day, opens, price } of ipos) {
    calendar.push({ day: opens, from: opens - 6, type: "ipo", about: id, title: t(`${COMPANIES[id].name} halka arzı başlıyor`, `${COMPANIES[id].name} IPO opens for orders`), time: "10:00" });
    calendar.push({ day, from: opens, type: "ipo", about: id, title: t(`${COMPANIES[id].name} borsada işlem görmeye başlıyor`, `${COMPANIES[id].name} starts trading on the exchange`), time: "10:00" });
    feed.push({ day: opens - 6, step: -1, type: "ipo", about: id, up: null, title: t(`${COMPANIES[id].name} halka açılıyor, fiyat ${exact(price)}`, `${COMPANIES[id].name} is going public at ${exact(price)} a share`),
      detail: t("Üç gün boyunca talep toplanır. Hisseler katılanlara eşit dağıtılır, bu yüzden istediğinden az alabilirsin. Kalan paran geri gelir.", "Requests are collected for three days. The shares are divided equally, so you may get fewer than you asked for. The rest of your money comes back.") });
  }

  const byTime = (a, b) => a.day - b.day || (a.step ?? 0) - (b.step ?? 0);
  feed.sort(byTime).forEach((item, i) => { item.id = i; });
  calendar.sort((a, b) => a.day - b.day);
  const feedByDay = Map.groupBy(feed, (item) => item.day);

  const paths = new Map();
  const market = {
    seed, series, index, etf, funds, bond, feed, calendar, ipos, dividends, split, listedDay, profits, ...economy,
    newsOf: (day) => feedByDay.get(day) ?? [],
    isListed: (id, day) => !(listedDay[id] > day),
    limits: (id, day) => {
      if (id === "etf") return limitsFrom("etf", etf.close[at(day) - 1]);
      return limitsFrom(id, series[id].base[at(day)]);
    },
    path(id, day) {
      const key = `${id}:${day}`;
      if (!paths.has(key)) paths.set(key, buildPath(id, at(day)));
      return paths.get(key);
    },
  };

  function buildPath(id, time) {
    if (id === "etf" || id === "index") {
      const ids = members(time);
      const all = ids.map((member) => market.path(member, time - HISTORY).prices);
      const source = id === "etf" ? etf : index;
      const before = source.close[time - 1] ?? source.open[time];
      const prices = Array.from({ length: STEPS + 1 }, (_, step) => {
        const move = ids.reduce((sum, member, i) => sum + all[i][step] / series[member].base[time], 0) / ids.length;
        return id === "etf" ? roundToTick("etf", before * move) : before * move;
      });
      return { prices, halted: new Set() };
    }
    const { open, close, base, jumps, volatility } = series[id];
    if (base) return createPath({ id, seed, time, open: open[time], close: close[time], base: base[time], jumps: jumps[time], volatility });
    const { prices } = createPath({ id, seed, time, open: open[time], close: close[time], base: open[time], jumps: jumps[time], volatility, exact: true });
    return { prices: prices.map(Math.round), halted: new Set() };
  }
  return market;
}

// Yearly interest of a 32-day deposit.
export const depositRate = (market, day) => market.policy[at(day)] - 0.005;
