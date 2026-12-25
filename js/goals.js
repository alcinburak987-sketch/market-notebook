import { STOCK_IDS, typeOf } from "./data.js";
import { settledCash, totalValue } from "./game.js";

// First steps for beginners. Each one is a thing people really do with a new account.
const bought = (state, test) => state.trades.some((trade) => trade.side === "buy" && !trade.ipo && test(trade));

export const GOALS = [
  { id: "stock", title: "İlk hisseni al", text: "Piyasa'dan bir şirket seç ve piyasa emriyle birkaç adet al.", term: "piyasa", done: (state) => bought(state, ({ id }) => typeOf(id) === "stock") },
  { id: "limit", title: "Limit emir ver", text: "Fiyatı kendin yaz ve gelmesini bekle.", term: "limit", done: (state, seen) => seen.limit },
  { id: "stop", title: "Zararını sınırla", text: "Elindeki bir hisseye zarar durdur emri koy.", term: "stop", done: (state, seen) => seen.stop },
  { id: "idle", title: "Boştaki parayı çalıştır", text: "Beklettiğin parayı para piyasası fonuna koy.", term: "ppf", done: (state) => bought(state, ({ id }) => id === "ppf") || state.fundOrders.some(({ id }) => id === "ppf") },
  { id: "spread", title: "Beş ayrı şirkete yayıl", text: "Aynı anda en az beş şirketin hissesi olsun, ya da borsa yatırım fonu al.", term: "cesit", done: (state) => STOCK_IDS.filter((id) => state.holdings[id]).length >= 5 || bought(state, ({ id }) => id === "etf") },
  { id: "deposit", title: "Mevduat aç", text: "Faiz bölümünden 32 günlük vadeli hesap aç.", term: "mevduat", done: (state) => state.deposits.length > 0 || state.totals.interest > 0 },
  { id: "invested", title: "Paranın çoğu çalışsın", text: "Boştaki nakit toplam paranın %10'undan az olsun.", term: "enflasyon", done: (state) => settledCash(state) / totalValue(state) < 0.1 && state.day > 0 },
];
