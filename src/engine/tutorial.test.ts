// The first-game tutorial: time stands still while it runs (no hunger, events, raids, sickness,
// fires or trade offers, online or away); commands still work; its trade step brings one easy
// offer; it ends when finished or skipped.
import { describe, expect, it } from "vitest";
import { apply, newGame, tick, STATE_VERSION, type GameState } from "./game";
import { offlineProgress } from "./offline";
import { parseSave } from "./save";
import { content, withEvents } from "./testUtils";
import { offerShortfall } from "./tradeOffers";
import { autoPlaceTile } from "./map";

/** Every disaster as likely as can be, and offers and raids too. */
const stormy = (() => {
  const c = withEvents({ sickness: { chancePerSecond: 1 }, fire: { chancePerSecond: 1 }, typhoon: { chancePerSecond: 1 } });
  const d = c.rules.diplomacy;
  return { ...c, rules: { ...c.rules, diplomacy: { ...d, offers: { ...d.offers, chancePerSecond: 1, startsAfterSeconds: 0 }, aiRaid: { ...d.aiRaid, chancePerSecond: 1 } } } };
})();
const fresh = (): GameState => newGame(content, 4242, true, {}, { tutorial: true });

describe("the tutorial", () => {
  it("a player's new game starts with it; other games (and AI barangays) don't", () => {
    expect(fresh().tutorial).toBe(true);
    expect(newGame(content, 4242).tutorial).toBe(false);
  });

  it("pauses time: no hunger, events, raids, sickness, fires or trade offers", () => {
    const s = fresh();
    const later = tick({ ...s, resources: { ...s.resources, food: 0, rice: 0 } }, stormy, 900);
    expect(later.time).toBe(s.time);
    expect(later.hunger).toBe(0);
    expect(later.typhoon).toBeNull();
    expect(later.sick).toEqual([]);
    expect(later.region!.offer).toBeNull();
    expect(later.region!.incomingRaid).toBeFalsy();
    expect(later.villagers).toBe(s.villagers);
    // Away too: no time is credited.
    expect(offlineProgress(s, stormy, 3600).report.seconds).toBe(0);
  });

  it("the player can still act: forage and build", () => {
    let s = fresh();
    s = apply(s, content, { type: "gather", resource: "food" });
    expect(s.stats.foraged).toBe(1);
    const kubo = content.buildings.find((b) => b.id === "bahay-kubo")!;
    const at = autoPlaceTile(s, content, kubo)!;
    s = apply(s, content, { type: "build", building: "bahay-kubo", x: at.x, y: at.y });
    expect(s.buildings.filter((b) => b.type === "bahay-kubo")).toHaveLength(2);
  });

  it("time runs again once it ends (finished or skipped)", () => {
    const ended = apply(fresh(), content, { type: "endTutorial" });
    expect(ended.tutorial).toBe(false);
    expect(tick(ended, content, 10).time).toBeCloseTo(ended.time + 10);
  });

  it("its trade step brings one easy offer at once, which the player can accept", () => {
    let s = fresh();
    for (let i = 0; i < 3; i++) s = apply(s, content, { type: "gather", resource: "food" });
    s = apply(s, content, { type: "tutorialOffer" });
    const offer = s.region!.offer!;
    expect(offer).toBeTruthy();
    expect(offer.lesson).toBe("first");
    expect(offerShortfall(s, offer)).toBeNull();
    // Only one, and only during the tutorial.
    expect(apply(s, content, { type: "tutorialOffer" })).toBe(s);
    expect(apply(newGame(content, 4242), content, { type: "tutorialOffer" }).region!.offer).toBeNull();
    const took = apply(s, content, { type: "acceptOffer" });
    expect(took.stats.offersAccepted).toBe(1);
    expect(took.region!.offer).toBeNull();
  });

  it("is kept in the save; older saves aren't in it", () => {
    const s = fresh();
    expect(parseSave(JSON.stringify(s), content)!.tutorial).toBe(true);
    const old = { ...newGame(content, 1), version: 40 } as Record<string, unknown>;
    delete old.tutorial;
    const back = parseSave(JSON.stringify(old), content)!;
    expect(back.version).toBe(STATE_VERSION);
    expect(back.tutorial).toBe(false);
  });

  it("starts with enough wood for a Bahay Kubo and a Gabihan", () => {
    const cost = (id: string) => content.buildings.find((b) => b.id === id)!.cost.wood ?? 0;
    expect(content.rules.start.resources.wood).toBeGreaterThanOrEqual(cost("bahay-kubo") + cost("gabihan"));
  });
});
