// Tests du vrai ui.js avec DOM, Canvas, WebGL et Web Audio simulés.
// Cela ne constitue pas un test dans un vrai navigateur.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "..");
let passed = 0;
let failed = 0;
function ok(condition, label) {
  if (condition) passed += 1;
  else { failed += 1; console.error("ECHEC: " + label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, label + " (attendu=" + JSON.stringify(expected) + " reçu=" + JSON.stringify(actual) + ")");
}

class ClassList {
  constructor() { this.values = new Set(); }
  add(name) { this.values.add(name); }
  remove(name) { this.values.delete(name); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const value = force === undefined ? !this.values.has(name) : !!force;
    if (value) this.values.add(name); else this.values.delete(name);
    return value;
  }
}
class Element {
  constructor(id, tagName = "div") {
    this.id = id || "";
    this.tagName = tagName.toUpperCase();
    this.classList = new ClassList();
    this.listeners = new Map();
    this.children = [];
    this.style = {};
    this.attributes = {};
    this.textContent = "";
    this.innerHTML = "";
    this.value = "";
    this.disabled = false;
    this.width = id === "vision-canvas" ? 384 : 300;
    this.height = id === "vision-canvas" ? 216 : 150;
    this.context = {
      imageSmoothingEnabled: true,
      fillStyle: "",
      fillRect() {},
      clearRect() {},
      drawImage() {}
    };
  }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }
  removeEventListener() {}
  dispatch(type, event = {}) {
    event.target = event.target || this;
    event.preventDefault = event.preventDefault || (() => {});
    event.stopPropagation = event.stopPropagation || (() => {});
    (this.listeners.get(type) || []).slice().forEach((listener) => listener(event));
  }
  querySelector(selector) {
    const key = "query:" + selector;
    if (!this[key]) this[key] = new Element(null, selector === "small" ? "small" : "span");
    return this[key];
  }
  appendChild(child) { this.children.push(child); return child; }
  insertBefore(child) { this.children.unshift(child); return child; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getContext(type) { return type === "2d" ? this.context : null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  setPointerCapture() {}
}

const elements = new Map();
function byId(id) {
  if (!elements.has(id)) elements.set(id, new Element(id));
  return elements.get(id);
}
const documentBody = new Element("body", "body");
global.document = {
  body: documentBody,
  pointerLockElement: null,
  getElementById: byId,
  createElement: (tag) => new Element(null, tag),
  addEventListener() {},
  exitPointerLock() { this.pointerLockElement = null; }
};
global.window = {
  innerWidth: 1280,
  innerHeight: 720,
  addEventListener() {},
  removeEventListener() {}
};
const storage = new Map();
global.localStorage = {
  getItem: (key) => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key)
};
global.requestAnimationFrame = () => 1;
global.setTimeout = () => 1;
global.clearTimeout = () => {};
global.THREE = undefined; // Le catch WebGL de ui.js est exercé, aucun rendu réel.
global.GalliaAudio = {
  start() {}, play() {}, setEnabled() {}, musicState() {}
};

const shared = path.join(root, "mission-3-45min", "js");
const da = require(path.join(shared, "da.js"));
global.DA = da.DA;
global.px = da.px;
global.pxDither = da.pxDither;
global.pixelLine = da.pixelLine;
global.pixelTexture = da.pixelTexture;
global.daTextures = da.daTextures;
global.daHumanoidTexture = da.daHumanoidTexture;
global.daNoise = da.daNoise;
global.GalliaLogic = require(path.join(shared, "logic.js"));
global.GalliaEngine = require(path.join(shared, "engine.js"));
global.GalliaRuntime = require(path.join(shared, "runtime.js"));
const content = require(path.join(shared, "mission-3-content.js"));
vm.runInThisContext(fs.readFileSync(path.join(shared, "ui.js"), "utf8") + "\n;globalThis.__GalliaUI = GalliaUI;", { filename: "ui.js" });
const instance = global.__GalliaUI.boot(content);
const game = instance.game;

// Démarrage tactile réel via le handler du menu, avec le runtime et le contenu M3.
byId("mobile-game").dispatch("click");
eq(game.tactile, true, "menu tactile : mode tactile actif");
eq(game.mode, "playing", "menu tactile : mission démarrée");
eq(byId("touch-controls").classList.contains("hidden"), false, "menu tactile : commandes visibles");
eq(byId("start-overlay").classList.contains("hidden"), true, "menu tactile : pas d'overlay souris");

// Pause puis retour au checkpoint : régression du handler reset-position.
byId("touch-pause").dispatch("pointerdown", { pointerId: 1 });
eq(game.mode, "paused", "pause tactile active");
eq(byId("touch-controls").classList.contains("hidden"), true, "pause tactile : commandes masquées");
const deaths = game.deaths;
game.player.hp = 1;
byId("reset-position").dispatch("click");
eq(game.mode, "playing", "reset tactile : jeu repris");
eq(game.player.hp, game.player.maxHp, "reset tactile : vie restaurée");
eq(game.deaths, deaths, "reset tactile : aucune mort comptée");
eq(byId("pause-screen").classList.contains("hidden"), true, "reset tactile : pause masquée");
eq(byId("touch-controls").classList.contains("hidden"), false, "reset tactile : commandes réaffichées");
eq(byId("start-overlay").classList.contains("hidden"), true, "reset tactile : overlay souris toujours masqué");

// Vision M3 pilotée par les vrais handlers : aucun objectif avant la dernière ligne.
instance.startGame(null, true);
game.vision("galerie");
eq(game.mode, "vision", "vision tactile : mode vision");
eq(byId("touch-controls").classList.contains("hidden"), true, "vision tactile : commandes masquées");
eq(game.objectiveDone("galerie"), false, "vision tactile : objectif initial absent");
const lineCount = content.visions.galerie.lines.length;
for (let line = 0; line < lineCount - 1; line += 1) {
  byId("vision-next").dispatch("click");
  eq(game.objectiveDone("galerie"), false, "vision tactile : objectif absent après la ligne " + (line + 1));
}
byId("vision-next").dispatch("click");
eq(game.mode, "playing", "vision tactile : retour au jeu après la dernière ligne");
eq(game.objectiveDone("galerie"), true, "vision tactile : approche validée seulement à la fin");
eq(byId("touch-controls").classList.contains("hidden"), false, "vision tactile : commandes réaffichées");

// Repli PC sans WebGL : l'overlay de reprise reste visible, les commandes tactiles non.
instance.startGame(null, false);
eq(game.tactile, false, "menu PC : mode souris/clavier");
eq(game.mode, "playing", "menu PC : mission démarrée sans WebGL simulé");
eq(byId("start-overlay").classList.contains("hidden"), false, "menu PC sans pointer lock : reprise visible");
eq(byId("touch-controls").classList.contains("hidden"), true, "menu PC : commandes tactiles masquées");
byId("touch-pause").dispatch("pointerdown", { pointerId: 2 });
byId("reset-position").dispatch("click");
eq(game.mode, "playing", "reset PC : jeu repris");
eq(byId("start-overlay").classList.contains("hidden"), false, "reset PC sans pointer lock : reprise toujours visible");
eq(byId("touch-controls").classList.contains("hidden"), true, "reset PC : pas de commandes tactiles");

if (failed) {
  console.error("UI " + passed + "/" + (passed + failed) + " · " + failed + " échec(s)");
  process.exitCode = 1;
} else {
  console.log("UI " + passed + "/" + (passed + failed) + " · DOM/Canvas/Web Audio simulés · THREE absent · repli sans WebGL");
}
