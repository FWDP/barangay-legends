// The HUD starts simple: for a new game's first ten minutes the advanced items (Forest Balance,
// the Ranggo, the Aklat counter, the season timer, the Defense map) are hidden, and each shows
// up when it first matters, with a short "New!" pulse. Presentation only.
import { useRef } from "react";
import type { Content } from "../engine/content";
import { seasonAt } from "../engine/events";
import type { GameState } from "../engine/game";
import { currentTask } from "../engine/gawain";
import { barangayLevel } from "../engine/kabantugan";

export const HUD_ITEMS = ["forest", "ranggo", "aklat", "season", "defense"] as const;
export type HudItem = (typeof HUD_ITEMS)[number];

/** Seconds from the founding when everything shows anyway. */
export const SIMPLE_HUD_SECONDS = 600;
/** How long a newly shown item pulses. */
export const PULSE_MS = 8000;

/** Which advanced HUD items show now (pure: tested). */
export function hudReveal(state: GameState, content: Content): Record<HudItem, boolean> {
  if (state.time - state.foundedAt >= SIMPLE_HUD_SECONDS) return { forest: true, ranggo: true, aklat: true, season: true, defense: true };
  const task = currentTask(state, content)?.condition.type;
  const season = seasonAt(content, state.time);
  const defenses = state.buildings.some((b) => content.buildings.find((d) => d.id === b.type)?.defense || content.buildings.find((d) => d.id === b.type)?.watch);
  return {
    // Once clearing has made the forest notice, or a task is about the forest.
    forest: state.forest.balance <= 90 || state.forest.stage > 0 || task === "permittedClears" || task === "replanted" || task === "rested",
    // Once there's a level worth comparing.
    ranggo: barangayLevel(state, content) >= 3,
    // Once a few entries are found, or a task asks for them.
    aklat: state.aklat.length >= 5 || task === "aklat",
    // In the last minute before the season turns.
    season: season !== null && season.remaining <= 60,
    // Once there's a Kuta or Bantayan, or raiders are seen.
    defense: defenses || !!state.region?.incomingRaid || (state.region?.reports ?? []).some((r) => r.kind === "defense"),
  };
}

/**
 * What shows, and what has just appeared (pulsing for PULSE_MS). An item already shown when the
 * game loads (an older save) doesn't pulse; once shown, it stays.
 */
export function useHudReveal(state: GameState, content: Content): { shown: Record<HudItem, boolean>; fresh: Set<HudItem> } {
  const now = hudReveal(state, content);
  const seen = useRef<Set<HudItem> | null>(null);
  if (seen.current === null) seen.current = new Set(HUD_ITEMS.filter((i) => now[i]));
  // When each newly shown item stops pulsing (the game re-renders every tick, so this is checked often).
  const until = useRef(new Map<HudItem, number>());
  const clock = Date.now();
  for (const i of HUD_ITEMS) {
    if (now[i] && !seen.current.has(i)) {
      seen.current.add(i);
      until.current.set(i, clock + PULSE_MS);
    }
  }
  const fresh = new Set(HUD_ITEMS.filter((i) => (until.current.get(i) ?? 0) > clock));
  const shown = Object.fromEntries(HUD_ITEMS.map((i) => [i, seen.current!.has(i)])) as Record<HudItem, boolean>;
  return { shown, fresh };
}
