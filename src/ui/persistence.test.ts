import { describe, expect, it } from "vitest";
import { apply } from "../engine/game";
import { BACKUP_KEY, loadSavedGame, saveGame, SAVE_KEY, storageWorks } from "../engine/save";
import { content, withState } from "../engine/testUtils";
import { isInAppBrowser, saveOnLeave } from "./persistence";
import { persistNotice } from "./PersistNotice";

/** A storage like localStorage, in memory. */
function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}
/** A page: window and document as event targets, the document visible or hidden. */
function page() {
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" as DocumentVisibilityState });
  return { win, doc };
}

describe("never lose progress", () => {
  it("the state saved on pagehide is restored on reload", () => {
    const storage = memoryStorage();
    let state = withState({ villagers: 7, resources: { wood: 50, food: 80 } });
    state = apply(state, content, { type: "gather", resource: "wood" });
    const { win, doc } = page();
    const stop = saveOnLeave(win as unknown as Window, doc as unknown as Document, () => saveGame(state, storage, 1000));
    expect(storage.getItem(SAVE_KEY)).toBeNull();
    win.dispatchEvent(new Event("pagehide"));
    stop();
    // Reload: the same barangay comes back, not a new one.
    const loaded = loadSavedGame(content, storage, 999);
    expect(loaded.status).toBe("saved");
    expect(loaded.state.resources).toEqual(state.resources);
    expect(loaded.state.villagers).toBe(7);
    expect(loaded.state.map.seed).toBe(state.map.seed);
  });

  it("also saves when the page is hidden (switching apps) or about to unload", () => {
    const { win, doc } = page();
    let saves = 0;
    const stop = saveOnLeave(win as unknown as Window, doc as unknown as Document, () => saves++);
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(saves).toBe(0);
    doc.visibilityState = "hidden";
    doc.dispatchEvent(new Event("visibilitychange"));
    win.dispatchEvent(new Event("beforeunload"));
    expect(saves).toBe(2);
    stop();
    win.dispatchEvent(new Event("pagehide"));
    expect(saves).toBe(2);
  });

  it("a save that can't be read is kept as a backup and reported, never silently replaced", () => {
    const storage = memoryStorage();
    storage.setItem(SAVE_KEY, '{"version": 9999, "broken": true');
    const loaded = loadSavedGame(content, storage, 5);
    expect(loaded.status).toBe("broken");
    expect(storage.getItem(BACKUP_KEY)).toBe('{"version": 9999, "broken": true');
    expect(loadSavedGame(content, memoryStorage(), 5).status).toBe("none");
    expect(persistNotice("broken", true, "", false)).toBe("broken");
  });

  it("knows when storage won't keep anything", () => {
    const blocked = { getItem: () => null, setItem: () => { throw new Error("QuotaExceeded"); }, removeItem: () => {} };
    expect(storageWorks(blocked)).toBe(false);
    expect(storageWorks(memoryStorage())).toBe(true);
    expect(storageWorks(null)).toBe(false);
    const throwing = { getItem: () => { throw new Error("SecurityError"); }, setItem: () => {}, removeItem: () => {} };
    expect(loadSavedGame(content, throwing, 1).status).toBe("unavailable");
    expect(persistNotice("none", false, "", false)).toBe("noStorage");
  });

  it("recognises in-app browsers and shows their notice once", () => {
    const messenger = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/430.0]";
    const instagram = "Mozilla/5.0 (Linux; Android 13; SM-A536B Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0 Mobile Safari/537.36 Instagram 309.0.0.40.113 Android";
    const tiktok = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_31.5.0 BytedanceWebview/d8a21c6";
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
    const chrome = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36";
    for (const ua of [messenger, instagram, tiktok]) expect(isInAppBrowser(ua)).toBe(true);
    for (const ua of [safari, chrome]) expect(isInAppBrowser(ua)).toBe(false);
    expect(persistNotice("saved", true, messenger, false)).toBe("inApp");
    expect(persistNotice("saved", true, messenger, true)).toBeNull();
    expect(persistNotice("saved", true, chrome, false)).toBeNull();
  });
});
