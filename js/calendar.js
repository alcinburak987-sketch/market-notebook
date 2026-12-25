import { t } from "./lang.js";

// The trading days of one game: weekdays without the fixed public holidays.
export const DAYS = 252;

const HOLIDAYS = new Set(["1-1", "4-23", "5-1", "5-19", "7-15", "8-30", "10-29"]);
const DAY_MS = 86_400_000;
const FIRST = Date.UTC(2027, 0, 4); // a Monday; the year itself is never shown

const isTradingDay = (date) =>
  date.getUTCDay() % 6 !== 0 && !HOLIDAYS.has(`${date.getUTCMonth() + 1}-${date.getUTCDate()}`);

function collect(count, start, step) {
  const dates = [];
  for (let time = start; dates.length < count; time += step * DAY_MS) {
    const date = new Date(time);
    if (isTradingDay(date)) dates.push(date);
  }
  return dates;
}

const future = collect(DAYS, FIRST, 1);
const past = collect(DAYS, FIRST - DAY_MS, -1).reverse();

// day 0 is the first day of the game, day -1 the trading day before it
export const dateOf = (day) => (day < 0 ? past[past.length + day] : future[Math.min(day, DAYS - 1)]);
export const monthOf = (day) => dateOf(day).getUTCMonth();
export const daysBetween = (from, to) => Math.round((dateOf(to) - dateOf(from)) / DAY_MS);

const format = (options) => {
  const formatter = new Intl.DateTimeFormat(t("tr-TR", "en-GB"), { timeZone: "UTC", ...options });
  return (day) => formatter.format(dateOf(day));
};
export const longDate = format({ day: "numeric", month: "long", weekday: "long" });
export const shortDate = format({ day: "numeric", month: "short" });

// The first trading day of every month after the start.
export const MONTH_STARTS = Array.from({ length: DAYS - 1 }, (_, i) => i + 1).filter((day) => monthOf(day) !== monthOf(day - 1));

// 48 steps of ten minutes between 10:00 and 18:00
export const STEPS = 48;
export const clock = (step) => `${10 + Math.floor(step / 6)}:${String((step % 6) * 10).padStart(2, "0")}`;
