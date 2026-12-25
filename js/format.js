import { lang, t } from "./lang.js";

const locale = t("tr-TR", "en-US");
const digits = (count) => new Intl.NumberFormat(locale, { minimumFractionDigits: count, maximumFractionDigits: count });
const whole = digits(0);
const two = digits(2);
const upToTwo = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

// Turkish: 1.234,50 ₺ and English: ₺1,234.50
export const lira = (text) => t(`${text} ₺`, `₺${text}`);

// Money is kept in kuruş, so everything is divided by 100 here.
export const money = (amount) => lira(whole.format(amount / 100));
export const exact = (amount) => lira(two.format(amount / 100));
export const price = (amount) => two.format(amount / 100);
export const count = (number) => upToTwo.format(number);
export const signed = (amount) => `${amount < 0 ? "−" : "+"}${money(Math.abs(amount))}`;

export function big(number) {
  if (number >= 1e9) return `${upToTwo.format(number / 1e9)} ${t("milyar", "billion")}`;
  if (number >= 1e6) return `${upToTwo.format(number / 1e6)} ${t("milyon", "million")}`;
  return whole.format(number);
}

// Turkish puts the percent sign first: +%4,20 and English last: +4.20%
export function percent(ratio, { sign = true, places = 2 } = {}) {
  const text = digits(places).format(Math.abs(ratio * 100));
  const zero = Number(Math.abs(ratio * 100).toFixed(places)) === 0;
  return `${zero || !sign && ratio > 0 ? "" : ratio < 0 ? "−" : "+"}${t(`%${text}`, `${text}%`)}`;
}

export const direction = (ratio) => (Math.abs(ratio) < 0.00005 ? "flat" : ratio > 0 ? "up" : "down");

// Reads what a person typed. Turkish: "1.234,50", "1234,5" and "161.8" all work.
// English swaps the two signs: "1,234.50", "1234.5" and "161,8".
export function readNumber(text) {
  const [thousands, decimal] = lang === "en" ? [",", "."] : [".", ","];
  let clean = String(text).replace(/[\s₺]/g, "");
  if (clean.includes(decimal)) clean = clean.replaceAll(thousands, "").replace(decimal, ".");
  else if (/^\d*[.,]\d{1,2}$/.test(clean)) clean = clean.replace(",", ".");
  else clean = clean.replaceAll(thousands, "");
  return /^\d*\.?\d*$/.test(clean) && /\d/.test(clean) ? Number(clean) : NaN;
}

export const readMoney = (text) => Math.round(readNumber(text) * 100);
export const escape = (text) => String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
