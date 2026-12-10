import type { Rng } from "./types";

/** A seeded generator (mulberry32), so that every test and every simulated game can be replayed. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Real games: the browser's cryptographic generator when there is one. */
export const randomRng: Rng = () => {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return buffer[0] / 4294967296;
  }
  return Math.random();
};

/** A generator that returns the given dice faces in order (1–6), for tests. */
export function loadedDice(...faces: number[]): Rng {
  let index = 0;
  return () => {
    const face = faces[index % faces.length];
    index += 1;
    return (face - 1) / 6 + 0.0001;
  };
}

export function die(rng: Rng): number {
  return Math.floor(rng() * 6) + 1;
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
