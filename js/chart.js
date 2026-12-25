import { clock, shortDate } from "./calendar.js";
import { percent, price } from "./format.js";
import { t } from "./lang.js";

const CANDLE_LETTERS = t("AYDK", "OHLC"); // open, high, low, close

// Charts drawn as SVG text. Every chart can be drawn again at any moment with new numbers.

const line = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export function sparkline(values, { width = 72, height = 28 } = {}) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const points = values.map((value, i) => [(i / (values.length - 1)) * (width - 2) + 1, height - 3 - ((value - low) / (high - low || 1)) * (height - 6)]);
  const up = values.at(-1) >= values[0];
  return `<svg class="spark ${up ? "up" : "down"}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><path d="${line(points)}"/></svg>`;
}

// Round numbers for the price axis.
function axisSteps(low, high, count = 4) {
  const rough = (high - low) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const size = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough);
  const steps = [];
  for (let value = Math.ceil(low / size) * size; value <= high; value += size) steps.push(value);
  return steps;
}

const when = (bar, intraday) => (intraday && bar.step !== undefined ? `${shortDate(bar.day)} ${clock(bar.step)}` : shortDate(bar.day));

// options: bars, candles, slots (room for the whole day), base (dashed line of the last close),
// lines ([{ price, label, tone }]), marks ([{ day, step, side }]), volumes, format
export function drawPrices(element, options) {
  const { bars, candles, slots, base, lines = [], marks = [], volumes = null, format = price } = options;
  const width = Math.max(280, element.clientWidth);
  const height = element.clientHeight || 280;
  const right = 62;
  const bottom = 22;
  const volumeRoom = volumes ? 34 : 0;
  const plot = { width: width - right, height: height - bottom - volumeRoom - 8 };
  const values = bars.flatMap((bar) => (candles ? [bar.low, bar.high] : [bar.close]));
  if (base) values.push(base);
  let low = Math.min(...values);
  let high = Math.max(...values);
  // Lines of own orders only stretch the chart when they are near the prices.
  for (const { price: at } of lines) if (at > low * 0.93 && at < high * 1.07) [low, high] = [Math.min(low, at), Math.max(high, at)];
  const room = (high - low || high * 0.01) * 0.08;
  low -= room;
  high += room;
  const count = Math.max(slots ?? bars.length, 2);
  const slot = plot.width / count;
  const x = (i) => (i + 0.5) * slot;
  const y = (value) => 8 + ((high - value) / (high - low)) * plot.height;
  const intraday = bars.some((bar) => bar.step !== undefined);
  const up = bars.at(-1).close >= (base ?? bars[0].open);
  const parts = [];

  for (const value of axisSteps(low, high)) {
    parts.push(`<line class="grid" x1="0" x2="${plot.width}" y1="${y(value)}" y2="${y(value)}"/><text class="axis" x="${plot.width + 6}" y="${y(value) + 4}">${format(value)}</text>`);
  }
  const labels = Math.min(5, Math.floor(plot.width / 90));
  for (let n = 0; n < labels; n++) {
    const i = Math.round(((n + 0.5) / labels) * (count - 1));
    const bar = bars[i];
    const text = slots && bars.length <= slots && bars[0].step !== undefined ? clock(Math.round((i / (count - 1)) * 48)) : bar && shortDate(bar.day);
    if (text) parts.push(`<text class="axis" text-anchor="middle" x="${x(i)}" y="${height - 6}">${text}</text>`);
  }
  if (volumes) {
    const most = Math.max(...volumes, 1);
    volumes.forEach((value, i) => {
      if (!bars[i]) return;
      const size = (value / most) * (volumeRoom - 6);
      parts.push(`<rect class="volume" x="${x(i) - slot * 0.35}" width="${slot * 0.7}" y="${height - bottom - size}" height="${size}"/>`);
    });
  }
  if (base) parts.push(`<line class="base" x1="0" x2="${plot.width}" y1="${y(base)}" y2="${y(base)}"/>`);
  if (candles) {
    const body = Math.max(1.5, Math.min(12, slot * 0.65));
    bars.forEach((bar, i) => {
      const [top, end] = [y(Math.max(bar.open, bar.close)), y(Math.min(bar.open, bar.close))];
      parts.push(`<g class="candle ${bar.close >= bar.open ? "up" : "down"}"><path d="M${x(i)} ${y(bar.high)}V${top}M${x(i)} ${end}V${y(bar.low)}"/><rect x="${x(i) - body / 2}" width="${body}" y="${top}" height="${Math.max(1.2, end - top)}"/></g>`);
    });
  } else {
    const points = bars.map((bar, i) => [x(i), y(bar.close)]);
    if (points.length === 1) points.push([points[0][0] + 1, points[0][1]]);
    parts.push(`<path class="area ${up ? "up" : "down"}" d="${line(points)}V${8 + plot.height}H${points[0][0]}Z"/><path class="line ${up ? "up" : "down"}" d="${line(points)}"/>`);
  }
  for (const { price: at, label, tone } of lines) {
    if (at < low || at > high) continue;
    parts.push(`<g class="level ${tone}"><line x1="0" x2="${plot.width}" y1="${y(at)}" y2="${y(at)}"/><text x="4" y="${y(at) - 4}">${label}</text></g>`);
  }
  for (const mark of marks) {
    const i = bars.findLastIndex((bar) => bar.day < mark.day || (bar.day === mark.day && (bar.step ?? 48) <= Math.max(mark.step, bars[0].step ?? 0)));
    const at = i < 0 ? (bars[0].day === mark.day ? 0 : -1) : bars[i].day === mark.day ? i : Math.min(i + 1, bars.length - 1);
    if (at < 0) continue;
    const buy = mark.side === "buy";
    const tip = buy ? y(candles ? bars[at].low : bars[at].close) + 6 : y(candles ? bars[at].high : bars[at].close) - 6;
    const tail = buy ? 9 : -9;
    parts.push(`<path class="mark ${mark.side}" d="M${x(at)} ${tip}l-5 ${tail}h10z"/>`);
  }
  const last = bars.at(-1);
  const lastY = y(last.close);
  parts.push(`<g class="last ${up ? "up" : "down"}"><circle class="pulse" cx="${x(bars.length - 1)}" cy="${lastY}" r="3.5"/><rect x="${plot.width + 1}" y="${lastY - 10}" width="${right - 2}" height="20" rx="4"/><text x="${plot.width + 6}" y="${lastY + 4}">${format(last.close)}</text></g>`);

  element.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${options.label ?? t("Fiyat grafiği", "Price chart")}">${parts.join("")}<g class="cross" hidden></g></svg><p class="readout" hidden></p>`;
  addCrosshair(element, {
    find: (px) => Math.max(0, Math.min(bars.length - 1, Math.floor(px / slot))),
    show: (i) => {
      const bar = bars[i];
      const change = bar.close / (base ?? bars[0].open) - 1;
      return {
        x: x(i), dots: [y(bar.close)], top: 8, bottom: height - bottom,
        text: candles
          ? `${when(bar, intraday)} · ${[bar.open, bar.high, bar.low, bar.close].map((value, n) => `${CANDLE_LETTERS[n]} ${format(value)}`).join(" · ")}`
          : `${when(bar, intraday)} · <b>${format(bar.close)}</b> · ${percent(change)}`,
      };
    },
  });
}

// series: [{ name, tone, values }], all of the same length. days: the day of every value
export function drawLines(element, { series, days, format, label }) {
  const width = Math.max(280, element.clientWidth);
  const height = element.clientHeight || 220;
  const right = 72;
  const plot = { width: width - right, height: height - 30 };
  const all = series.flatMap(({ values }) => values);
  let [low, high] = [Math.min(...all), Math.max(...all)];
  const room = (high - low || high * 0.02) * 0.08;
  [low, high] = [low - room, high + room];
  const count = days.length;
  const x = (i) => (count < 2 ? 4 : (i / (count - 1)) * (plot.width - 8) + 4);
  const y = (value) => 8 + ((high - value) / (high - low)) * plot.height;
  const parts = axisSteps(low, high).map((value) =>
    `<line class="grid" x1="0" x2="${plot.width}" y1="${y(value)}" y2="${y(value)}"/><text class="axis" x="${plot.width + 6}" y="${y(value) + 4}">${format(value)}</text>`);
  for (let n = 0; n < 4 && count > 8; n++) {
    const i = Math.round(((n + 0.5) / 4) * (count - 1));
    parts.push(`<text class="axis" text-anchor="middle" x="${x(i)}" y="${height - 5}">${shortDate(days[i])}</text>`);
  }
  for (const { tone, values } of series) parts.push(`<path class="series ${tone}" d="${line(values.map((value, i) => [x(i), y(value)]))}"/>`);
  element.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}">${parts.join("")}<g class="cross" hidden></g></svg><p class="readout" hidden></p>`;
  addCrosshair(element, {
    find: (px) => Math.max(0, Math.min(count - 1, Math.round(((px - 4) / (plot.width - 8)) * (count - 1)))),
    show: (i) => ({
      x: x(i), dots: series.map(({ values }) => y(values[i])), top: 8, bottom: height - 22,
      text: `${shortDate(days[i])} · ${series.map(({ name, values }) => `${name} <b>${format(values[i])}</b>`).join(" · ")}`,
    }),
  });
}

// The position under the finger or mouse survives when the chart is drawn again.
function addCrosshair(element, { find, show }) {
  const draw = () => {
    const cross = element.querySelector(".cross");
    const readout = element.querySelector(".readout");
    const visible = element.pointerX !== undefined;
    cross.toggleAttribute("hidden", !visible);
    readout.hidden = !visible;
    if (!visible) return;
    const { x, dots, top, bottom, text } = show(find(element.pointerX));
    cross.innerHTML = `<line x1="${x}" x2="${x}" y1="${top}" y2="${bottom}"/>${dots.map((y) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}`;
    readout.innerHTML = text;
  };
  element.onpointermove = element.onpointerdown = (event) => {
    element.pointerX = event.clientX - element.getBoundingClientRect().left;
    draw();
  };
  element.onpointerleave = () => {
    element.pointerX = undefined;
    draw();
  };
  draw();
}
