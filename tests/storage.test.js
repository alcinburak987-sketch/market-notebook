import assert from "node:assert/strict";
import { test } from "node:test";

// A browser that blocks storage throws as soon as the page touches it.
for (const name of ["localStorage", "sessionStorage"]) {
  Object.defineProperty(globalThis, name, { configurable: true, get() { throw new Error("SecurityError"); } });
}

// Only as much of a page as app.js needs to start.
const listeners = {};
const element = () => ({ innerHTML: "", dataset: {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} });
const root = element();
const dialog = { ...element(), showModal() {}, close() {} };
globalThis.document = {
  documentElement: element(),
  querySelector: (selector) => (selector === "#app" ? root : dialog),
  addEventListener: (type, listener) => { listeners[type] = listener; },
};
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false });

test("the game starts when the browser blocks storage", async () => {
  await import("../js/app.js");
  assert.match(root.innerHTML, /data-do="newGame"/);
  assert.equal(globalThis.document.documentElement.dataset.theme, "light");
});

test("storage helpers keep values for this visit when storage is blocked", async () => {
  const { readStored, removeStored, writeStored } = await import("../js/storage.js");
  assert.equal(readStored("key"), null);
  assert.equal(writeStored("key", "value"), false);
  assert.equal(readStored("key"), "value");
  removeStored("key");
  assert.equal(readStored("key"), null);
});
