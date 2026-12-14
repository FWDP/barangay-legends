// Notices about keeping progress (persistence.ts): a save that couldn't be read (kept as a
// backup), a browser that can't store anything, and a one-time hint for in-app browsers
// (Messenger, Instagram…) to open the game in Safari or Chrome, with the link to copy.
import { useState } from "react";
import type { LoadStatus } from "../engine/save";
import { IN_APP_SEEN_KEY, isInAppBrowser } from "./persistence";
import type { Lang } from "./settings";
import type { GameText } from "./uiContent";

type Kind = "broken" | "noStorage" | "inApp";

/** Which notice to show first, if any (pure: tested). */
export function persistNotice(status: LoadStatus, storageOk: boolean, userAgent: string, inAppSeen: boolean): Kind | null {
  if (status === "broken") return "broken";
  if (!storageOk) return "noStorage";
  if (isInAppBrowser(userAgent) && !inAppSeen) return "inApp";
  return null;
}

function readSeen(): boolean {
  try {
    return localStorage.getItem(IN_APP_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function PersistNotice({ status, storageOk, game, lang }: { status: LoadStatus; storageOk: boolean; game: GameText; lang: Lang }) {
  const [dismissed, setDismissed] = useState<Kind[]>([]);
  const [copied, setCopied] = useState(false);
  const kind = persistNotice(status, storageOk, typeof navigator === "undefined" ? "" : navigator.userAgent, readSeen());
  if (!kind || dismissed.includes(kind)) return null;
  const t = game.persist;
  const dismiss = () => {
    if (kind === "inApp") {
      try {
        localStorage.setItem(IN_APP_SEEN_KEY, "1");
      } catch {
        // Storage blocked: shown again next time, which is right then.
      }
    }
    setDismissed((d) => [...d, kind]);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
    } catch {
      // No clipboard in this browser: the player can copy the address bar.
      window.prompt(t.copyLink[lang], location.href);
    }
  };
  return (
    <div role="alert" className="pointer-events-auto fixed inset-x-2 top-24 z-[70] mx-auto max-w-md rounded-xl border-2 border-amber-900/70 bg-amber-50 p-3 text-sm text-stone-800 shadow-2xl">
      <p className="font-semibold">{kind === "inApp" ? `📱 ${t.inApp[lang]}` : kind === "noStorage" ? `⚠️ ${t.noStorage[lang]}` : `⚠️ ${t.broken[lang]}`}</p>
      {kind === "inApp" && <p className="mt-1 text-xs text-stone-600">{t.exportHint[lang]}</p>}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        {kind === "inApp" && (
          <button type="button" onClick={copy} className="game-btn border-2 border-green-950 bg-green-700 px-3 py-1 text-xs font-semibold text-white">
            {copied ? `✓ ${t.copied[lang]}` : `🔗 ${t.copyLink[lang]}`}
          </button>
        )}
        <button type="button" onClick={dismiss} className="game-btn border-2 border-amber-950/60 bg-amber-200 px-3 py-1 text-xs font-semibold text-amber-950">
          {t.dismiss[lang]}
        </button>
      </div>
    </div>
  );
}
