// Seeded Random Number Generator for deterministic gameplay
export class SeededRandom {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0;
  }

  // Mulberry32 - fast, good quality
  next() {
    this.seed = (this.seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Random integer [min, max]
  int(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  // Random float [min, max)
  float(min, max) {
    return this.next() * (max - min) + min;
  }

  // Random element from array
  choice(arr) {
    return arr[this.int(0, arr.length - 1)];
  }

  // Weighted random choice
  weightedChoice(items, weightFn) {
    const total = items.reduce((sum, item) => sum + weightFn(item), 0);
    let r = this.float(0, total);
    for (const item of items) {
      r -= weightFn(item);
      if (r <= 0) return item;
    }
    return items[items.length - 1];
  }

  // Boolean with probability
  bool(probability) {
    return this.next() < probability;
  }

  // Shuffle array in place (Fisher-Yates)
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Get/set state for save/load
  getState() {
    return this.seed;
  }

  setState(seed) {
    this.seed = seed >>> 0;
  }

  // Create a new independent generator
  fork() {
    return new SeededRandom(this.next() * 4294967296);
  }
}

// Global instance
export const RNG = new SeededRandom();

// Deterministic hash for string seeds
export function hashSeed(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}