import { describe, expect, it } from "vitest";
import { createPanelBus } from "./panels";
import { hudReveal, SIMPLE_HUD_SECONDS } from "./reveal";
import { tabUsable } from "./buildMenu";
import { at, content, withState } from "../engine/testUtils";
import { newGame } from "../engine/game";

describe("one panel open at a time", () => {
  it("opening a panel closes the one that was open", () => {
    const bus = createPanelBus();
    const open = new Set<string>();
    const show = (id: string) => {
      open.add(id);
      bus.open(id, () => open.delete(id));
    };
    show("clearing");
    show("replant");
    expect([...open]).toEqual(["replant"]);
    show("hud-tip#1");
    expect([...open]).toEqual(["hud-tip#1"]);
    expect(bus.current()).toBe("hud-tip#1");
    // Re-opening the same one doesn't close it.
    show("hud-tip#1");
    expect([...open]).toEqual(["hud-tip#1"]);
  });

  it("a panel that closes itself leaves nothing open; closeAll closes the open one", () => {
    const bus = createPanelBus();
    let closed = 0;
    bus.open("menu", () => closed++);
    bus.closed("menu");
    expect(bus.current()).toBeNull();
    expect(closed).toBe(0);
    bus.open("villager", () => closed++);
    bus.closeAll();
    expect(closed).toBe(1);
    expect(bus.current()).toBeNull();
  });

  it("tells listeners (the adviser waits while a panel is open)", () => {
    const bus = createPanelBus();
    const seen: (string | null)[] = [];
    const stop = bus.subscribe(() => seen.push(bus.current()));
    bus.open("offer", () => {});
    bus.closed("offer");
    stop();
    bus.open("menu", () => {});
    expect(seen).toEqual(["offer", null]);
  });
});

describe("a simple HUD at first", () => {
  it("hides the advanced items in a new game's first ten minutes", () => {
    const s = newGame(content, 1);
    expect(hudReveal(s, content)).toEqual({ forest: false, ranggo: false, aklat: false, season: false, defense: false });
    expect(Object.values(hudReveal({ ...s, time: s.foundedAt + SIMPLE_HUD_SECONDS }, content)).every(Boolean)).toBe(true);
  });

  it("shows each one when it first matters", () => {
    const s = withState({ time: 30, foundedAt: 0 });
    expect(hudReveal({ ...s, forest: { ...s.forest, balance: 80 } }, content).forest).toBe(true);
    expect(hudReveal({ ...s, kabantugan: content.rules.kabantugan.levelAt[1] }, content).ranggo).toBe(true);
    expect(hudReveal({ ...s, buildings: [...s.buildings, at("kuta", 2, 2)] }, content).defense).toBe(true);
    expect(hudReveal({ ...s, aklat: ["a", "b", "c", "d", "e"] }, content).aklat).toBe(true);
  });
});

describe("build tabs", () => {
  it("a tab with nothing usable yet is locked; one with a building unlocked is not", () => {
    const s = newGame(content, 1);
    expect(tabUsable(s, content, "tirahan")).toBe(true);
    expect(tabUsable(s, content, "pagkain")).toBe(true);
    expect(tabUsable(s, content, "depensa")).toBe(false);
    expect(tabUsable({ ...s, villagers: 10 }, content, "depensa")).toBe(true);
  });
});
