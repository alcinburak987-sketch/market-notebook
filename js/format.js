const lira = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const kurus = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const oneDigit = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const money = (amount) => `${lira.format(amount / 100)} ₺`;
export const exactMoney = (amount) => `${kurus.format(amount / 100)} ₺`;
export const count = (number) => lira.format(number);

// Turkish puts the percent sign first: +%4,2
export function percent(ratio, { sign = true } = {}) {
  const text = oneDigit.format(Math.abs(ratio * 100));
  if (text === "0,0") return "%0,0";
  const mark = ratio < 0 ? "−" : sign ? "+" : "";
  return `${mark}%${text}`;
}

export const direction = (ratio) => (Math.abs(ratio) < 0.0005 ? "flat" : ratio > 0 ? "up" : "down");
