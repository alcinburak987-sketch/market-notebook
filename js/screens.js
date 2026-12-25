import { clock, DAYS, longDate, shortDate } from "./calendar.js";
import { ASSETS, COMPANIES, FUND_IDS, PRODUCTS, SECTORS, STOCK_IDS, typeOf } from "./data.js";
import { orderBook } from "./exchange.js";
import { big, count, direction, escape, exact, money, percent, price, signed } from "./format.js";
import * as game from "./game.js";
import { GLOSSARY } from "./glossary.js";
import { GOALS } from "./goals.js";
import { bars, dayVolume, firstDay, RANGES, returnOver } from "./history.js";
import { logo } from "./logos.js";
import { COUPON_DAYS, depositRate, HISTORY, REVEAL_DAYS } from "./market.js";
import { sparkline } from "./chart.js";

// The pages, as HTML text. Elements with data-live are refreshed while the clock runs.

export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", market: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7", orders: "M7 4h10v16l-2.5-1.5L12 20l-2.5-1.5L7 20zM10 9h4M10 13h4",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.7M7.5 9h6M7.5 12.5h6M7.5 16h4", learn: "M3 9l9-4.5L21 9l-9 4.5zM7 11.5V16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5",
  play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", next: "M6 5l9 7-9 7zM18 5v14", skip: "M4 5l7 7-7 7zM12 5l7 7-7 7z", star: "M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z",
  back: "M15 5l-7 7 7 7", theme: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z", check: "M5 12.5l4.5 4.5L19 7.5", close: "M6 6l12 12M18 6L6 18", calendar: "M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7", menu: "M5 7h14M5 12h14M5 17h14",
};

export const term = (key, text) => `<button class="term" data-do="term" data-key="${key}" aria-label="${GLOSSARY[key][0]} nedir?">${text ?? ""}<i aria-hidden="true">?</i></button>`;
const live = (key, id, text = "", className = "") => `<span class="${className}" data-live="${key}" data-id="${id}">${text}</span>`;
const change = (ratio, className = "") => `<span class="change ${direction(ratio)} ${className}">${percent(ratio)}</span>`;
const row = (label, value) => `<div class="fact"><dt>${label}</dt><dd>${value}</dd></div>`;
const empty = (text) => `<p class="empty">${text}</p>`;
const TYPE_NAMES = { etf: "Borsa yatırım fonu", fund: "Yatırım fonu", spot: "Altın ve döviz", bond: "Devlet tahvili" };
export const kindOf = (id) => (COMPANIES[id] ? SECTORS[COMPANIES[id].sector] : TYPE_NAMES[typeOf(id)]);
export const unitOf = (id) => ({ stock: "adet", etf: "adet", fund: "pay", bond: "adet", spot: id === "gold" ? "gram" : ASSETS[id].code })[typeOf(id)];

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
      return { text: `${signed(gain)} (${percent(gain / before)}) bugün`, tone: direction(gain / before) };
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

// ---------- shell ----------

const PAGES = [["home", "Portföy"], ["market", "Piyasa"], ["orders", "Emirler"], ["news", "Haberler"], ["learn", "Öğren"]];

export function shell() {
  return `
    <header class="top">
      <div class="brand"><img src="icon.svg" alt="" width="28" height="28"><b>Borsa Defteri</b></div>
      <div class="when"><b id="date"></b><span id="clock"></span><span id="session"></span></div>
      <div class="controls" role="group" aria-label="Zaman">
        <button class="round" data-do="play" id="play"></button>
        <div class="speeds" role="group" aria-label="Hız">${["1", "3", "12"].map((n, i) => `<button data-do="speed" data-speed="${n}">${["Yavaş", "Normal", "Hızlı"][i]}</button>`).join("")}</div>
        <button class="skip" data-do="nextDay" title="Günü bitir, ertesi sabaha geç">${icon("next")}<span>Sonraki gün</span></button>
        <button class="skip" data-do="nextEvent" title="Seni ilgilendiren ilk olaya kadar ilerle">${icon("skip")}<span>Olaya kadar</span></button>
        <button class="round quiet" data-do="menu" aria-label="Menü">${icon("menu")}</button>
      </div>
      <progress id="year" max="${DAYS}" value="0" aria-label="Yılın geçen kısmı"></progress>
    </header>
    <div class="tape" id="tape"></div>
    <nav class="tabs" aria-label="Sayfalar">${PAGES.map(([id, name]) => `<button data-do="go" data-page="${id}">${icon(id)}<span>${name}</span></button>`).join("")}</nav>
    <main id="page" tabindex="-1"></main>
    <div id="toasts" aria-live="polite"></div>`;
}

export function tape(state) {
  const quote = (id, name) => `<button data-do="open" data-id="${id}"><span>${name}</span> <b>${live("price", id)}</b> ${live("change", id, "", "change")}</button>`;
  return `<button data-do="go" data-page="market"><span>DEFTER 18</span> <b>${live("indexPrice", "index")}</b> ${live("indexChange", "index", "", "change")}</button>
    ${quote("usd", "Dolar")}${quote("eur", "Euro")}${quote("gold", "Gram altın")}
    <button data-do="term" data-key="faiz"><span>Politika faizi</span> <b>${percent(policyNow(state), { sign: false, places: 1 })}</b></button>
    <button data-do="term" data-key="enflasyon"><span>Yıllık enflasyon</span> <b>${percent(knownInflation(state), { sign: false, places: 1 })}</b></button>`;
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
      <span class="who"><b>${money(deposit.amount)} mevduat</b><small>${percent(deposit.rate, { sign: false, places: 1 })} yıllık, ${deposit.due < DAYS ? `vade ${shortDate(deposit.due)}` : "vade yıl bitince"}${deposit.renew ? ", yenilenir" : ""}</small></span>
      <button class="small" data-do="breakDeposit" data-number="${deposit.number}">Boz</button></li>`).join("");
  const waiting = game.reservedCash(state);
  const pending = game.pendingCash(state);
  const funds = state.fundOrders.filter((order) => order.side === "buy").reduce((sum, order) => sum + order.amount, 0) + state.ipoRequests.reduce((sum, request) => sum + request.blocked, 0);
  const open = GOALS.filter((goal) => !ui.goals.includes(goal.id));
  return `<div class="home"><div class="column">
    <section class="card hero">
      <p class="label">Toplam paran</p>
      <p class="total">${live("total", "all")}</p>
      <p>${live("today", "all", "", "change")}</p>
      <p class="real">Enflasyondan sonra: ${live("real", "all", "", "change")} ${term("reel")}</p>
      <div class="chart small-chart" id="history" ></div>
      <p class="legend"><span class="you">Paran</span><span class="needed">Aynı alım gücü için gereken</span></p>
    </section>
    <section class="card holdings">
      <h2>Yatırımların</h2>
      ${held.length || deposits ? `<ul class="list">${held.map((id) => `<li><button class="asset-row held" data-do="open" data-id="${id}">
          ${logo(id)}
          <span class="who"><b>${ASSETS[id].name}</b><small>${count(game.sharesOf(state, id))} ${unitOf(id)}, maliyet ${price(state.holdings[id].cost / state.holdings[id].shares)}</small></span>
          <span class="numbers"><b>${live("price", id)}</b>${live("change", id, "", "change")}</span>
          <span class="numbers"><b>${live("value", id)}</b>${live("gain", id, "", "change")}</span>
        </button></li>`).join("")}${deposits}</ul>`
      : `${empty("Henüz yatırımın yok. Paran nakitte bekledikçe enflasyon onu eritir.")}<button class="primary" data-do="go" data-page="market">Piyasaya bak</button>`}
    </section>
    </div><div class="column">
    <section class="card cash">
      <h2>Nakit</h2>
      <dl class="facts">
        ${row("Hisse alım gücü", live("power", "all"))}
        ${row("Çekilebilir nakit", live("settled", "all"))}
        ${pending ? row(`Takasta ${term("takas")}`, money(pending)) : ""}
        ${waiting ? row("Emirlerde ayrılan", money(waiting)) : ""}
        ${funds ? row("Fon ve halka arzda bekleyen", money(funds)) : ""}
      </dl>
      ${allocation(state)}
    </section>
    ${open.length ? `<section class="card goals"><h2>İlk adımlar <small>${GOALS.length - open.length}/${GOALS.length}</small></h2>
      <p><b>${open[0].title}</b> ${term(open[0].term)}</p><p>${open[0].text}</p>
      <progress max="${GOALS.length}" value="${GOALS.length - open.length}" aria-label="Tamamlanan adımlar"></progress></section>` : ""}
    <section class="card">
      <h2>Sıradaki olaylar</h2>
      ${calendarList(state, 4)}
    </section>
    <section class="card">
      <h2>Son hareketler</h2>
      ${ui.log.length ? `<ul class="log">${ui.log.slice(0, 8).map((item) => `<li class="${item.tone}"><time>${shortDate(item.day)} ${clock(item.step)}</time>${item.text}</li>`).join("")}</ul>` : empty("Emirlerin ve hesabındaki hareketler burada görünür.")}
    </section>
  </div></div>`;
}

function allocation(state) {
  const total = game.totalValue(state);
  const parts = { "Hisse": 0, "Fon": 0, "Altın ve döviz": 0, "Mevduat ve tahvil": game.depositValue(state), "Nakit": 0 };
  for (const id of Object.keys(state.holdings)) {
    const group = { stock: "Hisse", etf: "Fon", fund: "Fon", spot: "Altın ve döviz", bond: "Mevduat ve tahvil" }[typeOf(id)];
    parts[group] += game.holdingValue(state, id);
  }
  parts["Nakit"] = total - Object.values(parts).reduce((sum, value) => sum + value, 0);
  const shown = Object.entries(parts).filter(([, value]) => value / total > 0.001);
  return `<div class="split" role="img" aria-label="${shown.map(([name, value]) => `${name} ${percent(value / total, { sign: false, places: 0 })}`).join(", ")}">
      ${shown.map(([name, value]) => `<i class="part-${Object.keys(parts).indexOf(name)}" style="flex:${value / total}"></i>`).join("")}</div>
    <ul class="split-legend">${shown.map(([name, value]) => `<li><i class="part-${Object.keys(parts).indexOf(name)}"></i>${name} <b>${percent(value / total, { sign: false, places: 0 })}</b></li>`).join("")}</ul>`;
}

export function historySeries(state) {
  const values = [...state.history.slice(0, state.step === 48 ? -1 : undefined), game.totalValue(state)];
  // history[0] is the start, history[n] the evening of day n - 1
  const days = values.map((_, i) => Math.max(0, i === values.length - 1 ? state.day : i - 1));
  return { days, series: [
    { name: "Gereken", tone: "needed", values: days.map((day) => game.inflatedInvestment(state, day)) },
    { name: "Sen", tone: "you", values },
  ] };
}

// ---------- market ----------

const TABS = [["stocks", "Hisseler"], ["funds", "Fonlar"], ["spot", "Altın ve döviz"], ["interest", "Faiz"], ["ipo", "Halka arz"]];
const SORTS = [["name", "A-Z"], ["up", "En çok artan"], ["down", "En çok düşen"], ["watch", "Takip listem"]];

export function market(state, ui) {
  return `<div class="market">
    <div class="chips" role="group" aria-label="Yatırım türü">${TABS.map(([id, name]) => `<button data-do="tab" data-tab="${id}" aria-pressed="${ui.tab === id}">${name}${id === "ipo" && game.openIpo(state) ? '<i class="dot"></i>' : ""}</button>`).join("")}</div>
    ${{ stocks, funds, spot, interest, ipo }[ui.tab](state, ui)}
  </div>`;
}

function stocks(state, ui) {
  return `<section class="card">
    <div class="filters">
      <input type="search" id="search" placeholder="Şirket ya da kod ara" value="${escape(ui.search)}" aria-label="Şirket ara">
      <select id="sector" aria-label="Sektör"><option value="">Bütün sektörler</option>${Object.keys(SECTORS).map((id) => `<option value="${id}" ${ui.sector === id ? "selected" : ""}>${SECTORS[id]}</option>`).join("")}</select>
      <div class="chips small-chips" role="group" aria-label="Sıralama">${SORTS.map(([id, name]) => `<button data-do="sort" data-sort="${id}" aria-pressed="${ui.sort === id}">${name}</button>`).join("")}</div>
    </div>
    <div id="stock-list">${stockList(state, ui)}</div>
  </section>`;
}

export function stockList(state, ui) {
  const find = ui.search.toLocaleLowerCase("tr");
  let ids = ["etf", ...STOCK_IDS].filter((id) => state.market.isListed(id, state.day)
    && (!ui.sector || COMPANIES[id]?.sector === ui.sector)
    && `${ASSETS[id].name} ${ASSETS[id].code}`.toLocaleLowerCase("tr").includes(find));
  if (ui.sort === "watch") ids = ids.filter((id) => ui.watch.includes(id));
  const sorted = { name: (a, b) => ASSETS[a].name.localeCompare(ASSETS[b].name, "tr"), up: (a, b) => game.dayChange(state, b) - game.dayChange(state, a), down: (a, b) => game.dayChange(state, a) - game.dayChange(state, b) };
  ids.sort(sorted[ui.sort] ?? sorted.name);
  if (!ids.length) return empty(ui.sort === "watch" ? "Takip listen boş. Bir şirketin sayfasındaki yıldıza bas." : "Aramana uyan şirket yok.");
  return `<ul class="list">${ids.map((id) => assetRow(state, id)).join("")}</ul>`;
}

function funds(state) {
  return `<section class="card"><h2>Yatırım fonları ${term("fon")}</h2>
    <p class="note">Fonun günde bir fiyatı olur. 13:30'dan önce verdiğin emir bu akşam hesaplanan fiyattan gerçekleşir.</p>
    <div class="table-wrap"><table><thead><tr><th>Fon</th><th>Risk ${term("risk")}</th><th>Stopaj</th><th>1 ay</th><th>1 yıl</th></tr></thead><tbody>
    ${FUND_IDS.map((id) => `<tr><td><button class="link" data-do="open" data-id="${id}">${logo(id, 32)}<span><b>${ASSETS[id].name}</b><small>${ASSETS[id].code} · ${price(game.priceOf(state, id))} ₺</small></span></button></td>
      <td>${PRODUCTS[id].risk}/7</td><td>${PRODUCTS[id].tax ? "%17,5" : "%0"}</td><td>${change(returnOver(state, id, 21))}</td><td>${change(returnOver(state, id, 252))}</td></tr>`).join("")}
    </tbody></table></div>
    <h2>Borsa yatırım fonu ${term("byf")}</h2><ul class="list">${assetRow(state, "etf")}</ul></section>`;
}

const spot = (state) => `<section class="card"><h2>Altın ve döviz ${term("makas")}</h2>
  <p class="note">Bu fiyatlar bankanın alış ve satış fiyatının ortasıdır. Alırken biraz pahalı alır, satarken biraz ucuza satarsın.</p>
  <ul class="list">${["gold", "usd", "eur"].map((id) => assetRow(state, id, `alış ${price(game.sellPrice(state, id))} · satış ${price(game.buyPrice(state, id))}`)).join("")}</ul></section>`;

function interest(state) {
  const rate = depositRate(state.market, state.day);
  return `<section class="card" id="deposit-card"><h2>32 günlük vadeli mevduat ${term("mevduat")}</h2>
      <p class="big">${percent(rate, { sign: false, places: 1 })} <small>yıllık brüt faiz</small></p>
      <label for="deposit-amount">Yatıracağın tutar (₺)</label>
      <div class="inline"><input id="deposit-amount" inputmode="decimal" autocomplete="off" placeholder="10.000"><button class="small" data-do="depositAll">Tümü</button></div>
      <p class="note" id="deposit-note">En az 1.000 ₺. Çekilebilir nakit: ${live("settled", "all")}</p>
      <label class="check"><input type="checkbox" id="deposit-renew"> Vade dolunca kendiliğinden yenilensin</label>
      <button class="primary" data-do="deposit">Mevduat aç</button>
      <p class="error" id="deposit-error" aria-live="polite"></p></section>
    <section class="card"><h2>Devlet tahvili ${term("tahvil")}</h2><ul class="list">${assetRow(state, "bond", `yıllık bileşik getiri ${percent(state.market.bond.yields[HISTORY + state.day - 1], { sign: false, places: 1 })}`)}</ul>
      <p class="note">Yılda iki kez ${price(state.market.bond.coupon)} ₺ kupon öder. Sonraki kupon: ${COUPON_DAYS.find((day) => day > state.day) < DAYS ? shortDate(COUPON_DAYS.find((day) => day > state.day)) : "bu yıl içinde yok"}.</p></section>`;
}

function ipo(state) {
  const known = state.market.ipos.filter((item) => item.opens - 6 <= state.day);
  if (!known.length) return `<section class="card"><h2>Halka arz ${term("halkaarz")}</h2>${empty("Şu an duyurulmuş halka arz yok. Yıl içinde iki şirket borsaya katılacak.")}</section>`;
  return known.map((item) => {
    const { id } = item;
    const request = state.ipoRequests.find((entry) => entry.id === id);
    const status = state.day >= item.day ? "Borsada işlem görüyor" : state.day >= item.allocated ? `Dağıtım bitti, ${shortDate(item.day)} günü işleme başlıyor`
      : game.openIpo(state) === item ? `Talep toplanıyor, son gün ${shortDate(item.closes)}` : state.day < item.opens ? `Talep toplama ${shortDate(item.opens)} günü başlıyor` : "Talep toplama bitti, dağıtım bekleniyor";
    return `<section class="card"><div class="head">${logo(id, 44)}<div><h2>${ASSETS[id].name} ${term("halkaarz")}</h2><p class="note">${status}</p></div></div>
      <p>${COMPANIES[id].about}</p>
      <dl class="facts">${row("Halka arz fiyatı", `${price(item.price)} ₺`)}${row(`F/K ${term("fk")}`, count(COMPANIES[id].pe))}${row("Dağıtım", "Eşit, az sayıda hisse")}</dl>
      ${game.openIpo(state) === item ? (request
        ? `<p><b>${count(request.lots)} hisse istedin</b>, ${money(request.blocked)} ayrıldı.</p><button class="small" data-do="ipoCancel" data-id="${id}">Talebi geri çek</button>`
        : `<label for="ipo-lots">Kaç hisse istiyorsun?</label><div class="inline"><input id="ipo-lots" inputmode="numeric" autocomplete="off" value="50"><button class="primary" data-do="ipoRequest" data-id="${id}">Talep gönder</button></div><p class="error" id="ipo-error" aria-live="polite"></p>`) : ""}
      ${state.day >= item.day ? `<button class="small" data-do="open" data-id="${id}">Şirket sayfası</button>` : ""}</section>`;
  }).join("");
}

// ---------- one asset ----------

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
        <div class="head"><button class="round quiet" data-do="back" aria-label="Geri">${icon("back")}</button>${logo(id, 48)}
          <div class="who"><h1>${ASSETS[id].name}</h1><small>${ASSETS[id].code} · ${kindOf(id)}</small></div>
          <button class="round quiet star" data-do="watch" data-id="${id}" aria-pressed="${ui.watch.includes(id)}" aria-label="Takip listesi">${icon("star")}</button></div>
        <p class="quote">${live("price", id, "", "big-price")} <span class="unit">₺</span> ${live("change", id, "", "change pill")} <span id="halt"></span></p>
        <div class="chart" id="prices"></div>
        <div class="chart-bar"><div class="chips small-chips" role="group" aria-label="Süre">${ranges.map((range) => `<button data-do="range" data-range="${range}" aria-pressed="${ui.range === range}">${range}</button>`).join("")}</div>
          ${candles ? `<div class="chips small-chips"><button data-do="candles" aria-pressed="${ui.candles}">Mum</button>${term("mum")}</div>` : ""}</div>
      </section>
      ${held ? `<section class="card"><h2>Elindeki</h2><dl class="facts">${row("Adet", `${count(held.shares)} ${unitOf(id)}`)}${row("Ortalama maliyet", `${price(held.cost / held.shares)} ₺`)}${row("Değeri", live("value", id))}${row("Kâr / zarar", live("gain", id, "", "change"))}</dl></section>` : ""}
      ${traded ? `<section class="card"><h2>Emir defteri ${term("derinlik")}</h2><div id="book"></div></section>` : ""}
      <section class="card"><h2>İstatistikler</h2><dl class="facts" id="stats">${stats(state, id)}</dl></section>
      ${companyNews(state, id)}
      <section class="card"><h2>Hakkında</h2><p>${ASSETS[id].about}</p>${type === "stock" ? profits(state, id) : ""}</section>
    </div>
    <aside class="card ticket" id="ticket" aria-label="Emir ver"></aside>
    <div class="buy-bar"><button class="sell" data-do="ticket" data-side="sell">Sat</button><button class="buy" data-do="ticket" data-side="buy">Al</button></div>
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
    list.push(["Açılış", price(today[0])], ["Önceki kapanış", price(game.previousClose(state, id))], ["Gün içi en yüksek", price(Math.max(...today))], ["Gün içi en düşük", price(Math.min(...today))]);
  }
  if (type === "stock" || type === "etf") {
    const { floor, ceiling } = m.limits(id, day);
    list.push([`Tavan ${term("tavan")}`, price(ceiling)], ["Taban", price(floor)], [`Dünkü hacim ${term("hacim")}`, day > firstDay(m, id) ? big(dayVolume(m, id, day - 1)) : "yok"]);
  }
  if (type === "spot") list.push(["Bankanın alış fiyatı", price(game.sellPrice(state, id))], ["Bankanın satış fiyatı", price(game.buyPrice(state, id))]);
  if (type === "fund") {
    const { risk, tax, instant } = PRODUCTS[id];
    list.push([`Risk değeri ${term("risk")}`, `${risk}/7`], [`Stopaj ${term("stopaj")}`, tax ? "%17,5" : "%0"], ["Alış", instant ? "Aynı gün" : "1 iş günü sonra (T+1)"], ["Satış parası", instant ? "Aynı gün" : "2 iş günü sonra (T+2)"], ["Son 1 ay", percent(returnOver(state, id, 21))], ["Son 1 yıl", percent(returnOver(state, id, 252))]);
  }
  if (type === "bond") list.push(["Yıllık bileşik getiri", percent(m.bond.yields[HISTORY + day - (step >= 24 ? 0 : 1)], { sign: false })], ["Yarım yıllık kupon", `${price(m.bond.coupon)} ₺`], ["Vade sonunda ödenen", "100,00 ₺"], [`Stopaj ${term("stopaj")}`, "%10"]);
  list.push(["1 yılın en yükseği", price(high)], ["1 yılın en düşüğü", price(low)]);
  if (type === "stock") {
    const { shares, yield: dividend } = COMPANIES[id];
    const factor = m.split.id === id && day >= m.split.day ? 1 + m.split.ratio : 1;
    const earned = m.profits[id].filter((entry) => entry.day <= day).at(-1);
    const now = game.priceOf(state, id);
    list.push([`F/K ${term("fk")}`, earned?.perShare > 0 ? count(Math.round((now / (earned.perShare / splitFactorNow(state, id))) * 10) / 10) : "zararda"],
      ["Piyasa değeri", `${big((now / 100) * shares * 1e6 * factor)} ₺`], [`Temettü verimi ${term("temettu")}`, dividend ? percent(dividend, { sign: false, places: 1 }) : "Dağıtmıyor"]);
  }
  return list.map(([label, value]) => row(label, value)).join("");
}

const splitFactorNow = (state, id) => (state.market.split.id === id && state.day >= state.market.split.day ? 1 + state.market.split.ratio : 1);

function profits(state, id) {
  const next = state.market.calendar.find((item) => item.type === "earnings" && item.about === id && item.day >= state.day);
  return next && next.day - state.day <= 30 ? `<p class="note">Sonraki bilanço: ${shortDate(next.day)} akşamı ${term("bilanco")}</p>` : "";
}

export function book(state, id) {
  const { bids, asks } = orderBook(state.market, id, state.day, state.step);
  const most = Math.max(...[...bids, ...asks].map((level) => level.lots));
  const cell = (level, side) => (level ? `<div class="${side}"><i style="width:${(level.lots / most) * 100}%"></i><span>${count(level.lots)}</span><b>${price(level.price)}</b></div>` : "<div></div>");
  const rows = Array.from({ length: 6 }, (_, i) => cell(bids[i], "bid") + cell(asks[i], "ask")).join("");
  const note = !asks.length ? "Tavanda: satıcı yok." : !bids.length ? "Tabanda: alıcı yok." : `Alış satış farkı: ${price(asks[0].price - bids[0].price)} ₺`;
  return `<div class="book-head"><span>Alıcılar</span><span>Satıcılar</span></div><div class="book">${rows}</div><p class="note">${note}</p>`;
}

// ---------- news and calendar ----------

const visible = (state, item) => item.day < state.day || (item.day === state.day && item.step <= state.step);
const KIND_TEXT = {
  fresh: "Sonradan anlaşıldı: yeni bilgiydi, fiyat birkaç gün daha gitti.",
  priced: "Sonradan anlaşıldı: beklenen haberdi, fiyat açıklamadan önce hareket etmişti.",
  overreaction: "Sonradan anlaşıldı: piyasa fazla tepki verdi, fiyatın bir kısmı geri geldi.",
  empty: "Sonradan anlaşıldı: fiyata neredeyse hiç etkisi olmadı.",
};
const NEWS_LABEL = { news: "Haber", earnings: "Bilanço", dividend: "Temettü", split: "Bedelsiz", ipo: "Halka arz", rate: "Faiz", inflation: "Enflasyon" };

function newsItem(state, item) {
  const known = ASSETS[item.about];
  const revealed = item.kind && state.day - item.day >= REVEAL_DAYS && item.type === "news";
  const openable = known && (typeOf(item.about) !== "stock" || state.market.isListed(item.about, state.day));
  return `<li class="news-item"><time>${shortDate(item.day)} ${item.step < 0 ? "açılıştan önce" : clock(item.step)}</time>
    <div>${known ? logo(item.about, 28) : ""}<span class="tag">${NEWS_LABEL[item.type]}</span></div>
    <p><b>${item.title}</b></p>${item.detail ? `<p class="note">${item.detail}</p>` : ""}${revealed ? `<p class="reveal">${KIND_TEXT[item.kind]} ${term("kaliplar")}</p>` : ""}
    ${openable ? `<button class="small" data-do="open" data-id="${item.about}">${ASSETS[item.about].code} sayfası</button>` : ""}</li>`;
}

function companyNews(state, id) {
  const list = state.market.feed.filter((item) => item.about === id && visible(state, item)).slice(-4).reverse();
  return list.length ? `<section class="card"><h2>Haberler</h2><ul class="news">${list.map((item) => newsItem(state, item)).join("")}</ul></section>` : "";
}

export function news(state, ui) {
  const mine = (item) => item.about === "market" || state.holdings[item.about] || ui.watch.includes(item.about);
  const list = state.market.feed.filter((item) => visible(state, item) && (ui.newsFilter === "all" || mine(item))).slice(-40).reverse();
  return `<div class="two"><section class="card"><h2>Haber akışı</h2>
      <div class="chips small-chips" role="group">${[["all", "Tümü"], ["mine", "Beni ilgilendirenler"]].map(([id, name]) => `<button data-do="newsFilter" data-filter="${id}" aria-pressed="${ui.newsFilter === id}">${name}</button>`).join("")}</div>
      <p class="note">Bir haberin gerçekten yeni olup olmadığı ${REVEAL_DAYS} iş günü sonra yazılır. Fiyat haberden önce oynamış mı diye grafiğe bak.</p>
      ${list.length ? `<ul class="news">${list.map((item) => newsItem(state, item)).join("")}</ul>` : empty("Henüz haber yok. Zamanı başlat.")}</section>
    <section class="card"><h2>Takvim</h2>${calendarList(state, 14)}</section></div>`;
}

function calendarList(state, most) {
  const list = state.market.calendar.filter((item) => item.day >= state.day && (item.from ?? item.day - 30) <= state.day).slice(0, most);
  return list.length ? `<ul class="calendar">${list.map((item) => `<li><time>${item.day === state.day ? "Bugün" : shortDate(item.day)}<small>${item.time}</small></time><span>${item.title}</span></li>`).join("")}</ul>` : empty("Yakında beklenen bir olay yok.");
}

// ---------- orders ----------

export const ORDER_NAMES = { market: "Piyasa", limit: "Limit", stop: "Zarar durdur", stoplimit: "Stop-limit", bracket: "Kâr al / zarar durdur" };

export function orders(state) {
  const waiting = [...state.orders].reverse().map((order) => `<li class="order">${logo(order.id, 32)}
    <span class="who"><b class="${order.side}">${order.side === "buy" ? "Al" : "Sat"} · ${ASSETS[order.id].code}</b><small>${ORDER_NAMES[order.type]}${order.limit && !order.waiting ? ` ${price(order.limit)} ₺` : ""}${order.waiting ? `, seviye ${price(order.stop)}${order.take ? ` / ${price(order.take)}` : ""} ₺` : ""}</small></span>
    <span class="numbers"><b>${count(order.shares - order.left)} / ${count(order.shares)}</b><small>${order.waiting ? "seviye bekliyor" : order.day > state.day ? "açılışı bekliyor" : "gün sonuna kadar"}</small></span>
    <button class="small" data-do="cancelOrder" data-number="${order.number}">İptal</button></li>`);
  const funds = state.fundOrders.map((order) => `<li class="order">${logo(order.id, 32)}
    <span class="who"><b class="${order.side}">${order.side === "buy" ? "Al" : "Sat"} · ${ASSETS[order.id].code}</b><small>Fon emri, ${shortDate(order.runs)} sabahı gerçekleşir</small></span>
    <span class="numbers"><b>${order.side === "buy" ? money(order.amount) : `${count(order.units)} pay`}</b></span>
    <button class="small" data-do="cancelFund" data-number="${order.number}">İptal</button></li>`);
  const done = state.trades.slice(-60).reverse();
  const { commission, tax, spread } = state.totals;
  return `<div class="two"><section class="card"><h2>Bekleyen emirler</h2>${waiting.length + funds.length ? `<ul class="list">${waiting.join("")}${funds.join("")}</ul>` : empty("Bekleyen emrin yok.")}</section>
    <section class="card"><h2>Ödediğin masraflar</h2><dl class="facts">${row(`Komisyon ${term("komisyon")}`, exact(commission))}${row(`Alış satış farkı ${term("makas")}`, exact(spread))}${row(`Vergi ${term("stopaj")}`, exact(tax))}</dl></section>
    <section class="card wide"><h2>Gerçekleşen işlemler</h2>${done.length ? `<div class="table-wrap"><table><thead><tr><th>Zaman</th><th>İşlem</th><th>Adet</th><th>Fiyat</th><th>Kâr / zarar</th></tr></thead><tbody>
      ${done.map((trade) => `<tr><td>${shortDate(trade.day)} ${clock(trade.step)}</td><td><b class="${trade.side}">${trade.side === "buy" ? "Al" : "Sat"}</b> ${ASSETS[trade.id].code}${trade.ipo ? " (halka arz)" : ""}</td><td>${count(trade.shares)}</td><td>${price(trade.price)}</td><td>${trade.profit === null ? "" : `<span class="change ${direction(trade.profit)}">${signed(trade.profit)}</span>`}</td></tr>`).join("")}</tbody></table></div>` : empty("Henüz işlem yapmadın.")}</section></div>`;
}

// ---------- learn ----------

export function learn(state, ui) {
  return `<div class="two"><section class="card"><h2>İlk adımlar <small>${ui.goals.length}/${GOALS.length}</small></h2><ol class="steps">${GOALS.map((goal) => `<li class="${ui.goals.includes(goal.id) ? "done" : ""}"><i>${ui.goals.includes(goal.id) ? icon("check") : ""}</i><div><b>${goal.title}</b> ${term(goal.term)}<p class="note">${goal.text}</p></div></li>`).join("")}</ol></section>
    <section class="card"><h2>Oyundaki gerçek kurallar</h2><dl class="facts">
      ${row("Seans", "Hafta içi 10:00-18:00")}${row(`Günlük fiyat sınırı ${term("tavan")}`, "±%10")}${row(`Devre kesici ${term("kesici")}`, "%5 hareket")}${row(`Hisse takası ${term("takas")}`, "2 iş günü")}
      ${row("Hisse kazancı vergisi", "%0")}${row("Temettü vergisi", "%15")}${row("Mevduat ve çoğu fon vergisi", "%17,5")}${row("Tahvil vergisi", "%10")}</dl>
      <p class="note">Kurallar Aralık 2026'da araştırıldı ve değişebilir. Fiyatlar, haberler ve şirketler hayalidir. Oyun yatırım tavsiyesi değildir; gerçekte ne alacağını söylemez.</p></section>
    <section class="card wide"><h2>Sözlük</h2><dl class="glossary">${Object.values(GLOSSARY).map(([title, text]) => `<div><dt>${title}</dt><dd>${text}</dd></div>`).join("")}</dl></section></div>`;
}

// ---------- start and end ----------

export function welcome(saved, best) {
  return `<main class="welcome"><div class="welcome-text"><img src="icon.svg" alt="" width="56" height="56"><h1>Borsa Defteri</h1>
      <p class="lead">50.000 ₺ oyun paran ve borsada bir yılın var. Amacın paranı enflasyondan daha hızlı büyütmek.</p>
      <ul class="points"><li>${icon("market")}<span><b>18 şirket, fonlar, altın, döviz, mevduat, tahvil</b> ve yıl içinde iki halka arz</span></li>
        <li>${icon("orders")}<span><b>Gerçek emir kuralları:</b> piyasa, limit, zarar durdur, tavan ve taban, takas, vergi</span></li>
        <li>${icon("calendar")}<span><b>252 işlem günü.</b> Zamanı durdurabilir ya da hızla atlayabilirsin, oyun kendini kaydeder</span></li></ul>
      <div class="actions">${saved ? `<button class="primary" data-do="continue">Devam et <small>${longDate(saved.day)}</small></button><button data-do="newGame">Yeni oyun</button>` : '<button class="primary" data-do="newGame">Oyuna başla</button>'}</div>
      ${best ? `<p>En iyi sonucun: enflasyondan sonra <b>${percent(best, { places: 1 })}</b></p>` : ""}
      <p class="note">Şirketler, haberler ve fiyatlar hayalidir. Yatırım tavsiyesi değildir.</p></div>
    <div class="welcome-art" aria-hidden="true">${["gunesgucu", "kozdekahve", "norolinka", "gold", "medtech", "maviliman"].map((id, i) => `<div class="float" style="--i:${i}">${logo(id, 44)}<span><b>${ASSETS[id].code}</b><small>${ASSETS[id].name}</small></span>${sparkline(ART[i], { width: 84, height: 34 })}</div>`).join("")}</div></main>`;
}
const ART = [[3, 4, 3.6, 5, 4.7, 6, 7], [5, 4.6, 5.2, 4.9, 5.6, 5.4, 6], [6, 7, 5.5, 6.2, 4.6, 5, 4], [4, 4.3, 4.1, 4.8, 5.2, 5, 5.9], [5, 6, 5.2, 4.4, 4.9, 4, 3.6], [3, 3.4, 4.2, 4, 5.1, 5.6, 6.4]];

const MARKS = {
  inflation: ["Enflasyonu geçmek", ({ value }) => `Enflasyondan sonra ${percent(value, { places: 1 })}`],
  idle: ["Parayı çalıştırmak", ({ value }) => `Paranın ortalama ${percent(value, { sign: false, places: 0 })} kadarı boşta bekledi`],
  spread: ["Riski dağıtmak", ({ value }) => `En büyük şirketin payı ortalama ${percent(value, { sign: false, places: 0 })}`],
  trades: ["Gereksiz işlem yapmamak", ({ value }) => `Yıl boyunca paranın ${count(Math.round(value * 10) / 10)} katı kadar alım satım yaptın`],
  news: ["Haberi sorgulamak", ({ value, of }) => (of ? `İyi haberden sonraki ${of} alımının ${value} tanesinde geç kalmıştın` : "İyi haberin hemen ardından alım yapmadın")],
};
const ADVICE = {
  idle: "Bir sonraki oyunda boştaki parayı para piyasası fonunda beklet. Nakit her ay sessizce erir.",
  spread: "Paranı daha çok yere böl. Tek şirkete bağlı kalınca sonucun şansa kalıyor.",
  trades: "Daha az al sat. Her işlemde komisyon ve alış satış farkı ödedin, bunlar yıl sonunda birikti.",
  news: "Haberi okuyunca önce grafiğe bak. Fiyat zaten yükseldiyse çoğu zaman geç kalmışsındır.",
  luck: "Kararların iyiydi, yıl kötüydü. Aynı alışkanlıklarla başka bir yılda sonuç farklı çıkabilir.",
  good: "Paranı çalıştırdın, riski dağıttın ve sabrettin. Aynı alışkanlıkları başka bir yılda dene.",
};

export function report(state, result) {
  const most = result.comparison[0].total;
  const news = result.chased.slice(0, 6);
  const tradeLine = (label, trade) => (trade ? row(label, `${ASSETS[trade.id].code} <span class="change ${direction(trade.profit)}">${signed(trade.profit)}</span>`) : "");
  return `<div class="report"><section class="card hero"><p class="label">Yıl bitti. İşte karnen</p>
      <p class="total">${money(result.total)}</p>
      <p>Cebinden ${money(result.paid)} koydun. Aynı alım gücü için ${money(result.needed)} gerekiyordu.</p>
      <p class="verdict ${direction(result.realReturn)}">${result.realReturn >= 0 ? "Enflasyonu geçtin" : "Enflasyon seni geçti"}: ${percent(result.realReturn, { places: 1 })}</p>
      <div class="chart small-chart" id="report-chart"></div><p class="legend"><span class="you">Sen</span><span class="etf">Borsa yatırım fonu</span><span class="needed">Gereken</span></p></section>
    <section class="card"><h2>Karne</h2><ul class="marks">${result.marks.map((mark) => `<li><b class="mark-number m${mark.mark ?? 0}">${mark.mark ?? "–"}</b><span><b>${MARKS[mark.id][0]}</b><small>${MARKS[mark.id][1](mark)}</small></span></li>`).join("")}</ul>
      <p class="advice">${ADVICE[result.advice]}</p></section>
    <section class="card"><h2>Aynı para, başka alışkanlıklar</h2><ol class="ranking">${result.comparison.map((entry) => `<li class="${entry.id}"><span>${entry.name}</span><b>${money(entry.total)}</b><i style="width:${(entry.total / most) * 100}%"></i></li>`).join("")}</ol>
      <p class="note">Bu bir yılın sonucu. Başka bir yılda sıra değişir.</p></section>
    <section class="card"><h2>Hesap özeti</h2><dl class="facts">${row("İşlem sayısı", count(state.trades.length))}${row("Komisyon", exact(state.totals.commission))}${row("Vergi", exact(state.totals.tax))}${row("Mevduat faizi", exact(state.totals.interest))}${row("Temettü", exact(state.totals.dividends))}${tradeLine("En iyi satışın", result.best)}${tradeLine("En kötü satışın", result.worst)}${row("Yılın enflasyonu", percent(result.inflation, { sign: false, places: 1 }))}</dl></section>
    ${news.length ? `<section class="card wide"><h2>Haberden sonra aldıkların</h2><ul class="news">${news.map(({ item, trade }) => `<li class="news-item"><time>${shortDate(trade.day)}</time><div>${logo(item.about, 28)}<span class="tag">${NEWS_LABEL[item.type]}</span></div><p><b>${item.title}</b></p><p class="reveal">${KIND_TEXT[item.kind]}</p></li>`).join("")}</ul></section>` : ""}
    <div class="actions"><button class="primary" data-do="newGame">Yeni yıl, yeni piyasa</button><button data-do="look">Portföye bak</button></div></div>`;
}

