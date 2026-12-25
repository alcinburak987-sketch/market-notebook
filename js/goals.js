import { STOCK_IDS, typeOf } from "./data.js";
import { t } from "./lang.js";
import { settledCash, totalValue } from "./game.js";

// First steps for beginners. Each one is a thing people really do with a new account.
const bought = (state, test) => state.trades.some((trade) => trade.side === "buy" && !trade.ipo && test(trade));

export const GOALS = [
  { id: "stock", title: t("İlk hisseni al", "Buy your first share"), text: t("Piyasa'dan bir şirket seç ve piyasa emriyle birkaç adet al.", "Choose a company in Market and buy a few shares with a market order."), term: "piyasa", done: (state) => bought(state, ({ id }) => typeOf(id) === "stock") },
  { id: "limit", title: t("Limit emir ver", "Place a limit order"), text: t("Fiyatı kendin yaz ve gelmesini bekle.", "Write the price yourself and wait for it."), term: "limit", done: (state, seen) => seen.limit },
  { id: "stop", title: t("Zararını sınırla", "Limit your loss"), text: t("Elindeki bir hisseye zarar durdur emri koy.", "Put a stop loss order on a share you own."), term: "stop", done: (state, seen) => seen.stop },
  { id: "idle", title: t("Boştaki parayı çalıştır", "Put idle money to work"), text: t("Beklettiğin parayı para piyasası fonuna koy.", "Put your waiting money into the money market fund."), term: "ppf", done: (state) => bought(state, ({ id }) => id === "ppf") || state.fundOrders.some(({ id }) => id === "ppf") },
  { id: "spread", title: t("Beş ayrı şirkete yayıl", "Spread over five companies"), text: t("Aynı anda en az beş şirketin hissesi olsun, ya da borsa yatırım fonu al.", "Own shares of at least five companies at once, or buy the ETF."), term: "cesit", done: (state) => STOCK_IDS.filter((id) => state.holdings[id]).length >= 5 || bought(state, ({ id }) => id === "etf") },
  { id: "deposit", title: t("Mevduat aç", "Open a deposit"), text: t("Faiz bölümünden 32 günlük vadeli hesap aç.", "Open a 32-day time deposit in the Interest section."), term: "mevduat", done: (state) => state.deposits.length > 0 || state.totals.interest > 0 },
  { id: "invested", title: t("Paranın çoğu çalışsın", "Keep most of your money working"), text: t("Boştaki nakit toplam paranın %10'undan az olsun.", "Keep idle cash below 10% of your total money."), term: "enflasyon", done: (state) => settledCash(state) / totalValue(state) < 0.1 && state.day > 0 },
];
