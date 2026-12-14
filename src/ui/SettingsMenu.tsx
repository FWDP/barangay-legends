import { usePanel } from "./panels";
import { useEffect, useRef } from "react";
import { updateSettings, useLang, useSettings, type Settings } from "./settings";

function Volume(props: { label: string; value: number; muted: boolean; onChange: (v: number) => void }) {
  return (
    <label className={`block text-xs font-semibold ${props.muted ? "opacity-60" : ""}`}>
      <span className="flex justify-between">
        {props.label}
        <span className="tabular-nums">{Math.round(props.value * 100)}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(props.value * 100)}
        onChange={(e) => props.onChange(Number(e.target.value) / 100)}
        className="mt-1 w-full accent-amber-300"
      />
    </label>
  );
}

/** Sound on/off and volumes, adviser tips and language. Shared by the gear menu and the title screen. */
export function Preferences(props: { muted: boolean; onToggleSound: () => void; performance?: { label: string; tip: string; auto: string; on: string; off: string } }) {
  const { muted, onToggleSound, performance } = props;
  const settings = useSettings();
  const lang = useLang();
  return (
    <>
      <button
        type="button"
        aria-pressed={!muted}
        className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950"
        onClick={onToggleSound}
      >
        {muted ? "🔇 Sound: off" : "🔊 Sound: on"}
      </button>
      <Volume label="🎶 Music" value={settings.musicVolume} muted={muted} onChange={(v) => updateSettings({ musicVolume: v })} />
      <Volume label="🥁 Effects" value={settings.effectsVolume} muted={muted} onChange={(v) => updateSettings({ effectsVolume: v })} />
      <button
        type="button"
        aria-pressed={settings.tips}
        className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950"
        onClick={() => updateSettings({ tips: !settings.tips })}
      >
        {settings.tips ? "💬 Adviser tips: on" : "💬 Adviser tips: off"}
      </button>
      <label className="block text-xs font-semibold">
        🌐 Language
        <select
          value={lang}
          onChange={(e) => updateSettings({ language: e.target.value as "en" | "fil" })}
          className="mt-1 w-full rounded-lg border-2 border-amber-950/60 bg-amber-100 px-2 py-1 text-sm text-amber-950"
        >
          <option value="en">English</option>
          <option value="fil">Filipino</option>
        </select>
      </label>
      {performance && (
        <label className="block text-xs font-semibold" title={performance.tip}>
          {performance.label}
          <select
            value={settings.performance}
            onChange={(e) => updateSettings({ performance: e.target.value as Settings["performance"] })}
            className="mt-1 w-full rounded-lg border-2 border-amber-950/60 bg-amber-100 px-2 py-1 text-sm text-amber-950"
          >
            <option value="auto">{performance.auto}</option>
            <option value="on">{performance.on}</option>
            <option value="off">{performance.off}</option>
          </select>
          <span className="mt-0.5 block font-normal opacity-80">{performance.tip}</span>
        </label>
      )}
    </>
  );
}

/** Small gear menu holding the rarely used things: sound, tips, language, start over and the source link. */
export function SettingsMenu(props: {
  onReset: () => void;
  muted: boolean;
  onToggleSound: () => void;
  share?: { label: string; onShare: () => void };
  /** How to play: in the menu on phones, where the top bar has no room for its button. */
  help?: { label: string; onHelp: () => void };
  /** Export and import the save, and report a problem. */
  tools?: { saveLabel: string; onSave: () => void; reportLabel: string; onReport: () => void };
  /** The game version line. */
  version?: string;
  /** The ruler: woman or man (changeable once), and the tradition's honorific for a woman ruler. */
  /** Performance mode's words (content/ui.json performance), for its choice in Preferences. */
  performance?: { label: string; tip: string; auto: string; on: string; off: string };
  /** "Show connections": footprints on buildings joined by a Daan (also in the Daan at Tulay tab). */
  connections?: { label: string; tip: string; on: boolean; onToggle: (on: boolean) => void };
  ruler?: {
    label: string;
    woman: string;
    man: string;
    value: "woman" | "man";
    note: string;
    canChange: boolean;
    onChange: (g: "woman" | "man") => void;
    honorific?: { label: string; tip: string; on: boolean; onToggle: (on: boolean) => void };
  };
}) {
  const { onReset, muted, onToggleSound, share, help, tools, version, ruler, connections, performance } = props;
  const [open, setOpen] = usePanel("settings");
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const closeDialog = () => dialog.current?.close();

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label="Settings"
        aria-expanded={open}
        aria-controls="settings-menu"
        onClick={() => setOpen((o) => !o)}
        className="game-btn flex size-8 items-center justify-center border-2 border-amber-950/60 bg-amber-200 text-lg sm:size-9"
      >
        ⚙️
      </button>
      {open && (
        <div
          id="settings-menu"
          className="wood-panel absolute top-full right-0 z-50 mt-2 max-h-[80dvh] w-60 space-y-2 overflow-y-auto rounded-xl border-2 border-amber-950/60 p-3 text-amber-50 shadow-xl"
        >
          <div className="text-outline font-display text-lg">Barangay Legends</div>
          {help && (
            <button
              type="button"
              className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950 sm:hidden"
              onClick={() => {
                setOpen(false);
                help.onHelp();
              }}
            >
              ❓ {help.label}
            </button>
          )}
          <Preferences muted={muted} onToggleSound={onToggleSound} performance={performance} />
          {connections && (
            <label className="flex items-start gap-1.5 text-xs" title={connections.tip}>
              <input type="checkbox" checked={connections.on} onChange={(e) => connections.onToggle(e.target.checked)} className="mt-0.5" />
              <span>👣 {connections.label}</span>
            </label>
          )}
          {ruler && (
            <div className="space-y-1 text-xs">
              <div className="font-semibold">{ruler.label}</div>
              <div role="radiogroup" aria-label={ruler.label} className="flex gap-1.5">
                {(["woman", "man"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={ruler.value === g}
                    disabled={!ruler.canChange && ruler.value !== g}
                    onClick={() => ruler.value !== g && ruler.onChange(g)}
                    className={`game-btn flex-1 border-2 px-2 py-1 text-xs font-semibold disabled:opacity-50 ${ruler.value === g ? "border-amber-950 bg-amber-300 text-amber-950" : "border-amber-950/40 bg-amber-100 text-amber-900"}`}
                  >
                    {g === "woman" ? ruler.woman : ruler.man}
                  </button>
                ))}
              </div>
              <p className="text-amber-100/80">{ruler.note}</p>
              {ruler.honorific && (
                <label className="flex items-start gap-1.5" title={ruler.honorific.tip}>
                  <input type="checkbox" checked={ruler.honorific.on} onChange={(e) => ruler.honorific!.onToggle(e.target.checked)} className="mt-0.5" />
                  <span>{ruler.honorific.label}</span>
                </label>
              )}
            </div>
          )}
          {share && (
            <button
              type="button"
              className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950"
              onClick={() => {
                setOpen(false);
                share.onShare();
              }}
            >
              📸 {share.label}
            </button>
          )}
          {tools && (
            <>
              <button
                type="button"
                className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950"
                onClick={() => {
                  setOpen(false);
                  tools.onSave();
                }}
              >
                💾 {tools.saveLabel}
              </button>
              <button
                type="button"
                className="game-btn w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-left text-sm font-semibold text-amber-950"
                onClick={() => {
                  setOpen(false);
                  tools.onReport();
                }}
              >
                🐞 {tools.reportLabel}
              </button>
            </>
          )}
          <button
            type="button"
            className="game-btn w-full border-2 border-red-950 bg-red-700 px-3 py-2 text-left text-sm font-semibold text-white"
            onClick={() => {
              setOpen(false);
              dialog.current?.showModal();
            }}
          >
            ↺ Start over…
          </button>
          <a
            className="game-btn block w-full border-2 border-amber-950/60 bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-950"
            href="https://github.com/FWDP/barangay-legends"
            target="_blank"
            rel="noreferrer"
          >
            Source on GitHub ↗
          </a>
          <p className="text-xs text-amber-200/90">Free and open source. Nothing is for sale.</p>
          {version && <p className="text-[11px] text-amber-200/70 tabular-nums">{version}</p>}
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="reset-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border-4 border-amber-950/70 p-0 text-stone-800 shadow-2xl backdrop:bg-stone-900/60"
        onClick={(e) => {
          // Clicking the backdrop (outside the panel) cancels.
          if (e.target === dialog.current) closeDialog();
        }}
      >
        <div className="mat-card space-y-3 p-5">
          <h2 id="reset-title" className="font-display text-2xl text-amber-900">
            Start over?
          </h2>
          <p className="text-sm text-stone-600">
            This erases your barangay, its villagers and all your resources. It can't be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              autoFocus
              className="game-btn border-2 border-stone-400 bg-white px-4 py-2 text-sm font-semibold"
              onClick={closeDialog}
            >
              Cancel
            </button>
            <button
              type="button"
              className="game-btn border-2 border-red-950 bg-red-700 px-4 py-2 text-sm font-semibold text-white"
              onClick={() => {
                onReset();
                closeDialog();
              }}
            >
              Yes, start over
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
