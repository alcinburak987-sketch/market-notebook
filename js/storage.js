// Browser storage that never throws. A private window or a strict setting may block it, and then
// even reading `localStorage` is an error. Values that could not be saved stay here for this visit.
const unsaved = new Map();

export function readStored(key, area = "localStorage") {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    return globalThis[area].getItem(key);
  } catch {
    return null;
  }
}

// Returns false when the value will be gone after a reload.
export function writeStored(key, value, area = "localStorage") {
  try {
    globalThis[area].setItem(key, value);
    unsaved.delete(key);
    return true;
  } catch {
    unsaved.set(key, value);
    return false;
  }
}

export function removeStored(key, area = "localStorage") {
  unsaved.delete(key);
  try {
    globalThis[area].removeItem(key);
  } catch { /* Nothing was stored. */ }
}
