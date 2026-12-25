import { ASSETS, PRODUCTS, RULES, typeOf } from "./data.js";
import { roundToTick, tickSize } from "./exchange.js";
import { count, exact, price, readMoney, readNumber } from "./format.js";
import * as game from "./game.js";
import { ERRORS } from "./messages.js";
import { icon, ORDER_NAMES, term, unitOf } from "./screens.js";
import { shortDate } from "./calendar.js";

// The order form next to an asset. It keeps its own small state until the order is sent.

const HINTS = {
  market: "Bekleyen en iyi fiyattan hemen gerçekleşir.",
  limit: "Yazdığın fiyattan ya da daha iyisinden gerçekleşir. Gelmezse gün sonunda iptal olur.",
  stop: "Fiyat bu seviyeye gelince emir kendiliğinden gönderilir. İptal edene kadar bekler.",
  stoplimit: "Seviyeye gelince yazdığın limit fiyatla emir gönderilir.",
  bracket: "Hangi seviyeye önce gelinirse o çalışır, diğeri iptal olur.",
};

export function createTicket(id, side = "buy") {
  return { id, side, type: "market", shares: "", amount: "", limit: null, stop: null, take: null, error: "", done: "" };
}

const isFund = (id) => typeOf(id) === "fund";
const isDirect = (id) => ["spot", "bond"].includes(typeOf(id));

export function setDefaults(state, ticket) {
  if (!game.isExchangeTraded(ticket.id)) return;
  const now = game.priceOf(state, ticket.id);
  const near = (ratio) => roundToTick(ticket.id, now * ratio);
  const buying = ticket.side === "buy";
  if (ticket.type === "limit") ticket.limit = near(buying ? 0.995 : 1.005);
  if (["stop", "stoplimit", "bracket"].includes(ticket.type)) ticket.stop = near(buying ? 1.03 : 0.95);
  if (ticket.type === "stoplimit") ticket.limit = near(buying ? 1.035 : 0.945);
  if (ticket.type === "bracket") ticket.take = near(1.1);
}

const stepper = (name, label, value, info = "") => `<div class="field"><label for="t-${name}">${label} ${info}</label>
  <div class="stepper"><button data-do="step" data-name="${name}" data-by="-1" aria-label="Azalt">−</button><input id="t-${name}" data-name="${name}" inputmode="decimal" autocomplete="off" value="${value}"><button data-do="step" data-name="${name}" data-by="1" aria-label="Artır">+</button></div></div>`;

export function drawTicket(state, ticket) {
  const { id, side, type } = ticket;
  const traded = game.isExchangeTraded(id);
  const buying = side === "buy";
  const types = ["market", "limit", "stop", "stoplimit", ...(buying ? [] : ["bracket"])];
  const shown = (value) => (value === null ? "" : price(value));
  let fields = "";
  if (traded) {
    fields = `<label for="t-type">Emir tipi ${term(type === "market" ? "piyasa" : type)}</label>
      <select id="t-type">${types.map((name) => `<option value="${name}" ${name === type ? "selected" : ""}>${buying && name === "stop" ? "Stop" : ORDER_NAMES[name]}</option>`).join("")}</select>
      <p class="note">${HINTS[type]}</p>
      ${type === "bracket" ? stepper("take", "Kâr al seviyesi (₺)", shown(ticket.take)) : ""}
      ${["stop", "stoplimit", "bracket"].includes(type) ? stepper("stop", `${buying ? "Alış" : "Zarar durdur"} seviyesi (₺)`, shown(ticket.stop)) : ""}
      ${["limit", "stoplimit"].includes(type) ? stepper("limit", "Limit fiyat (₺)", shown(ticket.limit)) : ""}`;
  }
  const quantity = isFund(id) && buying
    ? `<div class="field"><label for="t-amount">Tutar (₺)</label><input id="t-amount" data-name="amount" inputmode="decimal" autocomplete="off" placeholder="5.000" value="${ticket.amount}"></div>`
    : stepper("shares", `${isFund(id) ? "Pay sayısı" : unitOf(id) === "adet" ? "Adet" : `Miktar (${unitOf(id)})`}`, ticket.shares, traded ? term("lot") : "");
  return `<div class="ticket-head"><b>${ASSETS[id].name}</b><button class="round quiet close" data-do="closeTicket" aria-label="Kapat">${icon("close")}</button></div>
    <div class="sides" role="group" aria-label="Al ya da sat"><button class="buy" data-do="side" data-side="buy" aria-pressed="${buying}">Al</button><button class="sell" data-do="side" data-side="sell" aria-pressed="${!buying}">Sat</button></div>
    ${fields}${quantity}
    <div class="parts" role="group" aria-label="Paranın ya da adedin ne kadarı">${[10, 25, 50, 100].map((part) => `<button data-do="part" data-part="${part}">%${part}</button>`).join("")}</div>
    <dl class="facts" id="t-summary">${summary(state, ticket)}</dl>
    <button class="primary send ${side}" data-do="send">${buying ? "Al" : "Sat"}</button>
    <p class="${ticket.error ? "error" : "done"}" id="t-message" aria-live="polite">${ticket.error || ticket.done}</p>`;
}

const row = (label, value) => `<div class="fact"><dt>${label}</dt><dd>${value}</dd></div>`;

// The part of the form that changes with the clock.
export function summary(state, ticket) {
  const { id, side, type } = ticket;
  const buying = side === "buy";
  const shares = readNumber(ticket.shares) || 0;
  if (isFund(id)) {
    const day = game.fundPriceDay(state);
    const { instant, tax } = PRODUCTS[id];
    return [
      buying ? row("Çekilebilir nakit", exact(game.settledCash(state))) : row("Satılabilir pay", count(game.freeShares(state, id))),
      row("Son açıklanan fiyat", `${price(game.priceOf(state, id))} ₺`),
      row("Emrin fiyatı", instant ? (day === state.day ? "Bugünkü fiyat" : "Yarınki fiyat") : `${shortDate(Math.min(day, 251))} akşamı hesaplanır`),
      buying ? "" : row(`Kazançtan vergi ${term("stopaj")}`, tax ? "%17,5" : "%0"),
    ].join("");
  }
  if (isDirect(id)) {
    const at = buying ? game.buyPrice(state, id) : game.sellPrice(state, id);
    return [
      buying ? row("Çekilebilir nakit", exact(game.settledCash(state))) : row("Elinde", `${count(game.freeShares(state, id))} ${unitOf(id)}`),
      row(buying ? "Bankanın satış fiyatı" : "Bankanın alış fiyatı", `${price(at)} ₺`),
      row("Tutar", exact(at * shares)),
    ].join("");
  }
  const open = game.isOpen(state);
  let at = ticket.limit ?? ticket.stop;
  if (type === "market") {
    at = open && shares > 0 ? game.walkBook(state, id, side, shares).average : null;
    at ??= game.priceOf(state, id);
  } else if (type === "stop" || type === "bracket") at = ticket.stop;
  const value = Math.round((at || 0) * shares);
  return [
    buying ? row("Hisse alım gücü", exact(game.buyingPower(state))) : row("Satılabilir adet", count(game.freeShares(state, id))),
    row(type === "market" ? "Tahmini fiyat" : "Fiyat", `${price(at || 0)} ₺`),
    row(`Komisyon ${term("komisyon")}`, exact(game.commission(value))),
    row(buying ? "Toplam ödenecek" : "Eline geçecek", exact(buying ? value + game.commission(value) : value - game.commission(value))),
    open ? "" : row("Zaman", "Yarın sabah açılışta"),
  ].join("");
}

export function readField(ticket, name, text) {
  if (name === "shares" || name === "amount") ticket[name] = text;
  else ticket[name] = Number.isNaN(readMoney(text)) ? null : readMoney(text);
  ticket.error = ticket.done = "";
}

export function stepField(state, ticket, name, by) {
  if (name === "shares") {
    const size = typeOf(ticket.id) === "spot" ? (ticket.id === "gold" ? 0.5 : 10) : 1;
    ticket.shares = count(Math.max(0, Math.round(((readNumber(ticket.shares) || 0) + by * size) * 100) / 100));
  } else {
    const now = ticket[name] ?? game.priceOf(state, ticket.id);
    ticket[name] = roundToTick(ticket.id, now + by * tickSize(ticket.id, by < 0 ? now - 1 : now));
  }
  ticket.error = ticket.done = "";
}

export function takePart(state, ticket, part) {
  const { id, side } = ticket;
  const share = part / 100;
  if (isFund(id) && side === "buy") ticket.amount = count(Math.floor(game.settledCash(state) * share) / 100);
  else if (isFund(id)) ticket.shares = count(Math.floor(game.freeShares(state, id) * share));
  else if (isDirect(id)) {
    const size = game.lotSize(id);
    ticket.shares = count(Math.round(Math.floor((game.maxDirect(state, id, side) * share) / size + 1e-6) * size * 100) / 100);
  } else {
    const limit = ticket.type === "market" ? null : ticket.limit ?? ticket.stop;
    ticket.shares = count(Math.floor(game.maxShares(state, id, side, side === "buy" ? limit : null) * share));
  }
  ticket.error = ticket.done = "";
}

// Sends the order. Returns the events, or null when something was wrong.
export function sendTicket(state, ticket) {
  const { id, side, type } = ticket;
  const shares = readNumber(ticket.shares);
  let result;
  let done = "";
  if (isFund(id)) {
    result = game.orderFund(state, id, side, side === "buy" ? readMoney(ticket.amount) : shares);
    if (result.order && result.order.runs > state.day) done = `Emrin alındı, ${shortDate(result.order.runs)} sabahı gerçekleşir.`;
  } else if (isDirect(id)) result = game.tradeDirect(state, id, side, shares);
  else {
    result = game.placeOrder(state, { id, side, type, shares, limit: ticket.limit, stop: ticket.stop, take: ticket.take });
    if (result.order?.left > 0) done = result.order.waiting ? "Emrin kaydedildi, seviyeyi bekliyor." : result.order.day > state.day ? "Emrin yarınki açılışı bekliyor." : "Emrin borsada bekliyor.";
  }
  if (result.error) {
    Object.assign(ticket, { error: ERRORS[result.error], done: "" });
    return null;
  }
  const trade = result.trade ?? (done ? null : state.trades.at(-1));
  if (trade) done = `${count(trade.shares)} ${unitOf(id)} ${side === "buy" ? "aldın" : "sattın"}, fiyat ${price(trade.price)} ₺.${side === "sell" && game.isExchangeTraded(id) ? ` Para ${RULES.settlementDays} iş günü sonra hesabında.` : ""}`;
  Object.assign(ticket, { error: "", done, shares: "", amount: "" });
  return result.events ?? [];
}
