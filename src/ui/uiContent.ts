// Text for the help screen (content/help/*.json) and the adviser (content/advisor.json).
// Presentation only: none of it changes game rules. Checked here so a contributor's typo
// fails `npm test` instead of showing a blank bubble.
import type { Content } from "../engine/content";
import { LANGS, type Lang } from "./settings";

export type Localized = Record<Lang, string>;

export interface HelpSection {
  id: string;
  icon: string;
  /** A row of emoji drawn as the section's picture. */
  art: string[];
  title: string;
  body: string[];
}

export interface HelpDoc {
  lang: Lang;
  label: string;
  ui: { title: string; close: string; language: string };
  sections: HelpSection[];
}

export const TRIGGERS = [
  "raid-warning",
  "blood-debt",
  "event-fire",
  "food-low-start",
  "rice-low",
  "food-workers",
  "forest-angry",
  "event-typhoon",
  "event-sickness",
  "bantayan-shore",
  "defense-rework",
  "first-offer",
  "salt-offer",
  "trade-offer",
  "refused-raids",
  "forest-restless",
  "no-path",
  "old-paths",
  "borrowing",
  "unlocked",
  "unstaffed",
  "roads",
  "rice-full",
  "dambana",
  "aklat",
  "idle",
] as const;
/** Listed most urgent first: when several hold at once, the adviser speaks about the first. */
export type TriggerId = (typeof TRIGGERS)[number];

export const TUTORIAL_EVENTS = ["gather", "menu", "rehiyon"] as const;
export type TutorialEvent = (typeof TUTORIAL_EVENTS)[number];

export type StepDone =
  | { event: TutorialEvent }
  /** More of this building (or of any of these) than the barangay started with. */
  | { built: string | string[] }
  /** Foraged by hand this many times. */
  | { foraged: number }
  /** A forest tile picked for clearing (or already cleared). */
  | { clearing: true }
  /** A trade offer accepted. */
  | { offerAccepted: true };

/** What a tutorial step points at: a Gather button, a build card, a forest tile, the trade offer. */
export type StepTarget = { gather: "food" | "wood" } | { card: string | string[] } | { tile: "forest" } | { offer: true };

export interface TutorialStep {
  id: string;
  done: StepDone;
  target?: StepTarget;
  text: Localized;
}

export interface AdvisorLine {
  id: string;
  trigger: TriggerId;
  text: Localized;
  /** Show this line at most this many times (default 3, the adviser's limit). */
  max?: number;
}

export interface AdvisorDef {
  name: string;
  title: Localized;
  /** An emoji, or an image path under public/art. */
  portrait: string;
  ui: { skip: Localized; dismiss: Localized; step: Localized };
  tutorial: TutorialStep[];
  lines: AdvisorLine[];
}

export const TITLE_TEXT = [
  "tagline", "welcomeBack", "welcomeBackUnnamed", "continue", "newGame", "start", "youWillLead", "chooseNames",
  "datuName", "barangayName", "reroll", "replaceTitle", "replaceText", "replaceConfirm", "cancel", "online",
  "comingSoon", "help", "settings", "credits", "support", "close", "free", "rulerIs", "woman", "man",
] as const;
export type TitleKey = (typeof TITLE_TEXT)[number];

export interface TitleDef {
  links: { source: string; contributors: string; support: string };
  text: Record<TitleKey, Localized>;
}

/** Random default names for a new barangay and its datu. */
export interface NameLists {
  datu: string[];
  barangay: string[];
}

/**
 * In-game labels (content/ui.json): every group, its keys, and the placeholders each may use.
 * Adding a key here makes it required in the file.
 */
export const GAME_TEXT = {
  gawain: {
    title: [], reward: ["reward"], titleReward: ["title"], progress: ["have", "need"], count: ["n", "total"],
    moreSoon: [], allDone: ["total"], open: [], close: [], history: [], noHistory: [],
  },
  roles: { villager: [], farmer: [], woodcutter: [], fisher: [], warrior: [] },
  history: { named: ["story"], left: ["name"], leftHunger: ["name"], leftCrowded: ["name", "them"], fell: ["name"], task: ["task"], herThem: [], himThem: [], anyThem: [] },
  villager: {
    sick: [], close: [], ledDefense: ["name"], unnamed: [], child: [], elder: [], clearing: [], sickRole: [], datu: [], spouse: ["spouse"], wife: [], husband: [], attendant: [],
    classLine: ["class", "role"],
  },
  talambuhay: { title: [], family: [], parents: [], spouse: [], children: [], timeline: [], open: [], gone: [], back: [], remembered: [] },
  news: { taskDone: ["task", "reward"], next: ["task"], title: ["title"], moreSoon: [], firstNamed: ["story"] },
  share: { button: [], villagers: ["n"], datu: ["datu"], text: [], saved: [], failed: [] },
  aklat: { title: [], progress: ["found", "total"], tradition: ["tradition"], inGame: [], sources: [], locked: [], hint: ["hint"], review: [], open: [], found: ["name"] },
  dambana: {
    title: [], favor: ["favor"], chooseTitle: [], chooseText: [], choose: [], change: ["cost"], offer: [], offerHint: [], bless: [], cooldown: ["time"],
    active: ["time"], permission: ["cost"], permissionActive: ["tiles"], needTradition: [], needFavor: [], close: [], burial: ["style"], healer: ["name"],
  },
  forest: { label: ["balance"], tip: [], stage1: [], stage2: ["percent"], replant: ["cost"], replanting: ["time"], prank: ["building", "time"] },
  build: { showConnections: [], showConnectionsTip: [],
    tirahan: [], pagkain: [], gawain: [], depensa: [], pananampalataya: [], daan: [], iba: [], build: [], cancel: [], locked: ["villagers"], lockedDatu: ["level"], need: ["missing"],
    makesFood: [], makesWood: [], makesRice: [], makesGold: [], makesSalt: [], makesWine: [], makesStorage: [], makesHomes: [],
    lockedCoast: [], lockedShore: [], coastHint: ["building"], shoreHint: ["building"], showCoast: [], valued: [], valuedTip: [],
    recommended: [], more: [], new: [], details: [], kutaEffect: ["radius", "n"], watchEffect: ["radius"], staffed: ["staffed"], noPath: ["n"], perTile: [], daanName: [], daanText: ["percent"], layDaan: [], aboutLook: [],
  },
  death: {
    died: ["cause"], diedNamed: ["name", "cause", "them"], diedRaid: ["count"], fellAttack: ["name", "barangay"], fellDefense: ["name"], fellRaid: ["name"],
    diedAge: ["name", "them"], diedSickness: ["name", "them"], diedHunger: ["name", "them"], frail: ["name"], age: [], sickness: [], hunger: [], raid: [], mourning: ["time"],
    sickWarning: [], hungerWarning: [], remembered: [], none: [], others: ["count"], jars: [], longon: [],
  },
  datu: { title: [], level: ["level", "max"], bonus: ["production", "influence"], upgrade: ["level"], max: [], envoys: [], balangay: [], alliances: [], unlocks: ["what"], news: ["level", "what"], close: [] },
  balita: {
    title: [], none: [], formed: ["barangay"], joined: ["barangay", "bloc"], left: ["barangay", "bloc"], expelled: ["barangay", "bloc"], absorbed: ["barangay"],
    defeated: ["barangay", "bloc"], "war-joined": ["barangay", "other"], "ally-defended": ["barangay", "other"], "ally-lost": ["barangay", "other"], you: [], yourBloc: [],
    blocName: ["leader"], independent: [], atWar: ["other"], formedYou: [], joinedYou: ["bloc"], leftYou: ["bloc"], level: ["barangay"], levelYou: [], "rank-up": ["barangay"], "rank-upYou": [], overtook: ["barangay", "other"], defenseRework: [],
    ransomPaid: ["barangay"], ransomReceived: ["barangay"], captivesFreed: ["barangay"], captivesHome: ["barangay"],
    "feud-begun": ["barangay", "other"], "feud-cooled": ["barangay", "other"], "feud-settled": ["barangay", "other"], "peace-broken": ["barangay", "other"], "datu-died": ["barangay"], "mourning-raid": ["barangay", "other"],
  },
  alliance: {
    title: [], level: [], form: [], leave: [], join: [], invite: [], expel: [], leader: [], members: ["n", "strength"], yours: ["bloc"], member: ["bloc"], none: [],
    trust: ["trust"], grudge: [], tributary: [], taken: [], island: ["island"], tradition: ["tradition"], bloc: ["bloc"], noBloc: [], byBoat: ["time"], noBoat: [], atSea: ["n"],
    waiting: [], boats: ["free", "total"], train: [], dockFull: [], paramount: [], list: [], young: ["days", "now"], sandugoYoung: ["days", "now"], met: ["days"], notMet: [],
  },
  level: { badge: ["level"], title: ["level"], renown: ["renown"], next: ["left", "level"], max: [], up: ["level"], reward: ["reward"], needs: ["level"], advisor: ["barangay"], news: ["barangay", "level"] },
  visit: {
    button: [], back: [], title: ["barangay"], relation: ["trust", "grudge", "influence"], actions: [], raidPreview: ["direction", "cover"], covered: [], uncovered: [],
    confirm: [], preview: [], cancel: [], readOnly: [], north: [], south: [], east: [], west: [], ai: [], defenseLabel: [], shoreline: ["covered", "points"], defenseTip: [],
  },
  rank: {
    title: [], open: [], renown: [], defended: [], aklat: [], renownHint: [], defendedHint: [], aklatHint: [], you: [], toPass: ["n", "datu"], top: [], up: ["rank"],
    unknown: [], close: [], rank: ["rank"],
  },
  day: { araw: ["n"], on: ["n"], day: [], night: [], tip: ["phase", "n"] },
  offer: {
    coastal: ["barangay", "give", "want"], upriver: ["barangay", "give", "want"], hungry: ["barangay", "give"], flooded: ["barangay", "give"], plain: ["barangay", "give", "want"],
    deal: ["give", "want"], worth: ["give", "want"], worthTip: [], accept: [], decline: [], youGive: ["amount", "name", "have"], need: ["amount", "name"], paused: [], pausedMore: ["barangay"], sailing: ["barangay"], docked: ["barangay", "time"],
  },
  pills: {
    minimize: [], expand: [], raid: [], fire: [], hunger: [], typhoon: [], eclipse: [], tikbalang: [], sickness: [], overcrowded: [], damaged: [], pest: [], offer: [], choice: [],
    expedition: [], prank: [], sailing: [],
  },
  routeBreak: { noPath: [], forest: [], balete: [], river: [], building: [], label: [] },
  tradeGoods: { salt: [], food: [], rice: [], wood: [], gold: [], wine: [], "dried-fish": [], "fish-paste": [], "root-crops": [], hardwood: [] },
  save: {
    button: [], title: [], exportHint: [], copy: [], copied: [], download: [], importTitle: [], importHint: [], file: [], load: [], bad: [], confirmTitle: [],
    confirmText: ["current", "currentDay", "imported", "importedDay"], replace: [], cancel: [], loaded: [], close: [],
  },
  report: { button: [], title: [], what: [], expected: [], note: [], share: [], copy: [], copied: [], github: [], githubNote: [], pasteSave: [], close: [] },
  version: { label: ["version"] },
  defense: {
    map: [], mapOn: [], mapTip: [], legend: ["covered", "total"], landing: [], watched: [], unwatched: [], placing: ["covered", "total", "left"], placingNone: [], placingKuta: ["n"], noShore: [],
    warnWatched: [], warnUnwatched: [], showMe: [], close: [],
    raidTitle: ["time"], raidLands: ["datu", "barangay", "direction"], raidUnknown: ["datu", "barangay"], raidRally: ["n"], raidNoWarriors: [],
    wonWatched: [], won: [], lateUnwatched: ["direction"], unwatchedReason: ["direction"], late: [], lostWatched: [], outnumbered: [], sheltered: [],
    callHelp: [], callHelpTip: [], called: [], callOverused: [], noAllies: [], callEveryone: [], callEveryoneTip: ["called", "home"], calledEveryone: [],
    legendTitle: [], legendOpen: [], legendCovered: [], legendRange: [], legendLanding: [], legendTap: [],
    tipOpen: [], tipCovered: [], tipRange: [], tipLanding: [],
  },
  food: { variety: ["n", "total"], varietyTip: [], monotony: [], kept: ["ground", "fresh", "live", "preserved"], spoils: [], roughSeas: [], eatingRice: [] },
  pista: {
    title: [], intro: [], occasion: [], harvest: [], victory: [], marriage: [], peace: [], mourning: [], hold: ["cost"], raid: [], hunger: [], cooldown: ["time"], cost: [],
    joy: ["happiness", "time"], guests: ["n"], held: ["occasion", "renown"], wine: ["wine"], brew: ["n", "cost"],
  },
  kaingin: { soil: ["percent"], tired: [], rest: [] },
  battle: {
    brokeLosses: ["side", "how"], brokeLeader: ["side", "how"], attackers: [], defenders: [], byBoat: [], byLand: [], ours: ["wounded", "fallen", "captured"], theirs: ["wounded", "fallen", "captured"],
    woundedRest: [], ransomOffer: ["barangay", "count"], ransomButton: ["cost"], theirCaptives: ["barangay", "count"], fled: [],
  },
  peace: {
    title: [], intro: [], step1: [], elder: [], babaylan: [], datu: ["datu"], chance: ["percent"], noElder: [], noBabaylan: [], noDatu: [], retry: ["time"], mediated: [], step2: [],
    theyAsk: ["barangay", "price"], weAsk: ["price"], pay: ["price"], offerLess: ["price"], ask: ["price"], askLess: ["price"], paid: [], together: [], step3: [], sandugo: ["cost"], pista: ["cost"],
    marriage: ["cost"], unpaid: [], betrayal: [], none: [],
  },
  feud: { title: [], theyOwe: ["barangay", "dead", "time"], weOwe: ["barangay", "dead", "time"], between: ["barangay", "other", "time"], heat: [], cools: [], none: [], peace: ["barangay"] },
  bayanihan: { move: [], cost: ["n"], helpers: ["n"], busy: [] },
  hud: {
    more: [], moreTitle: [], nameTip: ["name", "ruler"], people: ["n", "room"], working: ["working", "free"], sick: ["n"], warriors: ["n", "cap"],
    warriorsTip: ["perKuta", "percent"], toArms: ["called", "home"], toArmsAll: ["called"], toArmsShort: [], season: ["name", "time"],
  },
  ruler: { label: [], woman: [], man: [], changeOnce: [], changed: [], honorific: ["term"], honorificTip: [] },
  gather: { food: [], foodLabel: ["amount"], wood: [], woodLabel: ["amount"] },
  howToGet: { food: [], rice: [], wood: [], gold: [], salt: [], wine: [], empty: [] },
  tutorial: { paused: [] },
  performance: { label: [], tip: [], auto: [], on: [], off: [] },
  persist: { inApp: [], copyLink: [], copied: [], exportHint: [], noStorage: [], broken: [], dismiss: [] },
  pests: { rats: ["amount"], locustComing: ["time"], locust: ["time"], boar: [] },
  stockpile: { label: [], tip: ["cap"], over: ["cap", "percent"], stop: ["stop"], stopLabel: [] },
  healing: { inside: ["n"], others: ["n"], none: [], home: ["n"], badge: ["n"] },
  classes: { nobility: [], warrior: [], commoner: [], dependent: [], general: [] },
  kamalig: { level: ["level", "max"], badge: ["level"], stores: ["amount"], holds: ["rice", "food", "salt"], upgrade: ["level"], top: [], cost: ["cost"], damaged: [], full: [], fullTip: [] },
  notices: {
    more: ["n"], moreLabel: ["n"], soon: [], list: [], dismiss: [], show: [], eclipse: [], tikbalang: [], offer: ["barangay"], choice: [], expedition: ["barangay"], sailing: [],
    prank: [], mourning: ["time"], embargo: ["names"], tradePaused: [], blessings: ["names"], status: [], tired: [],
  },
  expedition: {
    watch: [], skip: [], back: [], next: [], trade: ["barangay"], raid: ["barangay"], raidIn: ["barangay"], arrive: [], walk: [], datu: [], return: [], march: [], clash: [],
    loot: [], retreat: [], leave: [], report: [], won: [], lost: [], youWon: [], youLost: [], sides: ["attackers", "defenders"], chance: ["percent"],
    losses: ["attackers", "defenders"], kuta: ["bonus", "cover"], covered: [], late: ["n"], allies: ["names"], loot2: ["goods"], gave: ["gave", "got"], named: ["names"],
    fell: ["name"], capped: ["shown", "total"], arrived: ["barangay"], sailing: ["barangay", "time"], recent: [], none: [], close: [],
  },
  doors: { blocked: ["building"], plaza: [], joinHouse: ["percent"], housesNear: ["n"], moodTip: [] },
  events: { eclipse: [], gong: [], gongs: ["taps", "needed"], beat: [], hold: [], holdTip: [], moonBack: ["percent"], helping: ["n"], eclipseWon: ["favor", "gold"], eclipseLost: ["rice"], tikbalang: ["n"], right: [], wrong: ["time"], sarimanok: ["gift"] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type GameText = { [G in keyof typeof GAME_TEXT]: { [K in keyof (typeof GAME_TEXT)[G]]: Localized } };

export function validateGameText(raw: unknown, file = "ui.json"): GameText {
  if (!isObject(raw)) throw new Error(`${file}: must be a JSON object`);
  for (const [group, keys] of Object.entries(GAME_TEXT)) {
    const g = raw[group];
    if (!isObject(g)) throw new Error(`${file}: missing "${group}"`);
    for (const [key, vars] of Object.entries(keys as Record<string, readonly string[]>)) {
      const text = localized(g[key], `${file}: ${group}.${key}`);
      for (const l of LANGS) {
        for (const name of placeholders(text[l])) if (!vars.includes(name)) throw new Error(`${file}: ${group}.${key} has no {${name}}`);
      }
    }
  }
  return raw as unknown as GameText;
}

export interface UiContent {
  help: Record<Lang, HelpDoc>;
  advisor: AdvisorDef;
  title: TitleDef;
  names: NameLists;
  game: GameText;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

function localized(v: unknown, where: string): Localized {
  if (!isObject(v)) throw new Error(`${where} needs text for ${LANGS.join(" and ")}`);
  for (const l of LANGS) if (!isText(v[l])) throw new Error(`${where} is missing "${l}" text`);
  return v as Localized;
}

/** Placeholders like {building} used in a piece of text. */
export const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

/** Replaces {name} with vars[name]; unknown placeholders stay as they are. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const HELP_VARS = ["riceEaten", "gatherPerClick"];
/** Numbers the help text may mention, taken from the rules so they never go stale. */
export const helpVars = (content: Content) => ({
  riceEaten: content.rules.foodEatenPerVillagerPerSecond,
  gatherPerClick: content.rules.gatherPerClick,
});

export function validateHelp(raw: unknown, file = "help"): HelpDoc {
  if (!isObject(raw)) throw new Error(`${file}: must be a JSON object`);
  if (!(LANGS as readonly unknown[]).includes(raw.lang)) throw new Error(`${file}: "lang" must be one of ${LANGS.join(", ")}`);
  if (!isText(raw.label)) throw new Error(`${file}: "label" must be a non-empty string`);
  if (!isObject(raw.ui) || !["title", "close", "language"].every((k) => isText((raw.ui as Record<string, unknown>)[k]))) {
    throw new Error(`${file}: "ui" needs "title", "close" and "language"`);
  }
  if (!Array.isArray(raw.sections) || raw.sections.length === 0) throw new Error(`${file}: needs at least one section`);
  raw.sections.forEach((s, i) => {
    const where = `${file}: sections[${i}]`;
    if (!isObject(s) || !isText(s.id) || !isText(s.icon) || !isText(s.title)) throw new Error(`${where} needs "id", "icon" and "title"`);
    if (!Array.isArray(s.art) || !s.art.every(isText)) throw new Error(`${where}: "art" must be a list of emoji`);
    if (!Array.isArray(s.body) || s.body.length === 0 || !s.body.every(isText)) throw new Error(`${where}: "body" needs at least one paragraph`);
    for (const p of s.body as string[]) {
      for (const name of placeholders(p)) if (!HELP_VARS.includes(name)) throw new Error(`${where}: unknown placeholder {${name}}`);
    }
  });
  return raw as unknown as HelpDoc;
}

const LINE_VARS: Record<TriggerId, string[]> = {
  "raid-warning": ["neighbor", "datu", "seconds", "direction"],
  "blood-debt": [],
  "event-fire": [],
  "food-low-start": [],
  "rice-low": ["seconds"],
  "rice-full": [],
  "bantayan-shore": [],
  "defense-rework": [],
  "food-workers": ["farmers", "villagers"],
  "event-typhoon": ["seconds"],
  "event-sickness": [],
  "first-offer": ["neighbor", "datu", "give", "want", "gold"],
  "salt-offer": ["neighbor", "datu"],
  "trade-offer": ["neighbor", "datu"],
  "refused-raids": ["neighbor", "datu"],
  unlocked: ["building"],
  unstaffed: ["building"],
  "no-path": ["building"],
  "old-paths": ["building"],
  roads: ["percent"],
  borrowing: ["building"],
  "forest-angry": [],
  "forest-restless": [],
  dambana: [],
  aklat: [],
  idle: [],
};

export function validateAdvisor(raw: unknown, buildingIds: string[], file = "advisor"): AdvisorDef {
  if (!isObject(raw)) throw new Error(`${file}: must be a JSON object`);
  if (!isText(raw.name) || !isText(raw.portrait)) throw new Error(`${file}: needs "name" and "portrait"`);
  localized(raw.title, `${file}: title`);
  if (!isObject(raw.ui)) throw new Error(`${file}: missing "ui"`);
  for (const k of ["skip", "dismiss", "step"]) localized(raw.ui[k], `${file}: ui.${k}`);
  if (!Array.isArray(raw.tutorial)) throw new Error(`${file}: "tutorial" must be a list`);
  const ids = new Set<string>();
  const unique = (id: unknown, where: string) => {
    if (!isText(id)) throw new Error(`${where} needs an "id"`);
    if (ids.has(id)) throw new Error(`${where}: id "${id}" is used twice`);
    ids.add(id);
  };
  raw.tutorial.forEach((s, i) => {
    const where = `${file}: tutorial[${i}]`;
    if (!isObject(s)) throw new Error(`${where} must be an object`);
    unique(s.id, where);
    localized(s.text, `${where}.text`);
    const d = s.done;
    const ids = (v: unknown) => (Array.isArray(v) ? v : [v]);
    if (isObject(d) && "event" in d) {
      if (!(TUTORIAL_EVENTS as readonly unknown[]).includes(d.event)) throw new Error(`${where}: unknown event "${String(d.event)}"`);
    } else if (isObject(d) && "built" in d) {
      for (const id of ids(d.built)) if (!buildingIds.includes(id as string)) throw new Error(`${where}: unknown building "${String(id)}"`);
    } else if (isObject(d) && "foraged" in d) {
      if (!Number.isInteger(d.foraged) || (d.foraged as number) < 1) throw new Error(`${where}: "foraged" must be a whole number >= 1`);
    } else if (!(isObject(d) && (d.clearing === true || d.offerAccepted === true))) {
      throw new Error(`${where}: "done" needs an "event", a "built" building id, "foraged", "clearing" or "offerAccepted"`);
    }
    const tg = s.target;
    if (tg !== undefined) {
      const ok =
        isObject(tg) &&
        ((tg.gather === "food" || tg.gather === "wood") || ("card" in tg && ids(tg.card).every((id) => buildingIds.includes(id as string))) || tg.tile === "forest" || tg.offer === true);
      if (!ok) throw new Error(`${where}: "target" must be a gather button, a known building card, a forest tile or the offer`);
    }
  });
  if (!Array.isArray(raw.lines)) throw new Error(`${file}: "lines" must be a list`);
  raw.lines.forEach((line, i) => {
    const where = `${file}: lines[${i}]`;
    if (!isObject(line)) throw new Error(`${where} must be an object`);
    unique(line.id, where);
    if (!(TRIGGERS as readonly unknown[]).includes(line.trigger)) throw new Error(`${where}: unknown trigger "${String(line.trigger)}"`);
    const text = localized(line.text, `${where}.text`);
    if (line.max !== undefined && (!Number.isInteger(line.max) || (line.max as number) < 1 || (line.max as number) > 3)) {
      throw new Error(`${where}: "max" must be 1, 2 or 3`);
    }
    const allowed = LINE_VARS[line.trigger as TriggerId];
    for (const l of LANGS) {
      for (const name of placeholders(text[l])) {
        if (!allowed.includes(name)) throw new Error(`${where}: trigger "${String(line.trigger)}" has no {${name}}`);
      }
    }
  });
  return raw as unknown as AdvisorDef;
}

export function validateTitle(raw: unknown, file = "title"): TitleDef {
  if (!isObject(raw) || !isObject(raw.links) || !isObject(raw.text)) throw new Error(`${file}: needs "links" and "text"`);
  for (const k of ["source", "contributors", "support"]) {
    const url = raw.links[k];
    if (typeof url !== "string" || (url !== "" && !/^https:\/\//.test(url))) throw new Error(`${file}: links.${k} must be an https:// link or ""`);
  }
  if (!isText(raw.links.source)) throw new Error(`${file}: links.source is required`);
  for (const k of TITLE_TEXT) localized(raw.text[k], `${file}: text.${k}`);
  return raw as unknown as TitleDef;
}

export function validateNames(raw: unknown, file = "names"): NameLists {
  if (!isObject(raw)) throw new Error(`${file}: must be a JSON object`);
  for (const k of ["datu", "barangay"]) {
    const list = raw[k];
    if (!Array.isArray(list) || list.length === 0 || !list.every((n) => isText(n) && n.length <= 30)) {
      throw new Error(`${file}: "${k}" needs at least one name of at most 30 characters`);
    }
  }
  return raw as unknown as NameLists;
}

/** A random pick from each list (UI only: the engine's own randomness stays seeded). */
export function randomNames(names: NameLists, random: () => number = Math.random): { datu: string; name: string } {
  const pick = (l: string[]) => l[Math.floor(random() * l.length) % l.length];
  return { datu: pick(names.datu), name: pick(names.barangay) };
}

export function buildUiContent(
  helpFiles: Record<string, unknown>,
  rawAdvisor: unknown,
  content: Content,
  rawTitle: unknown,
  rawNames: unknown,
  rawGameText?: unknown,
): UiContent {
  const docs = Object.entries(helpFiles).map(([file, raw]) => validateHelp(raw, file));
  const help = {} as Record<Lang, HelpDoc>;
  for (const d of docs) {
    if (help[d.lang]) throw new Error(`help: two files for "${d.lang}"`);
    help[d.lang] = d;
  }
  for (const l of LANGS) if (!help[l]) throw new Error(`help: missing content/help/${l}.json`);
  // Translations must cover the same sections, so switching language never hides one.
  const order = help.en.sections.map((s) => s.id).join(",");
  for (const l of LANGS) {
    if (help[l].sections.map((s) => s.id).join(",") !== order) throw new Error(`help: ${l}.json must have the same sections as en.json, in order`);
  }
  return {
    help,
    advisor: validateAdvisor(rawAdvisor, content.buildings.map((b) => b.id)),
    title: validateTitle(rawTitle),
    names: validateNames(rawNames),
    game: validateGameText(rawGameText),
  };
}

export function loadUiContent(content: Content): UiContent {
  const help = import.meta.glob("../../content/help/*.json", { eager: true, import: "default" });
  const advisor = import.meta.glob("../../content/advisor.json", { eager: true, import: "default" });
  const title = import.meta.glob("../../content/title.json", { eager: true, import: "default" });
  const names = import.meta.glob("../../content/names.json", { eager: true, import: "default" });
  const game = import.meta.glob("../../content/ui.json", { eager: true, import: "default" });
  return buildUiContent(help, Object.values(advisor)[0], content, Object.values(title)[0], Object.values(names)[0], Object.values(game)[0]);
}
