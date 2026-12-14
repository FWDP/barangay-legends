import { describe, expect, it } from "vitest";
import { content } from "../engine/testUtils";
import { browserLang, parseSettings, DEFAULT_SETTINGS } from "./settings";
import { buildUiContent, fill, helpVars, loadUiContent, placeholders, randomNames, validateAdvisor, validateHelp, validateNames, validateTitle } from "./uiContent";

const ids = content.buildings.map((b) => b.id);
const text = { en: "Hi", fil: "Kumusta" };
const advisor = (patch: Record<string, unknown> = {}) => ({
  name: "Dalisay",
  title: text,
  portrait: "👵🏽",
  ui: { skip: text, dismiss: text, step: text },
  tutorial: [{ id: "a", done: { built: "palayan" }, text }],
  lines: [{ id: "b", trigger: "rice-low", text: { en: "{seconds}s left", fil: "{seconds}s na lang" } }],
  ...patch,
});

describe("help and adviser content", () => {
  it("loads the files in content/", () => {
    const ui = loadUiContent(content);
    expect(ui.help.en.sections.length).toBeGreaterThan(0);
    expect(ui.help.fil.sections.map((s) => s.id)).toEqual(ui.help.en.sections.map((s) => s.id));
    expect(ui.advisor.tutorial.length).toBeGreaterThan(0);
  });

  it("every build menu group has a label and a reason, and every resource says how to get it", () => {
    const ui = loadUiContent(content);
    const build = ui.game.build as Record<string, Record<string, string> | undefined>;
    for (const g of new Set(content.buildings.map((b) => b.menuGroup).filter(Boolean))) {
      expect(build[g!]?.en).toBeTruthy();
      expect(build[`${g}Tip`]?.fil).toBeTruthy();
    }
    for (const r of ["food", "rice", "wood", "gold", "salt", "wine"] as const) expect(ui.game.howToGet[r].en).toBeTruthy();
    // The adviser explains the first trade offer and why Asin is worth trading for.
    expect(ui.advisor.lines.some((l) => l.trigger === "first-offer")).toBe(true);
    expect(ui.advisor.lines.find((l) => l.trigger === "salt-offer")?.text.en).toBe("Barangays by the sea make salt. Trade for it to keep your fish from spoiling.");
  });

  it("covers the help topics, renown included", () => {
    const ui = loadUiContent(content);
    expect(ui.help.en.sections.map((s) => s.id)).toEqual(["goal", "resources", "buildings", "seasons", "rehiyon", "renown"]);
  });

  it("fills help numbers from the rules", () => {
    const ui = loadUiContent(content);
    const all = ui.help.en.sections.flatMap((s) => s.body).map((p) => fill(p, helpVars(content)));
    expect(all.some((p) => p.includes(String(content.rules.foodEatenPerVillagerPerSecond)))).toBe(true);
    expect(all.every((p) => placeholders(p).length === 0)).toBe(true);
  });

  it("rejects a translation that drops a section", () => {
    const ui = loadUiContent(content);
    const fil = { ...ui.help.fil, sections: ui.help.fil.sections.slice(1) };
    expect(() => buildUiContent({ en: ui.help.en, fil }, advisor(), content, ui.title, ui.names, ui.game)).toThrow(/same sections/);
  });

  it("rejects help with an unknown placeholder or missing body", () => {
    const doc = { lang: "en", label: "English", ui: { title: "t", close: "c", language: "l" }, sections: [{ id: "x", icon: "?", art: [], title: "X", body: ["{nope}"] }] };
    expect(() => validateHelp(doc)).toThrow(/placeholder/);
    expect(() => validateHelp({ ...doc, sections: [{ ...doc.sections[0], body: [] }] })).toThrow(/paragraph/);
  });

  it("checks adviser lines: triggers, languages, placeholders, unique ids", () => {
    expect(validateAdvisor(advisor(), ids).lines).toHaveLength(1);
    expect(() => validateAdvisor(advisor({ lines: [{ id: "b", trigger: "rain", text }] }), ids)).toThrow(/unknown trigger/);
    expect(() => validateAdvisor(advisor({ lines: [{ id: "b", trigger: "idle", text: { en: "Hi" } }] }), ids)).toThrow(/"fil"/);
    expect(() => validateAdvisor(advisor({ lines: [{ id: "b", trigger: "idle", text: { en: "{building}", fil: "x" } }] }), ids)).toThrow(/no \{building\}/);
    expect(() => validateAdvisor(advisor({ lines: [{ id: "a", trigger: "idle", text }] }), ids)).toThrow(/twice/);
    expect(() => validateAdvisor(advisor({ tutorial: [{ id: "a", done: { built: "castle" }, text }] }), ids)).toThrow(/unknown building/);
    expect(() => validateAdvisor(advisor({ tutorial: [{ id: "a", done: { event: "dance" }, text }] }), ids)).toThrow(/unknown event/);
  });

  it("checks the title screen text and links", () => {
    const { title } = loadUiContent(content);
    expect(() => validateTitle({ ...title, links: { ...title.links, support: "javascript:alert(1)" } })).toThrow(/https/);
    expect(() => validateTitle({ ...title, text: { ...title.text, start: { en: "Start" } } })).toThrow(/"fil"/);
  });

  it("picks random default names from content/names.json", () => {
    const { names } = loadUiContent(content);
    expect(randomNames(names, () => 0)).toEqual({ datu: names.datu[0], name: names.barangay[0] });
    expect(randomNames(names, () => 0.9999).datu).toBe(names.datu.at(-1));
    expect(() => validateNames({ datu: [], barangay: ["A"] })).toThrow(/datu/);
    expect(() => validateNames({ datu: ["x".repeat(31)], barangay: ["A"] })).toThrow(/30/);
  });

  it("fills placeholders and leaves unknown ones alone", () => {
    expect(fill("{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });
});

describe("settings", () => {
  it("defaults to the browser language, Filipino for fil or tl", () => {
    expect(browserLang(["fil-PH"])).toBe("fil");
    expect(browserLang(["tl", "en"])).toBe("fil");
    expect(browserLang(["en-US", "fil"])).toBe("en");
    expect(browserLang(["ja"])).toBe("en");
    expect(browserLang([])).toBe("en");
  });

  it("reads stored settings, clamping volumes and dropping junk", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ musicVolume: 3, effectsVolume: -1, tips: false, language: "fil" }))).toEqual({
      musicVolume: 1,
      effectsVolume: 0,
      tips: false,
      language: "fil",
      showConnections: false,
      performance: "auto",
    });
    expect(parseSettings(JSON.stringify({ language: "xx", tips: "yes" }))).toEqual(DEFAULT_SETTINGS);
  });
});
