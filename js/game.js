import { COMMISSION_RATE, MONTHS, SALARY, START_CASH } from "./data.js";
import { HISTORY_MONTHS } from "./market.js";

// The rules of the game. Nothing in this file knows about the screen.

export function createGame(market) {
  const state = {
    market,
    month: 0,
    finished: false,
    cash: START_CASH,
    deposit: 0,
    invested: START_CASH,
    contributions: [START_CASH],
    // cost: what the shares you still own cost you, commission included
    holdings: Object.fromEntries(market.tradedIds.map((id) => [id, { shares: 0, cost: 0 }])),
    commissionPaid: 0,
    soldValue: 0,
    trades: 0,
    history: [],
    decisions: [],
  };
  state.history.push(snapshot(state));
  return state;
}

export const commission = (value) => Math.round(value * COMMISSION_RATE);

export const priceOf = (state, id, monthsAgo = 0) =>
  state.market.prices[id][HISTORY_MONTHS + state.month - monthsAgo];

export const holdingValue = (state, id) => state.holdings[id].shares * priceOf(state, id);

export const totalValue = (state) =>
  state.cash + state.deposit + state.market.tradedIds.reduce((sum, id) => sum + holdingValue(state, id), 0);

export function buyCost(state, id, shares) {
  const value = priceOf(state, id) * shares;
  return value + commission(value);
}

export function maxBuy(state, id) {
  let shares = Math.floor(state.cash / (priceOf(state, id) * (1 + COMMISSION_RATE)));
  // Rounding the commission can change the answer by one share.
  while (buyCost(state, id, shares + 1) <= state.cash) shares++;
  while (shares > 0 && buyCost(state, id, shares) > state.cash) shares--;
  return shares;
}

const isAmount = (amount) => Number.isInteger(amount) && amount > 0;

export function buy(state, id, shares) {
  if (state.finished || !isAmount(shares) || buyCost(state, id, shares) > state.cash) return false;
  const cost = buyCost(state, id, shares);
  state.cash -= cost;
  state.holdings[id].shares += shares;
  state.holdings[id].cost += cost;
  state.commissionPaid += commission(priceOf(state, id) * shares);
  state.trades++;
  return true;
}

export function sell(state, id, shares) {
  const holding = state.holdings[id];
  if (state.finished || !isAmount(shares) || shares > holding.shares) return false;
  const value = priceOf(state, id) * shares;
  state.cash += value - commission(value);
  holding.cost = Math.round(holding.cost * (1 - shares / holding.shares));
  holding.shares -= shares;
  state.commissionPaid += commission(value);
  state.soldValue += value;
  state.trades++;
  return true;
}

export function deposit(state, amount) {
  if (state.finished || !isAmount(amount) || amount > state.cash) return false;
  state.cash -= amount;
  state.deposit += amount;
  return true;
}

export function withdraw(state, amount) {
  if (state.finished || !isAmount(amount) || amount > state.deposit) return false;
  state.deposit -= amount;
  state.cash += amount;
  return true;
}

// What the invested money would have to be worth today to buy the same things as before.
export function inflatedInvestment(state) {
  const { priceLevel } = state.market;
  return Math.round(
    state.contributions.reduce((sum, amount, month) => sum + amount * (priceLevel[state.month] / priceLevel[month]), 0),
  );
}

export const realReturn = (state) => totalValue(state) / inflatedInvestment(state) - 1;

const snapshot = (state) => ({
  total: totalValue(state),
  invested: state.invested,
  needed: inflatedInvestment(state),
});

// How the money was spread when the player ended the month.
function recordDecision(state) {
  const total = totalValue(state);
  const shares = { deposit: state.deposit / total, cash: state.cash / total };
  for (const id of state.market.tradedIds) shares[id] = holdingValue(state, id) / total;
  state.decisions.push({ total, shares });
}

export function nextMonth(state) {
  if (state.finished) return null;
  recordDecision(state);
  const month = state.month;
  const interest = Math.round(state.deposit * state.market.depositRate[month]);
  state.deposit += interest;
  state.month++;
  state.finished = state.month === MONTHS;
  if (!state.finished) {
    state.cash += SALARY;
    state.invested += SALARY;
    state.contributions.push(SALARY);
  }
  state.history.push(snapshot(state));
  return { interest, news: state.market.news[month] };
}
