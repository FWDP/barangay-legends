import { describe, expect, it } from "vitest";
import { generateMap, tileAt } from "../engine/map";
import { content } from "../engine/testUtils";
import { forestKind, valueNoise, waterDistance } from "./forestLook";

/** Every forest tile's kind on a generated map. */
function kinds(seed: number) {
  const map = generateMap(content, seed);
  const out: { x: number; y: number; palm: boolean; dist: number }[] = [];
  const dist = waterDistance(map);
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) if (tileAt(map, x, y) === "forest") out.push({ x, y, palm: forestKind(map, x, y) === "palm", dist: dist[y * map.width + x] });
  return { map, out };
}

describe("forests that look natural", () => {
  it("are the same for the same map seed (deterministic), and differ between seeds", () => {
    const a = kinds(42).out.map((k) => k.palm);
    expect(kinds(42).out.map((k) => k.palm)).toEqual(a);
    // A fresh map object (as loading a save makes) grows the same forest.
    expect(kinds(42).out.map((k) => k.palm).join()).toBe(a.join());
    expect(kinds(43).out.map((k) => k.palm).join()).not.toBe(a.join());
  });

  it("group into patches: neighbours are mostly the same kind (not random per tile)", () => {
    for (const seed of [1, 7, 42]) {
      const { map, out } = kinds(seed);
      const palmAt = new Map(out.map((k) => [`${k.x},${k.y}`, k.palm]));
      let same = 0;
      let pairs = 0;
      for (const k of out) {
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const n = palmAt.get(`${k.x + dx},${k.y + dy}`);
          if (n === undefined) continue;
          pairs++;
          if (n === k.palm) same++;
        }
      }
      // Random per tile at the same mix would give p² + (1-p)² of matching pairs.
      const p = out.filter((k) => k.palm).length / out.length;
      expect(p).toBeGreaterThan(0.05);
      expect(p).toBeLessThan(0.95);
      expect(same / pairs).toBeGreaterThan(p * p + (1 - p) * (1 - p) + 0.12);
      expect(map.seed).toBe(seed);
    }
  });

  it("palms by the coast and the river, broadleaf inland", () => {
    const { out } = kinds(7);
    const share = (list: typeof out) => list.filter((k) => k.palm).length / Math.max(1, list.length);
    const nearWater = out.filter((k) => k.dist <= 2);
    const inland = out.filter((k) => k.dist >= 9);
    expect(nearWater.length).toBeGreaterThan(0);
    expect(inland.length).toBeGreaterThan(0);
    expect(share(nearWater)).toBeGreaterThan(0.6);
    expect(share(inland)).toBeLessThan(0.25);
  });

  it("uses smooth noise: nearby points differ only a little", () => {
    for (let x = 0; x < 30; x += 0.5) {
      expect(Math.abs(valueNoise(9, x, 3, 5) - valueNoise(9, x + 0.25, 3, 5))).toBeLessThan(0.2);
      expect(valueNoise(9, x, 3, 5)).toBeGreaterThanOrEqual(0);
      expect(valueNoise(9, x, 3, 5)).toBeLessThan(1);
    }
  });
});
