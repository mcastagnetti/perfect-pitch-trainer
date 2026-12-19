/** Returns a float in [0, 1). Injected everywhere randomness is needed so tests stay deterministic. */
export type Rng = () => number;

/** Milliseconds since the Unix epoch. Injected instead of calling `Date.now()` in core. */
export type Clock = () => number;

/** Seedable mulberry32 generator. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max], both inclusive. */
export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pickOne<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new RangeError('pickOne needs at least one item');
  return items[Math.floor(rng() * items.length)] as T;
}

/** Picks `items[i]` with probability `weights[i] / sum(weights)`. */
export function pickWeighted<T>(rng: Rng, items: readonly T[], weights: readonly number[]): T {
  if (items.length === 0 || items.length !== weights.length) {
    throw new RangeError('pickWeighted needs one weight per item');
  }
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (!(total > 0)) throw new RangeError('pickWeighted needs a positive total weight');
  let threshold = rng() * total;
  for (let i = 0; i < items.length; i++) {
    const weight = weights[i] as number;
    if (threshold < weight) return items[i] as T;
    threshold -= weight;
  }
  // Float rounding can leave a tiny remainder: fall back to the last item with a weight.
  const last = weights.findLastIndex((w) => w > 0);
  return items[last] as T;
}
