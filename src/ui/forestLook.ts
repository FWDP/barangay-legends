// How the forest looks: palms in patches along the coast and the river, broadleaf trees inland,
// with soft edges between them. Generated from the map's seed with smooth value noise (never
// random per tile), and from how far each tile is from water, so the same map always grows the
// same forest. Presentation only: derived from the map, so an existing save's uncleared forest
// takes this look without anything else changing.
import type { MapState } from "../engine/map";

export type ForestKind = "palm" | "broadleaf";

/** Tiles from water (sea, river or a bridge over it), by breadth-first search; cached per map. */
const distCache = new WeakMap<MapState, Uint16Array>();
const WATER = new Set(["s", "r", "b"]);

export function waterDistance(map: MapState): Uint16Array {
  let d = distCache.get(map);
  if (d) return d;
  const { width: W, height: H, tiles } = map;
  d = new Uint16Array(W * H).fill(0xffff);
  const queue: number[] = [];
  for (let i = 0; i < W * H; i++) {
    if (WATER.has(tiles[i])) {
      d[i] = 0;
      queue.push(i);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % W;
    const y = (i - x) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (d[j] !== 0xffff) continue;
      d[j] = d[i] + 1;
      queue.push(j);
    }
  }
  distCache.set(map, d);
  return d;
}

/** A hash of a lattice point and the seed, in [0, 1). */
function lattice(seed: number, x: number, y: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1) at (x, y), with features about `scale` tiles across. */
export function valueNoise(seed: number, x: number, y: number, scale: number): number {
  const fx = x / scale;
  const fy = y / scale;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = smooth(fx - x0);
  const ty = smooth(fy - y0);
  const a = lattice(seed, x0, y0);
  const b = lattice(seed, x0 + 1, y0);
  const c = lattice(seed, x0, y0 + 1);
  const d = lattice(seed, x0 + 1, y0 + 1);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

/** How far from water palms still grow in patches, and how big the patches are (tiles). */
const PALM_REACH = 6;
const PATCH_SCALE = 5;

/**
 * Palm or broadleaf for the forest tile at (x, y). Close to water palms are likely, inland
 * broadleaf; the noise makes patches and soft, irregular edges rather than a hard line.
 */
export function forestKind(map: MapState, x: number, y: number): ForestKind {
  const dist = waterDistance(map)[y * map.width + x] ?? 0xffff;
  // 1 at the water's edge, falling to 0 at PALM_REACH tiles inland.
  const near = Math.max(0, 1 - (dist - 1) / PALM_REACH);
  const patch = valueNoise(map.seed, x, y, PATCH_SCALE);
  // A little fine noise breaks up the edge so patches mingle where they meet.
  const fine = valueNoise(map.seed ^ 0x5bd1e995, x, y, 1.7);
  return near * 0.75 + patch * 0.45 + fine * 0.12 > 0.62 ? "palm" : "broadleaf";
}
