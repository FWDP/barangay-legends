import { describe, expect, it } from "vitest";
import { apply, newGame, type GameState } from "../engine/game";
import { at, content, mapFrom, withState } from "../engine/testUtils";
import {
  advise,
  dismiss,
  IDLE_SECONDS,
  MAX_REPEATS,
  newModel,
  NEW_MEMORY,
  parseMemory,
  skipTutorial,
  TIP_GAP_SECONDS,
  TIP_SECONDS,
  TUTORIAL_SECONDS,
  type AdvisorModel,
} from "./advisor";
import { loadUiContent } from "./uiContent";

const { advisor } = loadUiContent(content);
const input = (state: GameState, extra: { tipsOn?: boolean; blocked?: boolean } = {}) => ({
  state,
  content,
  advisor,
  lang: "en" as const,
  tipsOn: extra.tipsOn ?? true,
  blocked: extra.blocked ?? false,
});
const trigger = (m: AdvisorModel) => (m.message?.kind === "tip" ? m.message.trigger : null);
/** A model past the tutorial, so tips can show. */
const tipsModel = (state: GameState): AdvisorModel => newModel({ ...NEW_MEMORY, tutorial: "done" }, state, content);
/** Plenty of rice and every worker building staffed: nothing to warn about. */
const calmState = (patch: Partial<GameState> = {}) =>
  // An established barangay (a new one's first minutes have their own gentler food warning).
  withState({ resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, villagers: 2, time: 10, foundedAt: -5000, ...patch });

describe("adviser tutorial", () => {
  it("walks through the steps as the player completes them", () => {
    let s = newGame(content, 7, true, {}, { tutorial: true });
    let m = advise(newModel(NEW_MEMORY, s, content), input(s));
    expect(m.message).toMatchObject({ kind: "tutorial", stepId: "forage", step: 1, total: advisor.tutorial.length });

    for (let i = 0; i < 3; i++) s = apply(s, content, { type: "gather", resource: "food" });
    m = advise(m, input(s));
    expect(m.message).toMatchObject({ stepId: "build-house" });

    // The starting house doesn't count: the player builds one.
    const house = { ...s, buildings: [...s.buildings, at("bahay-kubo", s.map.plaza.x + 1, s.map.plaza.y)] };
    m = advise(m, input(house));
    expect(m.message).toMatchObject({ stepId: "build-field" });

    const field = { ...house, buildings: [...house.buildings, at("gabihan", s.map.plaza.x - 1, s.map.plaza.y)] };
    m = advise(m, input(field));
    expect(m.message).toMatchObject({ stepId: "build-camp" });

    const camp = { ...field, buildings: [...field.buildings, at("woodcutter-camp", s.map.plaza.x - 2, s.map.plaza.y)] };
    m = advise(m, input(camp));
    expect(m.message).toMatchObject({ stepId: "clear-forest" });

    const clearing = { ...camp, tilesCleared: 1 };
    m = advise(m, input(clearing));
    expect(m.message).toMatchObject({ stepId: "trade" });

    m = advise(m, input({ ...clearing, stats: { ...clearing.stats, offersAccepted: 1 } }));
    expect(m.message).toBeNull();
    expect(m.memory.tutorial).toBe("done");
  });

  it("can be skipped, and the dismiss tap doesn't close a step", () => {
    const s = newGame(content, 7);
    let m = advise(newModel(NEW_MEMORY, s, content), input(s));
    expect(dismiss(m).message).not.toBeNull();
    m = skipTutorial(m, s.time);
    expect(m.memory.tutorial).toBe("skipped");
    expect(advise(m, input(s)).message?.kind).not.toBe("tutorial");
  });

  it("is skipped for barangays older than five minutes", () => {
    const s = { ...newGame(content, 7), time: TUTORIAL_SECONDS + 1 };
    expect(advise(newModel(NEW_MEMORY, s, content), input(s)).memory.tutorial).toBe("done");
  });

  it("stays quiet when tips are off or a battle report is open", () => {
    const s = newGame(content, 7);
    const m = newModel(NEW_MEMORY, s, content);
    expect(advise(m, input(s, { tipsOn: false })).message).toBeNull();
    expect(advise(m, input(s, { blocked: true })).message).toBeNull();
  });
});

describe("adviser tips", () => {
  it("warns when the food will run out within a minute", () => {
    const s = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    const m = advise(tipsModel(s), input(s));
    expect(m.message).toMatchObject({ kind: "tip", trigger: "rice-low" });
    expect(m.message!.text).toContain("10 seconds");
  });

  it("says nothing when all is well", () => {
    const s = calmState();
    expect(advise(tipsModel(s), input(s)).message).toBeNull();
  });

  it("speaks at most once every 90 seconds, and not twice about the same thing", () => {
    let s = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    let m = advise(tipsModel(s), input(s));
    expect(trigger(m)).toBe("rice-low");
    m = dismiss(m);
    // A fire breaks out right after: still within the gap.
    s = { ...s, time: s.time + 5, buildings: [{ ...s.buildings[0], burningSince: s.time }] };
    m = advise(m, input(s));
    expect(m.message).toBeNull();
    s = { ...s, time: s.time + TIP_GAP_SECONDS };
    m = advise(m, input(s));
    expect(trigger(m)).toBe("event-fire");
    // Rice is still low but was already mentioned: it waits until it clears and comes back.
    m = dismiss(m);
    s = { ...s, time: s.time + TIP_GAP_SECONDS, buildings: [at("bahay-kubo", 5, 3)] };
    expect(trigger(advise(m, input(s)))).not.toBe("rice-low");
  });

  it("never repeats a line more than 3 times", () => {
    let s = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    let m = tipsModel(s);
    const lines = advisor.lines.filter((l) => l.trigger === "rice-low").length;
    let spoken = 0;
    for (let i = 0; i < lines * MAX_REPEATS + 3; i++) {
      m = advise(m, input(s));
      if (trigger(m) === "rice-low") spoken++;
      m = dismiss(m);
      // Clear the condition, then bring it back after the gap.
      m = advise(m, input({ ...s, resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 } }));
      s = { ...s, time: s.time + TIP_GAP_SECONDS };
    }
    expect(spoken).toBe(lines * MAX_REPEATS);
    expect(Object.values(m.memory.shown).every((n) => n <= MAX_REPEATS)).toBe(true);
  });

  it("closes a tip after a while, and on a tap", () => {
    const s = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    const m = advise(tipsModel(s), input(s));
    expect(advise(m, input({ ...s, time: s.time + 1 })).message).toBe(m.message);
    expect(advise(m, input({ ...s, time: s.time + TIP_SECONDS })).message).toBeNull();
    expect(dismiss(m).message).toBeNull();
  });

  it("puts the most urgent trigger first", () => {
    const base = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    const raid = { ...base, region: { ...newGame(content, 3).region!, incomingRaid: { from: "batong-buhay", strikeAt: base.time + 30 } } };
    const m = advise(tipsModel(raid), input(raid));
    expect(trigger(m)).toBe("raid-warning");
    expect(m.message?.text).toMatch(/30 seconds/);
  });

  it("notices nothing built for two minutes", () => {
    const s = calmState();
    let m = advise(tipsModel(s), input(s));
    m = advise(m, input({ ...s, time: s.time + IDLE_SECONDS - 1 }));
    expect(m.message).toBeNull();
    m = advise(m, input({ ...s, time: s.time + IDLE_SECONDS }));
    expect(trigger(m)).toBe("idle");
  });

  it("announces a building unlocked during play", () => {
    const s = calmState();
    const kuta = content.buildings.find((b) => b.id === "kuta")!;
    let m = advise(tipsModel(s), input(s));
    const grown = { ...s, villagers: kuta.unlock.villagers!, buildings: [...s.buildings, at("bahay-kubo", 6, 3), at("bahay-kubo", 7, 3), at("bahay-kubo", 6, 5)] };
    m = advise(m, input(grown));
    expect(trigger(m)).toBe("unlocked");
    // Several buildings unlock at 10 villagers: the first in the menu (the Sagingan) is announced first.
    expect(m.message?.text).toContain("Sagingan");
  });

  it("mentions an empty field only after it has been empty a while", () => {
    const s = calmState({ villagers: 0, buildings: [at("bahay-kubo", 5, 3), at("palayan", 6, 3)] });
    let m = advise(tipsModel(s), input(s));
    expect(m.message).toBeNull();
    m = advise(m, input({ ...s, time: s.time + 15 }));
    expect(m.message).toMatchObject({ trigger: "unstaffed" });
    expect(m.message!.text).toContain("Palayan");
  });

  it("speaks Filipino when asked", () => {
    const s = newGame(content, 7);
    const m = advise(newModel(NEW_MEMORY, s, content), { ...input(s), lang: "fil" });
    expect(m.message?.text).toBe(advisor.tutorial[0].text.fil);
  });

  it("never changes the game state", () => {
    const s = calmState({ resources: { rice: 5, wood: 0, gold: 0, food: 5, salt: 0, wine: 0 }, villagers: 5 });
    const before = JSON.stringify(s);
    advise(tipsModel(s), input(s));
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe("adviser memory", () => {
  it("reads stored memory and ignores junk", () => {
    expect(parseMemory(null)).toEqual(NEW_MEMORY);
    expect(parseMemory("{oops")).toEqual(NEW_MEMORY);
    expect(parseMemory(JSON.stringify({ tutorial: "done", events: ["gather", "nope"], shown: { a: 2, b: "x" } }))).toEqual({
      tutorial: "done",
      events: ["gather"],
      shown: { a: 2 },
    });
  });
});

describe("adviser and paths", () => {
  const riverMap = mapFrom([
    "....~....",
    "....~....",
    ".P..~....",
    "....~....",
  ]);
  const stranded = (legacyReach: boolean) =>
    withState({ map: riverMap, time: 10, villagers: 6, resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, buildings: [at("bahay-kubo", 0, 0), at("woodcutter-camp", 7, 2)], legacyReach });

  it("says when a workplace has no path", () => {
    const s = stranded(false);
    const m = advise(tipsModel(s), input(s));
    expect(trigger(m)).toBe("no-path");
    expect(m.message!.text).toContain("Woodcutter Camp");
  });

  it("explains the new rule once to old saves", () => {
    const s = stranded(true);
    let m = advise(tipsModel(s), input(s));
    expect(trigger(m)).toBe("old-paths");
    // Never again, however often the condition comes back.
    let later = s;
    for (let i = 0; i < 5; i++) {
      m = dismiss(m);
      m = advise(m, input({ ...later, legacyReach: false, buildings: [at("bahay-kubo", 0, 0)] }));
      later = { ...later, time: later.time + TIP_GAP_SECONDS };
      m = advise(m, input(later));
      expect(trigger(m)).not.toBe("old-paths");
    }
  });

  it("suggests Daan once there are a few workplaces and no path", () => {
    const s = withState({ time: 10, villagers: 2, resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, buildings: [at("bahay-kubo", 5, 3), at("palayan", 6, 3), at("palayan", 7, 3), at("woodcutter-camp", 8, 3)] });
    const m = advise(tipsModel(s), input({ ...s, villagers: 6 }));
    expect(trigger(m)).toBe("roads");
    expect(m.message!.text).toContain(`${content.rules.roads.connectedBonusPercent}%`);
  });
});

describe("adviser and borrowing", () => {
  const busyMap = mapFrom([
    "TTTTTTT",
    "T.....T",
    "T..P..T",
    "T.....T",
    "TTTTTTT",
  ]);
  const lending = () =>
    apply(
      withState({ map: busyMap, time: 10, villagers: 4, resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, buildings: [at("palayan", 1, 1), at("woodcutter-camp", 5, 1)] }),
      content,
      { type: "clearArea", tiles: [{ x: 0, y: 2 }] },
    );

  it("explains borrowing the first time, and only once", () => {
    const s = lending();
    let m = advise(tipsModel(s), input(s));
    expect(trigger(m)).toBe("borrowing");
    expect(m.message!.text).toContain("Woodcutter Camp");
    for (let i = 1; i <= 3; i++) {
      m = advise(dismiss(m), input({ ...s, clearing: [] }));
      m = advise(m, input({ ...s, time: s.time + i * TIP_GAP_SECONDS }));
      expect(trigger(m)).not.toBe("borrowing");
    }
  });

  it("doesn't call a lending workplace unstaffed", () => {
    const s = lending();
    const m = advise({ ...tipsModel(s), memory: { ...NEW_MEMORY, tutorial: "done", shown: { "borrowing-1": 1 } } }, input({ ...s, time: s.time + 60 }));
    expect(trigger(m)).not.toBe("unstaffed");
  });
});

describe("adviser and raids at the shore", () => {
  it("the first raid warning explains the rally at the Kuta and the Bantayan, once", () => {
    const base = withState({ resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, villagers: 2, time: 10 });
    const g = newGame(content, 3);
    const raid = { ...base, map: g.map, region: { ...g.region!, incomingRaid: { from: "batong-buhay", strikeAt: 40, landing: { x: g.map.plaza.x, y: 0 } } } };
    const m = advise(tipsModel(raid), input(raid));
    expect(m.message?.kind === "tip" && m.message.lineId).toBe("raid-shore-1");
    expect(m.message!.text).toMatch(/rally at the Kuta/);
    expect(m.message!.text).toMatch(/Bantayan/);
    // Next raids use the other lines.
    const again = advise({ ...newModel({ ...NEW_MEMORY, tutorial: "done", shown: { "raid-shore-1": 1 } }, raid, content) }, input(raid));
    expect(again.message?.kind === "tip" && again.message.lineId).not.toBe("raid-shore-1");
  });

  it("after a raid lands unwatched, suggests a Bantayan once; after an old save's change, explains it once", () => {
    const g = newGame(content, 3);
    const base = withState({ resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, villagers: 2, time: 50 });
    const report = { id: 1, time: 45, kind: "defense" as const, neighbor: "batong-buhay", win: false, watched: false, landing: { x: 1, y: 4 } };
    const s = { ...base, region: { ...g.region!, reports: [report] } };
    expect(advise(tipsModel(s), input(s)).message).toMatchObject({ kind: "tip", lineId: "bantayan-shore-1" });
    const changed = { ...base, flags: ["defense-rework"] };
    expect(advise(tipsModel(changed), input(changed)).message).toMatchObject({ kind: "tip", lineId: "defense-rework-1" });
  });
});

describe("adviser and refused trades", () => {
  it("suggests a Handog the first time a trade is refused for raids", () => {
    const g = newGame(content, 3);
    const s = {
      ...withState({ resources: { rice: 1000, wood: 0, gold: 0, food: 1000, salt: 0, wine: 0 }, villagers: 2, time: 50 }),
      region: { ...g.region!, neighbors: g.region!.neighbors.map((n, i) => (i === 1 ? { ...n, lastRefusal: { reason: "raids" as const, at: 45 } } : n)) },
    };
    const m = advise(tipsModel(s), input(s));
    expect(m.message?.kind === "tip" && m.message.lineId).toBe("refused-raids-1");
    expect(m.message!.text).toMatch(/Handog/);
    // An old refusal isn't news.
    const later = { ...s, time: 200 };
    expect(trigger(advise(tipsModel(later), input(later)))).not.toBe("refused-raids");
  });
});
