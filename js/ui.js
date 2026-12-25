import { ASSETS, COMMISSION_RATE, COMPANIES, MONTHS, OTHERS, SALARY, SECTORS, START_CASH } from "./data.js";
import { lineChart, sparkline } from "./chart.js";
import { count, direction, exactMoney, money, percent } from "./format.js";
import * as game from "./game.js";
import { createMarket, HISTORY_MONTHS } from "./market.js";
import { createReport } from "./report.js";

const app = document.querySelector("#app");
const dialog = document.querySelector("#trade");
const announcer = document.querySelector("#announcer");

let state;
let lastMonth = null; // what the last "next month" brought
let trade = null;     // the open trade window: { id, side, amount }

// ---------- Small pieces ----------

const ARROWS = { up: "▲", down: "▼", flat: "•" };
const change = (ratio) => `<span class="change ${direction(ratio)}"><i aria-hidden="true">${ARROWS[direction(ratio)]}</i> ${percent(ratio)}</span>`;

const nameOf = (about) => (about === "market" ? "Borsa" : ASSETS[about].name);
const kindOf = (id) => (COMPANIES[id] ? SECTORS[COMPANIES[id].sector] : id === "fund" ? "Hisse fonu" : "Değerli maden");
const lastChange = (id) => game.priceOf(state, id) / game.priceOf(state, id, 1) - 1;

// ---------- Start screen ----------

function showStart() {
  const best = readBest();
  app.className = "start";
  app.innerHTML = `
    <section class="cover">
      <h1>Borsa Defteri</h1>
      <p class="lead">24 ayın ve ${money(START_CASH)} oyun paran var. Paranı büyüt, ama <mark>enflasyonu geçmeyi</mark> unutma.</p>
      <ol class="rules">
        <li><b>Her ay ${money(SALARY)} birikimin gelir.</b> Beş şirketin hissesine, bir fona, altına ya da mevduata koy.</li>
        <li><b>Her ay bir haber çıkar.</b> Bazısı fiyatı oynatır, bazısı çoktan eskimiştir.</li>
        <li><b>Her alım satımda ${percent(COMMISSION_RATE, { sign: false })} komisyon ödersin.</b> Sonunda karneni alırsın.</li>
      </ol>
      <button class="primary big" data-do="new">Oyuna başla</button>
      ${best === null ? "" : `<p class="best">En iyi sonucun: enflasyondan sonra <b>${percent(best)}</b></p>`}
      <p class="small">Şirketler ve haberler hayalidir. Oyun gerçek hayatta neyi alacağını söylemez, yatırım tavsiyesi değildir.</p>
    </section>`;
}

// ---------- Game screen ----------

function newsOutcome() {
  if (!lastMonth) return "";
  const { about, kind, up } = lastMonth.news;
  const id = about === "market" ? "fund" : about;
  const moved = percent(lastChange(id));
  // Fresh news moves the price its own way, an overreaction moves it back.
  const expectedUp = kind === "fresh" ? up : !up;
  const other = expectedUp === lastChange(id) > 0 ? "" : ", başka sebepler ağır bastı";
  const text = {
    fresh: `Bu haber tazeydi, etkisi sonradan geldi. ${nameOf(about)} bu ay ${moved}${other}.`,
    priced: `Bu haber eskiydi: fiyat, haber çıkmadan önce hareket etmişti. ${nameOf(about)} bu ay ${moved}.`,
    overreaction: `Piyasa bu habere fazla tepki vermişti, sonra bir kısmını geri aldı. ${nameOf(about)} bu ay ${moved}${other}.`,
    empty: `Bu haberin fiyata etkisi olmadı. ${nameOf(about)} bu ay ${moved}, sebebi başka.`,
  }[kind];
  return `<div class="outcome"><p class="old">Geçen ay: ${lastMonth.news.text}</p><p class="pen">${text}</p></div>`;
}

function assetRow(id) {
  const asset = ASSETS[id];
  const holding = state.holdings[id];
  const value = game.holdingValue(state, id);
  const prices = state.market.prices[id];
  const now = HISTORY_MONTHS + state.month;
  const owned = holding.shares
    ? `<b>${count(holding.shares)} adet</b> · ${money(value)} ${change(value / holding.cost - 1)}`
    : "Sende yok";
  return `
    <li class="asset">
      <div class="who"><h3>${asset.name}</h3><p>${asset.code} · ${kindOf(id)}</p></div>
      ${sparkline(prices.slice(now - 12, now + 1))}
      <div class="price"><b>${exactMoney(game.priceOf(state, id))}</b>${change(lastChange(id))}</div>
      <p class="owned">${owned}</p>
      <div class="actions">
        <button class="buy" data-do="trade" data-id="${id}" data-side="buy" aria-label="${asset.name} al">Al</button>
        <button data-do="trade" data-id="${id}" data-side="sell" aria-label="${asset.name} sat" ${holding.shares ? "" : "disabled"}>Sat</button>
      </div>
    </li>`;
}

function depositRow() {
  const rate = state.market.depositRate[state.month];
  return `
    <li class="asset deposit">
      <div class="who"><h3>Mevduat</h3><p>Bankada risksiz faiz</p></div>
      <div class="price"><b>${percent(rate, { sign: false })}</b><span class="change flat">bu ayki faiz</span></div>
      <p class="owned">${state.deposit ? `<b>${money(state.deposit)}</b>` : "Sende yok"}</p>
      <div class="actions">
        <button class="buy" data-do="trade" data-id="deposit" data-side="buy" aria-label="Mevduata para yatır" ${state.cash >= 100 ? "" : "disabled"}>Yatır</button>
        <button data-do="trade" data-id="deposit" data-side="sell" aria-label="Mevduattan para çek" ${state.deposit >= 100 ? "" : "disabled"}>Çek</button>
      </div>
    </li>`;
}

function allocation() {
  const total = game.totalValue(state);
  const stocks = state.market.stockIds.reduce((sum, id) => sum + game.holdingValue(state, id), 0);
  const parts = [
    ["stocks", "Hisseler", stocks],
    ["fund", OTHERS.fund.name, game.holdingValue(state, "fund")],
    ["gold", OTHERS.gold.name, game.holdingValue(state, "gold")],
    ["deposit", "Mevduat", state.deposit],
    ["cash", "Nakit", state.cash],
  ];
  return `
    <div class="split" aria-hidden="true">${parts.filter(([, , value]) => value > 0)
      .map(([id, , value]) => `<i class="${id}" style="flex-grow:${value / total}"></i>`).join("")}</div>
    <table class="parts"><tbody>${parts.map(([id, name, value]) => `
      <tr><th scope="row"><i class="${id}"></i>${name}</th><td>${money(value)}</td><td>${percent(value / total, { sign: false })}</td></tr>`).join("")}
    </tbody></table>`;
}

function showGame() {
  const total = game.totalValue(state);
  const real = game.realReturn(state);
  const inflation = state.market.priceLevel[state.month] - 1;
  const news = state.market.news[state.month];
  const lastTurn = state.month === MONTHS - 1;
  app.className = "game";
  app.innerHTML = `
    <header class="top">
      <h1>Borsa Defteri</h1>
      <div class="months"><b>Ay ${state.month + 1} / ${MONTHS}</b>
        <progress value="${state.month + 1}" max="${MONTHS}" aria-label="Oyunun ilerlemesi"></progress></div>
    </header>
    <div class="columns">
      <div class="left">
        <section class="sheet news">
          ${newsOutcome()}
          <h2>Bu ayın haberi</h2>
          <p class="headline">${news.text}</p>
        </section>
        <section>
          <h2 class="visually-hidden">Alıp satabileceklerin</h2>
          <ul class="assets">${["fund", ...state.market.stockIds, "gold"].map(assetRow).join("")}${depositRow()}</ul>
        </section>
      </div>
      <aside class="right">
        <section class="sheet summary">
          <h2>Toplam paran</h2>
          <p class="total">${money(total)}</p>
          <dl>
            <div><dt>Koyduğun para</dt><dd>${money(state.invested)}</dd></div>
            <div><dt>Kazancın</dt><dd>${change(total / state.invested - 1)}</dd></div>
            <div><dt>Enflasyon</dt><dd>${percent(inflation, { sign: false })}</dd></div>
            <div><dt>Enflasyondan sonra</dt><dd>${change(real)}</dd></div>
          </dl>
          ${state.month === 0 ? "" : `
          <div class="chart" id="total-chart"></div>
          <p class="legend"><span><i class="key"></i>Toplam paran</span><span><i class="key reference"></i>Enflasyonu yakalamak için gereken</span></p>`}
        </section>
        <section class="sheet"><h2>Paran nerede?</h2>${allocation()}</section>
      </aside>
    </div>
    <div class="turn">
      <p><span>Nakit</span><b>${money(state.cash)}</b></p>
      <button class="primary" data-do="next">${lastTurn ? "Son ayı bitir" : "Sonraki ay"}</button>
    </div>`;
  if (state.month > 0) {
    lineChart(document.querySelector("#total-chart"), {
      labels: state.history.map((_, i) => `${i + 1}. ay`),
      format: money,
      description: `Toplam paran ${money(total)}, enflasyonu yakalamak için gereken ${money(game.inflatedInvestment(state))}`,
      series: [
        { name: "Toplam", style: "main", values: state.history.map((h) => h.total).with(-1, total) },
        { name: "Gereken", style: "reference", values: state.history.map((h) => h.needed) },
      ],
    });
  }
}

function endMonth() {
  lastMonth = game.nextMonth(state);
  if (state.finished) return showReport();
  showGame();
  window.scrollTo({ top: 0 });
  document.querySelector('[data-do="next"]').focus({ preventScroll: true });
  announcer.textContent = `Ay ${state.month + 1}. Toplam paran ${money(game.totalValue(state))}. Haber: ${state.market.news[state.month].text}`;
}

// ---------- Trade window ----------

function openTrade(id, side) {
  trade = { id, side, amount: 0 };
  trade.amount = Math.ceil(tradeLimit() / 4);
  drawTrade();
  dialog.showModal();
  if (id !== "deposit") drawPriceChart();
}

// Shares for things you trade, whole lira for the deposit account.
function tradeLimit() {
  const { id, side } = trade;
  if (id === "deposit") return Math.floor((side === "buy" ? state.cash : state.deposit) / 100);
  return side === "buy" ? game.maxBuy(state, id) : state.holdings[id].shares;
}

function tradeSummary() {
  const { id, side, amount } = trade;
  const valid = Number.isInteger(amount) && amount > 0 && amount <= tradeLimit();
  if (!valid) {
    const limit = tradeLimit();
    const unit = id === "deposit" ? "₺" : "adet";
    return { valid, html: `<p class="problem">${limit === 0 ? "Bunun için yeterli nakdin yok." : `1 ile ${count(limit)} ${unit} arasında bir sayı yaz.`}</p>` };
  }
  if (id === "deposit") {
    const cash = state.cash + (side === "buy" ? -amount : amount) * 100;
    return { valid, html: `<dl><div><dt>Komisyon</dt><dd>Yok</dd></div><div><dt>Kalan nakit</dt><dd>${money(cash)}</dd></div></dl>` };
  }
  const value = game.priceOf(state, id) * amount;
  const fee = game.commission(value);
  const cash = side === "buy" ? state.cash - value - fee : state.cash + value - fee;
  return { valid, html: `<dl>
    <div><dt>Tutar</dt><dd>${exactMoney(value)}</dd></div>
    <div><dt>Komisyon</dt><dd>${exactMoney(fee)}</dd></div>
    <div><dt>${side === "buy" ? "Kalan nakit" : "Yeni nakit"}</dt><dd>${money(cash)}</dd></div></dl>` };
}

function drawTrade() {
  const { id, side, amount } = trade;
  const isDeposit = id === "deposit";
  const verb = isDeposit ? (side === "buy" ? "Yatır" : "Çek") : side === "buy" ? "Al" : "Sat";
  const name = isDeposit ? "Mevduat" : ASSETS[id].name;
  const about = isDeposit ? "Para bankada durur ve her ay faiz kazanır. Azalmaz, ama faiz enflasyonun gerisinde kalabilir." : ASSETS[id].about;
  const summary = tradeSummary();
  dialog.innerHTML = `
    <form method="dialog">
      <header><h2 id="trade-title">${name}: ${verb.toLowerCase()}</h2>
        <button class="close" value="cancel" formnovalidate aria-label="Kapat">✕</button></header>
      <p>${about}</p>
      ${isDeposit ? "" : `<p class="now"><b>${exactMoney(game.priceOf(state, id))}</b> ${change(lastChange(id))}</p><div class="chart" id="price-chart"></div>`}
      <label for="amount">${isDeposit ? "Kaç lira?" : "Kaç adet?"}</label>
      <div class="stepper">
        <button type="button" data-do="step" data-by="-1" aria-label="Azalt">−</button>
        <input id="amount" type="number" inputmode="numeric" min="1" max="${tradeLimit()}" step="1" value="${amount || ""}">
        <button type="button" data-do="step" data-by="1" aria-label="Artır">+</button>
      </div>
      <div class="chips">${[["%25", 0.25], ["%50", 0.5], ["Hepsi", 1]].map(([label, part]) =>
        `<button type="button" data-do="part" data-part="${part}">${label}</button>`).join("")}</div>
      <div id="trade-summary">${summary.html}</div>
      <button class="primary big" id="confirm" value="confirm" ${summary.valid ? "" : "disabled"}>${verb}</button>
    </form>`;
}

function drawPriceChart() {
  const prices = state.market.prices[trade.id].slice(0, HISTORY_MONTHS + state.month + 1);
  const labels = prices.map((_, i) => {
    const ago = prices.length - 1 - i;
    return ago === 0 ? "Bugün" : `${ago} ay önce`;
  });
  lineChart(document.querySelector("#price-chart"), {
    labels,
    format: exactMoney,
    description: `${ASSETS[trade.id].name} fiyatı, son ${prices.length - 1} ay`,
    series: [{ name: "Fiyat", style: "main", values: prices }],
  });
}

function setAmount(amount, { keepInput = false } = {}) {
  trade.amount = amount;
  if (!keepInput) dialog.querySelector("#amount").value = amount || "";
  const summary = tradeSummary();
  dialog.querySelector("#trade-summary").innerHTML = summary.html;
  dialog.querySelector("#confirm").disabled = !summary.valid;
}

function confirmTrade() {
  const { id, side, amount } = trade;
  const done = id === "deposit"
    ? (side === "buy" ? game.deposit : game.withdraw)(state, amount * 100)
    : (side === "buy" ? game.buy : game.sell)(state, id, amount);
  if (!done) return;
  const position = window.scrollY;
  showGame();
  window.scrollTo({ top: position });
  const name = id === "deposit" ? "Mevduat" : ASSETS[id].name;
  announcer.textContent = `${name} işlemi yapıldı. Kalan nakit ${money(state.cash)}.`;
  // The screen was drawn again, so give the focus back to the same button.
  const same = (s) => document.querySelector(`[data-do="trade"][data-id="${id}"][data-side="${s}"]:not(:disabled)`);
  (same(side) ?? same("buy") ?? document.querySelector('[data-do="next"]')).focus({ preventScroll: true });
}

// ---------- School report ----------

const MARK_WORDS = { 5: "Pekiyi", 4: "İyi", 3: "Orta", 2: "Geçer", 1: "Zayıf" };
const SUBJECTS = {
  inflation: { name: "Enflasyonu yenme", detail: (v) => `Alım gücün ${percent(Math.abs(v), { sign: false })} ${v < 0 ? "azaldı" : "arttı"}` },
  spread: { name: "Riski dağıtma", detail: (v) => `Paranın ortalama ${percent(v, { sign: false })} kadarı tek yerdeydi` },
  patience: { name: "Sabır", detail: (v) => (v < 0.005 ? "Hiç satış yapmadın" : `Portföyünün ${v.toFixed(1).replace(".", ",")} katı kadar satış yaptın`) },
  idle: { name: "Parayı çalıştırma", detail: (v) => `Paranın ortalama ${percent(v, { sign: false })} kadarı nakitte bekledi` },
};
const NOTES = {
  won: "Enflasyonu yendin, kararların da sağlamdı. Her piyasa bu kadar iyi gitmez, ama bu alışkanlıklar uzun vadede işini kolaylaştırır.",
  inflation: "Bu sefer piyasa pek yardım etmedi. Riskli yatırımda bu da olur. İyi karar her zaman kazandırmaz, ama tekrarlandıkça şansını artırır.",
  spread: "Paranın çoğu tek bir yerdeydi. Orası kötü giderse bütün paran birden etkilenir. Birkaç farklı yere bölmek ya da fon almak bu riski azaltır.",
  patience: "Çok alıp sattın. Her işlemde komisyon ödedin ve çoğu haber zaten fiyata yansımıştı. Bazen en iyi hamle beklemektir.",
  idle: "Paranın büyük kısmı nakitte bekledi. Nakit azalmaz gibi görünür, ama enflasyon her ay alım gücünden biraz yer.",
  none: "Bütün derslerin pekiyi! Riski dağıttın, sabırlı davrandın ve paranı boşta bırakmadın.",
};

function comparisonBars(report) {
  const rows = [
    { name: "Sen", real: report.realReturn, total: report.total, you: true },
    ...report.comparisons.map((c) => ({
      name: { fund: "Her ay fon alsaydın", gold: "Her ay altın alsaydın", deposit: "Mevduatta tutsaydın" }[c.id],
      real: c.realReturn, total: c.total,
    })),
  ].sort((a, b) => b.real - a.real);
  const low = Math.min(0, ...rows.map((row) => row.real));
  const high = Math.max(0, ...rows.map((row) => row.real));
  const span = high - low || 1;
  const zero = (-low / span) * 100;
  return `<ul class="bars">${rows.map(({ name, real, total, you }) => {
    const width = (Math.abs(real) / span) * 100;
    const left = real < 0 ? zero - width : zero;
    return `<li class="${you ? "you" : ""}"><span class="name">${name}</span>
      <span class="track" aria-hidden="true"><i class="${real < 0 ? "minus" : "plus"}" style="left:${left}%;width:${width}%"></i><u style="left:${zero}%"></u></span>
      <span class="value">${change(real)}<small>${money(total)}</small></span></li>`;
  }).join("")}</ul>`;
}

function showReport() {
  const report = createReport(state);
  const record = saveBest(report.realReturn);
  const inflation = state.market.priceLevel[MONTHS] - 1;
  const lost = report.realReturn < 0;
  const note = report.weakest === "inflation" && !lost ? "won" : report.weakest ?? "none";
  app.className = "report";
  app.innerHTML = `
    <section class="sheet card">
      <header><h1 tabindex="-1">Karne</h1><p>Borsa Defteri, ${MONTHS} ay</p></header>
      <p class="result">Paran enflasyondan sonra <mark>${percent(Math.abs(report.realReturn), { sign: false })}</mark> alım gücü ${lost ? "kaybetti" : "kazandı"}.</p>
      <p>Toplam ${money(report.invested)} koydun, ${money(report.total)} oldu (${percent(report.nominalReturn)}). Bu sürede fiyatlar ${percent(inflation, { sign: false })} arttı.${record ? " <b>Yeni rekorun!</b>" : ""}</p>
      <table class="marks">
        <thead><tr><th scope="col">Ders</th><th scope="col">Not</th></tr></thead>
        <tbody>${report.marks.map(({ id, value, mark }) => `
          <tr><th scope="row">${SUBJECTS[id].name}<small>${SUBJECTS[id].detail(value)}</small></th>
          <td><b>${mark}</b> ${MARK_WORDS[mark]}</td></tr>`).join("")}</tbody>
      </table>
      <div class="teacher"><h2>Öğretmenin notu</h2><p class="pen">${NOTES[note]}</p></div>
    </section>
    <section class="sheet">
      <h2>Aynı piyasada başka ne olurdu?</h2>
      <p>Aynı parayı her ay tek bir şeye koysaydın, enflasyondan sonraki sonuç:</p>
      ${comparisonBars(report)}
      <p class="small">${count(report.trades)} işlem yaptın, ${money(report.commissionPaid)} komisyon ödedin. Tek oyunda şansın payı büyüktür: başka bir piyasada sıralama değişebilir.</p>
    </section>
    <div class="again">
      <button class="primary big" data-do="new">Yeni piyasada oyna</button>
      <button class="big" data-do="replay">Aynı piyasayı tekrar oyna</button>
    </div>
    <p class="small">Şirketler ve haberler hayalidir. Yatırım tavsiyesi değildir.</p>`;
  window.scrollTo({ top: 0 });
  document.querySelector("h1").focus({ preventScroll: true });
  announcer.textContent = `Oyun bitti. Enflasyondan sonra ${percent(report.realReturn)}.`;
}

// ---------- Best result ----------

const BEST_KEY = "market-notebook-best";

function readBest() {
  try {
    const saved = localStorage.getItem(BEST_KEY);
    return saved === null ? null : Number(saved);
  } catch {
    return null; // storage can be blocked, the game works without it
  }
}

function saveBest(result) {
  const best = readBest();
  if (best !== null && result <= best) return false;
  try {
    localStorage.setItem(BEST_KEY, String(result));
  } catch {
    return false;
  }
  return best !== null;
}

// ---------- Events ----------

function startGame(seed) {
  state = game.createGame(createMarket(seed));
  lastMonth = null;
  showGame();
  window.scrollTo({ top: 0 });
}

const randomSeed = () => 1 + Math.floor(Math.random() * 9999);

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-do]");
  if (!button) return;
  const { id, side, by, part } = button.dataset;
  const actions = {
    new: () => startGame(randomSeed()),
    replay: () => startGame(state.market.seed),
    next: endMonth,
    trade: () => openTrade(id, side),
    step: () => setAmount(Math.min(tradeLimit(), Math.max(1, (trade.amount || 0) + Number(by) * (trade.id === "deposit" ? 100 : 1)))),
    part: () => setAmount(Math.max(Math.min(1, tradeLimit()), Math.floor(tradeLimit() * Number(part)))),
  };
  actions[button.dataset.do]();
});

dialog.addEventListener("input", (event) => {
  if (event.target.id === "amount") setAmount(Number(event.target.value), { keepInput: true });
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close(); // a click outside the window
});
// The "close" event of a dialog comes a moment later. Trading here, at once,
// means a quick second trade can never replace the first one.
dialog.addEventListener("submit", (event) => {
  event.preventDefault();
  dialog.close();
  if (event.submitter?.value === "confirm") confirmTrade();
});
// Pressing Enter in the number field means "confirm", not "close".
dialog.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.target.id !== "amount") return;
  event.preventDefault();
  if (tradeSummary().valid) dialog.querySelector("#confirm").click();
});

showStart();
