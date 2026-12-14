import { describe, expect, it } from "vitest";
import { content, withState } from "../engine/testUtils";
import { newGame } from "../engine/game";
import { scrollToShow, targetCard, targetSelector } from "./tutorialTarget";
import { stepDone } from "./advisor";
import { loadUiContent } from "./uiContent";
import { tabOfItem } from "./buildMenu";

const advisor = loadUiContent(content).advisor;
const ui = { placing: null, selection: 0, offerOpen: false };

describe("the tutorial points at what to tap", () => {
  it("teaches one thing per step, in order, and never asks for Palay", () => {
    expect(advisor.tutorial.map((s) => s.id)).toEqual(["forage", "build-house", "build-field", "build-camp", "clear-forest", "trade"]);
    for (const s of advisor.tutorial) {
      expect(JSON.stringify(s.done) + JSON.stringify(s.target)).not.toMatch(/palayan/);
      expect(s.text.en).not.toMatch(/Palay/);
      expect(s.target).toBeTruthy();
    }
  });

  it("each step is done by what it asks", () => {
    const [forage, house, field, camp, clear, trade] = advisor.tutorial;
    const s = newGame(content, 1);
    expect(stepDone(forage, { ...s, stats: { ...s.stats, foraged: 3 } }, content, [])).toBe(true);
    expect(stepDone(house, s, content, [])).toBe(false);
    expect(stepDone(field, { ...s, buildings: [...s.buildings, { type: "kaingin", x: 1, y: 1 }] }, content, [])).toBe(true);
    expect(stepDone(camp, { ...s, buildings: [...s.buildings, { type: "woodcutter-camp", x: 1, y: 1 }] }, content, [])).toBe(true);
    expect(stepDone(clear, { ...s, clearing: [{ x: 1, y: 1 } as never] }, content, [])).toBe(true);
    expect(stepDone(trade, { ...s, stats: { ...s.stats, offersAccepted: 1 } }, content, [])).toBe(true);
  });

  it("rings the right thing", () => {
    const s = newGame(content, 1);
    const [forage, house, field, , clear] = advisor.tutorial;
    expect(targetSelector(forage.target, s, content, ui)).toBe('[data-gather="food"]');
    expect(targetSelector(house.target, s, content, ui)).toBe('[data-card-id="bahay-kubo"]');
    // While it's being placed, the map shows where (no ring on the card).
    expect(targetSelector(house.target, s, content, { ...ui, placing: "bahay-kubo" })).toBeNull();
    // Of two cards, the one the player can build now.
    expect(targetCard(field.target, withState({ resources: { wood: 100 } }), content)).toBe("gabihan");
    expect(targetSelector(clear.target, s, content, ui)).toMatch(/^\[data-tile="\d+,\d+"\]$/);
    expect(targetSelector(clear.target, s, content, { ...ui, selection: 1 })).toBe("[data-clear-confirm]");
  });

  it("the target card's tab opens and the row scrolls it into view", () => {
    const camp = advisor.tutorial.find((s) => s.id === "build-camp")!;
    const card = targetCard(camp.target, newGame(content, 1), content)!;
    expect(tabOfItem(content, card)).toBe(content.buildings.find((b) => b.id === card)!.category);
    // Off to the right of a 375px row: scrolled so it's centred.
    expect(scrollToShow({ left: 0, width: 360 }, { left: 900, width: 80 })).toBe(760);
    // Off to the left after scrolling right: back, never below 0.
    expect(scrollToShow({ left: 500, width: 360 }, { left: 40, width: 80 })).toBe(0);
    // Already in view: left as it is.
    expect(scrollToShow({ left: 0, width: 360 }, { left: 100, width: 80 })).toBeNull();
  });
});
