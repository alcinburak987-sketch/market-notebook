import { DAYS, daysBetween, MONTH_STARTS, STEPS } from "./calendar.js";
import { PRODUCTS, RULES, SALARY, START_CASH, STOCK_IDS, typeOf } from "./data.js";
import { orderBook, tickSize, volumes } from "./exchange.js";
import { COUPON_DAYS, createMarket, depositRate, HISTORY } from "./market.js";

// The rules of the game: accounts, orders, settlement and taxes. Nothing here knows the screen.
// The state is plain data so it can be saved; the market is rebuilt from the seed.

export function createGame(seed, market = createMarket(seed)) {
  const state = {
    version: 2, seed, day: 0, step: 0, finished: false,
    cash: START_CASH,
    pending: [],       // money of sales that arrives later: { day, amount }
    holdings: {},      // id -> { shares, cost }
    orders: [],        // waiting stock orders
    fundOrders: [],    // waiting fund orders
    deposits: [],      // { amount, day, due, rate, renew }
    ipoRequests: [],   // { id, lots, blocked }
    contributions: [{ day: 0, amount: START_CASH }],
    totals: { commission: 0, tax: 0, interest: 0, dividends: 0, coupons: 0, spread: 0 },
    trades: [],        // every filled trade, newest last
    history: [START_CASH],
    idle: [],          // share of idle cash at every close
    biggest: [],       // share of the biggest single company at every close
    nextId: 1,
    taken: {},         // lots already taken from the order book in this step: "id:side" -> lots
  };
  Object.defineProperty(state, "market", { value: market, enumerable: false });
  return state;
}

export function loadGame(saved) {
  if (saved?.version !== 2) return null;
  const state = { taken: {}, ...saved }; // older saves have no `taken`
  Object.defineProperty(state, "market", { value: createMarket(saved.seed), enumerable: false });
  return state;
}

// ---------- prices ----------

const at = (day) => HISTORY + day;
export const isOpen = (state) => !state.finished && state.step < STEPS;
export const isExchangeTraded = (id) => ["stock", "etf"].includes(typeOf(id));
const holdingOf = (state, id) => state.holdings[id] ?? { shares: 0, cost: 0 };
export const sharesOf = (state, id) => holdingOf(state, id).shares;

export function priceOf(state, id) {
  const { market, day, step } = state;
  const type = typeOf(id);
  // A fund has one price a day, calculated from the values of the day before.
  if (type === "fund") return market.funds[id][at(day) - (state.finished ? 0 : 1)];
  // The bond moves once a day; on decision days only after the decision at 14:00.
  if (type === "bond") return market.bond.price[at(day) - (step >= 24 ? 0 : 1)];
  if (type === "stock" && !market.isListed(id, day)) return market.ipos.find((ipo) => ipo.id === id).price;
  return market.path(id, day).prices[step];
}

export function previousClose(state, id) {
  const { market, day } = state;
  const type = typeOf(id);
  if (type === "fund") return market.funds[id][at(day) - 2];
  if (type === "bond") return market.bond.price[at(day) - 1];
  if (type === "stock") return market.isListed(id, day) ? market.series[id].base[at(day)] : market.ipos.find((ipo) => ipo.id === id).price;
  if (type === "etf") return Math.round(market.etf.close[at(day) - 1]);
  return Math.round(market.series[id].close[at(day) - 1]);
}

export const dayChange = (state, id) => priceOf(state, id) / previousClose(state, id) - 1;

// Shops and banks buy cheaper than they sell.
export const buyPrice = (state, id) => priceOf(state, id) * (1 + (PRODUCTS[id]?.spread ?? 0));
export const sellPrice = (state, id) => priceOf(state, id) * (1 - (PRODUCTS[id]?.spread ?? 0));

// ---------- money ----------

const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);
export const commission = (value) => Math.round(value * RULES.commission);

const orderPrice = (order) => order.limit ?? order.reserve;
const reservedBy = (order) => (order.side === "buy" ? Math.ceil(order.left * orderPrice(order) * (1 + RULES.commission)) : 0);
export const reservedCash = (state) => sum(state.orders, reservedBy);
export const pendingCash = (state) => sum(state.pending, (item) => item.amount);
// Money of a sale can pay for the next share purchase at once, because both are settled on the same day.
export const buyingPower = (state) => Math.max(0, state.cash + pendingCash(state) - reservedCash(state));
// Everything else needs money that has really arrived.
export const settledCash = (state) => Math.min(state.cash, buyingPower(state));

export function freeShares(state, id) {
  const inOrders = sum(state.orders.filter((order) => order.id === id && order.side === "sell"), (order) => order.left);
  const inFunds = sum(state.fundOrders.filter((order) => order.id === id && order.side === "sell"), (order) => order.units);
  return round2(sharesOf(state, id) - inOrders - inFunds);
}

const round2 = (value) => Math.round(value * 100) / 100;

function pay(state, amount) {
  while (amount > 0 && state.pending.length) {
    const last = state.pending.at(-1);
    const used = Math.min(last.amount, amount);
    last.amount -= used;
    amount -= used;
    if (last.amount === 0) state.pending.pop();
  }
  state.cash -= amount;
}

function receiveLater(state, amount, days) {
  state.pending.push({ day: state.day + days, amount });
  state.pending.sort((a, b) => a.day - b.day);
}

function addShares(state, id, shares, cost) {
  const holding = (state.holdings[id] ??= { shares: 0, cost: 0 });
  holding.shares = round2(holding.shares + shares);
  holding.cost += cost;
}

// Returns the part of the purchase cost that belongs to the shares that leave.
function removeShares(state, id, shares) {
  const holding = state.holdings[id];
  const cost = Math.round(holding.cost * (shares / holding.shares));
  holding.shares = round2(holding.shares - shares);
  holding.cost -= cost;
  if (holding.shares <= 0) delete state.holdings[id];
  return cost;
}

export const holdingValue = (state, id) => Math.round(sharesOf(state, id) * priceOf(state, id));

function accruedInterest(state, deposit) {
  const days = daysBetween(deposit.day, state.day);
  return Math.round((deposit.amount * deposit.rate * days) / 365 * (1 - RULES.interestTax));
}

export const depositValue = (state) => sum(state.deposits, (deposit) => deposit.amount + accruedInterest(state, deposit));

export function totalValue(state) {
  return state.cash + pendingCash(state) + depositValue(state)
    + sum(Object.keys(state.holdings), (id) => holdingValue(state, id))
    + sum(state.fundOrders.filter((order) => order.side === "buy"), (order) => order.amount)
    + sum(state.ipoRequests, (request) => request.blocked);
}

export const invested = (state) => sum(state.contributions, (item) => item.amount);
// What the saved money would have to be worth today to buy the same things as before.
export function inflatedInvestment(state, day = state.day) {
  const level = state.market.priceLevel;
  return Math.round(sum(state.contributions.filter((item) => item.day <= day), (item) => item.amount * (level[day] / level[item.day])));
}
// The tax on a gain when it is sold. A loss gives no tax back.
export const saleTax = (id, profit) => Math.max(0, Math.round(profit * (PRODUCTS[id]?.saleTax ?? 0)));

// What selling everything now would cost in tax.
export const taxDue = (state) => sum(Object.keys(state.holdings), (id) =>
  saleTax(id, Math.round(sellPrice(state, id) * sharesOf(state, id)) - state.holdings[id].cost));
export const finalValue = (state) => totalValue(state) - taxDue(state);

// During the year the balance is counted as it stands; the result of the year is counted after tax.
export const realReturn = (state) => (state.finished ? finalValue(state) : totalValue(state)) / inflatedInvestment(state) - 1;

// ---------- share orders ----------

// The day an order given now belongs to: after 18:00 it waits for the next morning.
export const orderDay = (state) => (isOpen(state) ? state.day : state.day + 1);
export const orderLimits = (state, id) => state.market.limits(id, Math.min(orderDay(state), DAYS - 1));

// The waiting orders of others, without the lots the player has already taken in this step.
export function openBook(state, id) {
  const book = orderBook(state.market, id, state.day, state.step);
  const without = (levels, used) => levels.flatMap((level) => {
    const lots = level.lots - Math.min(used, level.lots);
    used -= level.lots - lots;
    return lots ? [{ price: level.price, lots }] : [];
  });
  return { bids: without(book.bids, state.taken[`${id}:sell`] ?? 0), asks: without(book.asks, state.taken[`${id}:buy`] ?? 0) };
}

// Walks through the waiting orders of others, best price first.
export function walkBook(state, id, side, shares, limit = null) {
  const book = openBook(state, id);
  const parts = [];
  let left = shares;
  for (const level of side === "buy" ? book.asks : book.bids) {
    if (left === 0 || (limit !== null && (side === "buy" ? level.price > limit : level.price < limit))) break;
    const lots = Math.min(left, level.lots);
    parts.push({ price: level.price, lots });
    left -= lots;
  }
  const value = sum(parts, (part) => part.price * part.lots);
  return { parts, filled: shares - left, value, average: shares === left ? null : value / (shares - left) };
}

export function maxShares(state, id, side, limit = null) {
  if (side === "sell") return Math.max(0, Math.floor(freeShares(state, id)));
  const power = buyingPower(state);
  const fits = (shares, price) => Math.ceil(shares * price * (1 + RULES.commission)) <= power;
  const price = limit ?? (isOpen(state) ? priceOf(state, id) : orderLimits(state, id).ceiling);
  let shares = Math.floor(power / (price * (1 + RULES.commission)));
  if (limit === null && isOpen(state)) {
    const cost = (count) => {
      const { value, filled } = walkBook(state, id, "buy", count);
      return filled < count ? Infinity : value + commission(value) + 1;
    };
    shares = Math.min(shares, walkBook(state, id, "buy", shares).filled); // no more than is offered
    while (shares > 0 && cost(shares) > power) shares -= Math.max(1, Math.floor(shares * 0.005));
    return shares;
  }
  while (shares > 0 && !fits(shares, price)) shares--;
  return shares;
}

const CONDITIONAL = ["stop", "stoplimit", "bracket"];

// Returns the reason why an order is not possible, or null.
export function checkOrder(state, { id, side, type, shares, limit, stop, take }) {
  if (state.finished || orderDay(state) >= DAYS) return "finished";
  if (!state.market.isListed(id, orderDay(state))) return "notListed";
  if (!Number.isInteger(shares) || shares < 1) return "shares";
  const { floor, ceiling } = orderLimits(state, id);
  const onTick = (price) => Number.isInteger(price) && price > 0 && price % tickSize(id, price) === 0;
  const now = priceOf(state, id);
  if (type === "limit" || type === "stoplimit") {
    if (!onTick(limit)) return "tick";
    if (limit < floor || limit > ceiling) return "limits";
  }
  if (CONDITIONAL.includes(type)) {
    if (!onTick(stop)) return "tick";
    if (side === "sell" ? stop >= now : stop <= now) return side === "sell" ? "stopBelow" : "stopAbove";
  }
  if (type === "bracket") {
    if (side !== "sell") return "bracketSell";
    if (!onTick(take)) return "tick";
    if (take <= now) return "takeAbove";
  }
  if (side === "sell") return shares > freeShares(state, id) ? "noShares" : null;
  if (type === "market" && isOpen(state)) {
    if (shares <= maxShares(state, id, "buy")) return null;
    // Enough money for all of them means that the sellers ran out, not the money.
    const enough = Math.ceil(shares * priceOf(state, id) * (1 + RULES.commission)) <= buyingPower(state);
    return enough && walkBook(state, id, "buy", shares).filled < shares ? "noDepth" : "noMoney";
  }
  const price = limit ?? (type === "stop" ? stop : ceiling);
  return Math.ceil(shares * price * (1 + RULES.commission)) > buyingPower(state) ? "noMoney" : null;
}

export function placeOrder(state, request) {
  const error = checkOrder(state, request);
  if (error) return { error, events: [] };
  const { id, side, type, shares, limit = null, stop = null, take = null } = request;
  const order = {
    number: state.nextId++, id, side, type, shares, left: shares, value: 0,
    limit: ["limit", "stoplimit"].includes(type) ? limit : null, stop, take,
    day: orderDay(state), placed: { day: state.day, step: state.step },
    waiting: CONDITIONAL.includes(type),
  };
  order.reserve = type === "stop" ? stop : isOpen(state) ? priceOf(state, id) : orderLimits(state, id).ceiling;
  state.orders.push(order);
  const events = [];
  if (isOpen(state)) runOrder(state, order, true, events);
  return { order, events };
}

export function cancelOrder(state, number) {
  const index = state.orders.findIndex((order) => order.number === number);
  if (index < 0) return false;
  state.orders.splice(index, 1);
  return true;
}

function fill(state, order, lots, price, events) {
  if (order.side === "buy") {
    // The price can have moved since the order was given.
    const free = buyingPower(state) + reservedBy(order);
    while (lots > 0 && lots * price + commission(lots * price) > free) lots--;
    if (lots === 0) {
      cancelOrder(state, order.number);
      events.push({ type: "orderCancelled", reason: "money", id: order.id, side: order.side, shares: order.left });
      return;
    }
  }
  const value = lots * price;
  const fee = commission(value);
  order.left -= lots;
  order.value += value;
  state.totals.commission += fee;
  let profit = null;
  if (order.side === "buy") {
    pay(state, value + fee);
    addShares(state, order.id, lots, value + fee);
  } else {
    profit = value - fee - removeShares(state, order.id, lots);
    receiveLater(state, value - fee, RULES.settlementDays);
  }
  const trade = { day: state.day, step: state.step, id: order.id, side: order.side, shares: lots, price, fee, profit };
  const last = state.trades.at(-1);
  // Several prices of one order in the same moment are one trade in the list.
  if (last?.number === order.number && last.day === trade.day && last.step === trade.step) {
    last.price = (last.price * last.shares + value) / (last.shares + lots);
    last.shares += lots;
    last.fee += fee;
    if (profit !== null) last.profit += profit;
  } else state.trades.push({ ...trade, number: order.number });
  if (order.left === 0) state.orders.splice(state.orders.indexOf(order), 1);
}

function runOrder(state, order, isNew, events) {
  const { market, day, step } = state;
  const { prices, halted } = market.path(order.id, day);
  if (order.day > day || halted.has(step)) return;
  const price = prices[step];
  const buying = order.side === "buy";
  if (order.waiting) {
    const stopHit = order.stop !== null && (buying ? price >= order.stop : price <= order.stop);
    const takeHit = order.take !== null && price >= order.take;
    if (!stopHit && !takeHit) return;
    order.waiting = false;
    order.day = day;
    if (takeHit) order.limit = order.take;
    order.reserve = price;
    events.push({ type: "orderTriggered", id: order.id, side: order.side, reason: takeHit ? "take" : "stop" });
    isNew = step > 0;
  }
  const before = order.left;
  const { floor, ceiling } = market.limits(order.id, day);
  const locked = buying ? price >= ceiling : price <= floor; // nobody on the other side
  const accepts = (value) => order.limit === null || (buying ? value <= order.limit : value >= order.limit);
  const better = order.limit !== null && (buying ? price < order.limit : price > order.limit);

  if (step === 0 && !isNew) {
    // The opening auction: everybody gets the same price.
    if (!locked && accepts(price)) fill(state, order, order.left, price, events);
  } else if (isNew || order.limit === null) {
    for (const { price: level, lots } of walkBook(state, order.id, order.side, order.left, order.limit).parts) {
      if (!state.orders.includes(order)) continue;
      const left = order.left;
      fill(state, order, lots, level, events);
      const key = `${order.id}:${order.side}`;
      if (order.left < left) state.taken[key] = (state.taken[key] ?? 0) + left - order.left;
    }
  } else if (better) {
    fill(state, order, order.left, order.limit, events);
  } else if (price === order.limit) {
    // Others came earlier at this price, so only a part may be filled.
    const share = Math.floor(volumes(market, order.id, day)[step - 1] * 0.12);
    if (share > 0) fill(state, order, Math.min(order.left, share), order.limit, events);
  }
  const done = before - order.left;
  if (done > 0) {
    events.push({
      type: order.left === 0 ? "orderFilled" : "orderPartial", id: order.id, side: order.side,
      shares: done, left: order.left, price: state.trades.at(-1).price, isNew,
    });
  }
}

const runOrders = (state, events) => [...state.orders].forEach((order) => state.orders.includes(order) && runOrder(state, order, false, events));

// ---------- gold, currency and bonds: bought directly from the bank ----------

export const lotSize = (id) => (typeOf(id) === "spot" ? 0.01 : 1);
const isLot = (id, shares) => shares > 0 && Math.abs(shares / lotSize(id) - Math.round(shares / lotSize(id))) < 1e-6;

export function maxDirect(state, id, side) {
  if (side === "sell") return freeShares(state, id);
  return round2(Math.floor(settledCash(state) / buyPrice(state, id) / lotSize(id)) * lotSize(id));
}

export function tradeDirect(state, id, side, shares) {
  if (!isOpen(state)) return { error: state.finished ? "finished" : "closed" };
  if (!isLot(id, shares)) return { error: "shares" };
  if (shares > maxDirect(state, id, side)) return { error: side === "buy" ? "noMoney" : "noShares" };
  const price = side === "buy" ? buyPrice(state, id) : sellPrice(state, id);
  const value = Math.round(price * shares);
  state.totals.spread += Math.abs(value - Math.round(priceOf(state, id) * shares));
  let profit = null;
  let tax = 0;
  if (side === "buy") {
    state.cash -= Math.min(value, state.cash);
    addShares(state, id, shares, value);
  } else {
    profit = value - removeShares(state, id, shares);
    tax = saleTax(id, profit);
    state.totals.tax += tax;
    state.cash += value - tax;
  }
  state.trades.push({ number: state.nextId++, day: state.day, step: state.step, id, side, shares, price, fee: 0, tax, profit });
  return { trade: state.trades.at(-1) };
}

// ---------- funds ----------

// Orders until 13:30 get the price calculated tonight, later orders the one of tomorrow night.
export const fundPriceDay = (state) => state.day + (state.step < RULES.fundCutoffStep ? 0 : 1);

export function orderFund(state, id, side, quantity) {
  const { instant } = PRODUCTS[id];
  const priceDay = fundPriceDay(state);
  if (state.finished || priceDay >= DAYS - 1) return { error: "finished" };
  if (!Number.isInteger(quantity) || quantity < 1) return { error: "shares" };
  if (side === "buy" ? quantity > settledCash(state) : quantity > freeShares(state, id)) return { error: side === "buy" ? "noMoney" : "noShares" };
  if (side === "buy" && quantity < priceOf(state, id) * 1.01) return { error: "small" };
  const order = { number: state.nextId++, id, side, placed: { day: state.day, step: state.step } };
  if (side === "buy") {
    order.amount = quantity;
    state.cash -= quantity;
  } else order.units = quantity;
  // A money market fund uses the price announced this morning and is settled at once.
  order.runs = instant ? priceDay : priceDay + 1;
  state.fundOrders.push(order);
  const events = [];
  if (order.runs === state.day) runFundOrder(state, order, events);
  return { order, events };
}

export function cancelFundOrder(state, number) {
  const index = state.fundOrders.findIndex((order) => order.number === number);
  if (index < 0) return false;
  const [order] = state.fundOrders.splice(index, 1);
  if (order.side === "buy") state.cash += order.amount;
  return true;
}

function runFundOrder(state, order, events) {
  const { id, side } = order;
  const price = priceOf(state, id);
  state.fundOrders.splice(state.fundOrders.indexOf(order), 1);
  let units = order.units;
  let profit = null;
  let tax = 0;
  if (side === "buy") {
    units = Math.floor(order.amount / price);
    const value = Math.round(units * price);
    state.cash += order.amount - value;
    addShares(state, id, units, value);
  } else {
    const value = Math.round(units * price);
    profit = value - removeShares(state, id, units);
    tax = saleTax(id, profit);
    state.totals.tax += tax;
    if (PRODUCTS[id].instant) state.cash += value - tax;
    else receiveLater(state, value - tax, 1);
  }
  state.trades.push({ number: order.number, day: state.day, step: state.step, id, side, shares: units, price, fee: 0, tax, profit });
  events.push({ type: "fundDone", id, side, shares: units, price, tax });
}

// ---------- deposits and public offerings ----------

export function openDeposit(state, amount, renew = false) {
  if (state.finished) return { error: "finished" };
  if (!Number.isInteger(amount) || amount < 100_000) return { error: "depositSmall" };
  if (amount > settledCash(state)) return { error: "noMoney" };
  state.cash -= amount;
  const deposit = { number: state.nextId++, amount, renew, ...depositTerms(state) };
  state.deposits.push(deposit);
  return { deposit };
}

function depositTerms(state) {
  let due = state.day + 1;
  while (due < DAYS && daysBetween(state.day, due) < RULES.depositDays) due++;
  return { day: state.day, due, rate: depositRate(state.market, state.day) };
}

// Breaking a deposit early gives back the money without any interest.
export function breakDeposit(state, number) {
  const index = state.deposits.findIndex((deposit) => deposit.number === number);
  if (index < 0) return false;
  state.cash += state.deposits.splice(index, 1)[0].amount;
  return true;
}

export const openIpo = (state) =>
  state.market.ipos.find((ipo) => ipo.opens <= state.day && (state.day < ipo.closes || (state.day === ipo.closes && isOpen(state))));

export function requestIpo(state, id, lots) {
  const ipo = openIpo(state);
  if (!ipo || ipo.id !== id) return { error: "ipoClosed" };
  if (!Number.isInteger(lots) || lots < 1) return { error: "shares" };
  const old = state.ipoRequests.find((request) => request.id === id);
  if (lots * ipo.price > settledCash(state) + (old?.blocked ?? 0)) return { error: "noMoney" };
  if (old) cancelIpo(state, id);
  const request = { id, lots, blocked: lots * ipo.price };
  state.cash -= request.blocked;
  state.ipoRequests.push(request);
  return { request };
}

export function cancelIpo(state, id) {
  const index = state.ipoRequests.findIndex((request) => request.id === id);
  if (index < 0 || openIpo(state)?.id !== id) return false;
  state.cash += state.ipoRequests.splice(index, 1)[0].blocked;
  return true;
}

// ---------- time ----------

const newsEvents = (state, step) =>
  state.market.newsOf(state.day).filter((item) => item.step === step).map((item) => ({ type: "news", item }));

// Moves the clock ten minutes forward. Returns what happened.
export function tick(state) {
  if (!isOpen(state)) return [];
  state.step++;
  state.taken = {}; // a new step brings a new book
  const events = newsEvents(state, state.step);
  runOrders(state, events);
  if (state.step === STEPS) closeDay(state, events);
  return events;
}

function closeDay(state, events) {
  for (const order of [...state.orders]) {
    if (order.waiting || order.day > state.day) continue;
    cancelOrder(state, order.number);
    events.push({ type: "orderExpired", id: order.id, side: order.side, shares: order.left });
  }
  state.finished = state.day === DAYS - 1;
  const total = totalValue(state);
  state.history.push(total);
  state.idle.push(state.cash / total);
  state.biggest.push(Math.max(0, ...STOCK_IDS.map((id) => holdingValue(state, id) / total)));
  events.push({ type: "dayEnd" });
  if (state.finished) events.push({ type: "gameEnd" });
}

// Opens the next trading day. Returns what happened overnight.
export function openDay(state) {
  if (state.finished || isOpen(state)) return [];
  const { market } = state;
  const events = [];
  state.day++;
  state.step = 0;
  state.taken = {};
  const { day } = state;

  for (const item of state.pending.filter((entry) => entry.day <= day)) {
    state.cash += item.amount;
    events.push({ type: "settled", amount: item.amount });
  }
  state.pending = state.pending.filter((entry) => entry.day > day);

  if (MONTH_STARTS.includes(day)) {
    state.cash += SALARY;
    state.contributions.push({ day, amount: SALARY });
    events.push({ type: "salary", amount: SALARY });
  }
  for (const deposit of state.deposits.filter((entry) => entry.due <= day)) {
    const interest = accruedInterest(state, deposit);
    state.totals.interest += interest;
    state.totals.tax += Math.round((interest / (1 - RULES.interestTax)) * RULES.interestTax);
    events.push({ type: "depositDone", interest, amount: deposit.amount, renew: deposit.renew });
    if (deposit.renew) Object.assign(deposit, { amount: deposit.amount + interest }, depositTerms(state));
    else {
      state.cash += deposit.amount + interest;
      state.deposits.splice(state.deposits.indexOf(deposit), 1);
    }
  }
  for (const dividend of market.dividends) {
    const shares = sharesOf(state, dividend.id);
    if (dividend.day !== day || shares === 0) continue;
    const gross = Math.round(shares * dividend.gross);
    const tax = Math.round(gross * RULES.dividendTax);
    receiveLater(state, gross - tax, RULES.settlementDays);
    state.totals.dividends += gross - tax;
    state.totals.tax += tax;
    events.push({ type: "dividend", id: dividend.id, amount: gross - tax, tax });
  }
  if (market.split.day === day) {
    const { id, ratio } = market.split;
    // Prices of waiting orders no longer fit, so the exchange cancels them.
    for (const order of state.orders.filter((entry) => entry.id === id)) {
      cancelOrder(state, order.number);
      events.push({ type: "orderCancelled", reason: "split", id, side: order.side, shares: order.left });
    }
    if (sharesOf(state, id) > 0) {
      state.holdings[id].shares *= 1 + ratio;
      events.push({ type: "split", id, shares: state.holdings[id].shares });
    }
  }
  if (COUPON_DAYS.includes(day) && sharesOf(state, "bond") > 0) {
    const gross = Math.round(sharesOf(state, "bond") * market.bond.coupon);
    const tax = Math.round(gross * RULES.bondTax);
    state.cash += gross - tax;
    state.totals.coupons += gross - tax;
    state.totals.tax += tax;
    events.push({ type: "coupon", amount: gross - tax, tax });
  }
  for (const request of state.ipoRequests.filter((entry) => market.ipos.find((ipo) => ipo.id === entry.id).allocated <= day)) {
    const ipo = market.ipos.find((entry) => entry.id === request.id);
    const lots = Math.min(request.lots, ipo.lots);
    state.cash += request.blocked - lots * ipo.price;
    addShares(state, request.id, lots, lots * ipo.price);
    state.trades.push({ number: state.nextId++, day, step: 0, id: request.id, side: "buy", shares: lots, price: ipo.price, fee: 0, profit: null, ipo: true });
    events.push({ type: "ipoShares", id: request.id, lots, wanted: request.lots, refund: request.blocked - lots * ipo.price });
    state.ipoRequests.splice(state.ipoRequests.indexOf(request), 1);
  }
  for (const order of state.fundOrders.filter((entry) => entry.runs <= day)) runFundOrder(state, order, events);
  events.push(...newsEvents(state, -1), ...newsEvents(state, 0));
  runOrders(state, events);
  return events;
}

