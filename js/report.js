import { MONTH_STARTS } from "./calendar.js";
import { typeOf } from "./data.js";
import * as game from "./game.js";
import { t } from "./lang.js";

// The end report: how did the player do, and how would simple habits have done in the same market?

const invest = {
  ppf: (state) => game.orderFund(state, "ppf", "buy", game.settledCash(state)),
  etf: (state) => game.placeOrder(state, { id: "etf", side: "buy", type: "market", shares: game.maxShares(state, "etf", "buy") }),
  deposit: (state) => game.openDeposit(state, game.settledCash(state), true),
  gold: (state) => game.tradeDirect(state, "gold", "buy", game.maxDirect(state, "gold", "buy")),
};

export const STRATEGIES = {
  etf: { name: t("Her ay borsa yatırım fonu", "ETF every month"), act: invest.etf },
  ppf: { name: t("Her ay para piyasası fonu", "Money market fund every month"), act: invest.ppf },
  deposit: { name: t("Her ay vadeli mevduat", "Time deposit every month"), act: invest.deposit },
  gold: { name: t("Her ay gram altın", "Gold every month"), act: invest.gold },
  cash: { name: t("Parayı nakit tutmak", "Keeping cash"), act: () => {} },
};

const isPayday = (day) => day === 0 || MONTH_STARTS.includes(day);

// Plays a whole year. act is called every morning; simple habits only act when money arrives.
export function playStrategy(market, act, everyDay = false) {
  const state = game.createGame(market.seed, market);
  while (!state.finished) {
    if (!game.isOpen(state)) game.openDay(state);
    if (everyDay || isPayday(state.day)) act(state);
    while (game.isOpen(state)) game.tick(state);
  }
  return state;
}

const mean = (list) => (list.length ? list.reduce((total, value) => total + value, 0) / list.length : 0);

// Share purchases made within a day after good news about the same company.
export function newsPurchases(state) {
  const found = [];
  for (const trade of state.trades) {
    if (trade.side !== "buy" || typeOf(trade.id) !== "stock" || trade.ipo) continue;
    const item = state.market.feed.find((news) =>
      ["news", "earnings"].includes(news.type) && news.about === trade.id && news.up
      && (news.day === trade.day ? news.step <= trade.step : news.day === trade.day - 1));
    if (item && !found.some((entry) => entry.item === item)) found.push({ item, trade });
  }
  return found;
}

// Marks go from 5 (best) to 1. limits: the edges of the marks 5, 4, 3 and 2.
const markBelow = (value, limits) => {
  const index = limits.findIndex((limit) => value <= limit);
  return index === -1 ? 1 : 5 - index;
};

export function createReport(state) {
  const total = game.finalValue(state);
  const needed = game.inflatedInvestment(state);
  const realReturn = total / needed - 1;
  const comparison = Object.entries(STRATEGIES).map(([id, { name, act }]) => {
    const other = playStrategy(state.market, act);
    return { id, name, total: game.finalValue(other), history: other.history };
  });
  comparison.push({ id: "you", name: t("Sen", "You"), total, history: state.history });
  comparison.sort((a, b) => b.total - a.total);

  const idle = mean(state.idle);
  const biggest = mean(state.biggest);
  const traded = state.trades.filter((trade) => game.isExchangeTraded(trade.id) && !trade.ipo);
  const turnover = traded.reduce((sum, trade) => sum + trade.price * trade.shares, 0) / mean(state.history);
  const chased = newsPurchases(state);
  const late = chased.filter(({ item }) => item.kind !== "fresh").length;

  const marks = [
    { id: "inflation", value: realReturn, mark: markBelow(-realReturn, [-0.08, -0.02, 0, 0.08]) },
    { id: "idle", value: idle, mark: markBelow(idle, [0.1, 0.2, 0.35, 0.6]) },
    { id: "spread", value: biggest, mark: markBelow(biggest, [0.15, 0.25, 0.4, 0.6]) },
    { id: "trades", value: turnover, mark: markBelow(turnover, [3, 6, 12, 25]) },
    // Without any purchase after news there is nothing to mark.
    { id: "news", value: late, of: chased.length, mark: chased.length ? markBelow(late, [1, 3, 6, 10]) : null },
  ];
  // The result depends partly on luck, so the advice looks at the decisions first.
  const decisions = marks.slice(1).filter(({ mark }) => mark !== null);
  const lowest = Math.min(...decisions.map(({ mark }) => mark));
  const advice = lowest <= 3 ? decisions.find(({ mark }) => mark === lowest).id : realReturn < 0 ? "luck" : "good";

  const closed = state.trades.filter((trade) => trade.side === "sell" && trade.profit !== null).sort((a, b) => b.profit - a.profit);
  return {
    total, needed, realReturn, comparison, marks, advice, chased, late,
    taxDue: game.taxDue(state),
    paid: game.invested(state),
    inflation: state.market.priceLevel.at(-1) - 1,
    rank: comparison.findIndex((entry) => entry.id === "you") + 1,
    best: closed[0]?.profit > 0 ? closed[0] : null,
    worst: closed.at(-1)?.profit < 0 ? closed.at(-1) : null,
  };
}
