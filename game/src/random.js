// A small seeded random source (mulberry32) so the same seed always lays out
// the same night sky: the same stars, the same starting ring, every time.

/** A deterministic random generator from a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** The next pseudo-random number in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [min, max). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min));
    },
    /** A number in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
  };
}
