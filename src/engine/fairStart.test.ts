// A fair start: no hunger on day 1. The starting Pagkain covers ten minutes with no buildings,
// nobody leaves or dies of hunger in a new barangay's first 20 minutes, and a slow beginner (one
// action every 20 seconds) is never hungry then.
import { describe, expect, it } from "vitest";
import { newGame, rates, tick } from "./game";
import { hungerSpared } from "./events";
import { simulate } from "./simulate";
import { content } from "./testUtils";

const spared = content.events.hunger!.newGameSeconds;

describe("a fair start", () => {
  it("the starting Pagkain lasts at least ten minutes with no buildings", () => {
    const s = newGame(content, 3);
    const net = rates(s, content).net.food;
    expect(net).toBeLessThan(0);
    expect(s.resources.food / -net).toBeGreaterThanOrEqual(600);
    expect(tick(s, content, 600).hunger).toBe(0);
  });

  it("no villager leaves or dies of hunger in the first 20 minutes", () => {
    expect(spared).toBeGreaterThanOrEqual(1200);
    const s = newGame(content, 3);
    const starving = { ...s, resources: { ...s.resources, food: 0, rice: 0 }, foodStore: { ground: 0, fresh: 0, live: 0, preserved: 0 } };
    const later = tick(starving, content, spared - 10);
    expect(later.hunger).toBeGreaterThan(0);
    expect(later.villagers).toBe(s.villagers);
    expect(later.stats.deaths).toBe(0);
    expect(hungerSpared(later, content)).toBe(true);
    // After that, hunger drives families away as before.
    const after = tick(later, content, 120);
    expect(hungerSpared(after, content)).toBe(false);
    expect(after.villagers).toBeLessThan(s.villagers);
  });

  it("an old barangay isn't spared", () => {
    const s = { ...newGame(content, 3), time: 5000, foundedAt: 0 };
    expect(hungerSpared(s, content)).toBe(false);
  });

  it("a slow beginner (one action every 20 s) is never hungry in the first 20 minutes", () => {
    for (const seed of [12345, 1]) {
      const run = simulate(content, spared / content.rules.dayNight.daySeconds, seed, undefined, { thinkSeconds: 20 });
      expect(run.leftHungry).toBe(0);
      expect(run.firstHungerAt ?? Infinity).toBeGreaterThanOrEqual(spared);
    }
  }, 120_000);
});
