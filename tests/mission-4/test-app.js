"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../../mission-4-cite-noire/vendor/three.r128.min.js");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");
const Game = require("../../mission-4-cite-noire/js/game.js");
const Input = require("../../mission-4-cite-noire/js/input.js");
const Audio = require("../../mission-4-cite-noire/js/audio.js");
const DA = require("../../mission-4-cite-noire/js/da.js");
const Textures = require("../../mission-4-cite-noire/js/textures.js");
const World = require("../../mission-4-cite-noire/js/world.js");
const Entities = require("../../mission-4-cite-noire/js/entities.js");
const App = require("../../mission-4-cite-noire/js/app.js");
const { FakeTarget, FakeStorage, createInputFixture } = require("./helpers/fake-input-dom.js");
const { createFakeDocument } = require("./helpers/fake-canvas.js");

let passed = 0;
const failures = [];
const proof = { checks: {}, screens: [], resetChecks: 0 };
const tests = [];
function test(name, callback) { tests.push({ name, callback }); }
function sample(overrides = {}) {
  return App.copySample({ ...overrides, actions: { ...(overrides.actions || {}) } });
}
function close(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

class FakeUI {
  constructor() {
    this.calls = [];
    this.screen = null;
    this.handlers = null;
    this.focusAction = null;
    this.notifications = [];
    this.journal = [];
    this.dialogue = null;
    this.bindings = null;
    this.hud = null;
    this.complete = null;
    this.touchVisible = false;
    this.inputMode = null;
    this.continueAvailable = null;
    this.debugVisible = false;
    this.fatal = null;
    this.damage = 0;
    this.options = null;
    this.audioOptions = null;
    this.comfort = null;
    this.disposed = false;
  }
  record(name, value) { this.calls.push({ name, value }); }
  bind(handlers) { this.handlers = handlers; this.record("bind"); return this; }
  setInputMode(mode) { this.inputMode = mode; }
  applyComfortOptions(options) { this.comfort = { ...options }; }
  writeOptionsForm(options, audio) { this.options = { ...options }; this.audioOptions = { ...audio }; }
  setContinueAvailable(value) { this.continueAvailable = Boolean(value); }
  showScreen(name) { this.screen = name; proof.screens.push(name); }
  setTouchVisible(value) { this.touchVisible = Boolean(value); }
  focusFirst(name) { this.record("focus", name); }
  moveFocus(name, direction) { this.record("moveFocus", { name, direction }); return true; }
  confirmFocused() {
    if (!this.focusAction || !this.handlers || typeof this.handlers[this.focusAction] !== "function") return false;
    this.handlers[this.focusAction]();
    this.focusAction = null;
    return true;
  }
  renderJournal(entries) { this.journal = entries.map((entry) => ({ ...entry })); }
  renderDialogue(dialogue, selectedIndex) { this.dialogue = dialogue ? { ...dialogue, selectedIndex } : null; }
  renderBindings(bindings, remapping) { this.bindings = { bindings: JSON.parse(JSON.stringify(bindings)), remapping }; }
  updateHUD(hud) { this.hud = JSON.parse(JSON.stringify(hud)); }
  updateComplete(hud) { this.complete = { playTime: hud.playTime, deaths: hud.deaths }; }
  renderNotifications(items) { this.notifications = items.map((item) => ({ ...item })); }
  setDamageFlash(value) { this.damage = value; }
  setDebugVisible(value) { this.debugVisible = Boolean(value); }
  updateDebug(snapshot) { this.debug = snapshot; }
  showFatalError(error) { this.fatal = error && error.message ? error.message : String(error); this.screen = "boot"; }
  dispose() { this.disposed = true; }
}

class FakeAudio {
  constructor() {
    this.settings = { ...Audio.DEFAULT_SETTINGS };
    this.context = { currentTime: 12.5 };
    this.unlocked = false;
    this.unlockCalls = 0;
    this.riteCalls = 0;
    this.events = [];
    this.updates = [];
    this.musicStates = [];
    this.disposed = false;
  }
  setSettings(partial) { this.settings = { ...this.settings, ...partial }; return { ...this.settings }; }
  async unlock() { this.unlockCalls += 1; this.unlocked = true; return true; }
  setMusicState(state) { this.musicStates.push(state); return true; }
  update(frame) { this.updates.push(frame); return { scheduled: 0 }; }
  handleEvents(events) { this.events.push(...events.map((event) => ({ ...event }))); return events.length; }
  playRite() { this.riteCalls += 1; return true; }
  getStats() { return { unlocked: this.unlocked, riteCalls: this.riteCalls }; }
  dispose() { this.disposed = true; }
}

function fixture(options = {}) {
  const storage = options.storage || new FakeStorage();
  const inputFixture = createInputFixture(Input, { storage, mode: options.inputMode || "pc" });
  const { input, document, window, canvas } = inputFixture;
  canvas.clientWidth = 1280;
  canvas.clientHeight = 720;
  window.innerWidth = 1280;
  window.innerHeight = 720;
  window.devicePixelRatio = 1;
  canvas.pointerLockRequests = 0;
  if (options.pointerLock !== false) {
    canvas.requestPointerLock = () => {
      canvas.pointerLockRequests += 1;
      document.pointerLockElement = canvas;
      document.dispatch("pointerlockchange");
      return Promise.resolve();
    };
  }
  const game = options.game || new Game.Mission4Game({ storage, mode: "menu" });
  const audio = options.audio || new FakeAudio();
  const ui = options.ui || new FakeUI();
  const scene = options.scene || new THREE.Scene();
  const camera = options.camera || new THREE.PerspectiveCamera(72, 1280 / 720, 0.05, 180);
  if (camera.parent !== scene) scene.add(camera);
  const renderer = options.renderer || {
    renderCalls: 0,
    sizes: [],
    setSize(width, height) { this.sizes.push([width, height]); },
    render() { this.renderCalls += 1; },
    dispose() { this.disposed = true; }
  };
  const app = new App.Mission4Application({
    root: null,
    document,
    window,
    storage,
    game,
    input,
    audio,
    ui,
    renderer,
    scene,
    camera,
    canvas,
    world: options.world || null,
    entities: options.entities || null,
    pipeline: options.pipeline || null,
    inputMode: options.inputMode || "pc",
    audioSettings: options.audioSettings,
    requestAnimationFrame: options.requestAnimationFrame || null,
    cancelAnimationFrame: options.cancelAnimationFrame || null
  });
  app.init();
  return { app, game, input, audio, ui, renderer, scene, camera, canvas, document, window, storage, ...inputFixture };
}

function start(f) {
  assert.equal(f.app.startNewGame(), true);
  f.game.consumeEvents();
  f.app.lastEvents = [];
  return f;
}

function saveFixture(state) {
  const storage = new FakeStorage();
  storage.setItem(Game.SAVE_KEY, Core.serializeSave(state));
  return storage;
}

test("l’initialisation affiche le menu sans activer le gameplay ni l’audio", () => {
  const f = fixture();
  assert.equal(f.game.mode, "menu");
  assert.equal(f.ui.screen, "menu");
  assert.equal(f.input.gameplayActive, false);
  assert.equal(f.ui.touchVisible, false);
  assert.equal(f.ui.continueAvailable, false);
  assert.equal(f.audio.unlockCalls, 0);
  assert.equal(f.camera.parent, f.scene);
  close(f.camera.aspect, 1280 / 720);
  assert.deepEqual(f.renderer.sizes.at(-1), [1280, 720]);
  assert.equal(f.ui.fatal, null);
  proof.checks.init = { screen: f.ui.screen, cameraInScene: f.camera.parent === f.scene };
});

test("une frame de menu échantillonne une seule saisie et anime seulement la caméra", () => {
  const f = fixture();
  const before = f.camera.position.clone();
  const samples = f.input.stats.samples;
  const time = f.game.time;
  f.app.frame(1 / 60);
  assert.equal(f.input.stats.samples - samples, 1);
  assert.equal(f.renderer.renderCalls, 1);
  assert.equal(f.game.time, time);
  assert.equal(f.camera.position.distanceTo(before) > 0, true);
  assert.equal(f.audio.updates.length, 1);
});

test("une nouvelle partie démarre, sauvegarde, capture la souris et purge les actions de menu", () => {
  const f = fixture();
  f.input.pressed.add("Space");
  f.input.pressedActions.add("attack");
  f.input.lookDX = 99;
  assert.equal(f.app.startNewGame(), true);
  assert.equal(f.game.mode, "playing");
  assert.equal(f.ui.screen, "game");
  assert.equal(f.input.gameplayActive, true);
  assert.equal(f.game.hasSave(), true);
  assert.equal(f.canvas.pointerLockRequests, 1);
  assert.equal(f.input.pressed.size, 0);
  assert.equal(f.input.pressedActions.size, 0);
  assert.equal(f.input.lookDX, 0);
  assert.equal(f.game.state.player.hp, Core.PLAYER.maxHp);
});

test("une sauvegarde existante impose une confirmation avant écrasement", () => {
  const state = Core.createInitialState();
  state.playTime = 19;
  const f = fixture({ storage: saveFixture(state) });
  const original = f.storage.getItem(Game.SAVE_KEY);
  assert.equal(f.ui.continueAvailable, true);
  assert.equal(f.app.requestNewGame(), false);
  assert.equal(f.app.panel, "confirm-new");
  assert.equal(f.ui.screen, "confirm-new");
  assert.equal(f.storage.getItem(Game.SAVE_KEY), original);
  assert.equal(f.app.closePanel(), true);
  assert.equal(f.app.panel, null);
  assert.equal(f.app.requestNewGame(), false);
  assert.equal(f.app.startNewGame(), true);
  assert.equal(f.game.state.playTime, 0);
  assert.notEqual(f.storage.getItem(Game.SAVE_KEY), original);
});

test("continuer recharge les valeurs valides et refuse une sauvegarde corrompue", () => {
  const state = Core.createInitialState();
  state.playTime = 42;
  state.player.hp = 77;
  const f = fixture({ storage: saveFixture(state) });
  assert.equal(f.app.continueGame(), true);
  assert.equal(f.game.mode, "playing");
  assert.equal(f.game.state.playTime, 42);
  assert.equal(f.game.state.player.hp, 77);
  const badStorage = new FakeStorage();
  badStorage.setItem(Game.SAVE_KEY, "{cassé");
  const bad = fixture({ storage: badStorage });
  assert.equal(bad.ui.continueAvailable, false);
  bad.storage.setItem(Game.SAVE_KEY, "{cassé");
  assert.equal(bad.app.continueGame(), false);
  assert.equal(bad.game.mode, "menu");
  assert.equal(bad.app.lastEvents.some((event) => event.type === "load-error"), true);
});

test("Échap met en pause, fige le temps et reprend sans double toggle", () => {
  const f = start(fixture());
  f.app.frame(1 / 60, sample({ actions: { pause: true }, back: true, pressedCodes: ["Escape"] }));
  assert.equal(f.game.mode, "paused");
  assert.equal(f.ui.screen, "pause");
  assert.equal(f.input.gameplayActive, false);
  const time = f.game.time;
  f.app.frame(1 / 60, sample());
  assert.equal(f.game.time, time);
  f.app.frame(1 / 60, sample({ actions: { pause: true }, back: true, pressedCodes: ["Escape"] }));
  assert.equal(f.game.mode, "playing");
  assert.equal(f.ui.screen, "game");
  assert.equal(f.input.gameplayActive, true);
});

test("une perte inattendue du pointer lock pause et avale le prochain Échap", () => {
  const f = start(fixture());
  f.document.pointerLockElement = null;
  f.app.handlePointerLockChange(false);
  assert.equal(f.game.mode, "paused");
  assert.equal(f.app.suppressNextEscape, true);
  f.app.frame(1 / 60, sample({ actions: { pause: true }, back: true, pressedCodes: ["Escape"] }));
  assert.equal(f.game.mode, "paused");
  assert.equal(f.app.suppressNextEscape, false);
  f.app.frame(1 / 60, sample({ actions: { pause: true }, back: true, pressedCodes: ["Escape"] }));
  assert.equal(f.game.mode, "playing");
});

test("une sortie volontaire du pointer lock ne pause pas une seconde fois", () => {
  const f = start(fixture());
  f.app.intentionalPointerUnlock = true;
  f.document.pointerLockElement = null;
  f.app.handlePointerLockChange(false);
  assert.equal(f.game.mode, "playing");
  assert.equal(f.app.intentionalPointerUnlock, false);
});

test("le journal s’ouvre, relit une entrée et rend au gameplay", () => {
  const f = start(fixture());
  f.game.state.royalOrderRead = true;
  assert.equal(f.app.openJournal(), true);
  assert.equal(f.game.mode, "journal");
  assert.equal(f.ui.screen, "journal");
  assert.equal(f.ui.journal.some((entry) => entry.id === "ordre-royal"), true);
  assert.equal(f.ui.journal[0].text.includes("chevalier du roi") || f.ui.journal.some((entry) => entry.text.includes("chevalier du roi")), true);
  assert.equal(f.app.replayJournal("ordre-royal"), true);
  assert.equal(f.game.mode, "dialogue");
  assert.equal(f.game.getDialogue().kind, "journal");
  assert.equal(f.app.advanceDialogue(), true);
  assert.equal(f.game.mode, "journal");
  assert.equal(f.app.closeJournal(), true);
  assert.equal(f.game.mode, "playing");
});

test("les dialogues avancent, navigent parmi les choix et appliquent le choix", () => {
  const f = start(fixture());
  const data = Content.getRovanDialogue("prove", "caserne");
  f.game.openDialogue("rovan", data.context, data.beforeChoice, {
    choices: data.choices,
    choicePrompt: data.choicePrompt,
    endings: { prove: data.ending, king: Content.getRovanDialogue("king", "caserne").ending }
  });
  f.app.syncScreen(true);
  const total = f.game.getDialogue().total;
  for (let index = 1; index < total; index += 1) f.app.frame(1 / 60, sample({ confirm: true }));
  f.app.frame(1 / 60, sample({ confirm: true }));
  assert.equal(f.game.getDialogue().awaitingChoice, true);
  assert.equal(f.ui.dialogue.choices.length, 2);
  f.app.frame(1 / 60, sample({ navigation: ["down"] }));
  assert.equal(f.app.dialogueChoiceIndex, 1);
  f.app.frame(1 / 60, sample({ confirm: true }));
  assert.equal(f.game.dialogue.pendingChoice, "king");
  assert.equal(f.game.dialogue.awaitingChoice, false);
  assert.equal(f.game.getDialogue().choices.length, 0);
});

test("la mort affiche l’écran dédié et le respawn réinitialise la session visuelle", () => {
  const f = start(fixture());
  f.game.killPlayer("test-app");
  f.app.frame(1 / 60, sample());
  assert.equal(f.game.mode, "dead");
  assert.equal(f.ui.screen, "death");
  assert.equal(f.input.gameplayActive, false);
  assert.equal(f.app.respawn(), true);
  assert.equal(f.game.mode, "playing");
  assert.equal(f.ui.screen, "game");
  assert.equal(f.game.state.player.hp, Core.PLAYER.maxHp);
  assert.equal(f.game.state.deaths, 1);
  assert.equal(f.input.gameplayActive, true);
});

test("la fin affiche les statistiques puis retourne au menu", () => {
  const f = start(fixture());
  f.game.state.playTime = 123;
  f.game.emit({ type: "complete", ok: true });
  f.app.frame(1 / 60, sample());
  assert.equal(f.game.mode, "complete");
  assert.equal(f.ui.screen, "complete");
  assert.deepEqual(f.ui.complete, { playTime: 123, deaths: 0 });
  assert.equal(f.input.gameplayActive, false);
  f.app.frame(1 / 60, sample({ confirm: true }));
  assert.equal(f.game.mode, "menu");
  assert.equal(f.ui.screen, "menu");
});

test("les options sont bornées, appliquées à la caméra et persistées", () => {
  const f = fixture();
  assert.equal(f.app.openOptions(), true);
  assert.equal(f.ui.screen, "options");
  const result = f.app.applyOptions({
    game: { fov: 120, mouseSensitivity: 1, reduceMotion: true, subtitleScale: 9 },
    audio: { music: 2, effects: -1, ambience: 0.25, mono: true }
  });
  assert.equal(result.game.fov, 100);
  assert.equal(result.game.mouseSensitivity, 0.01);
  assert.equal(result.game.subtitleScale, 1.5);
  assert.equal(result.audio.music, 1);
  assert.equal(result.audio.effects, 0);
  assert.equal(result.audio.ambience, 0.25);
  assert.equal(result.audio.mono, true);
  assert.equal(f.camera.fov, 100);
  assert.equal(f.ui.comfort.reduceMotion, true);
  assert.equal(JSON.parse(f.storage.getItem(Game.OPTIONS_KEY)).fov, 100);
  assert.equal(JSON.parse(f.storage.getItem(App.AUDIO_SETTINGS_KEY)).music, 1);
  f.app.resetOptions();
  assert.equal(f.game.getOptions().fov, Game.DEFAULT_OPTIONS.fov);
  assert.equal(f.audio.settings.music, Audio.DEFAULT_SETTINGS.music);
});

test("le remappage capture une vraie touche, résout les conflits et persiste les commandes", () => {
  const f = fixture();
  f.app.openControls();
  assert.equal(f.app.remapBinding("jump"), true);
  assert.equal(f.input.remapping, "jump");
  f.document.dispatch("keydown", { code: "KeyJ" });
  f.document.dispatch("keyup", { code: "KeyJ" });
  assert.equal(f.input.remapping, null);
  assert.deepEqual(f.input.getBindings().jump, ["KeyJ"]);
  assert.deepEqual(f.input.getBindings().journal, ["Space"]);
  assert.deepEqual(JSON.parse(f.storage.getItem(Input.BINDINGS_KEY)).jump, ["KeyJ"]);
  assert.equal(f.ui.bindings.remapping, null);
  f.app.resetBindings();
  assert.deepEqual(f.input.getBindings().jump, ["Space"]);
  assert.deepEqual(f.input.getBindings().journal, ["KeyJ"]);
});

test("le mode tactile persiste, affiche les contrôles et transmet attaque et pause", () => {
  const f = fixture();
  assert.equal(f.app.setInputMode("touch"), "touch");
  assert.equal(f.storage.getItem(App.MODE_KEY), "touch");
  start(f);
  assert.equal(f.input.mode, "touch");
  assert.equal(f.ui.touchVisible, true);
  assert.equal(f.canvas.pointerLockRequests, 0);
  const attack = f.buttons.attack;
  attack.dispatch("pointerdown", { pointerId: 7, pointerType: "touch" });
  f.app.frame(1 / 60);
  attack.dispatch("pointerup", { pointerId: 7, pointerType: "touch" });
  assert.equal(f.app.lastEvents.some((event) => event.type === "attack"), true);
  assert.equal(f.input.getStats().activeTouchButtons, 0);
  f.buttons.pause.dispatch("pointerdown", { pointerId: 8, pointerType: "touch" });
  f.app.frame(1 / 60);
  f.buttons.pause.dispatch("pointerup", { pointerId: 8, pointerType: "touch" });
  assert.equal(f.game.mode, "paused");
  assert.equal(f.ui.touchVisible, false);
});

test("le déblocage audio est unique et applique les réglages et l’état musical", async () => {
  const f = fixture();
  const first = await f.app.unlockAudio();
  const second = await f.app.unlockAudio();
  assert.equal(first, true);
  assert.equal(second, true);
  assert.equal(f.audio.unlockCalls, 1);
  assert.equal(f.audio.unlocked, true);
  assert.deepEqual(f.audio.settings, f.app.audioSettings);
  assert.equal(f.audio.musicStates.length, 1);
});

test("le rite audio n’est joué qu’une fois et les événements sont consommés une fois", () => {
  const f = start(fixture());
  f.game.emit({ type: "rite-start", words: Core.RITUAL_WORDS }, false);
  f.app.frame(1 / 60, sample());
  assert.equal(f.audio.riteCalls, 1);
  assert.equal(f.audio.events.filter((event) => event.type === "rite-start").length, 1);
  assert.equal(f.app.lastEvents.filter((event) => event.type === "rite-start").length, 1);
  f.app.frame(1 / 60, sample());
  assert.equal(f.audio.riteCalls, 1);
  assert.equal(f.audio.events.filter((event) => event.type === "rite-start").length, 1);
  assert.equal(f.app.lastEvents.some((event) => event.type === "rite-start"), false);
});

test("F3, visibilité et perte de contexte ont des comportements distincts", () => {
  const f = start(fixture());
  f.app.frame(1 / 60, sample({ pressedCodes: ["F3"] }));
  assert.equal(f.app.debugVisible, true);
  assert.equal(f.ui.debugVisible, true);
  f.app.frame(1 / 60, sample({ pressedCodes: ["F3"] }));
  assert.equal(f.app.debugVisible, false);
  f.app.visibilityChange(true);
  assert.equal(f.game.mode, "paused");
  f.app.visibilityChange(false);
  assert.equal(f.game.mode, "paused");
  f.app.resumeGame();
  f.app.contextLost();
  assert.equal(f.game.mode, "paused");
  assert.equal(f.ui.notifications.some((item) => item.kind === "error"), true);
});

test("une erreur de rendu arrête la boucle et affiche une erreur sans la masquer", () => {
  const f = fixture();
  f.renderer.render = () => { throw new Error("WebGL factice indisponible"); };
  f.app.running = true;
  f.app.frame(1 / 60, sample());
  assert.equal(f.app.running, false);
  assert.equal(f.ui.fatal, "WebGL factice indisponible");
  assert.equal(f.ui.screen, "boot");
});

test("resetVisualSession ne resynchronise pas aveuglément à chaque frame", () => {
  let syncs = 0;
  const world = {
    dynamic: new Map(),
    hooks: [],
    sync() { syncs += 1; return { syncs }; }
  };
  const f = fixture({ world });
  const afterInit = syncs;
  f.app.frame(1 / 60, sample());
  assert.equal(syncs - afterInit, 1);
  start(f);
  const afterStart = syncs;
  f.app.frame(1 / 60, sample());
  assert.equal(syncs - afterStart, 1);
  const beforeZero = syncs;
  f.app.frame(0, sample());
  assert.equal(syncs, beforeZero);
  proof.resetChecks = syncs;
});

test("createBrowserApplication borne le pixel ratio et attache la caméra à la scène", () => {
  const storage = new FakeStorage();
  const inputFixture = createInputFixture(Input, { storage });
  const document = inputFixture.document;
  const canvas = inputFixture.canvas;
  document.getElementById = (id) => id === "game-canvas" ? canvas : null;
  const window = inputFixture.window;
  window.innerWidth = 1600;
  window.innerHeight = 900;
  window.devicePixelRatio = 4;
  const renderer = {
    outputEncoding: null,
    shadowMap: { enabled: true },
    setPixelRatio(value) { this.pixelRatio = value; },
    setSize(width, height) { this.size = [width, height]; },
    setClearColor(color) { this.clearColor = color; }
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 180);
  const game = new Game.Mission4Game({ storage, mode: "menu" });
  const app = App.createBrowserApplication({
    document,
    window,
    storage,
    canvas,
    renderer,
    scene,
    camera,
    pipeline: {},
    textures: {},
    world: { sync() {} },
    entities: {},
    game,
    input: inputFixture.input,
    audio: new FakeAudio(),
    ui: new FakeUI(),
    THREE
  });
  assert.equal(renderer.pixelRatio, 1.5);
  assert.deepEqual(renderer.size, [1600, 900]);
  assert.equal(renderer.outputEncoding, THREE.sRGBEncoding);
  assert.equal(renderer.shadowMap.enabled, false);
  assert.equal(renderer.clearColor.getHexString(), "050811");
  assert.equal(camera.parent, scene);
  assert.equal(app.camera, camera);
});

test("le respawn réinitialise le vrai monde Three.js, Rovan, les particules et la vue première personne", () => {
  const pipeline = new DA.DAPipeline({ THREE, document: createFakeDocument() });
  const textures = Textures.createTextures(pipeline);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1280 / 720, 0.05, 180);
  scene.add(camera);
  const world = new World.World({ scene, pipeline, textures });
  const storage = new FakeStorage();
  const game = new Game.Mission4Game({ storage, mode: "menu" });
  const entities = new Entities.Entities({ world, camera, state: game.state, bloodCount: 8, neutralCount: 4 });
  const f = fixture({ storage, game, scene, camera, world, entities, pipeline });
  start(f);
  const previousRovan = entities.rovan;
  world.doorOpen = 1;
  world.waterLevel = -1.05;
  world.valveWheel.rotation.z = 4;
  world.hooks.forEach((hook) => {
    hook.group.position.y = hook.loweredY;
    world.updateHookChain(hook);
    assert.equal(hook.links.filter((link) => link.visible).length, hook.links.length);
  });
  entities.rovan.active = true;
  entities.rovan.finished = true;
  entities.firstPerson.attack = { start: 0, step: 2, counter: true };
  entities.firstPerson.parryAt = game.time;
  entities.firstPerson.root.position.set(4, 5, 6);
  Object.values(entities.particles.pools).forEach((pool, poolIndex) => {
    pool.cursor = 3;
    pool.particles.forEach((particle, index) => {
      particle.life = 1 + index;
      particle.velocity.x = 9;
      pool.positions[index * 3 + 1] = poolIndex + index;
    });
  });
  assert.equal(f.game.killPlayer("test-reset-visuel"), true);
  assert.equal(f.app.respawn(), true);
  assert.equal(world.doorOpen, 0);
  assert.equal(world.waterLevel, 0.08);
  assert.equal(world.valveWheel.rotation.z, 0);
  world.hooks.forEach((hook) => {
    assert.equal(hook.group.position.y, hook.baseY);
    assert.equal(hook.links.filter((link) => link.visible).length, Math.ceil((hook.anchorY - hook.baseY) / hook.linkSpacing));
  });
  assert.notEqual(entities.rovan, previousRovan);
  assert.equal(entities.rovan.active, false);
  assert.equal(entities.rovan.finished, false);
  assert.equal(entities.firstPerson.attack, null);
  assert.equal(entities.firstPerson.parryAt, -999);
  assert.deepEqual(entities.firstPerson.root.position.toArray(), [0, 0, 0]);
  Object.values(entities.particles.pools).forEach((pool) => {
    assert.equal(pool.cursor, 0);
    pool.particles.forEach((particle, index) => {
      assert.equal(particle.life, 0);
      assert.equal(particle.velocity.x, 0);
      assert.equal(pool.positions[index * 3 + 1], -1000);
    });
  });
  proof.checks.visualReset = { world: world.stats, entities: entities.computeStats(), particles: 12 };
});

test("DomInterface active les boutons dont le handler est une fonction", () => {
  const ui = Object.create(App.DomInterface.prototype);
  const document = new FakeTarget("document");
  const window = new FakeTarget("window");
  const elements = {};
  ["mode-pc", "mode-touch", "options-apply", "debug-close", "new-game"].forEach((id) => { elements[id] = new FakeTarget(id); });
  const values = {
    "opt-sensitivity": "0.0022", "opt-fov": "72", "opt-subtitles": "1",
    "opt-music": "0.55", "opt-effects": "0.8", "opt-ambience": "0.45"
  };
  Object.entries(values).forEach(([id, value]) => { elements[id] = new FakeTarget(id); elements[id].value = value; });
  ["opt-parry-assist", "opt-reduce-damage", "opt-reduce-motion", "opt-reduced-violence", "opt-lantern", "opt-audio-enabled", "opt-audio-mono"].forEach((id) => {
    elements[id] = new FakeTarget(id); elements[id].checked = false;
  });
  document.getElementById = () => null;
  Object.assign(ui, { document, window, elements, listeners: [], textCache: new Map() });
  const calls = [];
  const handlers = {
    setInputMode: (mode) => calls.push(["mode", mode]),
    applyOptions: (value) => calls.push(["options", value.game.fov]),
    toggleDebug: (value) => calls.push(["debug", value]),
    requestNewGame: () => calls.push(["new"]),
    shouldCaptureKey: () => false,
    resize() {}, visibilityChange() {}, contextLost() {}, contextRestored() {}
  };
  ui.bind(handlers);
  elements["mode-pc"].dispatch("click");
  elements["mode-touch"].dispatch("click");
  elements["options-apply"].dispatch("click");
  elements["debug-close"].dispatch("click");
  elements["new-game"].dispatch("click");
  assert.deepEqual(calls, [["mode", "pc"], ["mode", "touch"], ["options", 72], ["debug", false], ["new"]]);
});

(async function run() {
  for (const { name, callback } of tests) {
    try {
      await callback();
      passed += 1;
      console.log(`PASS ${name}`);
    } catch (error) {
      failures.push({ name, message: error.message, stack: error.stack });
      console.error(`FAIL ${name}: ${error.message}`);
    }
  }
  const report = {
    suite: "mission-4-application",
    passed,
    failed: failures.length,
    total: passed + failures.length,
    mode: "PASS_SOFTWARE_ONLY",
    proof,
    limits: [
      "Interface et application simulées sous Node avec le vrai Mission4Game et les vraies saisies",
      "Aucun DOM navigateur complet, WebGL, GPU, pointer lock natif, écran tactile ou audio physique",
      "Les clicks DomInterface sont testés sur des cibles factices, pas sur le rendu HTML réel"
    ],
    failures
  };
  fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "reports/app.json"), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode }, null, 2));
  if (failures.length) process.exitCode = 1;
})();
