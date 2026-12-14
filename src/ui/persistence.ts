// Keeping progress on phones: save the moment the page is hidden or left (switching apps in
// Messenger or Instagram can kill the page with no warning), and tell players in an in-app
// browser, or with no storage at all, how to keep their game.

/** Save this often while playing, besides on leaving (a killed page loses at most this much). */
export const AUTOSAVE_MS = 5_000;

/**
 * Calls `saveNow` when the page is hidden (visibilitychange), hidden for good (pagehide) or
 * about to unload (beforeunload). Returns the cleanup.
 */
export function saveOnLeave(win: Pick<Window, "addEventListener" | "removeEventListener">, doc: Pick<Document, "addEventListener" | "removeEventListener" | "visibilityState">, saveNow: () => void): () => void {
  const onVisibility = () => {
    if (doc.visibilityState === "hidden") saveNow();
  };
  win.addEventListener("pagehide", saveNow);
  win.addEventListener("beforeunload", saveNow);
  doc.addEventListener("visibilitychange", onVisibility);
  return () => {
    win.removeEventListener("pagehide", saveNow);
    win.removeEventListener("beforeunload", saveNow);
    doc.removeEventListener("visibilitychange", onVisibility);
  };
}

/** Apps whose built-in browsers may clear a page's storage: Messenger, Instagram, Facebook, TikTok, Line, Snapchat, X, Android WebViews. */
const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Instagram|TikTok|musical_ly|BytedanceWebview|Line\/|Snapchat|Twitter|; wv\)/i;

/** Is this an app's built-in browser rather than Safari or Chrome? */
export const isInAppBrowser = (userAgent: string) => IN_APP.test(userAgent);

/** Shown once: the in-app browser notice was dismissed (kept with the settings, not the save). */
export const IN_APP_SEEN_KEY = "barangay-legends/in-app-notice";
