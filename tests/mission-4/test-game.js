"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../../mission-4-cite-noire/vendor/three.r128.min.js");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");
const Combat = require("../../mission-4-cite-noire/js/combat.js");
const Game = require("../../mission-4-cite-noire/js/game.js");
const DA = require("../../mission-4-cite-noire/js/da.js");
const Textures = require("../../mission-4-cite-noire/js/textures.js");
const WorldModule = require("../../mission-4-cite-noire/js/world.js");
const EntitiesModule = require("../../mission-4-cite-noire/js/entities.js");
const { createFakeDocument } = require("./helpers/fake-canvas.js");

let passed = 0;
const failures = [];
const proof = { orders: [], checks: {} };
function test(name, callback) {
  try {
    callback();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

function close(actual, expected, tolerance = 0.0001, label = "") {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}

class FakeStorage {
  constructor() { this.values = new Map(); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

function createGame(options = {}) {
  const game = new Game.Mission4Game({
    storage: options.storage === undefined ? new FakeStorage() : options.storage,
    state: options.state || Core.createInitialState(),
    mode: options.mode || "playing",
    spawns: options.spawns || [],
    options: options.options || {}
  });
  game.consumeEvents();
  return game;
}

function place(game, position, yaw = 0) {
  game.state.player.position = Core.copyVec(position);
  game.state.player.yaw = yaw;
  game.state.player.pitch = 0;
  game.resetPhysicsAfterTeleport();
}

function face(game, target) {
  game.state.player.yaw = Core.yawTo(game.state.player.position, target);
}

function step(game, count = 1, input = {}) {
  const events = [];
  for (let index = 0; index < count; index += 1) {
    events.push(...game.update(Game.FIXED_DT, typeof input === "function" ? input(index) : input));
  }
  return events;
}

function interactAt(game, position) {
  place(game, position);
  return game.interact();
}

function readyDistrict(state, district, time = 10) {
  if (district === "caserne") state.bells = [true, true, true];
  if (district === "aqueduc") { state.valveOpen = true; state.riverCrossed = true; }
  if (district === "marche") { state.barricadeHp = 0; state.barricadeBroken = true; }
  if (district === "cathedrale") state.hasKey = true;
  const result = Core.completeObjective(state, district, time, Content.DISTRICTS[district].checkpoint);
  assert.equal(result.ok, true, JSON.stringify(result));
  return result;
}

function progressedState(districts = [...Core.DISTRICTS], rovan = true) {
  const state = Core.createInitialState();
  districts.forEach((district, index) => readyDistrict(state, district, 10 + index));
  if (rovan && districts.length >= 2) {
    const district = districts[districts.length - 1];
    assert.equal(Core.prepareRovan(state, district).ok, true);
    assert.equal(Core.startRovan(state, district).ok, true);
    assert.equal(Core.finishRovan(state, "prove", 30).ok, true);
  }
  assert.equal(Core.validateSave(state), true);
  return state;
}

function bossState() {
  const state = progressedState();
  const entry = Core.enterAbattoir(state, Content.CHECKPOINTS["entree-abattoir"]);
  assert.equal(entry.ok, true);
  return state;
}

function relicState() {
  const state = bossState();
  assert.equal(Core.damageBoss(state, 5000, 40).dead, true);
  assert.equal(Core.recoverRelic(state).ok, true);
  return state;
}

function riteState() {
  const state = relicState();
  assert.equal(Core.completeRite(state, Core.RITUAL_WORDS, Content.CHECKPOINTS["citerne-rituelle"]).ok, true);
  return state;
}

function exitState() {
  const state = riteState();
  assert.equal(Core.unlockExit(state, Content.CHECKPOINTS["toits-sortie"]).ok, true);
  return state;
}

function completeDistrictThroughRuntime(game, district) {
  if (district === "caserne") {
    Content.BELLS.forEach((bell) => {
      const result = interactAt(game, bell.position);
      assert.equal(result.ok, true, `${bell.id}:${JSON.stringify(result)}`);
    });
  } else if (district === "cathedrale") {
    const result = interactAt(game, Content.INTERACTION_POINTS.key);
    assert.equal(result.ok, true, JSON.stringify(result));
  } else if (district === "aqueduc") {
    const valve = interactAt(game, Content.INTERACTION_POINTS.valve);
    assert.equal(valve.ok, true);
    place(game, Content.INTERACTION_POINTS.riverExit);
    step(game);
  } else if (district === "marche") {
    place(game, Content.INTERACTION_POINTS.barricade);
    for (let hit = 0; hit < 4 && !game.state.barricadeBroken; hit += 1) {
      game.player.nextAttackAt = 0;
      game.player.attackLockUntil = 0;
      const attacks = game.player.pressAttack(game.time);
      assert.equal(attacks.length, 1);
      game.processPlayerEvents(attacks);
      game.time += 0.7;
      game.state.playTime = game.time;
    }
  }
  assert.equal(Core.hasDistrict(game.state, district), true, `${district}: ${JSON.stringify(game.state)}`);
  assert.equal(Core.validateSave(game.state), true, district);
}

function dialogueLines(game, choice = null) {
  const lines = [];
  let guard = 0;
  let lastLineIndex = -1;
  while (game.mode === "dialogue" && guard < 40) {
    const current = game.getDialogue();
    if (!current.awaitingChoice && current.index !== lastLineIndex) {
      lines.push({ speaker: current.speaker, text: current.text });
      lastLineIndex = current.index;
    }
    if (current.awaitingChoice) {
      assert.ok(choice, "un choix est requis");
      assert.equal(game.chooseDialogue(choice), true);
    } else game.advanceDialogue();
    guard += 1;
  }
  assert.ok(guard < 40, "dialogue sans fin");
  return lines;
}

test("nouvelle partie, pas fixe et accumulator ne font pas avancer le menu", () => {
  const storage = new FakeStorage();
  const game = createGame({ storage, mode: "menu" });
  game.frame(1, { forward: 1, actions: { attack: true } });
  close(game.time, 0);
  close(game.state.player.position.z, 12);
  game.newGame();
  assert.equal(game.mode, "playing");
  assert.equal(game.hasSave(), true);
  place(game, Core.vec(0, 0, 30));
  game.frame(0.008, { forward: 1 });
  close(game.time, 0);
  game.frame(0.009, { forward: 1 });
  close(game.time, Game.FIXED_DT);
  close(game.state.player.position.z, 30 - Core.PLAYER.speed * Game.FIXED_DT);
  const beforeLongFrame = game.time;
  assert.equal(game.frame(0.5, {}).length >= 0, true);
  assert.ok(game.time - beforeLongFrame <= 0.1000001);
});

test("déplacement diagonal normalisé et regard borné", () => {
  const game = createGame();
  place(game, Core.vec(0, 0, 30));
  step(game, 1, { forward: 1, right: 1, lookDX: 100000, lookDY: -100000 });
  const moved = Math.hypot(game.state.player.position.x, 30 - game.state.player.position.z);
  close(moved, Core.PLAYER.speed * Game.FIXED_DT, 0.00001, "diagonale");
  assert.ok(game.state.player.pitch <= 1.35 && game.state.player.pitch >= -1.35);
  assert.ok(Math.abs(game.state.player.yaw) <= Math.PI);
});

test("le rayon joueur de 0,35 m bloque les bâtiments sans traversée", () => {
  const game = createGame();
  const building = Content.BUILDINGS.find((item) => item.id === "hub-house-0");
  const minX = building.x - building.w / 2;
  const z = building.z;
  place(game, Core.vec(minX - Game.PLAYER_RADIUS - 0.08, 0, z));
  step(game, 40, { right: 1 });
  assert.ok(game.state.player.position.x <= minX - Game.PLAYER_RADIUS + 0.0001, JSON.stringify(game.state.player.position));
  const solids = Content.getSolids(game.state);
  assert.equal(solids.some((solid) => solid.id === building.id && Content.circleIntersectsSolid(game.state.player.position.x, game.state.player.position.z, Game.PLAYER_RADIUS - 0.001, solid)), false);
});

test("dash de exactement 7 m, sans attaque pendant le dash et invulnérabilité canonique", () => {
  const game = createGame();
  place(game, Core.vec(0, 0, 30));
  const events = step(game, 1, { actions: { dash: true } });
  assert.equal(events.filter((event) => event.type === "dash").length, 1);
  const start = game.time;
  const attackEvents = step(game, 1, { actions: { attack: true } });
  assert.equal(attackEvents.some((event) => event.type === "attack"), false);
  game.resolveCombatEvents([{ type: "enemy-impact", enemyId: "factice", hit: true, attack: { id: "griffe", damage: 16, parryable: false }, position: Core.copyVec(game.state.player.position) }]);
  assert.equal(game.state.player.hp, Core.PLAYER.maxHp);
  step(game, 20);
  close(Core.distance2D(Core.vec(0, 0, 30), game.state.player.position), Core.PLAYER.dashDistance, 0.00001, "distance dash");
  close(game.state.player.position.z, 23, 0.00001);
  assert.ok(start + Core.PLAYER.dashInvulnerability < game.time);
  proof.checks.dashDistance = Core.distance2D(Core.vec(0, 0, 30), game.state.player.position);
});

test("saut, double saut, absence de triple saut et atterrissage", () => {
  const game = createGame();
  place(game, Core.vec(0, 0, 30));
  const first = step(game, 1, { actions: { jump: true } });
  assert.equal(first.filter((event) => event.type === "jump").length, 1);
  assert.equal(game.player.jumpsUsed, 1);
  step(game, 5);
  const second = step(game, 1, { actions: { jump: true } });
  assert.equal(second.filter((event) => event.type === "jump" && event.double).length, 1);
  assert.equal(game.player.jumpsUsed, 2);
  step(game, 3);
  const third = step(game, 1, { actions: { jump: true } });
  assert.equal(third.some((event) => event.type === "jump"), false);
  assert.equal(game.player.jumpsUsed, 2);
  step(game, 120);
  assert.equal(game.grounded, true);
  close(game.state.player.position.y, 0);
});

test("coyote time et buffer de saut restent jouables", () => {
  const coyote = createGame();
  place(coyote, Core.vec(6, 6, 19.8), Math.PI);
  step(coyote, 5, { forward: 1 });
  assert.equal(coyote.grounded, false);
  assert.ok(coyote.time - coyote.player.lastGroundedAt <= Core.PLAYER.coyoteTime + Game.FIXED_DT);
  const coyoteEvents = step(coyote, 1, { actions: { jump: true } });
  assert.equal(coyoteEvents.some((event) => event.type === "jump" && !event.double), true);

  const buffered = createGame();
  place(buffered, Core.vec(0, 0, 30));
  buffered.state.player.position.y = 0.025;
  buffered.grounded = false;
  buffered.verticalVelocity = -2;
  buffered.player.jumpsUsed = 2;
  buffered.player.lastGroundedAt = -999;
  const events = step(buffered, 1, { actions: { jump: true } });
  assert.equal(events.some((event) => event.type === "land"), true);
  assert.equal(events.some((event) => event.type === "jump"), true);
  assert.equal(buffered.player.jumpsUsed, 1);
});

test("le dernier toit à +3 m est atteignable par le vrai double saut", () => {
  const game = createGame();
  place(game, Core.vec(2.35, 6, 18), Math.PI / 2);
  let maxY = game.state.player.position.y;
  let doubled = false;
  const events = [];
  for (let index = 0; index < 150; index += 1) {
    const actions = {};
    if (index === 0) actions.jump = true;
    if (!doubled && game.player.jumpsUsed === 1 && game.verticalVelocity <= 0.15 && game.time > 0.3) {
      actions.jump = true;
      doubled = true;
    }
    const forward = game.state.player.position.x > -0.45 ? 1 : 0;
    events.push(...step(game, 1, { forward, actions }));
    maxY = Math.max(maxY, game.state.player.position.y);
    if (doubled && game.grounded && game.state.player.position.y >= 8.99) break;
  }
  proof.checks.finalJump = { maxY, doubled, position: Core.copyVec(game.state.player.position), grounded: game.grounded, ground: game.ground };
  assert.equal(doubled, true);
  assert.ok(maxY >= 8.44, `hauteur maximale ${maxY}`);
  assert.equal(game.grounded, true, JSON.stringify(proof.checks.finalJump));
  close(game.state.player.position.y, 9, 0.0001, "toit final");
  assert.ok(["sortie-double-saut", "sortie-palais"].includes(game.ground.id), game.ground.id);
});

test("soin unique, puis soin interrompu sans consommer de fiole", () => {
  const game = createGame();
  game.state.player.hp = 50;
  const events = step(game, 1, { actions: { heal: true } });
  assert.equal(events.filter((event) => event.type === "heal-start").length, 1);
  assert.equal(game.state.player.flasks, 2);
  const healed = step(game, 65);
  assert.equal(healed.filter((event) => event.type === "healed").length, 1);
  assert.equal(game.state.player.hp, 95);
  assert.equal(game.state.player.flasks, 1);

  game.state.player.hp = 50;
  step(game, 1, { actions: { heal: true } });
  game.resolveCombatEvents([{ type: "enemy-impact", enemyId: "factice", hit: true, attack: { id: "griffe", damage: 10, parryable: false }, position: Core.copyVec(game.state.player.position) }]);
  assert.equal(game.player.healing, null);
  const after = step(game, 70);
  assert.equal(after.some((event) => event.type === "healed"), false);
  assert.equal(game.state.player.flasks, 1);
  assert.equal(game.state.player.hp, 40);
});

test("parade ennemie, étourdissement du contrôleur et contre à 40 dégâts", () => {
  const spawn = Content.ENEMY_SPAWNS.find((item) => item.type === "traqueur");
  const game = createGame({ spawns: [spawn] });
  const enemy = game.combat.enemies[0];
  enemy.position = Core.vec(0, 0, 49);
  enemy.cooldownUntil = 999;
  place(game, Core.vec(0, 0, 30));
  step(game, 1, { actions: { parry: true } });
  const events = [];
  game.currentStepEvents = events;
  game.resolveCombatEvents([{ type: "enemy-impact", enemyId: enemy.id, hit: true, attack: { id: "griffe", damage: 16, parryable: true }, position: Core.copyVec(game.state.player.position) }]);
  game.currentStepEvents = null;
  assert.equal(game.state.player.hp, Core.PLAYER.maxHp);
  assert.ok(enemy.stunUntil > game.time);
  assert.equal(events.some((event) => event.type === "enemy-parried"), true);
  const counter = game.player.pressAttack(game.time);
  assert.equal(counter.length, 1);
  assert.equal(counter[0].counter, true);
  assert.equal(counter[0].damage, Core.PLAYER.counterDamage);
});

test("les crocs rouvrent le Nœud après expiration et étourdissent aussi le Boucher", () => {
  const state = bossState();
  state.boss.hp = 800;
  state.boss.phase = 2;
  state.boss.hooksLowered = true;
  state.boss.nodeUntil = 0;
  const game = createGame({ state });
  game.time = 10;
  game.state.playTime = 10;
  const hook = Content.ARENA.hooks[0];
  game.combat.boss.position = Core.copyVec(hook.ground);
  place(game, hook.ground);
  const first = game.interact();
  assert.equal(first.ok, true, JSON.stringify(first));
  close(first.nodeUntil, 16);
  assert.ok(game.combat.boss.stunUntil >= 11.2);
  assert.equal(game.interact(), null);
  game.time = 16.01;
  game.state.playTime = game.time;
  game.combat.boss.position = Core.copyVec(hook.ground);
  const second = game.interact();
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.ok(second.nodeUntil > 22);
});

test("les quatre objectifs sont jouables dans plusieurs ordres libres avec sauvegarde", () => {
  const orders = [
    ["caserne", "aqueduc", "marche", "cathedrale"],
    ["cathedrale", "marche", "aqueduc", "caserne"],
    ["aqueduc", "cathedrale", "caserne", "marche"],
    ["marche", "caserne", "cathedrale", "aqueduc"]
  ];
  orders.forEach((order) => {
    const storage = new FakeStorage();
    const game = createGame({ storage });
    order.forEach((district) => completeDistrictThroughRuntime(game, district));
    assert.deepEqual([...game.state.completed].sort(), [...Core.DISTRICTS].sort());
    assert.equal(game.state.rovanState, "available");
    assert.equal(Core.validateSave(game.state), true);
    const restored = createGame({ storage, state: Core.deserializeSave(storage.getItem(Game.SAVE_KEY)) });
    assert.deepEqual(restored.state.completed, game.state.completed);
    proof.orders.push(order.join(">"));
  });
});

test("Rovan utilise le dialogue verbatim à choix, fuit et ne devient jamais une cible", () => {
  const state = progressedState(["caserne", "aqueduc"], false);
  assert.equal(Core.prepareRovan(state, "aqueduc").ok, true);
  const game = createGame({ state });
  const district = Content.DISTRICTS.aqueduc;
  const result = interactAt(game, district.rovan);
  assert.equal(result.type, "rovan");
  assert.equal(game.mode, "dialogue");
  assert.equal(game.getDialogue().context, Content.ROVAN_CONTEXT.aqueduc);
  const frozen = game.state.player.position.z;
  const time = game.time;
  step(game, 10, { forward: 1 });
  close(game.time, time);
  close(game.state.player.position.z, frozen);
  const lines = dialogueLines(game, "king");
  const canon = Content.getRovanDialogue("king", "aqueduc");
  assert.deepEqual(lines, [...canon.beforeChoice, ...canon.ending]);
  assert.equal(game.state.rovanState, "done");
  assert.equal(game.state.rovanChoice, "king");
  assert.equal(game.state.checkpoint.id, "rovan");
  assert.equal("rovanHp" in game.state, false);
  assert.equal(game.combat.enemies.some((enemy) => enemy.id.includes("rovan")), false);
  const attack = game.combat.performPlayerAttack({ damage: 5000, range: Core.PLAYER.attackRange, arc: Core.PLAYER.attackArc, comboStep: -1 }, district.rovan, 0, game.time);
  assert.equal(attack.confirmed, false);
  assert.equal(game.state.rovanState, "done");
});

test("porte de l’abattoir : verrous explicites puis entrée et checkpoint", () => {
  const locked = createGame();
  const refusal = interactAt(locked, Content.INTERACTION_POINTS.abattoirDoor);
  assert.equal(refusal.ok, false);
  assert.deepEqual(refusal.reasons, ["districts", "key", "rovan"]);
  assert.equal(locked.state.boss.active, false);
  assert.equal(locked.eventLog.some((event) => event.type === "abattoir-locked" && event.texts.length === 3), true);

  const game = createGame({ state: progressedState() });
  const entry = interactAt(game, Content.INTERACTION_POINTS.abattoirDoor);
  assert.equal(entry.ok, true, JSON.stringify(entry));
  assert.equal(game.state.boss.active, true);
  assert.equal(game.state.phase, "boss");
  assert.equal(game.state.checkpoint.id, "entree-abattoir");
  close(game.state.player.position.z, -31);
  assert.equal(game.hasSave(), true);
});

test("mort hors boss, mort pendant le boss et chute sous le monde", () => {
  const outside = createGame({ state: progressedState(["caserne", "marche"]) });
  outside.killPlayer("test");
  assert.equal(outside.mode, "dead");
  const respawn = outside.respawn();
  assert.equal(respawn.inBoss, false);
  assert.equal(outside.state.deaths, 1);
  assert.equal(outside.state.player.hp, Core.PLAYER.maxHp);
  assert.equal(outside.mode, "playing");

  const boss = createGame({ state: bossState() });
  boss.state.boss.hp = 500;
  boss.killPlayer("test");
  const bossRespawn = boss.respawn();
  assert.equal(bossRespawn.inBoss, true);
  assert.equal(boss.state.boss.hp, boss.state.boss.maxHp);
  assert.equal(boss.state.boss.active, true);
  assert.equal(boss.state.boss.phase, 1);
  assert.equal(boss.state.checkpoint.id, "entree-abattoir");
  assert.equal(boss.combat.boss.position.z, Content.ARENA.bossSpawn.z);

  const fall = createGame();
  place(fall, Core.vec(0, -11.95, 49));
  fall.grounded = false;
  step(fall, 10);
  assert.equal(fall.mode, "dead");
  assert.equal(fall.eventLog.some((event) => event.type === "death" && event.reason === "void"), true);
});

test("pause, journal et dialogues figent le monde et restaurent le bon mode", () => {
  const game = createGame();
  step(game, 1, { actions: { pause: true } });
  assert.equal(game.mode, "paused");
  const time = game.time;
  step(game, 20, { forward: 1 });
  close(game.time, time);
  assert.equal(game.openJournal(), true);
  assert.equal(game.mode, "journal");
  assert.equal(game.closeJournal(), true);
  assert.equal(game.mode, "paused");
  assert.equal(game.resume(), true);
  assert.equal(game.openJournal(), true);
  assert.equal(game.closeJournal(), true);
  assert.equal(game.mode, "playing");
});

test("lecture facultative sans sauvegarde sauvage et rejeu depuis le journal", () => {
  const storage = new FakeStorage();
  const game = createGame({ storage });
  game.save();
  const before = storage.getItem(Game.SAVE_KEY);
  const result = interactAt(game, Content.INTERACTION_POINTS.royalOrder);
  assert.equal(result.type, "dialogue");
  assert.equal(game.mode, "dialogue");
  assert.equal(storage.getItem(Game.SAVE_KEY), before);
  const lines = dialogueLines(game);
  assert.deepEqual(lines, [{ speaker: "Ordre royal", text: Core.ROYAL_ORDER }]);
  assert.equal(storage.getItem(Game.SAVE_KEY), before);
  assert.equal(game.openJournal(), true);
  const entry = game.getJournal().find((item) => item.id === "ordre-royal");
  assert.ok(entry);
  assert.equal(game.replayJournalEntry(entry.id), true);
  assert.equal(game.getDialogue().text, Core.ROYAL_ORDER);
  dialogueLines(game);
  assert.equal(game.mode, "journal");
  assert.equal(storage.getItem(Game.SAVE_KEY), before);
});

test("chargement invalide, options persistantes et spawns conservés après reset", () => {
  const storage = new FakeStorage();
  storage.setItem(Game.SAVE_KEY, "{invalide");
  const spawn = Content.ENEMY_SPAWNS[0];
  const game = createGame({ storage, spawns: [spawn], mode: "menu" });
  assert.equal(game.load(), false);
  assert.equal(game.lastLoadError, "invalid-save");
  assert.equal(game.mode, "menu");
  game.setOptions({ fov: 500, mouseSensitivity: -2, reduceMotion: true, reducedViolence: true });
  assert.equal(game.options.fov, 100);
  assert.equal(game.options.mouseSensitivity, 0.0005);
  const savedOptions = JSON.parse(storage.getItem(Game.OPTIONS_KEY));
  assert.equal(savedOptions.reduceMotion, true);
  game.newGame();
  assert.equal(game.combat.enemies.length, 1);
  game.save();
  assert.equal(game.load(), true);
  assert.equal(game.combat.enemies.length, 1);
  assert.equal(game.options.reduceMotion, true);
  const unavailable = createGame({ storage: null });
  assert.equal(unavailable.load(), false);
  assert.equal(unavailable.lastLoadError, "storage-unavailable");
  assert.equal(unavailable.save(), false);
});

test("rite canonique avant récompense, Combo de Sang et checkpoint de la citerne", () => {
  const storage = new FakeStorage();
  const game = createGame({ state: relicState(), storage });
  game.eventLog = [];
  const interaction = interactAt(game, Content.INTERACTION_POINTS.cistern);
  assert.equal(interaction.type, "cistern");
  assert.equal(game.getDialogue().text, Core.RITUAL_WORDS);
  assert.equal(game.state.comboUnlocked, false);
  assert.equal(game.eventLog.some((event) => event.type === "rite-start" && event.words === Core.RITUAL_WORDS), true);
  dialogueLines(game);
  assert.equal(game.state.riteCompleted, true);
  assert.equal(game.state.comboUnlocked, true);
  assert.equal(game.state.blackBloodRetreated, true);
  assert.equal(game.state.checkpoint.id, "citerne-rituelle");
  const reward = game.eventLog.find((event) => event.type === "reward");
  assert.ok(reward);
  assert.equal(reward.reward, "Combo de Sang");
  assert.equal(reward.text, "Capacité débloquée : Combo de Sang. Trois attaques rapides peuvent être enchaînées. La vitesse d’attaque de base augmente également.");
  assert.ok(game.eventLog.findIndex((event) => event.type === "rite-start") < game.eventLog.findIndex((event) => event.type === "reward"));
  assert.equal(Core.validateSave(Core.deserializeSave(storage.getItem(Game.SAVE_KEY))), true);
});

test("trois pantins sûrs enregistrent les trois temps sans dégâts ni kill", () => {
  const game = createGame({ state: riteState() });
  Content.DUMMIES.forEach((dummy, index) => {
    place(game, dummy.position);
    for (let comboStep = 0; comboStep < 3; comboStep += 1) {
      game.processPlayerEvents([{ type: "attack", damage: Core.PLAYER.comboDamage[comboStep], range: Core.PLAYER.attackRange, arc: Core.PLAYER.attackArc, comboStep, counter: false, time: game.time }]);
    }
    assert.equal(game.state.dummiesHit[index], 3);
  });
  assert.deepEqual(game.state.dummiesHit, [3, 3, 3]);
  assert.equal(game.state.player.hp, Core.PLAYER.maxHp);
  assert.equal(game.state.deaths, 0);
  assert.equal(game.combat.enemies.length, 0);
  const hits = game.eventLog.filter((event) => event.type === "dummy-hit");
  assert.equal(hits.length, 9);
  assert.equal(hits.every((event) => event.safe), true);
  assert.equal(hits.filter((event) => event.comboStep === 2 || event.knockback === 2).length >= 3, true);
});

test("sortie déverrouillée par les toits puis fin sans kill normal et rechargement complet", () => {
  const storage = new FakeStorage();
  const game = createGame({ state: riteState(), storage });
  place(game, Core.vec(0, 8.6, 18));
  step(game);
  assert.equal(game.state.exitUnlocked, true);
  assert.equal(game.state.phase, "exit");
  assert.equal(game.state.checkpoint.id, "toits-sortie");
  const complete = interactAt(game, Content.INTERACTION_POINTS.palaceExit);
  assert.equal(complete.ok, true, JSON.stringify(complete));
  assert.equal(complete.type, "complete");
  assert.equal(game.mode, "complete");
  assert.equal(game.state.phase, "complete");
  assert.equal(game.state.deaths, 0);
  assert.equal(game.combat.enemies.length, 0);
  const restored = createGame({ storage, mode: "menu" });
  assert.equal(restored.load(), true);
  assert.equal(restored.mode, "complete");
  assert.equal(restored.state.phase, "complete");
});

test("HUD, surfaces et consommation du mouvement alimentent l’interface et l’audio", () => {
  const game = createGame();
  const hud = game.getHUD();
  assert.equal(hud.hp, 125);
  assert.equal(hud.flasks, 2);
  assert.equal(hud.location, "Fontaine centrale");
  assert.equal(hud.boss.visible, false);
  assert.equal(hud.interaction, null);
  assert.equal(Game.surfaceForGround({ type: "street", id: "sol" }, Core.vec(0, 0, 30)), "mud");
  assert.equal(Game.surfaceForGround({ type: "street", id: "sol" }, Core.vec(10, 0, 10)), "stone");
  assert.equal(Game.surfaceForGround({ type: "roof", id: "sortie-approche" }, Core.vec(6, 6, 18)), "wood");
  assert.equal(Game.surfaceForGround({ type: "roof", id: "sortie-double-saut" }, Core.vec(0, 9, 18)), "stone");
  assert.equal(Game.surfaceForGround({ type: "riverbed", id: "riviere-ouverte" }, Core.vec(30, -1.2, -28)), "water");
  assert.equal(Game.surfaceForGround({ type: "sewer", id: "egout-est" }, Core.vec(45, -3, 0)), "water");
  assert.equal(Game.surfaceForGround({ type: "sewer", id: "egout-est" }, Core.vec(41.2, -3, 0)), "mud");
  place(game, Core.vec(0, 0, 30));
  step(game, 20, { forward: 1 });
  const movement = game.consumeMovement();
  assert.ok(movement.distance > 1.45);
  assert.equal(movement.surface, "mud");
  assert.equal(movement.grounded, true);
  assert.equal(game.consumeMovement().distance, 0);
});

test("vues injectées : caméra first-person, options de confort et session-reset sans doublon", () => {
  const game = createGame({ options: { reduceMotion: true, reducedViolence: true, lantern: false } });
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 180);
  const calls = [];
  const world = { sync(state, time, dt) { calls.push(["world", time, dt]); return { ok: true }; } };
  const entities = { sync(state, combat, player, time, dt, events, options) { calls.push(["entities", options]); return { ok: true }; } };
  game.attachViews({ world, entities, camera });
  place(game, Core.vec(0, 0, 30));
  step(game, 2, { forward: 1 });
  close(camera.position.y, Game.EYE_HEIGHT);
  close(camera.position.z, game.state.player.position.z);
  assert.equal(camera.rotation.order, "YXZ");
  assert.equal(camera.matrixWorld.elements.every(Number.isFinite), true);
  const entityCall = calls.filter((call) => call[0] === "entities").pop();
  assert.equal(entityCall[1].reduceMotion, true);
  assert.equal(entityCall[1].reducedViolence, true);
  assert.equal(entityCall[1].lantern, false);
  game.newGame();
  assert.equal(game.world, null);
  assert.equal(game.entities, null);
  assert.equal(game.camera, null);
  assert.equal(game.eventLog.some((event) => event.type === "session-reset" && event.reason === "new-game"), true);
});

test("intégration Three.js réelle : monde, entités, caméra et runtime synchronisés sous Node", () => {
  const pipeline = new DA.DAPipeline({ THREE, document: createFakeDocument() });
  const textures = Textures.createTextures(pipeline);
  const world = new WorldModule.World({ pipeline, textures });
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 180);
  world.scene.add(camera);
  const game = createGame({ state: progressedState(["caserne", "aqueduc"], false) });
  Core.prepareRovan(game.state, "aqueduc");
  const entities = new EntitiesModule.Entities({ world, camera, state: game.state });
  game.attachViews({ world, entities, camera });
  place(game, Content.DISTRICTS.aqueduc.rovan);
  step(game, 3);
  world.scene.updateMatrixWorld(true);
  assert.equal(game.visualStats.world !== null, true);
  assert.equal(game.visualStats.entities.rovan.protected, true);
  assert.equal(entities.computeStats().protectedActors > 0, true);
  world.scene.traverse((object) => {
    if (object.matrixWorld) assert.equal(object.matrixWorld.elements.every(Number.isFinite), true, object.name);
    if (object.geometry && object.geometry.attributes.position) {
      assert.equal(Array.from(object.geometry.attributes.position.array).every(Number.isFinite), true, object.name);
    }
  });
  proof.checks.three = { world: world.stats, entities: entities.computeStats(), camera: camera.position.toArray() };
});

test("aucune dépendance réseau ni hasard non déterministe dans le runtime", () => {
  const source = fs.readFileSync(path.join(__dirname, "../../mission-4-cite-noire/js/game.js"), "utf8");
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/\bMath\.random\s*\(/.test(source), false);
  assert.equal(/\b(?:XMLHttpRequest|WebSocket|importScripts)\b/.test(source), false);
});

const report = {
  suite: "mission-4-game",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  threeRevision: THREE.REVISION,
  proof,
  limits: [
    "Logique exécutée à pas fixe sous Node avec collisions et contenu canoniques",
    "Three.js r128 instancié sans renderer WebGL, GPU, navigateur, audio réel ou mesure de FPS",
    "Les téléports de test vers les interactions ne remplacent pas le parcours intégral au clavier et au tactile"
  ],
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/game.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode, proof }, null, 2));
if (failures.length) process.exitCode = 1;
