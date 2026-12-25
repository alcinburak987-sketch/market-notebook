import { ASSETS } from "./data.js";

// Small drawings for the fictional companies, on a 24 x 24 grid.
const DRAWINGS = {
  norolinka: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="13" r="2.4"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 8.5l2.4 2.8M16.4 7.4l-2.7 3.8M10.8 15l-2.6 2.6M14 14.4l2.6 2.2"/>',
  kuantumbit: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 7V3.5M14 7V3.5M10 20.5V17M14 20.5V17M7 10H3.5M7 14H3.5M20.5 10H17M20.5 14H17M12 10.5v3"/>',
  pikselvadi: '<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M8 10.8v3.4M6.3 12.5h3.4M15 11.6h.1M17.6 13.6h.1"/>',
  siberkalkan: '<path d="M12 3.5l7 2.6v5.4c0 4.4-2.9 7.6-7 9-4.1-1.4-7-4.6-7-9V6.1zM9 12l2.2 2.2L15.2 10"/>',
  bolsepet: '<path d="M4 9.5h16l-1.7 9.2H5.7zM8 9.5l3-5.5M16 9.5l-3-5.5M9.5 12.8v3M14.5 12.8v3"/>',
  kirkbasak: '<path d="M12 21V8M12 8c-2-1-2.4-3-2-5 2 .8 2.6 2.6 2 5zM12 13c-2.6-.2-4-1.8-4.2-4 2.5 0 4 1.5 4.2 4zM12 13c2.6-.2 4-1.8 4.2-4-2.5 0-4 1.5-4.2 4zM12 18c-2.6-.2-4-1.8-4.2-4 2.5 0 4 1.5 4.2 4zM12 18c2.6-.2 4-1.8 4.2-4-2.5 0-4 1.5-4.2 4z"/>',
  kozdekahve: '<path d="M5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 6c0-1 1-1.3 1-2.5M12 6c0-1 1-1.3 1-2.5"/>',
  tazerota: '<path d="M12 21s6.5-5.8 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.2 6.5 11 6.5 11zM9.5 10.5c0-2.5 2-3.5 5-3.5 0 3.5-1.5 5-3.5 5-1 0-1.5-.5-1.5-1.5z"/>',
  gunesgucu: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  demircelik: '<path d="M4 6h16M4 18h16M9 6c1.5 3 1.5 9 0 12M15 6c-1.5 3-1.5 9 0 12"/>',
  voltapil: '<rect x="3.5" y="7.5" width="15" height="9" rx="2"/><path d="M21 10.5v3M11.8 9l-2.6 3.2h3.6L10.2 15.3"/>',
  karadamla: '<path d="M12 3.5c3.5 4.2 5.8 7.2 5.8 10.2a5.8 5.8 0 0 1-11.6 0c0-3 2.3-6 5.8-10.2zM9.2 14a2.9 2.9 0 0 0 2.5 2.9"/>',
  biosifa: '<path d="M8 3.5c0 5 8 6 8 11.5 0 2-.8 3.7-2 5.5M16 3.5c0 5-8 6-8 11.5 0 2 .8 3.7 2 5.5M9 6.5h6M9 17.5h6M10.5 12h3"/>',
  egeilac: '<path d="M5.2 12.5l7.3-7.3a4.4 4.4 0 0 1 6.3 6.3l-7.3 7.3a4.4 4.4 0 0 1-6.3-6.3zM8.9 8.9l6.2 6.2"/>',
  medtech: '<path d="M3 12.5h4l2-5 3.5 10 2.5-7 1.2 2H21"/>',
  maviliman: '<path d="M12 7.5V20M12 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 10.5h8M4.5 13.5c.5 4 3.5 6.5 7.5 6.5s7-2.5 7.5-6.5"/>',
  hizkargo: '<path d="M12 3.5l7.5 4v9l-7.5 4-7.5-4v-9zM4.8 7.7L12 11.5l7.2-3.8M12 11.5v8.8M8.3 5.5l7.4 3.9"/>',
  buluthava: '<path d="M3 13.5l18-8-5.5 14-3.5-5.5zM12 14l9-8.5"/>',
  etf: '<path d="M4 19V11M9.3 19V6M14.7 19v-9M20 19V4"/>',
  ppf: '<path d="M4 8h16v10H4zM4 11h16M8 15h3"/>',
  hsf: '<path d="M12 4a8 8 0 1 0 8 8h-8zM15 3.7A8 8 0 0 1 20.3 9H15z"/>',
  alf: '<path d="M7.5 10h9l2 7h-13zM10 5h4l1 5H9z"/>',
  brf: '<path d="M6 3.5h9l3.5 3.5v13.5H6zM9 11h6M9 14.5h6M9 7.5h3"/>',
  gold: '<path d="M4 18l1.8-6h5l1.8 6zM12.5 18l1.8-6h4L20 18zM8 11.5l1.7-5.5h4.6l1.7 5.5"/>',
  usd: '<path d="M12 3.5v17M16 7.5c-1-1.4-2.4-2-4-2-2.3 0-4 1.2-4 3.1 0 4.6 8.3 2 8.3 6.7 0 2-1.9 3.2-4.3 3.2-1.9 0-3.5-.8-4.4-2.3"/>',
  eur: '<path d="M18 6.5a7.2 7.2 0 1 0 0 11M4 10.5h9M4 13.5h8"/>',
  bond: '<path d="M4 9.5L12 4l8 5.5zM5 20h14M7 10v7.5M12 10v7.5M17 10v7.5"/>',
  deposit: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9V7.5M12 16.5V15M15 12h1.5M7.5 12H9"/>',
};

export function logo(id, size = 40) {
  const color = ASSETS[id]?.color ?? "#0b7285";
  return `<span class="logo" style="--logo:${color};--size:${size}px" aria-hidden="true"><svg viewBox="0 0 24 24">${DRAWINGS[id]}</svg></span>`;
}
