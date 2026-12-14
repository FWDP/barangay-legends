// Where a tutorial step points: the element to ring (a Gather button, a build card, a forest tile,
// the trade offer), the build card to bring into view, and how far to scroll the card row so the
// card shows. Pure, so it is tested; TutorialSpotlight.tsx draws it.
import type { Content } from "../engine/content";
import { buildingCost, canAfford, owned, type GameState } from "../engine/game";
import { isUnlocked } from "../engine/map";
import { nearestClearable } from "../engine/clearing";
import type { StepTarget } from "./uiContent";

/** The build card a step points at: the first of its cards that can be built now, else the first. */
export function targetCard(target: StepTarget | undefined, state: GameState, content: Content): string | null {
  if (!target || !("card" in target)) return null;
  const ids = Array.isArray(target.card) ? target.card : [target.card];
  const ready = ids.find((id) => {
    const def = content.buildings.find((b) => b.id === id);
    return def && isUnlocked(state, def) && canAfford(state, buildingCost(content, def, owned(state, id)));
  });
  return ready ?? ids[0] ?? null;
}

/**
 * The CSS selector of what to ring now. While a card is being placed, nothing (the map shows
 * where it can go); with forest tiles picked, the Clear button; an offer folded on the map, its
 * bar, then its Accept button.
 */
export function targetSelector(target: StepTarget | undefined, state: GameState, content: Content, ui: { placing: string | null; selection: number; offerOpen: boolean }): string | null {
  if (!target) return null;
  if ("gather" in target) return `[data-gather="${target.gather}"]`;
  if ("card" in target) {
    const id = targetCard(target, state, content);
    return id && ui.placing !== id ? `[data-card-id="${id}"]` : null;
  }
  if ("tile" in target) {
    if (ui.selection > 0) return "[data-clear-confirm]";
    const tile = nearestClearable(state, 1)[0];
    return tile ? `[data-tile="${tile.x},${tile.y}"]` : null;
  }
  if (!state.region?.offer) return null;
  return ui.offerOpen ? "[data-offer-accept]" : "[data-offer-bar]";
}

/**
 * The scroll position that brings a card fully into a scrolling row (with a small margin), or
 * null when it already shows. Positions are in the row's content coordinates.
 */
export function scrollToShow(view: { left: number; width: number }, card: { left: number; width: number }, margin = 12): number | null {
  if (card.left >= view.left + margin && card.left + card.width <= view.left + view.width - margin) return null;
  // Centre it, as far as the row allows.
  return Math.max(0, Math.round(card.left + card.width / 2 - view.width / 2));
}
