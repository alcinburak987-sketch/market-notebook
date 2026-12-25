import * as game from "./game.js";

// The comparison portfolios: the same money, in the same market, with one simple habit.
const buyAll = (id) => (state) => game.buy(state, id, game.maxBuy(state, id));
export const STRATEGIES = {
  fund: buyAll("fund"),
  gold: buyAll("gold"),
  deposit: (state) => game.deposit(state, state.cash),
};

export function playStrategy(market, act) {
  const state = game.createGame(market);
  while (!state.finished) {
    act(state);
    game.nextMonth(state);
  }
  return state;
}

// Marks go from 5 (best) to 1. limits: the edge of the marks 5, 4, 3 and 2.
const markBelow = (value, limits) => {
  const index = limits.findIndex((limit) => value <= limit);
  return index === -1 ? 1 : 5 - index;
};

const average = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

// The biggest share that depends on one single thing. The fund holds five companies,
// so it counts as five smaller parts.
function biggestShare({ shares }, stockIds) {
  const parts = [
    ...stockIds.map((id) => shares[id] + shares.fund / stockIds.length),
    shares.gold,
    shares.deposit + shares.cash,
  ];
  return Math.max(...parts);
}

export function createReport(state) {
  const real = game.realReturn(state);
  const total = game.totalValue(state);
  const biggest = average(state.decisions.map((decision) => biggestShare(decision, state.market.stockIds)));
  const idle = average(state.decisions.map(({ shares }) => shares.cash));
  const turnover = state.soldValue / average(state.decisions.map((decision) => decision.total));

  const marks = [
    { id: "inflation", value: real, mark: markBelow(-real, [-0.1, -0.03, 0, 0.05]) },
    { id: "spread", value: biggest, mark: markBelow(biggest, [0.3, 0.45, 0.6, 0.8]) },
    { id: "patience", value: turnover, mark: markBelow(turnover, [0.25, 0.75, 1.5, 3]) },
    { id: "idle", value: idle, mark: markBelow(idle, [0.05, 0.15, 0.3, 0.5]) },
  ];
  // The result depends partly on luck, so the advice looks at the decisions first.
  // On a tie idle money comes first: money kept in cash also counts as "one single thing".
  const decisions = marks.slice(1).reverse();
  const lowest = Math.min(...marks.map((mark) => mark.mark));
  const weakest = (decisions.find((mark) => mark.mark === lowest) ?? marks[0]).id;

  return {
    total,
    invested: state.invested,
    needed: game.inflatedInvestment(state),
    nominalReturn: total / state.invested - 1,
    realReturn: real,
    commissionPaid: state.commissionPaid,
    trades: state.trades,
    marks,
    weakest: lowest === 5 ? null : weakest,
    comparisons: Object.entries(STRATEGIES).map(([id, act]) => {
      const other = playStrategy(state.market, act);
      return { id, total: game.totalValue(other), realReturn: game.realReturn(other) };
    }),
  };
}
