// A small seeded random generator (mulberry32): the same seed gives the same numbers.
export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    between: (low, high) => low + (high - low) * next(),
    pick: (list) => list[Math.floor(next() * list.length)],
    // Box-Muller: turns two even random numbers into one from a bell curve.
    normal: (mean, deviation) =>
      mean + deviation * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
  };
}

// Its own generator for every combination of keys, so one part of the market
// can be created later without changing the others.
export function randomFor(...keys) {
  let hash = 2166136261;
  for (const char of keys.join("|")) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return createRandom(hash);
}
