const digits = (count) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: count, maximumFractionDigits: count });
const whole = digits(0);
const two = digits(2);
const upToTwo = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

// Money is kept in kuruş, so everything is divided by 100 here.
export const money = (amount) => `${whole.format(amount / 100)} ₺`;
export const exact = (amount) => `${two.format(amount / 100)} ₺`;
export const price = (amount) => two.format(amount / 100);
export const count = (number) => upToTwo.format(number);
export const signed = (amount) => `${amount < 0 ? "−" : "+"}${money(Math.abs(amount))}`;

export function big(number) {
  if (number >= 1e9) return `${upToTwo.format(number / 1e9)} milyar`;
  if (number >= 1e6) return `${upToTwo.format(number / 1e6)} milyon`;
  return whole.format(number);
}

// Turkish puts the percent sign first: +%4,20
export function percent(ratio, { sign = true, places = 2 } = {}) {
  const text = digits(places).format(Math.abs(ratio * 100));
  const zero = Number(Math.abs(ratio * 100).toFixed(places)) === 0;
  return `${zero || !sign && ratio > 0 ? "" : ratio < 0 ? "−" : "+"}%${text}`;
}

export const direction = (ratio) => (Math.abs(ratio) < 0.00005 ? "flat" : ratio > 0 ? "up" : "down");

// Reads what a person typed: "1.234,50", "1234,5" and "161.8" all work.
export function readNumber(text) {
  let clean = String(text).replace(/[\s₺]/g, "");
  if (clean.includes(",")) clean = clean.replaceAll(".", "").replace(",", ".");
  else if (!/^\d*\.\d{1,2}$/.test(clean)) clean = clean.replaceAll(".", "");
  return /^\d*\.?\d*$/.test(clean) && /\d/.test(clean) ? Number(clean) : NaN;
}

export const readMoney = (text) => Math.round(readNumber(text) * 100);
export const escape = (text) => String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
