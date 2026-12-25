// Small SVG charts without a library.

const path = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

function scale(values, width, height, padding) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = high - low || 1;
  return (value) => height - padding - ((value - low) / span) * (height - 2 * padding);
}

export function sparkline(values) {
  const width = 120;
  const height = 36;
  const y = scale(values, width, height, 6);
  const x = (i) => 6 + (i / (values.length - 1)) * (width - 12);
  const points = values.map((value, i) => [x(i), y(value)]);
  const [lastX, lastY] = points.at(-1);
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <path d="${path(points)}" class="line"/><circle cx="${lastX}" cy="${lastY.toFixed(1)}" r="4" class="dot"/></svg>`;
}

// series: [{ name, values, style: "main" | "reference" }], labels: one text per point.
export function lineChart(element, { series, labels, format, description }) {
  const width = Math.max(260, element.clientWidth);
  const height = 170;
  const pad = { top: 14, right: 12, bottom: 24, left: 12 };
  const all = series.flatMap((line) => line.values);
  const low = Math.min(...all);
  const high = Math.max(...all);
  const span = high - low || 1;
  const x = (i) => pad.left + (labels.length === 1 ? 0 : (i / (labels.length - 1)) * (width - pad.left - pad.right));
  const y = (value) => height - pad.bottom - ((value - low) / span) * (height - pad.top - pad.bottom);

  const lines = series.map((line) => {
    const points = line.values.map((value, i) => [x(i), y(value)]);
    const [endX, endY] = points.at(-1);
    const dot = line.style === "main" ? `<circle cx="${endX}" cy="${endY}" r="4.5" class="dot"/>` : "";
    return `<path d="${path(points)}" class="line ${line.style}"/>${dot}`;
  });

  element.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${description}">
      <line x1="${pad.left}" x2="${width - pad.right}" y1="${height - pad.bottom}" y2="${height - pad.bottom}" class="axis"/>
      ${lines.reverse().join("")}
      <line class="cross" y1="${pad.top}" y2="${height - pad.bottom}" hidden/>
      <text x="${pad.left}" y="${height - 6}">${labels[0]}</text>
      <text x="${width - pad.right}" y="${height - 6}" text-anchor="end">${labels.length > 1 ? labels.at(-1) : ""}</text>
    </svg>
    <div class="tip" hidden></div>`;

  const cross = element.querySelector(".cross");
  const tip = element.querySelector(".tip");
  const show = (event) => {
    const box = element.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * width;
    const step = (width - pad.left - pad.right) / Math.max(1, labels.length - 1);
    const i = Math.min(labels.length - 1, Math.max(0, Math.round((position - pad.left) / step)));
    cross.setAttribute("x1", x(i));
    cross.setAttribute("x2", x(i));
    cross.removeAttribute("hidden");
    tip.hidden = false;
    tip.innerHTML = `<b>${labels[i]}</b>${series.map((line) => `<span>${line.name}: ${format(line.values[i])}</span>`).join("")}`;
    const left = (x(i) / width) * box.width;
    tip.style.left = `${Math.min(box.width - tip.offsetWidth, Math.max(0, left - tip.offsetWidth / 2))}px`;
  };
  const hide = () => {
    cross.setAttribute("hidden", "");
    tip.hidden = true;
  };
  element.onpointermove = show;
  element.onpointerdown = show;
  element.onpointerleave = hide;
}
