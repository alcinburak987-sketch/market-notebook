import { clock, DAYS, longDate } from "./calendar.js";
import { drawLines, drawPrices } from "./chart.js";
import { ASSETS, typeOf } from "./data.js";
import { count, money, readMoney, readNumber } from "./format.js";
import * as game from "./game.js";
import { GLOSSARY } from "./glossary.js";
import { GOALS } from "./goals.js";
import { bars, dayVolume, splitFactor } from "./history.js";
import { lang, LANG_KEY, t } from "./lang.js";
import { describe, ERRORS } from "./messages.js";
import { createReport } from "./report.js";
import * as screens from "./screens.js";
import { readStored, removeStored, writeStored } from "./storage.js";
import * as tickets from "./ticket.js";

// Connects the rules with the screen: the clock, the clicks, saving and drawing.

const SAVE_KEY = "borsa-defteri-2";
const BEST_KEY = "borsa-defteri-2-best";
const THEME_KEY = "borsa-defteri-theme";
const RESUME_KEY = "borsa-defteri-resume";
const root = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const $ = (selector) => root.querySelector(selector);

let state = null;
let ui = null;
let ticket = null;
let result = null;
let running = false;
let pausedBy = null;   // "form" or "dialog": the clock waits and goes on by itself afterwards
let timer = null;

const newUi = () => ({
  page: "home", tab: "stocks", sort: "name", sector: "", search: "", id: null, range: "1A", candles: false,
  newsFilter: "all", watch: [], log: [], goals: [], seen: {}, speed: 3, from: "market",
});

// ---------- saving ----------

function read(key) {
  try {
    return JSON.parse(readStored(key));
  } catch {
    return null;
  }
}
function save() {
  writeStored(SAVE_KEY, JSON.stringify({ state, ui }));
}

// ---------- clock ----------

function setRunning(value, reason = null) {
  running = value && !state.finished;
  pausedBy = running ? null : reason;
  clearTimeout(timer);
  if (running) timer = setTimeout(beat, 1000 / ui.speed);
  drawClock();
}

function beat() {
  // After the close the clock waits a moment, then the next morning begins.
  const events = game.isOpen(state) ? game.tick(state) : game.openDay(state);
  const newDay = state.step === 0 || state.step === 48;
  handle(events);
  if (state.finished) return finish();
  if (newDay) drawPage();
  else drawLive();
  if (running) timer = setTimeout(beat, state.step === 48 ? 1400 : 1000 / ui.speed);
}

const concerns = (event) => {
  if (event.type !== "news") return !["dayEnd", "settled"].includes(event.type);
  const { about, type } = event.item;
  return ["rate", "inflation", "ipo"].includes(type) || state.holdings[about] || ui.watch.includes(about);
};

// Runs through whole days at once. stop: also stop at the first event that concerns the player.
function skip(days, stop) {
  setRunning(false);
  const all = [];
  const last = Math.min(state.day + days, DAYS - 1);
  const target = state.day === DAYS - 1 ? DAYS : last;
  while (!state.finished && state.day < target) {
    const events = game.isOpen(state) ? game.tick(state) : game.openDay(state);
    all.push(...events);
    if (stop && events.some(concerns)) break;
  }
  handle(all, true);
  if (state.finished) return finish();
  drawPage();
}

function handle(events, quick = false) {
  const messages = events.map((event) => ({ event, message: describe(event) })).filter(({ message }) => message);
  // The event itself is saved, not its text, so the list follows a change of language.
  for (const { event, message } of messages) {
    if (event.type === "news") continue;
    ui.log.unshift({ day: state.day, step: state.step, event, tone: message.tone });
  }
  ui.log.length = Math.min(ui.log.length, 60);
  const shown = messages.filter(({ event }) => concerns(event));
  (quick ? shown.slice(-4) : shown).forEach(({ message }) => toast(message));
  checkGoals();
  if (events.some((event) => event.type === "dayEnd") || (events.length && !running)) save();
}

function checkGoals() {
  for (const order of state.orders) {
    if (order.type === "limit") ui.seen.limit = true;
    if (["stop", "bracket"].includes(order.type) && order.side === "sell") ui.seen.stop = true;
  }
  for (const goal of GOALS) {
    if (ui.goals.includes(goal.id) || !goal.done(state, ui.seen)) continue;
    ui.goals.push(goal.id);
    toast({ text: `${t("Adım tamam", "Step done")}: ${goal.title}`, tone: "goal" });
  }
}

function toast({ text, tone, id }) {
  const box = $("#toasts");
  if (!box) return;
  const item = document.createElement("div");
  item.className = `toast ${tone}`;
  item.textContent = text;
  if (id && ASSETS[id] && (typeOf(id) !== "stock" || state.market.isListed(id, state.day))) {
    item.dataset.do = "open";
    item.dataset.id = id;
    item.tabIndex = 0;
    item.setAttribute("role", "button");
  }
  box.append(item);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => item.remove(), 6000);
}

// ---------- drawing ----------

function drawClock() {
  if (!$("#clock")) return;
  $("#date").textContent = longDate(state.day);
  $("#clock").textContent = clock(state.step);
  const open = game.isOpen(state);
  $("#session").textContent = state.finished ? t("Yıl bitti", "Year over") : open ? t("Seans açık", "Session open") : t("Seans kapalı", "Session closed");
  $("#session").className = open ? "open" : "closed";
  $("#year").value = state.day + state.step / 48;
  $("#play").innerHTML = screens.icon(running ? "pause" : "play");
  $("#play").setAttribute("aria-label", running ? t("Durdur", "Pause") : t("Zamanı başlat", "Start the clock"));
  $("#play").classList.toggle("wanted", !running && !state.finished);
  root.querySelectorAll("[data-speed]").forEach((button) => button.setAttribute("aria-pressed", Number(button.dataset.speed) === ui.speed));
  root.querySelectorAll(".controls button:not([data-do=menu])").forEach((button) => { button.disabled = state.finished; });
}

function drawValues() {
  for (const element of root.querySelectorAll("[data-live]")) {
    const { text, tone, flash } = screens.liveValue(state, element.dataset.live, element.dataset.id);
    if (element.textContent === text) continue;
    if (flash !== undefined && element.flash !== undefined) {
      element.classList.remove("rise", "fall");
      void element.offsetWidth; // starts the animation again
      element.classList.add(flash > element.flash ? "rise" : "fall");
    }
    element.flash = flash;
    element.textContent = text;
    if (tone) {
      element.classList.remove("up", "down", "flat");
      element.classList.add(tone);
    }
  }
}

function drawAssetParts() {
  const { id, range } = ui;
  const type = typeOf(id);
  const candles = ui.candles && (type === "stock" || type === "spot");
  const list = bars(state, id, range, candles);
  const traded = game.isExchangeTraded(id);
  const orders = state.orders.filter((order) => order.id === id);
  const held = state.holdings[id];
  const lines = [
    ...(held ? [{ price: held.cost / held.shares, label: t("Maliyetin", "Your cost"), tone: "cost" }] : []),
    ...orders.flatMap((order) => [
      ...(order.limit && !order.waiting ? [{ price: order.limit, label: order.side === "buy" ? t("Limit alış", "Limit buy") : t("Limit satış", "Limit sell"), tone: order.side }] : []),
      ...(order.waiting ? [{ price: order.stop, label: order.side === "sell" ? t("Zarar durdur", "Stop loss") : t("Stop alış", "Stop buy"), tone: "sell" }] : []),
      ...(order.waiting && order.take ? [{ price: order.take, label: t("Kâr al", "Take profit"), tone: "buy" }] : []),
    ]),
  ];
  drawPrices($("#prices"), {
    bars: list, candles, lines,
    slots: range === "1G" ? (candles ? 16 : 49) : undefined,
    base: range === "1G" ? game.previousClose(state, id) : null,
    marks: state.trades.filter((trade) => trade.id === id && trade.day >= list[0].day),
    volumes: traded && !["1G", "1H"].includes(range) ? list.map((bar) => (bar.day < state.day ? dayVolume(state.market, id, bar.day) * splitFactor(state, id, bar.day) : 0)) : null,
    label: `${ASSETS[id].name}: ${t("fiyat grafiği", "price chart")}`,
  });
  if (traded) {
    $("#book").innerHTML = screens.book(state, id);
    $("#halt").innerHTML = state.market.path(id, state.day).halted.has(state.step) && game.isOpen(state) ? `<span class="halt">${t("Devre kesici: işlem durdu", "Circuit breaker: trading paused")}</span>${screens.term("kesici")}` : "";
  }
  $("#stats").innerHTML = screens.stats(state, id);
  if ($("#t-summary")) $("#t-summary").innerHTML = tickets.summary(state, ticket);
}

function drawCharts() {
  if (ui.page === "home") drawLines($("#history"), { ...screens.historySeries(state), format: money, label: t("Paranın gidişi ve enflasyon", "Your money and inflation over time") });
  if (ui.page === "asset") drawAssetParts();
}

// Called on every step of the clock: only numbers and charts change.
function drawLive() {
  drawClock();
  if (state.step === 24) $("#tape").innerHTML = screens.tape(state);
  drawCharts();
  drawValues();
}

function drawPage({ top = false } = {}) {
  if (!$("#page")) root.innerHTML = screens.shell();
  const focus = document.activeElement?.id;
  $("#tape").innerHTML = screens.tape(state);
  root.querySelectorAll(".tabs button").forEach((button) => {
    const active = button.dataset.page === (ui.page === "asset" ? ui.from : ui.page);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (ui.page === "report") {
    $("#page").innerHTML = screens.report(state, result);
    drawReportChart();
  } else $("#page").innerHTML = screens[ui.page](state, ui);
  if (ui.page === "asset") {
    if (ticket?.id !== ui.id) ticket = tickets.createTicket(ui.id);
    drawTicket();
  }
  drawClock();
  drawCharts();
  drawValues();
  if (top) scrollTo(0, 0);
  const field = focus && document.getElementById(focus);
  if (field) {
    field.focus({ preventScroll: true });
    if (field.type === "search") field.setSelectionRange(field.value.length, field.value.length);
  }
}

function drawTicket() {
  const box = $("#ticket");
  const open = box.classList.contains("open");
  box.innerHTML = tickets.drawTicket(state, ticket);
  box.classList.toggle("open", open);
}

function drawReportChart() {
  const etf = result.comparison.find((entry) => entry.id === "etf");
  const days = state.history.map((_, i) => Math.max(0, i - 1));
  drawLines($("#report-chart"), {
    days, format: money, label: t("Senin paran, borsa yatırım fonu ve enflasyon", "Your money, the ETF and inflation"),
    series: [
      { name: t("Gereken", "Needed"), tone: "needed", values: days.map((day) => game.inflatedInvestment(state, day)) },
      { name: t("Fon", "ETF"), tone: "etf", values: etf.history },
      { name: t("Sen", "You"), tone: "you", values: state.history },
    ],
  });
}

function finish() {
  setRunning(false);
  result ??= createReport(state);
  const best = read(BEST_KEY);
  if (best === null || result.realReturn > best) writeStored(BEST_KEY, JSON.stringify(result.realReturn));
  ui.page = "report";
  save();
  drawPage({ top: true });
  $("#toasts").innerHTML = "";
}

function showWelcome() {
  const saved = read(SAVE_KEY);
  root.innerHTML = screens.welcome(saved?.state?.version === 2 ? saved.state : null, read(BEST_KEY));
}

function showDialog(html) {
  dialog.innerHTML = html;
  if (running) setRunning(false, "dialog");
  dialog.showModal();
}
dialog.addEventListener("close", () => {
  if (pausedBy === "dialog") setRunning(true);
});

function finishForm() {
  save();
  drawPage();
  if (pausedBy === "form") setRunning(true);
}

// ---------- what the buttons do ----------

const go = (page, more = {}) => {
  Object.assign(ui, { page, ...more });
  if (page !== "asset" && pausedBy === "form") setRunning(true);
  drawPage({ top: true });
};

const ACTIONS = {
  newGame() {
    const old = state ?? read(SAVE_KEY)?.state;
    if (old?.version === 2 && !old.finished && old.day > 0 && dialog.dataset.sure !== "yes") return askNew();
    const seed = Math.floor(Math.random() * 1e9);
    [state, ui, ticket, result] = [game.createGame(seed), newUi(), null, null];
    dialog.dataset.sure = "";
    root.innerHTML = "";
    drawPage({ top: true });
    save();
    showDialog(`<h2>${t("Yeni hesabın açıldı", "Your new account is open")}</h2>${t(`<p>Hesabında 50.000 ₺ var, her ay başında 5.000 ₺ daha gelecek.</p><p>Saat şu an duruyor. Önce <b>Piyasa</b>'ya bak, istersen ilk hisseni al. Hazır olunca üstteki <b>oynat</b> düğmesine bas ya da <b>Sonraki gün</b> ile ilerle.</p><p>Bilmediğin kelimenin yanındaki <span class="term-sample">?</span> işaretine dokun.</p>`, `<p>You have ₺50,000, and another ₺5,000 arrives at the start of every month.</p><p>The clock is stopped. Look at the <b>Market</b> first and buy your first share if you like. When you are ready, press <b>play</b> at the top or go on with <b>Next day</b>.</p><p>Tap the <span class="term-sample">?</span> next to a word you do not know.</p>`)}<button class="primary" data-do="closeDialog">${t("Tamam", "OK")}</button>`);
  },
  continue() {
    const saved = read(SAVE_KEY);
    state = game.loadGame(saved.state);
    ui = { ...newUi(), ...saved.ui };
    if (state.finished) return finish();
    drawPage({ top: true });
  },
  sure() {
    dialog.close();
    dialog.dataset.sure = "yes";
    ACTIONS.newGame();
  },
  closeDialog: () => dialog.close(),
  menu: () => showDialog(`<h2>${t("Menü", "Menu")}</h2><div class="menu"><button data-do="theme">${t("Açık / koyu görünüm", "Light / dark mode")}</button><button data-do="language" data-lang="${t("en", "tr")}" lang="${t("en", "tr")}">${t("English", "Türkçe")}</button><button data-do="toStart">${t("Başlangıç ekranı", "Start screen")}</button><button data-do="askNew">${t("Yeni oyun", "New game")}</button><button class="primary" data-do="closeDialog">${t("Oyuna dön", "Back to the game")}</button></div>`),
  askNew: () => askNew(),
  toStart() {
    setRunning(false);
    save();
    dialog.close();
    state = null;
    showWelcome();
  },
  // Every text is chosen while the page loads, so the page loads again and the game goes on.
  language({ lang: chosen }) {
    if (chosen === lang) return;
    if (state) save();
    // The new language is read after a reload, so without storage the reload would only lose the game.
    if (!writeStored(LANG_KEY, chosen)) {
      removeStored(LANG_KEY);
      if (dialog.open) dialog.close();
      return showDialog(`<h2>${t("Dil değiştirilemedi", "The language could not be changed")}</h2><p>${t("Tarayıcın kayda izin vermiyor. Oyun bu dilde devam ediyor.", "Your browser does not allow saving. The game goes on in this language.")}</p><button class="primary" data-do="closeDialog">${t("Tamam", "OK")}</button>`);
    }
    if (state) writeStored(RESUME_KEY, "yes", "sessionStorage");
    location.reload();
  },
  theme() {
    const dark = document.documentElement.dataset.theme === "dark";
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    writeStored(THEME_KEY, dark ? "light" : "dark");
  },
  term({ key }) {
    const [title, text] = GLOSSARY[key];
    showDialog(`<h2>${title}</h2><p>${text}</p><button class="primary" data-do="closeDialog">${t("Anladım", "Got it")}</button>`);
  },
  play: () => setRunning(!running),
  speed({ speed }) {
    ui.speed = Number(speed);
    setRunning(true);
  },
  nextDay: () => skip(1, false),
  nextEvent: () => skip(20, true),
  go: ({ page }) => go(page),
  open({ id }) {
    ticket = null;
    go("asset", { id, from: ui.page === "asset" ? ui.from : ui.page, range: ["fund", "bond"].includes(typeOf(id)) && ["1G", "1H"].includes(ui.range) ? "3A" : ui.range });
  },
  back: () => go(ui.from),
  look: () => go("home"),
  tab: ({ tab }) => go("market", { tab }),
  sort({ sort }) { ui.sort = sort; drawPage(); },
  newsFilter({ filter }) { ui.newsFilter = filter; drawPage(); },
  range({ range }) { ui.range = range; drawPage(); },
  candles() { ui.candles = !ui.candles; drawPage(); },
  watch({ id }) {
    ui.watch = ui.watch.includes(id) ? ui.watch.filter((other) => other !== id) : [...ui.watch, id];
    save();
    drawPage();
  },

  ticket({ side }) {
    waitForForm();
    ticket.side = side;
    ticket.type = "market";
    drawTicket();
    $("#ticket").classList.add("open");
  },
  closeTicket() {
    $("#ticket").classList.remove("open");
    if (pausedBy === "form") setRunning(true);
  },
  side({ side }) {
    Object.assign(ticket, { side, type: "market", error: "", done: "", shares: "", amount: "" });
    drawTicket();
  },
  step({ name, by }) {
    waitForForm();
    tickets.stepField(state, ticket, name, Number(by));
    drawTicket();
  },
  part({ part }) {
    waitForForm();
    tickets.takePart(state, ticket, Number(part));
    drawTicket();
  },
  send() {
    const events = tickets.sendTicket(state, ticket);
    if (!events) return drawTicket();
    handle(events);
    if (!events.length) toast({ text: ticket.done, tone: "good" });
    finishForm();
  },
  cancelOrder({ number }) { game.cancelOrder(state, Number(number)); save(); drawPage(); },
  cancelFund({ number }) { game.cancelFundOrder(state, Number(number)); save(); drawPage(); },

  depositAll() { $("#deposit-amount").value = count(game.settledCash(state) / 100); },
  deposit() {
    const { error } = game.openDeposit(state, readMoney($("#deposit-amount").value), $("#deposit-renew").checked);
    if (error) return void ($("#deposit-error").textContent = ERRORS[error]);
    toast({ text: t("Mevduatın açıldı", "Your deposit is open"), tone: "good" });
    checkGoals();
    finishForm();
  },
  breakDeposit({ number }) {
    const { amount } = state.deposits.find((deposit) => deposit.number === Number(number));
    showDialog(`<h2>${t("Mevduatı boz", "Break the deposit")}</h2><p>${t(`${money(amount)} hemen hesabına geçer, ama birikmiş faizi kaybedersin.`, `${money(amount)} returns to your account right away, but you lose the interest so far.`)}</p><div class="menu"><button data-do="breakNow" data-number="${number}">${t("Boz", "Break")}</button><button class="primary" data-do="closeDialog">${t("Vazgeç", "Keep it")}</button></div>`);
  },
  breakNow({ number }) {
    dialog.close();
    game.breakDeposit(state, Number(number));
    save();
    drawPage();
  },
  ipoRequest({ id }) {
    const { error } = game.requestIpo(state, id, readNumber($("#ipo-lots").value));
    if (error) return void ($("#ipo-error").textContent = ERRORS[error]);
    finishForm();
  },
  ipoCancel({ id }) { game.cancelIpo(state, id); save(); drawPage(); },
};

function askNew() {
  if (dialog.open) dialog.close();
  showDialog(`<h2>${t("Yeni oyun", "New game")}</h2><p>${t("Şu anki oyunun silinir ve geri gelmez.", "Your current game will be deleted and cannot be restored.")}</p><div class="menu"><button data-do="sure">${t("Yeni oyun aç", "Start a new game")}</button><button class="primary" data-do="closeDialog">${t("Vazgeç", "Keep it")}</button></div>`);
}

// The clock stops while a form is being filled in and goes on after it is sent.
function waitForForm() {
  if (running) setRunning(false, "form");
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-do]");
  if (button) ACTIONS[button.dataset.do](button.dataset);
  else if (event.target === dialog) dialog.close();
});
document.addEventListener("keydown", (event) => {
  if (event.target.matches?.(".toast") && ["Enter", " "].includes(event.key)) event.target.click();
  if (event.key === " " && state && !dialog.open && !event.target.closest("button, input, select, [role=button]")) {
    event.preventDefault();
    ACTIONS.play();
  }
});
document.addEventListener("input", (event) => {
  const { id, value, dataset } = event.target;
  if (id === "search") {
    ui.search = value;
    $("#stock-list").innerHTML = screens.stockList(state, ui);
    drawValues();
  }
  if (["deposit-amount", "ipo-lots"].includes(id)) waitForForm();
  if (dataset.name) {
    waitForForm();
    tickets.readField(ticket, dataset.name, value);
    $("#t-summary").innerHTML = tickets.summary(state, ticket);
    $("#t-message").textContent = "";
  }
});
document.addEventListener("change", (event) => {
  if (event.target.id === "sector") {
    ui.sector = event.target.value;
    $("#stock-list").innerHTML = screens.stockList(state, ui);
    drawValues();
  }
  if (event.target.id === "t-type") {
    waitForForm();
    Object.assign(ticket, { type: event.target.value, limit: null, stop: null, take: null, error: "", done: "" });
    tickets.setDefaults(state, ticket);
    drawTicket();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state) {
    if (running) setRunning(false);
    save();
  }
});
let resizing;
addEventListener("resize", () => {
  clearTimeout(resizing);
  resizing = setTimeout(() => state && (ui.page === "report" ? drawReportChart() : drawCharts()), 150);
});

document.documentElement.dataset.theme = readStored(THEME_KEY) ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
document.documentElement.lang = lang;
document.title = screens.TITLE;
if (readStored(RESUME_KEY, "sessionStorage")) {
  removeStored(RESUME_KEY, "sessionStorage");
  ACTIONS.continue();
} else showWelcome();

