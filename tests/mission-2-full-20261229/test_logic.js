"use strict";

const fs = require("fs");
const path = require("path");
const CONTENT = require("../../mission-2-40min/js/mission-2-content.js");
const CORE = require("../../mission-2-40min/js/mission-2-core.js");
const WORLD = require("../../mission-2-40min/js/mission-2-world.js");
const SIM = require("../../mission-2-40min/js/mission-2-simulation.js");

const tests = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) throw new Error(message || "Checks failed");
}

function equal(actual, expected, message) {
  check(Object.is(actual, expected), `${message || "Values differ"}: actual=${actual}, expected=${expected}`);
}

function near(actual, expected, tolerance, message) {
  check(Math.abs(actual - expected) <= tolerance, `${message || "Values differ"}: actual=${actual}, expected=${expected}, tolerance=${tolerance}`);
}

function test(name, fn) {
  tests.push({ name, fn });
}

function expectOk(result, label) {
  check(result && result.ok === true, `${label || "Mutation"}: ${JSON.stringify(result)}`);
  return result;
}

function validCampaign() {
  return {
    version: 2,
    mission1Complete: true,
    riteDone: true,
    dashUnlocked: true,
    maxHp: CONTENT.entry.maxHp,
    recoveredRelics: ["coeur-de-cendre"],
    completedRites: ["sang"],
    monasteryGateOpen: true
  };
}

function newCampaign() {
  return CORE.createCampaignHandoff(validCampaign());
}

function validate(state, label) {
  const errors = CORE.validateSaveData(state);
  check(errors.length === 0, `${label || "Save"}: ${errors.join(", ")}`);
}

function fullProgress() {
  const state = newCampaign();
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrance");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "warning");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "intro");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "scriptorium checkpoint");
  expectOk(CORE.readLore(state, "royalBook"), "royal book");
  expectOk(CORE.readLore(state, "originalBook"), "original book");
  expectOk(CORE.completeDialogue(state, "elianor-archives"), "archives dialogue");
  expectOk(CORE.setStoryFlags(state, ["catacombsCrossed", "catacombsExitOpen"]), "catacombs pair");
  expectOk(CORE.setCheckpoint(state, "catacombs-exit", { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 }), "catacombs checkpoint");
  expectOk(CORE.setStoryFlag(state, "westTowerCrossed"), "tower");
  expectOk(CORE.setCheckpoint(state, "bell-tower-base", { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 }), "bell checkpoint");
  expectOk(CORE.completeDialogue(state, "elianor-bell-door"), "bell briefing");
  expectOk(CORE.setStoryFlag(state, "bossIntroSeen"), "boss intro");
  expectOk(CORE.setCheckpoint(state, "arena-door", { zone: "arena", x: 0, y: 12, z: 10, yaw: 0 }), "arena checkpoint");
  return state;
}

function rewardedProgress() {
  const state = fullProgress();
  expectOk(CORE.setStoryFlag(state, "bossDefeated"), "boss defeated");
  expectOk(CORE.recoverRelic(state, "poumon-de-cire"), "lung");
  expectOk(CORE.activateChapelReliquary(state), "reliquary");
  expectOk(CORE.completeSouffleRite(state), "rite");
  expectOk(CORE.setCheckpoint(state, "after-rite", { zone: "chapel", x: 0, y: 0, z: 6, yaw: 0 }), "rite checkpoint");
  expectOk(CORE.unlockMission2Reward(state), "reward");
  expectOk(CORE.setCheckpoint(state, "after-reward", { zone: "exitGallery", x: 0, y: 0, z: 8, yaw: 0 }), "reward checkpoint");
  validate(state, "rewarded");
  return state;
}

function completeProgress() {
  const state = rewardedProgress();
  expectOk(CORE.setStoryFlag(state, "rewardTutorialComplete"), "tutorial");
  expectOk(CORE.completeDialogue(state, "elianor-after-rite"), "final dialogue");
  expectOk(CORE.completeMission(state), "complete");
  validate(state, "complete");
  return state;
}

function flatZone(y = 0, size = 40) {
  return {
    id: "test-flat",
    levelY: y,
    killY: y - 20,
    surface: "stone",
    floors: [{ id: "test-floor", x: 0, z: 0, w: size, d: size, y }],
    walls: [],
    targets: [],
    enemies: [],
    triggers: []
  };
}

function playerAt(state, zone, x, y, z) {
  return CORE.createPlayer(state, { zone: zone.id, x, y, z, yaw: 0 });
}

function stepFor(player, zone, state, seconds, input = {}, dt = 0.02) {
  const events = [];
  const count = Math.ceil(seconds / dt);
  for (let index = 0; index < count; index += 1) {
    events.push(...CORE.stepPlayer(player, Object.assign({}, input, {
      jumpPressed: input.jumpPressed && index === 0,
      dashPressed: input.dashPressed && index === 0,
      healPressed: input.healPressed && index === 0
    }), zone, state, dt));
  }
  return events;
}

function walkTo(player, zone, state, x, z, tolerance = 0.13) {
  for (let index = 0; index < 1600; index += 1) {
    const dx = x - player.position.x;
    const dz = z - player.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= tolerance) return true;
    const events = CORE.stepPlayer(player, { moveX: dx / distance, moveZ: dz / distance }, zone, state, 0.02);
    if (events.some((event) => event.type === "fall" || event.type === "death")) return false;
  }
  return false;
}

function legacySave(overrides = {}) {
  return Object.assign({
    version: 1,
    missionId: "mission-2",
    checkpoint: "entrance",
    ritualStep: 1,
    capabilities: { dash: true, run: false, doubleJump: false },
    recoveredRelics: ["coeur-de-cendre"],
    completedRites: ["sang"],
    flags: { waxKey: true, chapelReliquaryActivated: false },
    world: { doors: {}, shortcuts: {}, lore: {}, dialoguesSeen: {} },
    playTimeSeconds: 0,
    deaths: 0
  }, overrides);
}

function bossWithoutAdds() {
  const arena = Object.assign({}, WORLD.getZone("arena"), { addSpawns: [] });
  const state = SIM.createBossState(arena);
  SIM.startBoss(state);
  return state;
}

function breakAllResonators(state) {
  const events = [];
  state.resonators.forEach((resonator) => {
    for (let hit = 0; hit < 3; hit += 1) events.push(...SIM.damageBoss(state, { kind: "resonator", id: resonator.id, amount: 20 }));
  });
  return events;
}

function advanceBoss(state, seconds, player = { x: 100, y: 12, z: 100 }) {
  const events = [];
  const progression = newCampaign();
  const zone = WORLD.getZone("arena");
  const count = Math.ceil(seconds / 0.05);
  for (let index = 0; index < count; index += 1) {
    events.push(...SIM.updateBoss(state, 0.05, { player, zone, progression }));
  }
  return events;
}

// Contenu canonique et schéma.
test("Les dialogues canoniques sont exacts et dans le bon ordre", () => {
  equal(CONTENT.dialogues["bells-warning"][0].text, "Ne sonne pas les cloches. Elles répondent à ce qui est caché dans ta poitrine.");
  equal(CONTENT.dialogues["elianor-intro"][0].text, "N’avance pas. Les murs ont des veines et les cloches ont faim.");
  equal(CONTENT.dialogues["elianor-archives"][0].text, "Le livre royal dit « purification ». L’ancien texte dit « couronnement ». Les deux utilisent le même sang.");
  equal(CONTENT.dialogues["elianor-bell-door"][0].text, "Trois notes signifient onde sonore. Une note courte signifie lances. Si tu entends tout le chœur, cours.");
  equal(CONTENT.dialogues["elianor-after-rite"].length, 2, "La scène finale ne doit contenir que les deux répliques canoniques");
  equal(CONTENT.dialogues["elianor-after-rite"][0].text, "Tu as ouvert les murs. Pas les yeux des frères.");
  equal(CONTENT.dialogues["elianor-after-rite"][1].text, "Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.");
  equal(CONTENT.reward.formula, "Que le souffle franchisse les murs.");
  equal(CONTENT.audio.voices, false);
  equal(CONTENT.rules.normalKillsRequired, false);
});

test("Les dix zones et les constantes de travail du saut final sont présentes", () => {
  equal(WORLD.ZONE_ORDER.length, 10);
  equal(new Set(WORLD.ZONE_ORDER).size, 10);
  equal(CONTENT.physics.finalGap, 4.5);
  equal(CONTENT.physics.finalPlatformHeight, 1.8);
  equal(CONTENT.physics.finalPlatformWidth, 6);
  equal(CONTENT.physics.secretPlatformHeight, 1.8);
  equal(CONTENT.jump.doubleImpulse, 5.8);
  equal(CONTENT.physics.doubleJumpImpulse, CONTENT.jump.doubleImpulse);
  equal(CONTENT.boss.maxHp, 700);
  equal(CONTENT.boss.resonatorCount, 3);
  equal(CONTENT.boss.exposureSeconds, 8);
  equal(CONTENT.boss.resonatorRespawnSeconds, 2.5);
  near(CONTENT.physics.doubleJumpAdditionalHeight,
    CONTENT.physics.doubleJumpImpulse * CONTENT.physics.doubleJumpImpulse / (2 * CONTENT.physics.gravity),
    1e-9, "La hauteur additionnelle doit être cohérente avec l’impulsion et la gravité");
  equal(WORLD.getZone("bellTower").levelY, 12);
  equal(WORLD.getZone("arena").levelY, 12);
  equal(WORLD.getZone("eastGallery").levelY, 4);
});

// Relais et sauvegardes.
test("Le relais de campagne exige les preuves de mission 1 sans clef", () => {
  const state = newCampaign();
  equal(state.entrySource, "campaign");
  equal(state.flags.waxKey, undefined);
  equal(state.world.doors.monasteryGate, true);
  equal(state.capabilities.dash, true);
  check(state.recoveredRelics.includes("coeur-de-cendre"));
  check(state.completedRites.includes("sang"));
  ["mission1Complete", "riteDone", "dashUnlocked"].forEach((key) => {
    const campaign = validCampaign();
    campaign[key] = false;
    let threw = false;
    try { CORE.createCampaignHandoff(campaign); } catch (error) { threw = true; }
    check(threw, `Relais accepté sans ${key}`);
  });
  const wrongVersion = validCampaign();
  wrongVersion.version = 1;
  let versionThrew = false;
  try { CORE.createCampaignHandoff(wrongVersion); } catch (error) { versionThrew = true; }
  check(versionThrew);
  const unknown = validCampaign();
  unknown.entrySource = "campaign";
  let unknownThrew = false;
  try { CORE.createCampaignHandoff(unknown); } catch (error) { unknownThrew = true; }
  check(unknownThrew, "Une clé inconnue ne doit pas être acceptée dans le relais");
  let directThrew = false;
  try { CORE.createInitialProgression({ entrySource: "campaign" }); } catch (error) { directThrew = true; }
  check(directThrew, "L’option publique ne doit pas contourner le relais");
  const directSave = JSON.parse(CORE.serializeProgression(state));
  directSave.entrySource = "direct";
  check(CORE.validateSaveData(directSave).includes("entrySource"));
  equal(CORE.deserializeProgression(JSON.stringify(directSave), validCampaign()).ok, false);
});

test("La progression complète est valide sans tuer aucun ennemi normal", () => {
  const state = completeProgress();
  equal(state.flags.missionComplete, true);
  equal(state.flags.bossDefeated, true);
  equal(state.capabilities.run, true);
  equal(state.capabilities.doubleJump, true);
  equal(state.deaths, 0);
  check(state.recoveredRelics.includes("poumon-de-cire"), "Le Poumon doit rester dans l’inventaire");
  check(state.completedRites.includes("souffle"));
});

test("Le dépôt visuel ne retire jamais la relique de l’inventaire", () => {
  const state = fullProgress();
  expectOk(CORE.setStoryFlag(state, "bossDefeated"));
  expectOk(CORE.recoverRelic(state, "poumon-de-cire"));
  expectOk(CORE.activateChapelReliquary(state));
  check(state.recoveredRelics.includes("poumon-de-cire"));
  equal(state.flags.lungCarried, true);
  equal(state.flags.chapelReliquaryActivated, true);
  const tampered = JSON.parse(JSON.stringify(state));
  tampered.recoveredRelics = tampered.recoveredRelics.filter((id) => id !== "poumon-de-cire");
  check(CORE.validateSaveData(tampered).includes("recoveredRelics.inventoryConservation"));
});

test("Les flags de catacombes sont modifiés atomiquement", () => {
  const state = newCampaign();
  expectOk(CORE.completeDialogue(state, "bells-warning"));
  expectOk(CORE.completeDialogue(state, "elianor-intro"));
  expectOk(CORE.readLore(state, "royalBook"));
  expectOk(CORE.readLore(state, "originalBook"));
  expectOk(CORE.completeDialogue(state, "elianor-archives"));
  const result = CORE.setStoryFlags(state, ["catacombsCrossed", "catacombsExitOpen"]);
  expectOk(result);
  equal(state.flags.catacombsCrossed, true);
  equal(state.flags.catacombsExitOpen, true);
  validate(state);
  const before = JSON.stringify(state);
  const invalid = CORE.setStoryFlags(state, ["catacombsCrossed", "unknown"]);
  equal(invalid.ok, false);
  equal(JSON.stringify(state), before, "Une mutation refusée ne doit rien modifier");
});

test("Les sauvegardes strictes rejettent les clés, ordres et paires incohérents", () => {
  const state = completeProgress();
  const roundtrip = CORE.deserializeProgression(CORE.serializeProgression(state));
  equal(roundtrip.ok, true);
  equal(roundtrip.migrated, false);
  check(JSON.stringify(roundtrip.state) === JSON.stringify(state));
  const unknown = JSON.parse(JSON.stringify(state));
  unknown.surprise = true;
  check(CORE.validateSaveData(unknown).includes("unknown.surprise"));
  const missing = JSON.parse(JSON.stringify(state));
  delete missing.world;
  check(CORE.validateSaveData(missing).includes("missing.world"));
  const order = newCampaign();
  order.flags.royalBookRead = true;
  check(CORE.validateSaveData(order).includes("flags.royalBookOrder"));
  const briefing = fullProgress();
  briefing.world.dialoguesSeen["elianor-bell-door"] = false;
  check(CORE.validateSaveData(briefing).includes("flags.bossBriefingRequired"));
  const gate = newCampaign();
  gate.world.doors.monasteryGate = false;
  check(CORE.validateSaveData(gate).includes("world.monasteryGateClosed"));
  const capabilities = rewardedProgress();
  capabilities.capabilities.doubleJump = false;
  check(CORE.validateSaveData(capabilities).length > 0);
  equal(CORE.deserializeProgression("{bad json").ok, false);
});

test("La migration v1 exige un relais et produit des sauvegardes v2 valides", () => {
  const withoutCampaign = CORE.deserializeProgression(JSON.stringify(legacySave()));
  equal(withoutCampaign.ok, false);
  check(withoutCampaign.errors.includes("campaign-handoff-required"));
  const minimal = CORE.deserializeProgression(JSON.stringify(legacySave()), validCampaign());
  equal(minimal.ok, true, JSON.stringify(minimal.errors));
  equal(minimal.migrated, true);
  equal(minimal.state.version, 2);
  equal(minimal.state.entrySource, "campaign");
  equal(minimal.state.flags.waxKey, undefined);
  equal(minimal.state.world.doors.monasteryGate, true);
  equal(minimal.requiresCampaign, true);
  validate(minimal.state, "migration minimale");
  const advanced = legacySave({
    checkpoint: "after-reward",
    ritualStep: 2,
    capabilities: { dash: true, run: true, doubleJump: true },
    recoveredRelics: ["coeur-de-cendre", "poumon-de-cire"],
    completedRites: ["sang", "souffle"],
    flags: { waxKey: true, chapelReliquaryActivated: true }
  });
  const migrated = CORE.deserializeProgression(JSON.stringify(advanced), validCampaign());
  equal(migrated.ok, true, JSON.stringify(migrated.errors));
  equal(migrated.state.flags.rewardReceived, true);
  equal(migrated.state.flags.bossDefeated, true);
  equal(migrated.state.world.dialoguesSeen["elianor-bell-door"], true);
  equal(migrated.state.flags.waxKey, undefined);
  equal(migrated.state.world.doors.monasteryGate, true);
  validate(migrated.state, "migration avancée");
  const invalid = legacySave({ checkpoint: "after-reward" });
  equal(CORE.deserializeProgression(JSON.stringify(invalid), validCampaign()).ok, false);
});

test("Les entrées analogiques diagonales sont normalisées sans sur-vitesse", () => {
  const move = CORE.normalizeMoveInput(1, 1);
  near(Math.hypot(move.x, move.z), 1, 1e-9);
  const analog = CORE.normalizeMoveInput(0.1, 0.1);
  near(analog.length, Math.hypot(0.1, 0.1), 1e-9);
  const velocity = CORE.getMoveVelocity({ run: false }, 1, 1);
  near(velocity.speed, CONTENT.player.walkSpeed, 1e-9);
  near(Math.hypot(velocity.x, velocity.z), CONTENT.player.walkSpeed, 1e-9);
  const dash = CORE.normalizeDashDirection(0.1, 0.1, 0);
  near(Math.hypot(dash.x, dash.z), 1, 1e-9);
  near(dash.inputLength, Math.hypot(0.1, 0.1), 1e-9);
});

test("Le dash parcourt exactement 7 m même avec une petite entrée analogique", () => {
  const state = newCampaign();
  const zone = flatZone();
  const player = playerAt(state, zone, 0, 0, 0);
  const events = stepFor(player, zone, state, 0.22, { moveX: 0.1, moveZ: -0.1, dashPressed: true }, 0.01);
  near(player.dash.distanceCompleted, 7, 1e-6);
  near(Math.hypot(player.position.x, player.position.z), 7, 1e-6);
  equal(events.filter((event) => event.type === "dash").length, 1);
  const rejected = CORE.stepPlayer(player, { dashPressed: true }, zone, state, 0.01);
  check(rejected.some((event) => event.type === "dashRejected"));
});

test("Les i-frames du dash durent 0,16 s et le soin interrompu perd sa fiole", () => {
  const state = newCampaign();
  const zone = flatZone();
  const player = playerAt(state, zone, 0, 0, 0);
  CORE.stepPlayer(player, { moveZ: -1, dashPressed: true }, zone, state, 0.01);
  equal(CORE.applyDamage(player, 18).accepted, false);
  stepFor(player, zone, state, 0.17, {}, 0.01);
  equal(CORE.applyDamage(player, 18).accepted, true);
  const healer = playerAt(state, zone, 0, 0, 0);
  healer.hp = 50;
  equal(CORE.requestHeal(healer).ok, true);
  equal(healer.flasks, 1);
  const damage = CORE.applyDamage(healer, 10, { ignoreInvulnerability: true });
  equal(damage.accepted, true);
  equal(healer.healing.active, false);
  equal(healer.flasks, 1, "La fiole consommée n’est pas remboursée");
  check(damage.events.some((event) => event.type === "healInterrupt" && event.flaskLost));
});

test("Le saut simple, le double saut, le coyote time et le buffer répondent aux constantes", () => {
  const state = rewardedProgress();
  const zone = flatZone();
  const simple = playerAt(state, zone, 0, 0, 0);
  let maximum = 0;
  CORE.stepPlayer(simple, { jumpPressed: true }, zone, state, 0.01);
  for (let index = 0; index < 150; index += 1) {
    CORE.stepPlayer(simple, {}, zone, state, 0.01);
    maximum = Math.max(maximum, simple.position.y);
  }
  near(maximum, CONTENT.physics.simpleJumpHeight, 0.035, "Hauteur du saut simple");
  const double = playerAt(state, zone, 0, 0, 0);
  const events = [];
  events.push(...CORE.stepPlayer(double, { jumpPressed: true }, zone, state, 0.01));
  for (let index = 0; index < 35; index += 1) events.push(...CORE.stepPlayer(double, {}, zone, state, 0.01));
  events.push(...CORE.stepPlayer(double, { jumpPressed: true }, zone, state, 0.01));
  maximum = double.position.y;
  for (let index = 0; index < 150; index += 1) {
    events.push(...CORE.stepPlayer(double, {}, zone, state, 0.01));
    maximum = Math.max(maximum, double.position.y);
  }
  equal(events.filter((event) => event.type === "jump" && event.kind === "double").length, 1);
  check(maximum > CONTENT.physics.simpleJumpHeight + 1.2, "Le double saut doit ajouter une hauteur utile");
  equal(double.airJumpsUsed, 0, "L’atterrissage réinitialise le double saut");
  const quick = playerAt(state, zone, 0, 0, 0);
  CORE.stepPlayer(quick, { jumpPressed: true }, zone, state, 0.01);
  stepFor(quick, zone, state, 0.05, {}, 0.01);
  const quickEvents = CORE.stepPlayer(quick, { jumpPressed: true }, zone, state, 0.01);
  check(quickEvents.some((event) => event.type === "jump" && event.kind === "double"),
    "Le coyote time ne doit pas transformer le double saut en second saut simple");

  const ledge = {
    id: "ledge", levelY: 0, killY: -20, surface: "stone",
    floors: [{ id: "ledge-floor", x: 0, z: 0, w: 2, d: 2, y: 0 }], walls: []
  };
  const coyote = playerAt(state, ledge, 0, 0, 0.85);
  CORE.stepPlayer(coyote, { moveZ: 1 }, ledge, state, 0.1);
  equal(coyote.grounded, false);
  const coyoteEvents = CORE.stepPlayer(coyote, { jumpPressed: true }, ledge, state, 0.02);
  check(coyoteEvents.some((event) => event.type === "jump" && event.kind === "simple"), "Le saut coyote doit fonctionner");

  const bufferState = newCampaign();
  const buffered = playerAt(bufferState, zone, 0, 0.12, 0);
  buffered.grounded = false;
  buffered.coyoteRemaining = 0;
  buffered.verticalVelocity = -1;
  const bufferEvents = [];
  for (let index = 0; index < 20; index += 1) {
    bufferEvents.push(...CORE.stepPlayer(buffered, { jumpPressed: index === 0 }, zone, bufferState, 0.01));
  }
  check(bufferEvents.some((event) => event.type === "landed"));
  check(bufferEvents.some((event) => event.type === "jump" && event.kind === "simple"), "Le buffer doit déclencher le saut après l’atterrissage");
});

test("Les murs arrêtent le joueur et le cadre du monastère reste ouvert", () => {
  const state = newCampaign();
  const zone = flatZone();
  zone.walls.push({ id: "wall", x: 0, z: -2, w: 8, d: 0.4, y: 0, h: 4 });
  const player = playerAt(state, zone, 0, 0, 0);
  stepFor(player, zone, state, 1, { moveZ: -1 }, 0.01);
  check(player.position.z >= -1.49, `Collision traversée: ${player.position.z}`);
  equal(player.wallContact, true);
  const entrance = WORLD.getZone("entrance");
  const frame = ["monastery-gate-left", "monastery-gate-right", "monastery-gate-lintel"].map((id) => entrance.walls.find((wall) => wall.id === id));
  check(frame.every(Boolean), "Les trois éléments du cadre ouvert doivent exister");
  frame.forEach((wall) => equal(CORE.isActive(wall, state), true));
  equal(entrance.walls.some((wall) => wall.id === "monastery-gate-collider"), false);
  equal(entrance.targets.some((target) => target.id === "monastery-gate" || target.action === "openGate"), false);
  const before = JSON.stringify(state);
  equal(CORE.setDoor(state, "monasteryGate", false).ok, false, "La porte d’entrée ne peut plus être refermée");
  equal(JSON.stringify(state), before, "Un refus de fermeture ne modifie aucune donnée");
  expectOk(CORE.setDoor(state, "scriptoriumDoor", true), "Une autre porte reste commandable");
  expectOk(CORE.setDoor(state, "scriptoriumDoor", false), "Une autre porte reste refermable");
});

test("Les frappes ne confirment que les cibles dans l’arc et à portée", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const targets = [
    { id: "front", x: 0, y: 0, z: -1.5, height: 1.8, radius: 0.3, hp: 60 },
    { id: "behind", x: 0, y: 0, z: 1.5, height: 1.8, radius: 0.3, hp: 60 },
    { id: "far", x: 0, y: 0, z: -5, height: 1.8, radius: 0.3, hp: 60 }
  ];
  const hits = CORE.getSwordHits(origin, 0, targets);
  equal(hits.length, 1);
  equal(hits[0].id, "front");
});

// Reachability de tous les chemins critiques et facultatifs.
test("Le gap d’entrée de 5 m est franchissable avec le dash de mission 1", () => {
  const state = newCampaign();
  const zone = WORLD.getZone("entrance");
  const player = playerAt(state, zone, 0, 0, 1);
  const events = stepFor(player, zone, state, 0.5, { moveZ: -1, dashPressed: true }, 0.01);
  equal(events.some((event) => event.type === "fall"), false);
  check(player.position.z < -5 && player.position.y === 0 && player.grounded);
});

test("Les deux issues des catacombes rejoignent la sortie", () => {
  const state = newCampaign();
  const zone = WORLD.getZone("catacombs");
  [-1, 1].forEach((side) => {
    const player = playerAt(state, zone, 0, -6, 8);
    check(walkTo(player, zone, state, side * 4, 2), "Entrée de l.issue");
    check(walkTo(player, zone, state, side * 4, -8), "Couloir latéral");
    check(walkTo(player, zone, state, 0, -10), "Sortie commune");
    near(player.position.y, -6, 1e-6);
  });
});

test("La tour ouest est gravissable par les rampes jusqu’à 8 m sans saut", () => {
  const state = newCampaign();
  const zone = WORLD.getZone("westTower");
  const player = playerAt(state, zone, 0, 0, 8);
  let reached = false;
  for (let index = 0; index < 1000; index += 1) {
    const events = CORE.stepPlayer(player, { moveZ: -1 }, zone, state, 0.02);
    check(!events.some((event) => event.type === "fall"), "Chute dans la tour ouest");
    if (player.position.z < -19.4 && player.position.y >= 7.99) { reached = true; break; }
  }
  equal(reached, true, JSON.stringify(player.position));
  near(player.position.y, 8, 1e-6);
});

test("Les trois niveaux de l’arène à 12, 13 et 14 m sont accessibles par les escaliers", () => {
  const state = fullProgress();
  const zone = WORLD.getZone("arena");
  const left = playerAt(state, zone, 0, 12, 10);
  [[0, 0], [-4, 0], [-8, 0], [-9, 0], [-9, -5.5], [-7.5, -5.5], [-3, -8], [0, -9]].forEach((point) => {
    check(walkTo(left, zone, state, point[0], point[1]), `Niveau gauche/supérieur bloqué à ${point}: ${JSON.stringify(left.position)}`);
  });
  near(left.position.y, 14, 1e-6);
  const right = playerAt(state, zone, 0, 12, 10);
  [[0, 0], [4, 0], [8, 0], [9, 0]].forEach((point) => check(walkTo(right, zone, state, point[0], point[1]), "Niveau droit bloqué"));
  near(right.position.y, 13, 1e-6);
});

test("Le double saut canonique à 5,8 m/s franchit le gap final de 4,5 m avec une marge utile", () => {
  const state = rewardedProgress();
  const zone = WORLD.getZone("exitGallery");
  const player = playerAt(state, zone, 0, 0, 8);
  let jumped = false;
  let doubled = false;
  let jumpTime = 0;
  let time = 0;
  let landed = false;
  for (let index = 0; index < 500; index += 1) {
    time += 0.01;
    const input = { moveZ: -1, jumpPressed: false };
    if (!jumped && player.position.z <= 0) { input.jumpPressed = true; jumped = true; jumpTime = time; }
    if (jumped && !doubled && time - jumpTime >= 0.4) { input.jumpPressed = true; doubled = true; }
    const events = CORE.stepPlayer(player, input, zone, state, 0.01);
    equal(events.some((event) => event.type === "fall"), false, "Chute pendant le saut final réussi");
    if (events.some((event) => event.type === "landed" && event.floorId === "exit-gallery-landing")) { landed = true; break; }
  }
  equal(landed, true, JSON.stringify(player.position));
  check(player.position.z < -4.7, `Marge d’atterrissage insuffisante: ${player.position.z}`);
  near(player.position.y, 1.8, 1e-6);

  const simpleState = rewardedProgress();
  const simple = playerAt(simpleState, zone, 0, 0, 0.2);
  const simpleEvents = stepFor(simple, zone, simpleState, 2.5, { moveZ: -1, jumpPressed: true }, 0.01);
  equal(simpleEvents.some((event) => event.type === "landed" && event.floorId === "exit-gallery-landing"), false, "Le saut simple ne doit pas suffire");
});

test("La plateforme secrète à 1,8 m exige et permet le double saut canonique avec une marge utile", () => {
  const state = rewardedProgress();
  const zone = WORLD.getZone("exitGallery");
  const player = playerAt(state, zone, 3, 0, 0);
  const dx = 5.5 - 3;
  const dz = -1.5;
  const length = Math.hypot(dx, dz);
  let landed = false;
  let maximumY = 0;
  for (let index = 0; index < 250; index += 1) {
    const time = (index + 1) * 0.01;
    const events = CORE.stepPlayer(player, {
      moveX: dx / length,
      moveZ: dz / length,
      jumpPressed: index === 0 || Math.abs(time - 0.3) < 0.0001
    }, zone, state, 0.01);
    maximumY = Math.max(maximumY, player.position.y);
    if (events.some((event) => event.type === "landed" && event.floorId === "exit-gallery-secret-platform")) { landed = true; break; }
    equal(events.some((event) => event.type === "fall"), false);
  }
  equal(landed, true, JSON.stringify(player.position));
  near(player.position.y, 1.8, 1e-6);
  check(maximumY >= 1.95, `Marge verticale insuffisante: ${maximumY}`);
  const page = zone.props.find((prop) => prop.id === "coronation-page-prop");
  equal(page.interactive, false, "Le texte non fourni ne doit pas être simulé comme lu");
});

test("L’effondrement du pont facultatif ne coupe jamais le sol principal", () => {
  const state = fullProgress();
  const zone = WORLD.getZone("arena");
  const main = zone.floors.find((floor) => floor.id === "arena-main-level");
  const bridge = zone.floors.find((floor) => floor.id === "arena-optional-bridge");
  equal(CORE.isActive(bridge, state), true);
  expectOk(CORE.setWorldFlag(state, "optionalBridgeCollapsed", true));
  equal(CORE.isActive(bridge, state), false);
  equal(CORE.isActive(main, state), true);
});

test("La galerie est est gravissable et son raccourci ne dépend pas de la lettre absente", () => {
  const state = fullProgress();
  const zone = WORLD.getZone("eastGallery");
  const player = playerAt(state, zone, 0, -6, 8);
  check(walkTo(player, zone, state, 0, 6), "Première marche de la galerie est");
  check(walkTo(player, zone, state, 0, -2), "Arrivée de l’escalier");
  check(walkTo(player, zone, state, 0, -8.5), "Palier supérieur de la galerie est");
  near(player.position.y, 4, 1e-6);
  equal(state.flags.eastGalleryLetterRead, false);
  const shortcut = zone.targets.find((target) => target.id === "east-gallery-shortcut");
  equal(WORLD.getTargetLockReason(shortcut, state), null);
  expectOk(CORE.openEastGalleryShortcut(state));
  equal(state.flags.eastGalleryLetterRead, false);
  validate(state, "raccourci sans lettre");
  const letter = zone.props.find((prop) => prop.id === "east-gallery-letter-prop");
  equal(letter.interactive, false, "La lettre sans texte canonique ne doit pas être interactive");
});

test("Une chute après la récompense conserve le checkpoint, les reliques et le double saut", () => {
  const state = rewardedProgress();
  const zone = WORLD.getZone("exitGallery");
  const player = playerAt(state, zone, 0, 0, 0.2);
  const events = stepFor(player, zone, state, 2.5, { moveZ: -1 }, 0.01);
  check(events.some((event) => event.type === "fall"));
  expectOk(CORE.recordDeath(state));
  const respawn = CORE.getRespawn(state);
  equal(respawn.zone, "exitGallery");
  equal(respawn.y, 0);
  equal(state.capabilities.doubleJump, true);
  equal(state.capabilities.run, true);
  check(state.recoveredRelics.includes("poumon-de-cire"));
  validate(state, "respawn après chute");
});

// Ennemis normaux.
test("Les télégraphes canoniques et la limite de deux attaquants sont appliqués", () => {
  const state = newCampaign();
  const zone = flatZone();
  const player = { x: 0, y: 0, z: 0 };
  const expected = { charred: 0.8, stalker: 0.45, chorister: 1, vein: 0.55 };
  Object.keys(expected).forEach((type) => {
    const distance = type === "chorister" ? 4 : 1.4;
    const enemy = SIM.createEnemyInstance({ id: type, type, x: 0, y: 0, z: -distance, aggro: true, state: "chase" });
    const events = SIM.updateEnemies([enemy], 0.05, { player, zone, progression: state });
    const telegraph = events.find((event) => event.type === "enemyTelegraph");
    check(telegraph, `Télégraphe absent pour ${type}`);
    near(telegraph.duration, expected[type], 1e-9, `Télégraphe ${type}`);
  });
  const enemies = [-1.2, 0, 1.2].map((x, index) => SIM.createEnemyInstance({
    id: `charred-${index}`, type: "charred", x, y: 0, z: index === 1 ? -1.2 : 0, aggro: true, state: "chase"
  }));
  SIM.updateEnemies(enemies, 0.05, { player, zone, progression: state });
  equal(SIM.countAttackers(enemies), 2);
  equal(enemies.filter((enemy) => enemy.state === "telegraph").length, 2);
});

test("Le Traqueur effectue un vrai bond et respecte l’horloge collective de 0,8 s", () => {
  const state = newCampaign();
  const zone = flatZone();
  const player = { x: 0, y: 0, z: 0 };
  const groupClock = SIM.createGroupClock();
  const stalker = SIM.createEnemyInstance({ id: "stalker", type: "stalker", x: 0, y: 0, z: -1.5, aggro: true, state: "chase" });
  const enemies = [stalker];
  const events = [];
  let maximumY = 0;
  for (let index = 0; index < 80 && !events.some((event) => event.type === "enemyLeapLand"); index += 1) {
    events.push(...SIM.updateEnemies(enemies, 0.05, { player, zone, progression: state, groupClock }));
    maximumY = Math.max(maximumY, stalker.y);
  }
  check(events.some((event) => event.type === "enemyTelegraph" && event.attackType === "leap"));
  check(events.some((event) => event.type === "enemyLeapStart"));
  const landing = events.find((event) => event.type === "enemyLeapLand");
  check(landing, "Le bond doit se terminer par un atterrissage");
  check(events.some((event) => event.type === "enemyAttack" && event.attackType === "leap" && event.leap));
  check(maximumY > 0.4, "Le Traqueur ne marque pas visuellement son bond");
  near(stalker.distanceMoved, 1.5, 0.08, "Le bond utilise la vitesse existante sans nouveau déplacement de balancement");
  near(groupClock.lastStalkerLeapEndedAt, landing.groupTime, 1e-9);

  const second = SIM.createEnemyInstance({ id: "stalker-2", type: "stalker", x: 1.5, y: 0, z: 0, aggro: true, state: "telegraph" });
  second.attackType = "leap";
  second.stateRemaining = 0;
  stalker.state = "recovery";
  stalker.stateRemaining = 99;
  enemies.push(second);
  const atLanding = SIM.updateEnemies(enemies, 0, { player, zone, progression: state, groupClock });
  equal(atLanding.some((event) => event.type === "enemyLeapStart" && event.enemyId === second.id), false);
  groupClock.time = groupClock.lastStalkerLeapEndedAt + 0.79;
  const at079 = SIM.updateEnemies(enemies, 0, { player, zone, progression: state, groupClock });
  equal(at079.some((event) => event.type === "enemyLeapStart" && event.enemyId === second.id), false, "Un bond à 0,79 s doit être refusé");
  groupClock.time = groupClock.lastStalkerLeapEndedAt + 0.8;
  const at080 = SIM.updateEnemies(enemies, 0, { player, zone, progression: state, groupClock });
  equal(at080.some((event) => event.type === "enemyLeapStart" && event.enemyId === second.id), true, "Un bond à 0,8 s doit être autorisé");

  const charred = SIM.createEnemyInstance({ id: "charred", type: "charred", x: 0, y: 0, z: 0 });
  equal(SIM.getBlackBloodStage(charred), 0);
  SIM.damageEnemy(charred, 20);
  equal(SIM.getBlackBloodStage(charred), 1);
  SIM.damageEnemy(charred, 20);
  equal(SIM.getBlackBloodStage(charred), 2);
  SIM.damageEnemy(charred, 20);
  equal(SIM.getBlackBloodStage(charred), 3);
  equal(charred.dead, true);
});

test("Le Choriste ne peut pas soigner pendant les 3 s qui suivent une interruption", () => {
  const state = newCampaign();
  const zone = flatZone();
  function fixture() {
    const healer = SIM.createEnemyInstance({ id: "healer", type: "chorister", x: 0, y: 0, z: 0, aggro: true, state: "chase", healCooldown: 0 });
    const ally = SIM.createEnemyInstance({ id: "ally", type: "charred", x: 2, y: 0, z: 0 });
    ally.hp = 30;
    return { healer, ally, enemies: [healer, ally] };
  }
  function advance(fixture, seconds) {
    const events = [];
    for (let index = 0; index < Math.ceil(seconds / 0.05); index += 1) {
      events.push(...SIM.updateEnemies(fixture.enemies, 0.05, { player: { x: 100, y: 0, z: 100 }, zone, progression: state }));
    }
    return events;
  }
  const completed = fixture();
  advance(completed, 0.05);
  const healEvents = advance(completed, 1);
  equal(completed.ally.hp, 55);
  check(healEvents.some((event) => event.type === "enemyHeal" && event.amount === 25));
  const interrupted = fixture();
  advance(interrupted, 0.05);
  const interruptEvents = SIM.damageEnemy(interrupted.healer, 20);
  const interrupt = interruptEvents.find((event) => event.type === "enemyInterrupt");
  check(interrupt);
  near(interrupt.duration, 3, 1e-9);
  const during = advance(interrupted, 2.95);
  equal(during.some((event) => event.type === "enemyHeal" || (event.type === "enemyTelegraph" && event.attackType === "heal")), false,
    "Aucun nouveau soin ne doit commencer pendant la fenêtre de 3 s");
  equal(interrupted.ally.hp, 30);
  near(interrupted.healer.interruptRemaining, 0.05, 0.001);
  const after = advance(interrupted, 0.05);
  check(after.some((event) => event.type === "enemyTelegraph" && event.attackType === "heal"), "Le soin peut recommencer après 3 s");
  equal(interrupted.ally.hp, 30, "Le nouveau télégraphe ne soigne pas instantanément");
  const completedAfter = advance(interrupted, 1);
  check(completedAfter.some((event) => event.type === "enemyHeal"));
  equal(interrupted.ally.hp, 55);
});

test("Le boss invoque deux Choristes par phase et le pont facultatif seule s’effondre", () => {
  const state = SIM.createBossState(WORLD.getZone("arena"));
  const startEvents = SIM.startBoss(state);
  equal(state.adds.length, 2);
  equal(startEvents.filter((event) => event.type === "bossAddsSpawn").length, 2);
  breakAllResonators(state);
  for (let hit = 0; hit < 6; hit += 1) SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  equal(state.hp, 400);
  equal(state.phase, 2);
  equal(state.adds.length, 4);
  equal(state.bridgeCollapsed, true);
  const progression = fullProgress();
  expectOk(CORE.setWorldFlag(progression, "optionalBridgeCollapsed", true));
  equal(CORE.isActive(WORLD.getZone("arena").floors.find((floor) => floor.id === "arena-main-level"), progression), true);
  equal(CORE.isActive(WORLD.getZone("arena").floors.find((floor) => floor.id === "arena-optional-bridge"), progression), false);
});

test("Le Poumon est immunisé hors exposition puis encaisse 50 par coup exposé", () => {
  const state = bossWithoutAdds();
  let events = SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  equal(events[0].type, "bossImmune");
  equal(state.hp, 700);
  events = breakAllResonators(state);
  equal(state.exposureRemaining, 8);
  check(events.some((event) => event.type === "bossExposureStart"));
  events = SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  equal(events[0].type, "bossHit");
  equal(events[0].amount, 50);
  equal(events[0].multiplier, 2.5);
  equal(state.hp, 650);
});

test("Quatorze coups exposés sont nécessaires et les résonateurs permettent une seconde fenêtre", () => {
  const state = bossWithoutAdds();
  breakAllResonators(state);
  let confirmedHits = 0;
  let exposures = 0;
  for (let hit = 0; hit < 13; hit += 1) {
    if (hit > 0) advanceBoss(state, 0.65);
    const events = SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
    if (events.some((event) => event.type === "bossHit")) confirmedHits += 1;
  }
  equal(confirmedHits, 13);
  equal(state.hp, 50);
  check(state.exposureRemaining > 0 && state.exposureRemaining <= 0.21, `Fenêtre inattendue: ${state.exposureRemaining}`);
  advanceBoss(state, 0.65);
  equal(state.exposureRemaining, 0);
  const late = SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  equal(late[0].type, "bossImmune", "Le 14e coup à 8,45 s doit être refusé");
  advanceBoss(state, 2.5);
  check(state.resonators.every((resonator) => resonator.active && resonator.hp === 60), "Les résonateurs ne sont pas revenus après 2,5 s");
  const secondWindow = breakAllResonators(state);
  exposures = secondWindow.filter((event) => event.type === "bossExposureStart").length;
  equal(exposures, 1);
  const killing = SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  confirmedHits += killing.filter((event) => event.type === "bossHit").length;
  equal(confirmedHits, 14);
  equal(state.hp, 0);
  equal(state.dead, true);
  check(killing.some((event) => event.type === "bossDefeated"));
});

test("Les résonateurs restent brisés pendant les 8 s puis attendent 2,5 s après la fenêtre", () => {
  const state = bossWithoutAdds();
  breakAllResonators(state);
  advanceBoss(state, 7.95);
  check(state.exposureRemaining > 0);
  check(state.resonators.every((resonator) => !resonator.active && resonator.respawnRemaining === null),
    "Un résonateur ne doit pas ressusciter pendant l’exposition");
  advanceBoss(state, 0.05);
  equal(state.exposureRemaining, 0);
  state.resonators.forEach((resonator) => near(resonator.respawnRemaining, 2.5, 1e-9));
  advanceBoss(state, 2.45);
  check(state.resonators.every((resonator) => !resonator.active), "Le délai de 2,5 s doit commencer à la fin de la fenêtre");
  advanceBoss(state, 0.05);
  check(state.resonators.every((resonator) => resonator.active && resonator.hp === resonator.maxHp));
});

test("Les minuteurs franchissent leur borne exacte sans image supplémentaire", () => {
  const context = { player: { x: 4, y: 12, z: 0 }, zone: WORLD.getZone("arena"), progression: newCampaign() };
  const windup = bossWithoutAdds();
  windup.state = "windup";
  windup.stateRemaining = 0.05;
  windup.currentAttack = { type: "wave" };
  let events = SIM.updateBoss(windup, 0.05, context);
  check(events.some((event) => event.type === "bossAttack" && event.attackType === "wave"), "L’onde doit partir à la borne exacte");
  equal(windup.state, "recovery");
  near(windup.stateRemaining, CONTENT.boss.waveRecoveryPhase1, 1e-9);

  windup.stateRemaining = 0.05;
  events = SIM.updateBoss(windup, 0.05, context);
  equal(windup.state, "idle", "La récupération doit se terminer à la borne exacte");
  near(windup.cooldown, 0.4, 1e-9);

  const exposure = bossWithoutAdds();
  breakAllResonators(exposure);
  exposure.exposureRemaining = 0.05;
  SIM.updateBoss(exposure, 0.05, context);
  equal(exposure.exposureRemaining, 0);
  equal(exposure.state, "idle");
  check(exposure.resonators.every((resonator) => resonator.respawnRemaining === CONTENT.boss.resonatorRespawnSeconds));
  exposure.resonators.forEach((resonator) => { resonator.respawnRemaining = 0.05; });
  SIM.updateBoss(exposure, 0.05, context);
  check(exposure.resonators.every((resonator) => resonator.active && resonator.respawnRemaining === null), "Les résonateurs doivent reprendre à la borne exacte");

  const enemy = SIM.createEnemyInstance({ id: "timer", type: "charred", x: 0, y: 0, z: -1, aggro: true, state: "telegraph" });
  enemy.attackType = "melee";
  enemy.stateRemaining = 0.05;
  const enemyContext = { player: { x: 0, y: 0, z: 0 }, zone: flatZone(), progression: newCampaign() };
  events = SIM.updateEnemies([enemy], 0.05, enemyContext);
  check(events.some((event) => event.type === "enemyAttack"), "L’attaque ennemie doit partir à la borne exacte");
  enemy.stateRemaining = 0.05;
  SIM.updateEnemies([enemy], 0.05, enemyContext);
  equal(enemy.state, "chase", "La récupération ennemie doit se terminer à la borne exacte");

  const healer = SIM.createEnemyInstance({ id: "timer-healer", type: "chorister", x: 0, y: 0, z: 0, aggro: true, state: "chase", healCooldown: 0 });
  const ally = SIM.createEnemyInstance({ id: "timer-ally", type: "charred", x: 2, y: 0, z: 0 });
  ally.hp = 30;
  healer.interruptRemaining = 0.05;
  events = SIM.updateEnemies([healer, ally], 0.05, { player: { x: 100, y: 0, z: 100 }, zone: flatZone(), progression: newCampaign() });
  equal(healer.interruptRemaining, 0);
  check(events.some((event) => event.type === "enemyTelegraph" && event.attackType === "heal"), "Le soin doit pouvoir reprendre à la borne exacte des 3 s");
});

test("Les signaux onde, lance et cloche ont des télégraphes distincts et évitables", () => {
  function fixture(phase, attackIndex, player) {
    const state = bossWithoutAdds();
    state.phase = phase;
    state.attackIndex = attackIndex;
    state.cooldown = 0;
    state.state = "idle";
    return { state, player };
  }
  const wave = fixture(1, 0, { x: 4, y: 12, z: 0 });
  let events = SIM.updateBoss(wave.state, 0.05, { player: wave.player, zone: WORLD.getZone("arena"), progression: newCampaign() });
  let signal = events.find((event) => event.type === "bossInspiration");
  equal(signal.attackType, "wave");
  equal(signal.duration, 1);
  equal(signal.signal.notes, 3);
  events = advanceBoss(wave.state, 1, wave.player);
  const waveAttack = events.find((event) => event.type === "bossAttack");
  equal(waveAttack.hit, true);
  equal(waveAttack.amount, 15);

  const lance = fixture(1, 1, { x: 0, y: 12, z: -5 });
  events = SIM.updateBoss(lance.state, 0.05, { player: lance.player, zone: WORLD.getZone("arena"), progression: newCampaign() });
  signal = events.find((event) => event.type === "bossInspiration");
  equal(signal.attackType, "lance");
  equal(signal.duration, 0.8);
  equal(signal.signal.notes, 1);
  events = advanceBoss(lance.state, 0.8, lance.player);
  equal(events.find((event) => event.type === "bossAttack").amount, 20);

  const bell = fixture(2, 1, { x: 0, y: 12, z: 0 });
  events = SIM.updateBoss(bell.state, 0.05, { player: bell.player, zone: WORLD.getZone("arena"), progression: newCampaign() });
  signal = events.find((event) => event.type === "bossInspiration");
  equal(signal.attackType, "bell");
  equal(signal.duration, 1.1);
  equal(signal.signal.notes, 2);
  bell.player.x = 5;
  events = advanceBoss(bell.state, 1.1, bell.player);
  equal(events.find((event) => event.type === "bossAttack").hit, false, "La cloche doit pouvoir être évitée après le télégraphe");
});

test("Un résonateur actif bloque l’onde sonore", () => {
  const state = bossWithoutAdds();
  state.cooldown = 0;
  state.state = "idle";
  state.attackIndex = 0;
  state.resonators[0].x = 2;
  state.resonators[0].z = 0;
  const player = { x: 4, y: 12, z: 0 };
  SIM.updateBoss(state, 0.05, { player, zone: WORLD.getZone("arena"), progression: newCampaign() });
  const events = advanceBoss(state, 1, player);
  const attack = events.find((event) => event.type === "bossAttack");
  equal(attack.attackType, "wave");
  equal(attack.hit, false);
  equal(attack.blockedByResonator, state.resonators[0].id);
});

test("Les Choristes du boss soignent le boss, sauf interruption", () => {
  function fixture() {
    const state = SIM.createBossState(WORLD.getZone("arena"));
    SIM.startBoss(state);
    state.adds = [state.adds[0]];
    state.hp = 600;
    state.cooldown = 999;
    state.adds[0].healCooldown = 0;
    return state;
  }
  const healed = fixture();
  let events = SIM.updateBoss(healed, 0.05, { player: { x: 100, y: 12, z: 100 }, zone: WORLD.getZone("arena"), progression: newCampaign() });
  check(events.some((event) => event.type === "enemyTelegraph" && event.attackType === "heal"));
  events = advanceBoss(healed, 1);
  equal(healed.hp, 625);
  check(events.some((event) => event.type === "enemyHeal" && event.targetId === healed.id && event.amount === 25));

  const interrupted = fixture();
  SIM.updateBoss(interrupted, 0.05, { player: { x: 100, y: 12, z: 100 }, zone: WORLD.getZone("arena"), progression: newCampaign() });
  const interruptions = SIM.damageEnemy(interrupted.adds[0], 20);
  check(interruptions.some((event) => event.type === "enemyInterrupt"));
  advanceBoss(interrupted, 1);
  equal(interrupted.hp, 600);
});

test("Une nouvelle instance après mort réinitialise entièrement le boss", () => {
  const state = SIM.createBossState(WORLD.getZone("arena"));
  SIM.startBoss(state);
  breakAllResonators(state);
  SIM.damageBoss(state, { kind: "boss", id: state.id, amount: 20 });
  const reset = SIM.createBossState(WORLD.getZone("arena"));
  equal(reset.hp, 700);
  equal(reset.phase, 1);
  equal(reset.exposureRemaining, 0);
  equal(reset.adds.length, 0);
  equal(reset.bridgeCollapsed, false);
  check(reset.resonators.every((resonator) => resonator.active && resonator.hp === 60));
});

// Interactions et objectifs.
test("Les interactions utilisent la portée, le regard et les verrous narratifs", () => {
  const state = newCampaign();
  const zone = WORLD.getZone("scriptorium");
  const interaction = WORLD.getNearestInteraction(zone, state, { x: 0, y: 0, z: 2 }, 0, 0);
  check(interaction);
  equal(interaction.target.id, "elianor-scriptorium");
  const archives = WORLD.getZone("archives");
  const locked = WORLD.getTargetLockReason(archives.targets.find((target) => target.id === "original-book"), state);
  check(locked && locked.includes("VERSION ROYALE"));
  const arenaDoor = WORLD.getZone("bellTower").targets.find((target) => target.id === "arena-door");
  check(WORLD.getTargetLockReason(arenaDoor, state).includes("ELIANOR"));
});

test("Les objectifs suivent le scénario canonique sans ouvrir la mission 3", () => {
  const state = newCampaign();
  equal(WORLD.getObjective(state, "entrance"), "FRANCHIR LA PASSERELLE EFFONDRÉE AVEC LE DASH");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée franchie");
  equal(WORLD.getObjective(state, "entrance"), "ATTEINDRE LE SCRIPTORIUM");
  const complete = completeProgress();
  equal(WORLD.getObjective(complete, "exitGallery"), "MISSION 2 TERMINÉE · PROCHAINE ÉTAPE : LES RUINES ANCIENNES");
  equal(complete.world.doors.ruinsRoad, false, "La route vers la mission 3 ne doit pas être ouverte");
  const again = CORE.completeMission(complete);
  equal(again.ok, true, "La fin reste idempotente après validation");
  equal(again.ending, "ruins-road");
});

function run() {
  const results = [];
  tests.forEach(({ name, fn }) => {
    const before = checks;
    try {
      fn();
      results.push({ name, ok: true, checks: checks - before });
    } catch (error) {
      results.push({ name, ok: false, checks: checks - before, error: error.stack || String(error) });
    }
  });
  const failed = results.filter((result) => !result.ok);
  const report = {
    schema: "gallia.mission-2.logic-tests.v1",
    status: failed.length ? "FAIL" : "PASS",
    tests: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    checks,
    results,
    limits: [
      "Tests logiciels déterministes sous Node, pas un playtest navigateur.",
      "Aucun rendu WebGL, audio réel, périphérique physique ou mesure de performance.",
      "Les placements, la gravité ajustée et les assets restent des choix de travail réversibles."
    ]
  };
  return report;
}

if (require.main === module) {
  const report = run();
  const output = process.argv[2] || path.join(__dirname, "reports", "logic-tests.json");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  resultsLine(report);
  if (report.status !== "PASS") process.exitCode = 1;
}

function resultsLine(report) {
  report.results.forEach((result) => console.log(`${result.ok ? "PASS" : "FAIL"} ${result.name}${result.error ? `\n${result.error}` : ""}`));
  console.log(`${report.status}: ${report.passed}/${report.tests} tests, ${report.checks} checks`);
}

module.exports = { run, fullProgress, rewardedProgress, completeProgress, newCampaign, validCampaign, flatZone };
