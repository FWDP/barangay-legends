// One thing at a time on screen: at most one panel, popover or tooltip is open. Opening one
// closes whichever was open (the clearing and replant bars, a building's menu, a villager, the
// trade offer, a HUD tooltip, a build card's details…). The adviser waits while one is open.
// Tooltips also close on a tap outside them, so none stays pinned on a phone.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface PanelBus {
  /** `id` opens; the panel open before it (if another) is closed with its own close function. */
  open(id: string, close: () => void): void;
  /** `id` closed itself. */
  closed(id: string): void;
  /** Close whatever is open. */
  closeAll(): void;
  /** The open panel, or null. */
  current(): string | null;
  subscribe(listener: () => void): () => void;
}

export function createPanelBus(): PanelBus {
  let open: { id: string; close: () => void } | null = null;
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((l) => l());
  return {
    open(id, close) {
      if (open?.id === id) {
        open = { id, close };
        return;
      }
      const before = open;
      open = { id, close };
      before?.close();
      changed();
    },
    closed(id) {
      if (open?.id !== id) return;
      open = null;
      changed();
    },
    closeAll() {
      const before = open;
      open = null;
      before?.close();
      if (before) changed();
    },
    current: () => open?.id ?? null,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The game's one bus. */
export const panels = createPanelBus();

let nextId = 0;

/**
 * A panel's or tooltip's open state, kept with the bus: opening it closes any other. With
 * `outside`, a tap or click outside the element given `ref` closes it.
 */
export function usePanel<T extends HTMLElement = HTMLElement>(name: string, opts: { outside?: boolean } = {}) {
  const [id] = useState(() => `${name}#${++nextId}`);
  const [open, setOpenRaw] = useState(false);
  const openRef = useRef(false);
  const ref = useRef<T>(null);
  const setOpen = useCallback(
    (next: boolean | ((was: boolean) => boolean)) => {
      const was = openRef.current;
      const now = typeof next === "function" ? next(was) : next;
      if (now === was) return;
      openRef.current = now;
      setOpenRaw(now);
      if (now)
        panels.open(id, () => {
          openRef.current = false;
          setOpenRaw(false);
        });
      else panels.closed(id);
    },
    [id],
  );
  useEffect(() => () => panels.closed(id), [id]);
  useEffect(() => {
    if (!open || !opts.outside) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, opts.outside, setOpen]);
  return [open, setOpen, ref] as const;
}

/** Keeps a panel whose state lives elsewhere (the App) in step with the bus. */
export function useSyncedPanel(name: string, isOpen: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (isOpen) panels.open(name, () => closeRef.current());
    else panels.closed(name);
  }, [name, isOpen]);
  useEffect(() => () => panels.closed(name), [name]);
}

/** The open panel's id (or null), for what waits while one is open (the adviser). */
export const useOpenPanel = () => useSyncExternalStore(panels.subscribe, panels.current, panels.current);
