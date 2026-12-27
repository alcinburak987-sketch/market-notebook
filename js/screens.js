import { clock, DAYS, longDate, shortDate } from "./calendar.js";
import { ASSETS, COMPANIES, FUND_IDS, PRODUCTS, SECTORS, STOCK_IDS, typeOf } from "./data.js";
import { big, count, direction, escape, exact, lira, money, percent, price, signed } from "./format.js";
import * as game from "./game.js";
import { GLOSSARY } from "./glossary.js";
import { GOALS } from "./goals.js";
import { bars, dayVolume, firstDay, RANGES, returnOver } from "./history.js";
import { lang, t } from "./lang.js";
import { logo } from "./logos.js";
import { COUPON_DAYS, depositRate, HISTORY, REVEAL_DAYS } from "./market.js";
import { describe } from "./messages.js";
import { sparkline } from "./chart.js";

// The pages, as HTML text. Elements with data-live are refreshed while the clock runs.

export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", market: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7", orders: "M7 4h10v16l-2.5-1.5L12 20l-2.5-1.5L7 20zM10 9h4M10 13h4",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.7M7.5 9h6M7.5 12.5h6M7.5 16h4", learn: "M3 9l9-4.5L21 9l-9 4.5zM7 11.5V16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5",
  play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", next: "M6 5l9 7-9 7zM18 5v14", skip: "M4 5l7 7-7 7zM12 5l7 7-7 7z", star: "M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z",
  back: "M15 5l-7 7 7 7", theme: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z", check: "M5 12.5l4.5 4.5L19 7.5", close: "M6 6l12 12M18 6L6 18", calendar: "M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7", menu: "M5 7h14M5 12h14M5 17h14",
};

export const term = (key, text) => `<button class="term" data-do="term" data-key="${key}" aria-label="${t(`${GLOSSARY[key][0]} nedir?`, `What is this: ${GLOSSARY[key][0]}?`)}">${text ?? ""}<i aria-hidden="true">?</i></button>`;
const live = (key, id, text = "", className = "") => `<span class="${className}" data-live="${key}" data-id="${id}">${text}</span>`;
const change = (ratio, className = "") => `<span class="change ${direction(ratio)} ${className}">${percent(ratio)}</span>`;
const row = (label, value) => `<div class="fact"><dt>${label}</dt><dd>${value}</dd></div>`;
const empty = (text) => `<p class="empty">${text}</p>`;
const TYPE_NAMES = { etf: t("Borsa yatırım fonu", "ETF"), fund: t("Yatırım fonu", "Mutual fund"), spot: t("Altın ve döviz", "Gold and currency"), bond: t("Devlet tahvili", "Government bond") };
export const kindOf = (id) => (COMPANIES[id] ? SECTORS[COMPANIES[id].sector] : TYPE_NAMES[typeOf(id)]);
// English needs to know the number: 1 share, 2 shares
const pieces = (number, turkish, english) => t(turkish, number === 1 ? english : `${english}s`);
export const unitOf = (id, number) => ({
  stock: pieces(number, "adet", "share"), etf: pieces(number, "adet", "share"), fund: pieces(number, "pay", "unit"), bond: pieces(number, "adet", "bond"),
  spot: id === "gold" ? pieces(number, "gram", "gram") : ASSETS[id].code,
})[typeOf(id)];

export const TITLE = t("Borsa Defteri", "Market Notebook");

// ---------- live values ----------

export function liveValue(state, key, id) {
  const ratio = (value, places) => ({ text: percent(value, { places }), tone: direction(value) });
  switch (key) {
    case "price": return { text: price(game.priceOf(state, id)), flash: game.priceOf(state, id) };
    case "change": return ratio(game.dayChange(state, id));
    case "value": return { text: money(game.holdingValue(state, id)) };
    case "gain": {
      const { cost } = state.holdings[id] ?? { cost: 0 };
      const gain = game.holdingValue(state, id) - cost;
      return { text: `${signed(gain)} (${percent(cost ? gain / cost : 0, { places: 1 })})`, tone: direction(gain) };
    }
    case "total": return { text: money(game.totalValue(state)) };
    case "today": {
      const before = state.history.at(state.step === 48 ? -2 : -1) ?? state.history[0];
      const paid = state.contributions.filter((item) => item.day === state.day && state.day > 0).reduce((sum, item) => sum + item.amount, 0);
      const gain = game.totalValue(state) - before - paid;
      return { text: `${signed(gain)} (${percent(gain / before)}) ${t("bugün", "today")}`, tone: direction(gain / before) };
    }
    case "real": return ratio(game.realReturn(state), 1);
    case "power": return { text: money(game.buyingPower(state)) };
    case "settled": return { text: money(game.settledCash(state)) };
    case "indexPrice": return { text: count(Math.round(state.market.path("index", state.day).prices[state.step])) };
    case "indexChange": return ratio(indexChange(state));
    default: return { text: "" };
  }
}

const indexChange = (state) => state.market.path("index", state.day).prices[state.step] / state.market.index.close[HISTORY + state.day - 1] - 1;

// The balance and the charts stand before tax, the result of the year after it.
const taxNote = (tax) => t(`Yıl sonu sonucunda, satmadığın fon ve tahvil kazancının vergisi düşülür (seninki ${exact(tax)}); toplam para ve grafik vergiden öncesini gösterir.`, `The year-end result takes off the tax on unsold fund and bond gains (yours: ${exact(tax)}); your balance and the chart show the money before that tax.`);

// ---------- shell ----------

const PAGES = [["home", t("Portföy", "Portfolio")], ["market", t("Piyasa", "Market")], ["orders", t("Emirler", "Orders")], ["news", t("Haberler", "News")], ["learn", t("Öğren", "Learn")]];

export function shell() {
  return `
    <header class="top">
      <div class="brand"><img src="icon.svg" alt="" width="28" height="28"><b>${TITLE}</b></div>
      <div class="when"><b id="date"></b><span id="clock"></span><span id="session"></span></div>
      <div class="controls" role="group" aria-label="${t("Zaman", "Time")}">
        <button class="round" data-do="play" id="play"></button>
        <div class="speeds" role="group" aria-label="${t("Hız", "Speed")}">${["1", "3", "12"].map((n, i) => `<button data-do="speed" data-speed="${n}">${t(["Yavaş", "Normal", "Hızlı"], ["Slow", "Normal", "Fast"])[i]}</button>`).join("")}</div>
        <button class="skip" data-do="nextDay" title="${t("Günü bitir, ertesi sabaha geç", "Finish the day and go to the next morning")}">${icon("next")}<span>${t("Sonraki gün", "Next day")}</span></button>
        <button class="skip" data-do="nextEvent" title="${t("Seni ilgilendiren ilk olaya kadar ilerle", "Go on until the first event that concerns you")}">${icon("skip")}<span>${t("Olaya kadar", "To next event")}</span></button>
        <button class="round quiet" data-do="menu" aria-label="${t("Menü", "Menu")}">${icon("menu")}</button>
      </div>
      <progress id="year" max="${DAYS}" value="0" aria-label="${t("Yılın geçen kısmı", "Part of the year that has passed")}"></progress>
    </header>
    <div class="tape" id="tape"></div>
    <nav class="tabs" aria-label="${t("Sayfalar", "Pages")}">${PAGES.map(([id, name]) => `<button data-do="go" data-page="${id}">${icon(id)}<span>${name}</span></button>`).join("")}</nav>
    <main id="page" tabindex="-1"></main>
    <div id="toasts" aria-live="polite"></div>`;
}

export function tape(state) {
  const quote = (id, name) => `<button data-do="open" data-id="${id}"><span>${name}</span> <b>${live("price", id)}</b> ${live("change", id, "", "change")}</button>`;
  return `<button data-do="go" data-page="market"><span>DEFTER 18</span> <b>${live("indexPrice", "index")}</b> ${live("indexChange", "index", "", "change")}</button>
    ${quote("usd", t("Dolar", "Dollar"))}${quote("eur", t("Euro", "Euro"))}${quote("gold", t("Gram altın", "Gold (gram)"))}
    <button data-do="term" data-key="faiz"><span>${t("Politika faizi", "Policy rate")}</span> <b>${percent(policyNow(state), { sign: false, places: 1 })}</b></button>
    <button data-do="term" data-key="enflasyon"><span>${t("Yıllık enflasyon", "Yearly inflation")}</span> <b>${percent(knownInflation(state), { sign: false, places: 1 })}</b></button>`;
}

const policyNow = (state) => state.market.policy[HISTORY + state.day - (state.step >= 24 ? 0 : 1)];
const knownInflation = (state) => state.market.releases.filter((release) => release.day <= state.day).at(-1)?.yearly ?? state.market.releases[0].yearly - 0.004;

// ---------- lists ----------

function assetRow(state, id, extra = "") {
  const list = bars(state, id, "1A").map((bar) => bar.close);
  return `<li><button class="asset-row" data-do="open" data-id="${id}">
    ${logo(id)}
    <span class="who"><b>${ASSETS[id].name}</b><small>${ASSETS[id].code} · ${extra || kindOf(id)}</small></span>
    ${list.length > 2 ? sparkline(list) : "<span></span>"}
    <span class="numbers"><b>${live("price", id)}</b>${live("change", id, "", "change")}</span>
  </button></li>`;
}

// ---------- home ----------

export function home(state, ui) {
  const held = Object.keys(state.holdings).sort((a, b) => game.holdingValue(state, b) - game.holdingValue(state, a));
  const deposits = state.deposits.map((deposit) => `
    <li class="deposit-row">${logo("deposit")}
      <span class="who"><b>${t(`${money(deposit.amount)} mevduat`, `${money(deposit.amount)} deposit`)}</b><small>${percent(deposit.rate, { sign: false, places: 1 })} ${t("yıllık", "a year")}, ${deposit.due < DAYS ? `${t("vade", "ends")} ${shortDate(deposit.due)}` : t("vade yıl bitince", "ends after the year")}${deposit.renew ? t(", yenilenir", ", renews") : ""}</small></span>
      <button class="small" data-do="breakDeposit" data-number="${deposit.number}">${t("Boz", "Break")}</button></li>`).join("");
  const waiting = game.reservedCash(state);
  const pending = game.pendingCash(state);
  const funds = state.fundOrders.filter((order) => order.side === "buy").reduce((sum, order) => sum + order.amount, 0) + state.ipoRequests.reduce((sum, request) => sum + request.blocked, 0);
  const open = GOALS.filter((goal) => !ui.goals.includes(goal.id));
  return `<div class="home"><div class="column">
    <section class="card hero">
      <p class="label">${t("Toplam paran", "Your total money")}</p>
      <p class="total">${live("total", "all")}</p>
      <p>${live("today", "all", "", "change")}</p>
      <p class="real">${t("Enflasyondan sonra", "After inflation")}: ${live("real", "all", "", "change")} ${term("reel")}</p>
      ${state.finished ? `<p class="note">${taxNote(game.taxDue(state))}</p>` : ""}
      <div class="chart small-chart" id="history" ></div>
      <p class="legend"><span class="you">${t("Paran", "Your money")}</span><span class="needed">${t("Aynı alım gücü için gereken", "Needed for the same buying power")}</span></p>
    </section>
    <section class="card holdings">
      <h2>${t("Yatırımların", "Your investments")}</h2>
      ${held.length || deposits ? `<ul class="list">${held.map((id) => `<li><button class="asset-row held" data-do="open" data-id="${id}">
          ${logo(id)}
          <span class="who"><b>${ASSETS[id].name}</b><small>${count(game.sharesOf(state, id))} ${unitOf(id, game.sharesOf(state, id))}, ${t("maliyet", "cost")} ${price(state.holdings[id].cost / state.holdings[id].shares)}</small></span>
          <span class="numbers"><b>${live("price", id)}</b>${live("change", id, "", "change")}</span>
          <span class="numbers"><b>${live("value", id)}</b>${live("gain", id, "", "change")}</span>
        </button></li>`).join("")}${deposits}</ul>`
      : `${empty(t("Henüz yatırımın yok. Paran nakitte bekledikçe enflasyon onu eritir.", "You have no investments yet. While your money waits in cash, inflation melts it."))}<button class="primary" data-do="go" data-page="market">${t("Piyasaya bak", "See the market")}</button>`}
    </section>
    </div><div class="column">
    <section class="card cash">
      <h2>${t("Nakit", "Cash")}</h2>
      <dl class="facts">
        ${row(t("Hisse alım gücü", "Buying power for shares"), live("power", "all"))}
        ${row(t("Çekilebilir nakit", "Withdrawable cash"), live("settled", "all"))}
        ${pending ? row(`${t("Takasta", "In settlement")} ${term("takas")}`, money(pending)) : ""}
        ${waiting ? row(t("Emirlerde ayrılan", "Set aside for orders"), money(waiting)) : ""}
        ${funds ? row(t("Fon ve halka arzda bekleyen", "Waiting in funds and IPOs"), money(funds)) : ""}
      </dl>
      ${allocation(state)}
    </section>
    ${open.length ? `<section class="card goals"><h2>${t("İlk adımlar", "First steps")} <small>${GOALS.length - open.length}/${GOALS.length}</small></h2>
      <p><b>${open[0].title}</b> ${term(open[0].term)}</p><p>${open[0].text}</p>
      <progress max="${GOALS.length}" value="${GOALS.length - open.length}" aria-label="${t("Tamamlanan adımlar", "Finished steps")}"></progress></section>` : ""}
    <section class="card">
      <h2>${t("Sıradaki olaylar", "Coming events")}</h2>
      ${calendarList(state, 4)}
    </section>
    <section class="card">
      <h2>${t("Son hareketler", "Recent activity")}</h2>
      ${ui.log.length ? `<ul class="log">${ui.log.slice(0, 8).map((item) => `<li class="${item.tone}"><time>${shortDate(item.day)} ${clock(item.step)}</time>${item.event ? describe(item.event).text : item.text}</li>`).join("")}</ul>` : empty(t("Emirlerin ve hesabındaki hareketler burada görünür.", "Your orders and account activity appear here."))}
    </section>
  </div></div>`;
}

const PART_NAMES = {
  stock: t("Hisse", "Shares"), fund: t("Fon", "Funds"), spot: t("Altın ve döviz", "Gold and currency"), fixed: t("Mevduat ve tahvil", "Deposits and bonds"), cash: t("Nakit", "Cash"),
};

function allocation(state) {
  const total = game.totalValue(state);
  const parts = { stock: 0, fund: 0, spot: 0, fixed: game.depositValue(state), cash: 0 };
  for (const id of Object.keys(state.holdings)) {
    const group = { stock: "stock", etf: "fund", fund: "fund", spot: "spot", bond: "fixed" }[typeOf(id)];
    parts[group] += game.holdingValue(state, id);
  }
  parts.cash = total - Object.values(parts).reduce((sum, value) => sum + value, 0);
  const shown = Object.entries(parts).filter(([, value]) => value / total > 0.001);
  return `<div class="split" role="img" aria-label="${shown.map(([name, value]) => `${PART_NAMES[name]} ${percent(value / total, { sign: false, places: 0 })}`).join(", ")}">
      ${shown.map(([name, value]) => `<i class="part-${Object.keys(parts).indexOf(name)}" style="flex:${value / total}"></i>`).join("")}</div>
    <ul class="split-legend">${shown.map(([name, value]) => `<li><i class="part-${Object.keys(parts).indexOf(name)}"></i>${PART_NAMES[name]} <b>${percent(value / total, { sign: false, places: 0 })}</b></li>`).join("")}</ul>`;
}

export function historySeries(state) {
  const values = [...state.history.slice(0, state.step === 48 ? -1 : undefined), game.totalValue(state)];
  // history[0] is the start, history[n] the evening of day n - 1
  const days = values.map((_, i) => Math.max(0, i === values.length - 1 ? state.day : i - 1));
  return { days, series: [
    { name: t("Gereken", "Needed"), tone: "needed", values: days.map((day) => game.inflatedInvestment(state, day)) },
    { name: t("Sen", "You"), tone: "you", values },
  ] };
}

// ---------- market ----------

const TABS = [["stocks", t("Hisseler", "Shares")], ["funds", t("Fonlar", "Funds")], ["spot", t("Altın ve döviz", "Gold and currency")], ["interest", t("Faiz", "Interest")], ["ipo", t("Halka arz", "IPO")]];
const SORTS = [["name", "A-Z"], ["up", t("En çok artan", "Top gainers")], ["down", t("En çok düşen", "Top losers")], ["watch", t("Takip listem", "My watchlist")]];

export function market(state, ui) {
  return `<div class="market">
    <div class="chips" role="group" aria-label="${t("Yatırım türü", "Type of investment")}">${TABS.map(([id, name]) => `<button data-do="tab" data-tab="${id}" aria-pressed="${ui.tab === id}">${name}${id === "ipo" && game.openIpo(state) ? '<i class="dot"></i>' : ""}</button>`).join("")}</div>
    ${{ stocks, funds, spot, interest, ipo }[ui.tab](state, ui)}
  </div>`;
}

function stocks(state, ui) {
  return `<section class="card">
    <div class="filters">
      <input type="search" id="search" placeholder="${t("Şirket ya da kod ara", "Search company or code")}" value="${escape(ui.search)}" aria-label="${t("Şirket ara", "Search company")}">
      <select id="sector" aria-label="${t("Sektör", "Sector")}"><option value="">${t("Bütün sektörler", "All sectors")}</option>${Object.keys(SECTORS).map((id) => `<option value="${id}" ${ui.sector === id ? "selected" : ""}>${SECTORS[id]}</option>`).join("")}</select>
      <div class="chips small-chips" role="group" aria-label="${t("Sıralama", "Sort by")}">${SORTS.map(([id, name]) => `<button data-do="sort" data-sort="${id}" aria-pressed="${ui.sort === id}">${name}</button>`).join("")}</div>
    </div>
    <div id="stock-list">${stockList(state, ui)}</div>
  </section>`;
}

// "kirk" finds KırkBaşak too, for people without a Turkish keyboard.
const LETTERS = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const plain = (text) => text.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (letter) => LETTERS[letter]);

export function stockList(state, ui) {
  const find = plain(ui.search);
  let ids = ["etf", ...STOCK_IDS].filter((id) => state.market.isListed(id, state.day)
    && (!ui.sector || COMPANIES[id]?.sector === ui.sector)
    && plain(`${ASSETS[id].name} ${ASSETS[id].code}`).includes(find));
  if (ui.sort === "watch") ids = ids.filter((id) => ui.watch.includes(id));
  const sorted = { name: (a, b) => ASSETS[a].name.localeCompare(ASSETS[b].name, lang), up: (a, b) => game.dayChange(state, b) - game.dayChange(state, a), down: (a, b) => game.dayChange(state, a) - game.dayChange(state, b) };
  ids.sort(sorted[ui.sort] ?? sorted.name);
  if (!ids.length) return empty(ui.sort === "watch" ? t("Takip listen boş. Bir şirketin sayfasındaki yıldıza bas.", "Your watchlist is empty. Press the star on a company's page.") : t("Aramana uyan şirket yok.", "No company matches your search."));
  return `<ul class="list">${ids.map((id) => assetRow(state, id)).join("")}</ul>`;
}

function funds(state) {
  return `<section class="card"><h2>${t("Yatırım fonları", "Mutual funds")} ${term("fon")}</h2>
    <p class="note">${t("Fonun günde bir fiyatı olur. 13:30'dan önce verdiğin emir bu akşam hesaplanan fiyattan gerçekleşir.", "A fund has one price a day. An order before 13:30 is filled at the price calculated this evening.")}</p>
    <div class="table-wrap"><table><thead><tr><th>${t("Fon", "Fund")}</th><th>${t("Risk", "Risk")} ${term("risk")}</th><th>${t("Stopaj", "Tax")}</th><th>${t("1 ay", "1 month")}</th><th>${t("1 yıl", "1 year")}</th></tr></thead><tbody>
    ${FUND_IDS.map((id) => `<tr><td><button class="link" data-do="open" data-id="${id}">${logo(id, 32)}<span><b>${ASSETS[id].name}</b><small>${ASSETS[id].code} · ${exact(game.priceOf(state, id))}</small></span></button></td>
      <td>${PRODUCTS[id].risk}/7</td><td>${PRODUCTS[id].saleTax ? t("%17,5", "17.5%") : t("%0", "0%")}</td><td>${change(returnOver(state, id, 21))}</td><td>${change(returnOver(state, id, 252))}</td></tr>`).join("")}
    </tbody></table></div>
    <h2>${t("Borsa yatırım fonu", "ETF")} ${term("byf")}</h2><ul class="list">${assetRow(state, "etf")}</ul></section>`;
}

const spot = (state) => `<section class="card"><h2>${t("Altın ve döviz", "Gold and currency")} ${term("makas")}</h2>
  <p class="note">${t("Bu fiyatlar bankanın alış ve satış fiyatının ortasıdır. Alırken biraz pahalı alır, satarken biraz ucuza satarsın.", "These prices are halfway between the bank's buying and selling price. You buy a little higher and sell a little lower.")}</p>
  <ul class="list">${["gold", "usd", "eur"].map((id) => assetRow(state, id, `${t("alış", "bid")} ${price(game.sellPrice(state, id))} · ${t("satış", "ask")} ${price(game.buyPrice(state, id))}`)).join("")}</ul></section>`;

function interest(state) {
  const rate = depositRate(state.market, state.day);
  return `<section class="card" id="deposit-card"><h2>${t("32 günlük vadeli mevduat", "32-day time deposit")} ${term("mevduat")}</h2>
      <p class="big">${percent(rate, { sign: false, places: 1 })} <small>${t("yıllık brüt faiz", "yearly interest before tax")}</small></p>
      <label for="deposit-amount">${t("Yatıracağın tutar (₺)", "Amount to deposit (₺)")}</label>
      <div class="inline"><input id="deposit-amount" inputmode="decimal" autocomplete="off" placeholder="${count(10000)}"><button class="small" data-do="depositAll">${t("Tümü", "All")}</button></div>
      <p class="note" id="deposit-note">${t("En az 1.000 ₺. Çekilebilir nakit:", "At least ₺1,000. Withdrawable cash:")} ${live("settled", "all")}</p>
      <label class="check"><input type="checkbox" id="deposit-renew"> ${t("Vade dolunca kendiliğinden yenilensin", "Renew automatically at the end")}</label>
      <button class="primary" data-do="deposit">${t("Mevduat aç", "Open deposit")}</button>
      <p class="error" id="deposit-error" aria-live="polite"></p></section>
    <section class="card"><h2>${t("Devlet tahvili", "Government bond")} ${term("tahvil")}</h2><ul class="list">${assetRow(state, "bond", `${t("yıllık bileşik getiri", "yearly yield")} ${percent(state.market.bond.yields[HISTORY + state.day - 1], { sign: false, places: 1 })}`)}</ul>
      <p class="note">${t(`Yılda iki kez ${exact(state.market.bond.coupon)} kupon öder. Sonraki kupon:`, `Pays a coupon of ${exact(state.market.bond.coupon)} twice a year. Next coupon:`)} ${COUPON_DAYS.find((day) => day > state.day) < DAYS ? shortDate(COUPON_DAYS.find((day) => day > state.day)) : t("bu yıl içinde yok", "none left this year")}.</p></section>`;
}

function ipo(state) {
  const known = state.market.ipos.filter((item) => item.opens - 6 <= state.day);
  if (!known.length) return `<section class="card"><h2>${t("Halka arz", "IPO")} ${term("halkaarz")}</h2>${empty(t("Şu an duyurulmuş halka arz yok. Yıl içinde iki şirket borsaya katılacak.", "No IPO has been announced yet. Two companies will join the exchange during the year."))}</section>`;
  return known.map((item) => {
    const { id } = item;
    const request = state.ipoRequests.find((entry) => entry.id === id);
    const status = state.day >= item.day ? t("Borsada işlem görüyor", "Trading on the exchange") : state.day >= item.allocated ? t(`Dağıtım bitti, ${shortDate(item.day)} günü işleme başlıyor`, `Shares are handed out, trading starts on ${shortDate(item.day)}`)
      : game.openIpo(state) === item ? t(`Talep toplanıyor, son gün ${shortDate(item.closes)}`, `Open for orders, last day ${shortDate(item.closes)}`) : state.day < item.opens ? t(`Talep toplama ${shortDate(item.opens)} günü başlıyor`, `Opens for orders on ${shortDate(item.opens)}`) : t("Talep toplama bitti, dağıtım bekleniyor", "Closed for orders, waiting for the shares to be handed out");
    return `<section class="card"><div class="head">${logo(id, 44)}<div><h2>${ASSETS[id].name} ${term("halkaarz")}</h2><p class="note">${status}</p></div></div>
      <p>${COMPANIES[id].about}</p>
      <dl class="facts">${row(t("Halka arz fiyatı", "IPO price"), `${exact(item.price)}`)}${row(`${t("F/K", "P/E")} ${term("fk")}`, count(COMPANIES[id].pe))}${row(t("Dağıtım", "Distribution"), t("Eşit, az sayıda hisse", "Equal, a small number each"))}</dl>
      ${game.openIpo(state) === item ? (request
        ? `<p>${t(`<b>${count(request.lots)} hisse istedin</b>, ${money(request.blocked)} ayrıldı.`, `<b>You asked for ${count(request.lots)} ${pieces(request.lots, "", "share")}</b>, ${money(request.blocked)} is set aside.`)}</p><button class="small" data-do="ipoCancel" data-id="${id}">${t("Talebi geri çek", "Withdraw request")}</button>`
        : `<label for="ipo-lots">${t("Kaç hisse istiyorsun?", "How many shares do you want?")}</label><div class="inline"><input id="ipo-lots" inputmode="numeric" autocomplete="off" value="50"><button class="primary" data-do="ipoRequest" data-id="${id}">${t("Talep gönder", "Send request")}</button></div><p class="error" id="ipo-error" aria-live="polite"></p>`) : ""}
      ${state.day >= item.day ? `<button class="small" data-do="open" data-id="${id}">${t("Şirket sayfası", "Company page")}</button>` : ""}</section>`;
  }).join("");
}

// ---------- one asset ----------

const RANGE_NAMES = { "1G": t("1G", "1D"), "1H": t("1H", "1W"), "1A": t("1A", "1M"), "3A": t("3A", "3M"), "6A": t("6A", "6M"), "1Y": "1Y" };

export function asset(state, ui) {
  const { id } = ui;
  const type = typeOf(id);
  const traded = game.isExchangeTraded(id);
  const candles = traded && id !== "etf" || type === "spot";
  const held = state.holdings[id];
  const ranges = Object.keys(RANGES).filter((range) => !["fund", "bond"].includes(type) || RANGES[range] > 5);
  return `<div class="asset">
    <div class="asset-main">
      <section class="card">
        <div class="head"><button class="round quiet" data-do="back" aria-label="${t("Geri", "Back")}">${icon("back")}</button>${logo(id, 48)}
          <div class="who"><h1>${ASSETS[id].name}</h1><small>${ASSETS[id].code} · ${kindOf(id)}</small></div>
          <button class="round quiet star" data-do="watch" data-id="${id}" aria-pressed="${ui.watch.includes(id)}" aria-label="${t("Takip listesi", "Watchlist")}">${icon("star")}</button></div>
        <p class="quote">${live("price", id, "", "big-price")} <span class="unit">${t("₺", "TRY")}</span> ${live("change", id, "", "change pill")} <span id="halt"></span></p>
        <div class="chart" id="prices"></div>
        <div class="chart-bar"><div class="chips small-chips" role="group" aria-label="${t("Süre", "Period")}">${ranges.map((range) => `<button data-do="range" data-range="${range}" aria-pressed="${ui.range === range}">${RANGE_NAMES[range]}</button>`).join("")}</div>
          ${candles ? `<div class="chips small-chips"><button data-do="candles" aria-pressed="${ui.candles}">${t("Mum", "Candles")}</button>${term("mum")}</div>` : ""}</div>
      </section>
      ${held ? `<section class="card"><h2>${t("Elindeki", "What you own")}</h2><dl class="facts">${row(t("Adet", "Quantity"), `${count(held.shares)} ${unitOf(id, held.shares)}`)}${row(t("Ortalama maliyet", "Average cost"), `${exact(held.cost / held.shares)}`)}${row(t("Değeri", "Value"), live("value", id))}${row(t("Kâr / zarar", "Gain / loss"), live("gain", id, "", "change"))}</dl></section>` : ""}
      ${traded ? `<section class="card"><h2>${t("Emir defteri", "Order book")} ${term("derinlik")}</h2><div id="book"></div></section>` : ""}
      <section class="card"><h2>${t("İstatistikler", "Statistics")}</h2><dl class="facts" id="stats">${stats(state, id)}</dl></section>
      ${companyNews(state, id)}
      <section class="card"><h2>${t("Hakkında", "About")}</h2><p>${ASSETS[id].about}</p>${type === "stock" ? profits(state, id) : ""}</section>
    </div>
    <aside class="card ticket" id="ticket" aria-label="${t("Emir ver", "Place an order")}"></aside>
    <div class="buy-bar"><button class="sell" data-do="ticket" data-side="sell">${t("Sat", "Sell")}</button><button class="buy" data-do="ticket" data-side="buy">${t("Al", "Buy")}</button></div>
  </div>`;
}

export function stats(state, id) {
  const type = typeOf(id);
  const { market: m, day, step } = state;
  const year = bars(state, id, "1Y");
  const [low, high] = [Math.min(...year.map((bar) => bar.low)), Math.max(...year.map((bar) => bar.high))];
  const list = [];
  if (type === "stock" || type === "etf" || type === "spot") {
    const today = m.path(id, day).prices.slice(0, step + 1);
    list.push([t("Açılış", "Open"), price(today[0])], [t("Önceki kapanış", "Previous close"), price(game.previousClose(state, id))], [t("Gün içi en yüksek", "Day high"), price(Math.max(...today))], [t("Gün içi en düşük", "Day low"), price(Math.min(...today))]);
  }
  if (type === "stock" || type === "etf") {
    const { floor, ceiling } = m.limits(id, day);
    list.push([`${t("Tavan", "Upper limit")} ${term("tavan")}`, price(ceiling)], [t("Taban", "Lower limit"), price(floor)], [`${t("Dünkü hacim", "Volume yesterday")} ${term("hacim")}`, day > firstDay(m, id) ? big(dayVolume(m, id, day - 1)) : t("yok", "none")]);
  }
  if (type === "spot") list.push([t("Bankanın alış fiyatı", "Bank buys at"), price(game.sellPrice(state, id))], [t("Bankanın satış fiyatı", "Bank sells at"), price(game.buyPrice(state, id))]);
  if (type === "fund") {
    const { risk, saleTax, instant } = PRODUCTS[id];
    list.push([`${t("Risk değeri", "Risk value")} ${term("risk")}`, `${risk}/7`], [`${t("Stopaj", "Withholding tax")} ${term("stopaj")}`, saleTax ? t("%17,5", "17.5%") : t("%0", "0%")], [t("Alış", "Purchase"), instant ? t("Aynı gün", "Same day") : t("1 iş günü sonra (T+1)", "1 business day later (T+1)")], [t("Satış parası", "Money from a sale"), instant ? t("Aynı gün", "Same day") : t("2 iş günü sonra (T+2)", "2 business days later (T+2)")], [t("Son 1 ay", "Last month"), percent(returnOver(state, id, 21))], [t("Son 1 yıl", "Last year"), percent(returnOver(state, id, 252))]);
  }
  if (type === "bond") list.push([t("Yıllık bileşik getiri", "Yearly yield"), percent(m.bond.yields[HISTORY + day - (step >= 24 ? 0 : 1)], { sign: false })], [t("Yarım yıllık kupon", "Half-year coupon"), `${exact(m.bond.coupon)}`], [t("Vade sonunda ödenen", "Paid at the end"), exact(10000)], [`${t("Stopaj", "Withholding tax")} ${term("stopaj")}`, t("%10", "10%")]);
  list.push([t("1 yılın en yükseği", "1-year high"), price(high)], [t("1 yılın en düşüğü", "1-year low"), price(low)]);
  if (type === "stock") {
    const { shares, yield: dividend } = COMPANIES[id];
    const factor = m.split.id === id && day >= m.split.day ? 1 + m.split.ratio : 1;
    const earned = m.profits[id].filter((entry) => entry.day <= day).at(-1);
    const now = game.priceOf(state, id);
    list.push([`${t("F/K", "P/E")} ${term("fk")}`, earned?.perShare > 0 ? count(Math.round((now / (earned.perShare / splitFactorNow(state, id))) * 10) / 10) : t("zararda", "at a loss")],
      [t("Piyasa değeri", "Market value"), lira(big((now / 100) * shares * 1e6 * factor))], [`${t("Temettü verimi", "Dividend yield")} ${term("temettu")}`, dividend ? percent(dividend, { sign: false, places: 1 }) : t("Dağıtmıyor", "Pays none")]);
  }
  return list.map(([label, value]) => row(label, value)).join("");
}

const splitFactorNow = (state, id) => (state.market.split.id === id && state.day >= state.market.split.day ? 1 + state.market.split.ratio : 1);

function profits(state, id) {
  const next = state.market.calendar.find((item) => item.type === "earnings" && item.about === id && item.day >= state.day);
  return next && next.day - state.day <= 30 ? `<p class="note">${t(`Sonraki bilanço: ${shortDate(next.day)} akşamı`, `Next quarterly results: evening of ${shortDate(next.day)}`)} ${term("bilanco")}</p>` : "";
}

export function book(state, id) {
  const { bids, asks } = game.openBook(state, id);
  const most = Math.max(1, ...[...bids, ...asks].map((level) => level.lots));
  const cell = (level, side) => (level ? `<div class="${side}"><i style="width:${(level.lots / most) * 100}%"></i><span>${count(level.lots)}</span><b>${price(level.price)}</b></div>` : "<div></div>");
  const rows = Array.from({ length: 6 }, (_, i) => cell(bids[i], "bid") + cell(asks[i], "ask")).join("");
  const used = (side) => state.taken[`${id}:${side}`];
  const usedUp = t("Bu fiyatlardaki emirleri tükettin. Yenileri on dakika sonra gelir.", "You have used up the waiting orders. New ones arrive in ten minutes.");
  const note = !asks.length ? (used("buy") ? usedUp : t("Tavanda: satıcı yok.", "At the upper limit: no sellers.")) : !bids.length ? (used("sell") ? usedUp : t("Tabanda: alıcı yok.", "At the lower limit: no buyers.")) : `${t("Alış satış farkı", "Spread")}: ${exact(asks[0].price - bids[0].price)}`;
  return `<div class="book-head"><span>${t("Alıcılar", "Buyers")}</span><span>${t("Satıcılar", "Sellers")}</span></div><div class="book">${rows}</div><p class="note">${note}</p>`;
}

// ---------- news and calendar ----------

const visible = (state, item) => item.day < state.day || (item.day === state.day && item.step <= state.step);
const KIND_TEXT = {
  fresh: t("Sonradan anlaşıldı: yeni bilgiydi, fiyat birkaç gün daha gitti.", "Clear afterwards: it was new information and the price kept moving for a few days."),
  priced: t("Sonradan anlaşıldı: beklenen haberdi, fiyat açıklamadan önce hareket etmişti.", "Clear afterwards: the news was expected and the price had moved before it."),
  overreaction: t("Sonradan anlaşıldı: piyasa fazla tepki verdi, fiyatın bir kısmı geri geldi.", "Clear afterwards: the market overreacted and part of the move came back."),
  empty: t("Sonradan anlaşıldı: fiyata neredeyse hiç etkisi olmadı.", "Clear afterwards: it had almost no effect on the price."),
};
const NEWS_LABEL = { news: t("Haber", "News"), earnings: t("Bilanço", "Results"), dividend: t("Temettü", "Dividends"), split: t("Bedelsiz", "Split"), ipo: t("Halka arz", "IPO"), rate: t("Faiz", "Interest"), inflation: t("Enflasyon", "Inflation") };

function newsItem(state, item) {
  const known = ASSETS[item.about];
  const revealed = item.kind && state.day - item.day >= REVEAL_DAYS && item.type === "news";
  const openable = known && (typeOf(item.about) !== "stock" || state.market.isListed(item.about, state.day));
  return `<li class="news-item"><time>${shortDate(item.day)} ${item.step < 0 ? t("açılıştan önce", "before the open") : clock(item.step)}</time>
    <div>${known ? logo(item.about, 28) : ""}<span class="tag">${NEWS_LABEL[item.type]}</span></div>
    <p><b>${item.title}</b></p>${item.detail ? `<p class="note">${item.detail}</p>` : ""}${revealed ? `<p class="reveal">${KIND_TEXT[item.kind]} ${term("kaliplar")}</p>` : ""}
    ${openable ? `<button class="small" data-do="open" data-id="${item.about}">${t(`${ASSETS[item.about].code} sayfası`, `${ASSETS[item.about].code} page`)}</button>` : ""}</li>`;
}

function companyNews(state, id) {
  const list = state.market.feed.filter((item) => item.about === id && visible(state, item)).slice(-4).reverse();
  return list.length ? `<section class="card"><h2>${t("Haberler", "News")}</h2><ul class="news">${list.map((item) => newsItem(state, item)).join("")}</ul></section>` : "";
}

export function news(state, ui) {
  const mine = (item) => item.about === "market" || state.holdings[item.about] || ui.watch.includes(item.about);
  const list = state.market.feed.filter((item) => visible(state, item) && (ui.newsFilter === "all" || mine(item))).slice(-40).reverse();
  return `<div class="two"><section class="card"><h2>${t("Haber akışı", "News feed")}</h2>
      <div class="chips small-chips" role="group">${[["all", t("Tümü", "All")], ["mine", t("Beni ilgilendirenler", "About my investments")]].map(([id, name]) => `<button data-do="newsFilter" data-filter="${id}" aria-pressed="${ui.newsFilter === id}">${name}</button>`).join("")}</div>
      <p class="note">${t(`Bir haberin gerçekten yeni olup olmadığı ${REVEAL_DAYS} iş günü sonra yazılır. Fiyat haberden önce oynamış mı diye grafiğe bak.`, `After ${REVEAL_DAYS} business days the game tells whether a news item was really new. Check the chart: did the price move before the news?`)}</p>
      ${list.length ? `<ul class="news">${list.map((item) => newsItem(state, item)).join("")}</ul>` : empty(t("Henüz haber yok. Zamanı başlat.", "No news yet. Start the clock."))}</section>
    <section class="card"><h2>${t("Takvim", "Calendar")}</h2>${calendarList(state, 14)}</section></div>`;
}

function calendarList(state, most) {
  const list = state.market.calendar.filter((item) => item.day >= state.day && (item.from ?? item.day - 30) <= state.day).slice(0, most);
  return list.length ? `<ul class="calendar">${list.map((item) => `<li><time>${item.day === state.day ? t("Bugün", "Today") : shortDate(item.day)}<small>${item.time}</small></time><span>${item.title}</span></li>`).join("")}</ul>` : empty(t("Yakında beklenen bir olay yok.", "No event is expected soon."));
}

// ---------- orders ----------

export const ORDER_NAMES = { market: t("Piyasa", "Market"), limit: "Limit", stop: t("Zarar durdur", "Stop loss"), stoplimit: "Stop-limit", bracket: t("Kâr al / zarar durdur", "Take profit / stop loss") };

export function orders(state) {
  const waiting = [...state.orders].reverse().map((order) => `<li class="order">${logo(order.id, 32)}
    <span class="who"><b class="${order.side}">${order.side === "buy" ? t("Al", "Buy") : t("Sat", "Sell")} · ${ASSETS[order.id].code}</b><small>${ORDER_NAMES[order.type]}${order.limit && !order.waiting ? ` ${exact(order.limit)}` : ""}${order.waiting ? `, ${t("seviye", "level")} ${lira(`${price(order.stop)}${order.take ? ` / ${price(order.take)}` : ""}`)}` : ""}</small></span>
    <span class="numbers"><b>${count(order.shares - order.left)} / ${count(order.shares)}</b><small>${order.waiting ? t("seviye bekliyor", "waiting for its level") : order.day > state.day ? t("açılışı bekliyor", "waiting for the open") : t("gün sonuna kadar", "until the end of the day")}</small></span>
    <button class="small" data-do="cancelOrder" data-number="${order.number}">${t("İptal", "Cancel")}</button></li>`);
  const funds = state.fundOrders.map((order) => `<li class="order">${logo(order.id, 32)}
    <span class="who"><b class="${order.side}">${order.side === "buy" ? t("Al", "Buy") : t("Sat", "Sell")} · ${ASSETS[order.id].code}</b><small>${t(`Fon emri, ${shortDate(order.runs)} sabahı gerçekleşir`, `Fund order, filled on the morning of ${shortDate(order.runs)}`)}</small></span>
    <span class="numbers"><b>${order.side === "buy" ? money(order.amount) : `${count(order.units)} ${unitOf(order.id, order.units)}`}</b></span>
    <button class="small" data-do="cancelFund" data-number="${order.number}">${t("İptal", "Cancel")}</button></li>`);
  const done = state.trades.slice(-60).reverse();
  const { commission, tax, spread } = state.totals;
  return `<div class="two"><section class="card"><h2>${t("Bekleyen emirler", "Open orders")}</h2>${waiting.length + funds.length ? `<ul class="list">${waiting.join("")}${funds.join("")}</ul>` : empty(t("Bekleyen emrin yok.", "You have no open orders."))}</section>
    <section class="card"><h2>${t("Ödediğin masraflar", "Costs you paid")}</h2><dl class="facts">${row(`${t("Komisyon", "Commission")} ${term("komisyon")}`, exact(commission))}${row(`${t("Alış satış farkı", "Spread")} ${term("makas")}`, exact(spread))}${row(`${t("Vergi", "Tax")} ${term("stopaj")}`, exact(tax))}</dl></section>
    <section class="card wide"><h2>${t("Gerçekleşen işlemler", "Completed trades")}</h2>${done.length ? `<div class="table-wrap"><table><thead><tr><th>${t("Zaman", "Time")}</th><th>${t("İşlem", "Trade")}</th><th>${t("Adet", "Quantity")}</th><th>${t("Fiyat", "Price")}</th><th>${t("Kâr / zarar", "Gain / loss")}</th></tr></thead><tbody>
      ${done.map((trade) => `<tr><td>${shortDate(trade.day)} ${clock(trade.step)}</td><td><b class="${trade.side}">${trade.side === "buy" ? t("Al", "Buy") : t("Sat", "Sell")}</b> ${ASSETS[trade.id].code}${trade.ipo ? t(" (halka arz)", " (IPO)") : ""}</td><td>${count(trade.shares)}</td><td>${price(trade.price)}</td><td>${trade.profit === null ? "" : `<span class="change ${direction(trade.profit)}">${signed(trade.profit)}</span>`}</td></tr>`).join("")}</tbody></table></div>` : empty(t("Henüz işlem yapmadın.", "You have not traded yet."))}</section></div>`;
}

// ---------- learn ----------

export function learn(state, ui) {
  return `<div class="two"><section class="card"><h2>${t("İlk adımlar", "First steps")} <small>${ui.goals.length}/${GOALS.length}</small></h2><ol class="steps">${GOALS.map((goal) => `<li class="${ui.goals.includes(goal.id) ? "done" : ""}"><i>${ui.goals.includes(goal.id) ? icon("check") : ""}</i><div><b>${goal.title}</b> ${term(goal.term)}<p class="note">${goal.text}</p></div></li>`).join("")}</ol></section>
    <section class="card"><h2>${t("Oyundaki gerçek kurallar", "Real rules in the game")}</h2><dl class="facts">
      ${row(t("Seans", "Session"), t("Hafta içi 10:00-18:00", "Weekdays 10:00-18:00"))}${row(`${t("Günlük fiyat sınırı", "Daily price limit")} ${term("tavan")}`, t("±%10", "±10%"))}${row(`${t("Devre kesici", "Circuit breaker")} ${term("kesici")}`, t("%5 hareket", "5% move"))}${row(`${t("Hisse takası", "Share settlement")} ${term("takas")}`, t("2 iş günü", "2 business days"))}
      ${row(t("Hisse kazancı vergisi", "Tax on share gains"), t("%0", "0%"))}${row(t("Temettü vergisi", "Tax on dividends"), t("%15", "15%"))}${row(t("Mevduat ve çoğu fon vergisi", "Tax on deposits and most funds"), t("%17,5", "17.5%"))}${row(t("Tahvil vergisi", "Tax on bonds"), t("%10", "10%"))}</dl>
      <p class="note">${t("Kurallar Aralık 2026'da araştırıldı ve değişebilir. Fiyatlar, haberler ve şirketler hayalidir. Oyun yatırım tavsiyesi değildir; gerçekte ne alacağını söylemez.", "These are the rules in Türkiye as researched in December 2026, and they can change. Prices, news and companies are made up. The game is not investment advice; it does not tell you what to buy in real life.")}</p></section>
    <section class="card wide"><h2>${t("Sözlük", "Glossary")}</h2><dl class="glossary">${Object.values(GLOSSARY).map(([title, text]) => `<div><dt>${title}</dt><dd>${text}</dd></div>`).join("")}</dl></section></div>`;
}

// ---------- start and end ----------

export function welcome(saved, best) {
  return `<main class="welcome"><div class="welcome-text">
      <div class="chips small-chips language" role="group" aria-label="Dil / Language">${[["tr", "Türkçe"], ["en", "English"]].map(([id, name]) => `<button data-do="language" data-lang="${id}" lang="${id}" aria-pressed="${lang === id}">${name}</button>`).join("")}</div>
      <img src="icon.svg" alt="" width="56" height="56"><h1>${TITLE}</h1>
      <p class="lead">${t("50.000 ₺ oyun paran ve borsada bir yılın var. Amacın paranı enflasyondan daha hızlı büyütmek.", "You have ₺50,000 of play money and one year on the Turkish stock market. Your goal is to grow your money faster than inflation.")}</p>
      <ul class="points"><li>${icon("market")}<span>${t("<b>18 şirket, fonlar, altın, döviz, mevduat, tahvil</b> ve yıl içinde iki halka arz", "<b>18 companies, funds, gold, currency, deposits, bonds</b> and two IPOs during the year")}</span></li>
        <li>${icon("orders")}<span>${t("<b>Gerçek emir kuralları:</b> piyasa, limit, zarar durdur, tavan ve taban, takas, vergi", "<b>Real order rules of Borsa Istanbul:</b> market, limit and stop orders, price limits, settlement, tax")}</span></li>
        <li>${icon("calendar")}<span>${t("<b>252 işlem günü.</b> Zamanı durdurabilir ya da hızla atlayabilirsin, oyun kendini kaydeder", "<b>252 trading days.</b> Pause the clock or skip ahead, the game saves itself")}</span></li></ul>
      <div class="actions">${saved ? `<button class="primary" data-do="continue">${t("Devam et", "Continue")} <small>${longDate(saved.day)}</small></button><button data-do="newGame">${t("Yeni oyun", "New game")}</button>` : `<button class="primary" data-do="newGame">${t("Oyuna başla", "Start the game")}</button>`}</div>
      ${best ? `<p>${t("En iyi sonucun: enflasyondan sonra", "Your best result after inflation:")} <b>${percent(best, { places: 1 })}</b></p>` : ""}
      <p class="note">${t("Şirketler, haberler ve fiyatlar hayalidir. Yatırım tavsiyesi değildir.", "Companies, news and prices are made up. This is not investment advice.")}</p></div>
    <div class="welcome-art" aria-hidden="true">${["gunesgucu", "kozdekahve", "norolinka", "gold", "medtech", "maviliman"].map((id, i) => `<div class="float" style="--i:${i}">${logo(id, 44)}<span><b>${ASSETS[id].code}</b><small>${ASSETS[id].name}</small></span>${sparkline(ART[i], { width: 84, height: 34 })}</div>`).join("")}</div></main>`;
}
const ART = [[3, 4, 3.6, 5, 4.7, 6, 7], [5, 4.6, 5.2, 4.9, 5.6, 5.4, 6], [6, 7, 5.5, 6.2, 4.6, 5, 4], [4, 4.3, 4.1, 4.8, 5.2, 5, 5.9], [5, 6, 5.2, 4.4, 4.9, 4, 3.6], [3, 3.4, 4.2, 4, 5.1, 5.6, 6.4]];

const MARKS = {
  inflation: [t("Enflasyonu geçmek", "Beating inflation"), ({ value }) => `${t("Enflasyondan sonra", "After inflation")} ${percent(value, { places: 1 })}`],
  idle: [t("Parayı çalıştırmak", "Putting money to work"), ({ value }) => t(`Paranın ortalama ${percent(value, { sign: false, places: 0 })} kadarı boşta bekledi`, `On average ${percent(value, { sign: false, places: 0 })} of your money sat idle`)],
  spread: [t("Riski dağıtmak", "Spreading the risk"), ({ value }) => `${t("En büyük şirketin payı ortalama", "Average share of your largest company:")} ${percent(value, { sign: false, places: 0 })}`],
  trades: [t("Gereksiz işlem yapmamak", "Avoiding needless trades"), ({ value }) => t(`Yıl boyunca paranın ${count(Math.round(value * 10) / 10)} katı kadar alım satım yaptın`, `During the year you traded ${count(Math.round(value * 10) / 10)} times your money`)],
  news: [t("Haberi sorgulamak", "Questioning the news"), ({ value, of }) => (of ? t(`İyi haberden sonraki ${of} alımının ${value} tanesinde geç kalmıştın`, `You were late in ${value} of your ${of} ${of === 1 ? "purchase" : "purchases"} after good news`) : t("İyi haberin hemen ardından alım yapmadın", "You did not buy right after good news"))],
};
const ADVICE = {
  idle: t("Bir sonraki oyunda boştaki parayı para piyasası fonunda beklet. Nakit her ay sessizce erir.", "Next time keep waiting money in the money market fund. Cash melts quietly every month."),
  spread: t("Paranı daha çok yere böl. Tek şirkete bağlı kalınca sonucun şansa kalıyor.", "Divide your money between more places. If you depend on one company, your result is left to luck."),
  trades: t("Daha az al sat. Her işlemde komisyon ve alış satış farkı ödedin, bunlar yıl sonunda birikti.", "Trade less. You paid commission and the spread on every trade, and it added up by the end of the year."),
  news: t("Haberi okuyunca önce grafiğe bak. Fiyat zaten yükseldiyse çoğu zaman geç kalmışsındır.", "After reading news, look at the chart first. If the price has already risen, you are usually late."),
  luck: t("Kararların iyiydi, yıl kötüydü. Aynı alışkanlıklarla başka bir yılda sonuç farklı çıkabilir.", "Your decisions were good, the year was bad. The same habits can end differently in another year."),
  good: t("Paranı çalıştırdın, riski dağıttın ve sabrettin. Aynı alışkanlıkları başka bir yılda dene.", "You put your money to work, spread the risk and were patient. Try the same habits in another year."),
};

export function report(state, result) {
  const most = result.comparison[0].total;
  const news = result.chased.slice(0, 6);
  const tradeLine = (label, trade) => (trade ? row(label, `${ASSETS[trade.id].code} <span class="change ${direction(trade.profit)}">${signed(trade.profit)}</span>`) : "");
  return `<div class="report"><section class="card hero"><p class="label">${t("Yıl bitti. İşte karnen", "The year is over. Here is your report")}</p>
      <p class="total">${money(result.total)}</p>
      <p>${t(`Cebinden ${money(result.paid)} koydun. Aynı alım gücü için ${money(result.needed)} gerekiyordu.`, `You put in ${money(result.paid)}. To keep the same buying power you needed ${money(result.needed)}.`)}</p>
      <p class="verdict ${direction(result.realReturn)}">${result.realReturn >= 0 ? t("Enflasyonu geçtin", "You beat inflation") : t("Enflasyon seni geçti", "Inflation beat you")}: ${percent(result.realReturn, { places: 1 })}</p>
      <div class="chart small-chart" id="report-chart"></div><p class="legend"><span class="you">${t("Sen", "You")}</span><span class="etf">${t("Borsa yatırım fonu", "ETF")}</span><span class="needed">${t("Gereken", "Needed")}</span></p>
      <p class="note">${taxNote(result.taxDue)}</p></section>
    <section class="card"><h2>${t("Karne", "Report card")}</h2><ul class="marks">${result.marks.map((mark) => `<li><b class="mark-number m${mark.mark ?? 0}">${mark.mark ?? "–"}</b><span><b>${MARKS[mark.id][0]}</b><small>${MARKS[mark.id][1](mark)}</small></span></li>`).join("")}</ul>
      <p class="advice">${ADVICE[result.advice]}</p></section>
    <section class="card"><h2>${t("Aynı para, başka alışkanlıklar", "Same money, other habits")}</h2><ol class="ranking">${result.comparison.map((entry) => `<li class="${entry.id}"><span>${entry.name}</span><b>${money(entry.total)}</b><i style="width:${(entry.total / most) * 100}%"></i></li>`).join("")}</ol>
      <p class="note">${t("Bu bir yılın sonucu. Başka bir yılda sıra değişir.", "This is the result of one year. In another year the order changes.")}</p></section>
    <section class="card"><h2>${t("Hesap özeti", "Account summary")}</h2><dl class="facts">${row(t("İşlem sayısı", "Number of trades"), count(state.trades.length))}${row(t("Komisyon", "Commission"), exact(state.totals.commission))}${row(t("Vergi", "Tax"), exact(state.totals.tax))}${row(t("Mevduat faizi", "Deposit interest"), exact(state.totals.interest))}${row(t("Temettü", "Dividends"), exact(state.totals.dividends))}${tradeLine(t("En iyi satışın", "Your best sale"), result.best)}${tradeLine(t("En kötü satışın", "Your worst sale"), result.worst)}${row(t("Yılın enflasyonu", "Inflation of the year"), percent(result.inflation, { sign: false, places: 1 }))}</dl></section>
    ${news.length ? `<section class="card wide"><h2>${t("Haberden sonra aldıkların", "What you bought after news")}</h2><ul class="news">${news.map(({ item, trade }) => `<li class="news-item"><time>${shortDate(trade.day)}</time><div>${logo(item.about, 28)}<span class="tag">${NEWS_LABEL[item.type]}</span></div><p><b>${item.title}</b></p><p class="reveal">${KIND_TEXT[item.kind]}</p></li>`).join("")}</ul></section>` : ""}
    <div class="actions"><button class="primary" data-do="newGame">${t("Yeni yıl, yeni piyasa", "New year, new market")}</button><button data-do="look">${t("Portföye bak", "See portfolio")}</button></div></div>`;
}

