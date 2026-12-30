"use strict";

const fs = require("fs");
const path = require("path");
const CONTENT = require("../../mission-2-40min/js/mission-2-content.js");
const CORE = require("../../mission-2-40min/js/mission-2-core.js");
const WORLD = require("../../mission-2-40min/js/mission-2-world.js");
const RUNTIME = require("../../mission-2-40min/js/mission-2-runtime.js");

const CAMPAIGN = require("../../mission-2-40min/js/mission-2-campaign.js");

const tests = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) throw new Error(message || "Échec du contrôle");
}

function equal(actual, expected, message) {
  check(Object.is(actual, expected), `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}`);
}

function near(actual, expected, tolerance, message) {
  check(Math.abs(actual - expected) <= tolerance, `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}, tolerance=${tolerance}`);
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
    waxKey: true,
    maxHp: CONTENT.entry.maxHp,
    recoveredRelics: ["coeur-de-cendre"],
    completedRites: ["sang"],
    monasteryGateOpen: false
  };
}

function newCampaign() {
  return CORE.createCampaignHandoff(validCampaign());
}

function validate(state, label) {
  const errors = CORE.validateSaveData(state);
  check(errors.length === 0, `${label || "Sauvegarde"}: ${errors.join(", ")}`);
}

function fullProgress() {
  const state = newCampaign();
  expectOk(CORE.setDoor(state, "monasteryGate", true), "porte");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "avertissement");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "présentation");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "checkpoint scriptorium");
  expectOk(CORE.readLore(state, "royalBook"), "livre royal");
  expectOk(CORE.readLore(state, "originalBook"), "livre original");
  expectOk(CORE.completeDialogue(state, "elianor-archives"), "dialogue archives");
  expectOk(CORE.setStoryFlags(state, ["catacombsCrossed", "catacombsExitOpen"]), "catacombes");
  expectOk(CORE.setCheckpoint(state, "catacombs-exit", { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 }), "checkpoint tour");
  expectOk(CORE.setStoryFlag(state, "westTowerCrossed"), "tour ouest");
  expectOk(CORE.setCheckpoint(state, "bell-tower-base", { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 }), "checkpoint clocher");
  expectOk(CORE.completeDialogue(state, "elianor-bell-door"), "briefing");
  expectOk(CORE.setStoryFlag(state, "bossIntroSeen"), "introduction boss");
  expectOk(CORE.setCheckpoint(state, "arena-door", { zone: "arena", x: 0, y: 12, z: 10, yaw: 0 }), "checkpoint arène");
  validate(state, "progression complète");
  return state;
}

function scriptoriumProgress() {
  const state = newCampaign();
  expectOk(CORE.setDoor(state, "monasteryGate", true), "porte");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "avertissement");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "présentation");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "checkpoint scriptorium");
  validate(state, "scriptorium");
  return state;
}

function riteReadyProgress() {
  const state = fullProgress();
  expectOk(CORE.setStoryFlag(state, "bossDefeated"), "boss vaincu");
  expectOk(CORE.recoverRelic(state, "poumon-de-cire"), "poumon");
  expectOk(CORE.activateChapelReliquary(state), "reliquaire");
  expectOk(CORE.completeSouffleRite(state), "rite");
  expectOk(CORE.setCheckpoint(state, "after-rite", { zone: "chapel", x: 0, y: 0, z: -5.2, yaw: 0 }), "checkpoint rite");
  validate(state, "rite prêt");
  return state;
}

function rewardedProgress() {
  const state = riteReadyProgress();
  expectOk(CORE.unlockMission2Reward(state), "récompense");
  expectOk(CORE.setCheckpoint(state, "after-reward", { zone: "exitGallery", x: 0, y: 0, z: 0.35, yaw: 0 }), "checkpoint récompense");
  validate(state, "récompense");
  return state;
}

function runtimeSave(hp = CONTENT.entry.maxHp, flasks = CONTENT.entry.flasks) {
  return { version: 1, hp, maxHp: CONTENT.entry.maxHp, flasks };
}

function storageMock(initial = {}) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, String(value)]));
  let writes = 0;
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      writes += 1;
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    get writes() {
      return writes;
    }
  };
}

function audioStub() {
  return {
    updates: [],
    events: [],
    active: null,
    setActive(value) {
      this.active = Boolean(value);
    },
    handleEvent(event) {
      this.events.push(event);
    },
    update(time, mode, state) {
      this.updates.push({ time, mode, state: Object.assign({}, state) });
    },
    ensure() {
      return true;
    },
    setEnabled() {}
  };
}

function assetsStub() {
  return {
    setActive() {},
    sync() {},
    handleEvent() {},
    onLanternChanged() {}
  };
}

function saveText(state, runtime = runtimeSave()) {
  return CORE.serializeSession(state, runtime);
}

function createLoadedRuntime(state, options = {}) {
  const runtimeState = options.runtime || runtimeSave();
  const text = options.text || saveText(state, runtimeState);
  const storage = options.storage || storageMock({ [CONTENT.storageKeys.progression]: text });
  const audio = options.audio || audioStub();
  const runtime = RUNTIME.createMission2Runtime(null, null, {
    storage,
    audio,
    assets: assetsStub(),
    simulationEnabled: options.simulationEnabled === true
  });
  const result = runtime.load(storage.getItem(CONTENT.storageKeys.progression), null);
  expectOk(result, "chargement runtime");
  runtime.setActive(true);
  runtime.drainEvents();
  return { runtime, storage, audio, result };
}

function createMission1(handoff = validCampaign()) {
  return {
    active: null,
    resetCount: 0,
    getCampaignHandoff() {
      return handoff;
    },
    setActive(value) {
      this.active = Boolean(value);
    },
    reset() {
      this.resetCount += 1;
      this.active = true;
      return { x: 0, y: 1.6, z: 38, yaw: 0 };
    },
    update() {
      return [];
    },
    drainEvents() {
      return [];
    },
    getState() {
      return { missionId: "mission-1", player: { hp: 125, maxHp: 125, flasks: 2 } };
    },
    getMaxHp() {
      return 125;
    },
    getFioles() {
      return 2;
    },
    getZoneGroups() {
      return new Map();
    }
  };
}

function eyePosition(instance) {
  return instance.getState().player.eyePosition;
}

function targetSnapshot(instance, id) {
  return instance.getDevSnapshot().targets.find((target) => target.id === id) || null;
}

function aimAt(instance, target) {
  const eye = eyePosition(instance);
  const dx = target.x - eye.x;
  const dy = target.y - eye.y;
  const dz = target.z - eye.z;
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, Math.hypot(dx, dz))
  };
}

function interactTarget(instance, id) {
  const target = targetSnapshot(instance, id);
  check(target, `Cible visible absente: ${id}`);
  return instance.interact(eyePosition(instance), aimAt(instance, target), id);
}

function walkTo(instance, x, z, events = [], tolerance = 0.12, maximumSteps = 1200) {
  for (let index = 0; index < maximumSteps; index += 1) {
    const state = instance.getState();
    const dx = x - state.player.position.x;
    const dz = z - state.player.position.z;
    if (Math.hypot(dx, dz) <= tolerance) return true;
    const yaw = Math.atan2(-dx, -dz);
    instance.movePlayer(eyePosition(instance), yaw, { KeyW: true }, 0.02, false, null, 1);
    const drained = instance.drainEvents();
    events.push(...drained);
    if (drained.some((event) => event.type === "fallRecovered" || event.type === "mission2FallRecovered")) {
      throw new Error(`Chute pendant le déplacement vers ${x},${z}: ${JSON.stringify(instance.getState().player.position)}`);
    }
  }
  return false;
}

function mission2Campaign(storage, mission1 = createMission1(), audio = audioStub()) {
  return CAMPAIGN.createCampaignController({
    mission1,
    scene: null,
    camera: null,
    storage,
    soundEnabled: false,
    simulationEnabled: true,
    audioFactory: () => audio,
    assetsFactory: () => assetsStub()
  });
}

// Relais et activation.
test("Le relais incomplet est refusé et le relais complet active seulement la mission 2", () => {
  const incomplete = validCampaign();
  incomplete.riteDone = false;
  const incompleteMission1 = createMission1(incomplete);
  const rejected = mission2Campaign(storageMock(), incompleteMission1);
  let error = null;
  try { rejected.startMission2(); } catch (caught) { error = caught; }
  check(error instanceof Error, "Le relais incomplet doit être refusé");
  equal(rejected.getActiveId(), "mission1");
  equal(incompleteMission1.active, null, "La mission 1 ne doit pas être désactivée après un relais refusé");

  const mission1 = createMission1();
  const audio = audioStub();
  const campaign = mission2Campaign(storageMock(), mission1, audio);
  const spawn = campaign.startMission2();
  equal(campaign.getActiveId(), "mission2");
  equal(mission1.active, false);
  equal(campaign.getMission2().getState().zone, "entrance");
  near(spawn.y, CONTENT.player.eyeHeight, 1e-9, "Hauteur du relais");
  near(eyePosition(campaign).y, CONTENT.player.eyeHeight, 1e-9, "Hauteur yeux après relais");
  equal(audio.active, true);

  campaign.setActive(false);
  const pausedZ = campaign.getState().player.position.z;
  campaign.movePlayer(eyePosition(campaign), 0, { KeyW: true }, 0.1);
  near(campaign.getState().player.position.z, pausedZ, 1e-9, "Mouvement pendant la pause");
  equal(mission1.active, false, "La pause de la mission 2 ne doit pas réactiver la mission 1");
  campaign.setActive(true);
  campaign.movePlayer(eyePosition(campaign), 0, { KeyW: true }, 0.1);
  check(campaign.getState().player.position.z < pausedZ, "La reprise doit rendre le mouvement possible");
  equal(mission1.active, false);

  campaign.reset();
  equal(campaign.getActiveId(), "mission1");
  equal(mission1.active, true);
  equal(audio.active, false);
  equal(mission1.resetCount, 1);
});

// Dialogues à choix répétables.
test("Les choix d’Elianor restent répétables dans les deux ordres", () => {
  const orders = [["wound", "protect", "wound", "protect"], ["protect", "wound", "protect", "wound"]];
  orders.forEach((order, orderIndex) => {
    const { runtime } = createLoadedRuntime(scriptoriumProgress());
    order.forEach((choiceId, index) => {
      const choice = CONTENT.dialogueChoices.find((item) => item.id === choiceId);
      const dialogue = runtime.chooseDialogue(choiceId);
      check(dialogue && dialogue.id === choice.dialogueId, `Choix ${choiceId} indisponible`);
      equal(dialogue.pages.length, CONTENT.dialogues[choice.dialogueId].length, "Pages du choix");
      const completed = runtime.completeDialogue(dialogue.id);
      equal(completed.ok, true, `Choix ${orderIndex}/${index}`);
      equal(completed.repeatable, true, "Le choix doit rester répétable");
    });
    const state = runtime.getState();
    equal(state.flags.elianorWoundChoice, true);
    equal(state.flags.elianorProtectChoice, true);
    equal(state.world.dialoguesSeen["elianor-choice-wound"], true);
    equal(state.world.dialoguesSeen["elianor-choice-protect"], true);
    equal(runtime.chooseDialogue(order[0]).pages[0].text, CONTENT.dialogues[CONTENT.dialogueChoices.find((item) => item.id === order[0]).dialogueId][0].text);
  });
});

// Session, migration et refus sans écrasement.
test("La session conserve PV et fioles et migre une ancienne sauvegarde nue", () => {
  const legacyText = CORE.serializeProgression(newCampaign());
  const legacyStorage = storageMock({ [CONTENT.storageKeys.progression]: legacyText });
  const legacyRuntime = RUNTIME.createMission2Runtime(null, null, { storage: legacyStorage, assets: assetsStub(), audio: audioStub(), simulationEnabled: false });
  const migrated = legacyRuntime.load(legacyText, null);
  equal(migrated.ok, true);
  equal(migrated.runtimeMigrated, true);
  equal(migrated.runtimeMigration, "defaults-v1");
  equal(migrated.hp, CONTENT.entry.maxHp);
  equal(migrated.flasks, CONTENT.entry.flasks);
  equal(legacyRuntime.hasSave(), true);

  const state = newCampaign();
  const { runtime, storage } = createLoadedRuntime(state, { runtime: runtimeSave(87, 1) });
  equal(runtime.getState().player.hp, 87);
  equal(runtime.getState().player.flasks, 1);
  runtime.setHealth(91);
  const saved = runtime.save();
  equal(saved.ok, true);
  const envelope = JSON.parse(saved.serialized);
  equal(envelope.version, 2);
  equal(envelope.missionId, "mission-2");
  equal(envelope.runtime.hp, 91);
  equal(envelope.runtime.flasks, 1);
  runtime.setHealth(20);
  const loaded = runtime.load(saved.serialized, null);
  equal(loaded.ok, true);
  equal(loaded.runtimeMigrated, false);
  equal(runtime.getState().player.hp, 91, "PV rechargés");
  equal(runtime.getState().player.flasks, 1, "Fioles rechargées");
  near(loaded.spawn.y, CONTENT.player.eyeHeight, 1e-9, "Spawn en coordonnées yeux");

  const invalidEnvelopes = [];
  const unknownEnvelope = JSON.parse(saved.serialized);
  unknownEnvelope.unexpected = true;
  invalidEnvelopes.push(unknownEnvelope);
  const unknownRuntime = JSON.parse(saved.serialized);
  unknownRuntime.runtime.unexpected = true;
  invalidEnvelopes.push(unknownRuntime);
  [0, 126, 1.5].forEach((hp) => {
    const invalid = JSON.parse(saved.serialized);
    invalid.runtime.hp = hp;
    invalidEnvelopes.push(invalid);
  });
  [-1, 3, 0.5].forEach((flasks) => {
    const invalid = JSON.parse(saved.serialized);
    invalid.runtime.flasks = flasks;
    invalidEnvelopes.push(invalid);
  });
  const invalidMax = JSON.parse(saved.serialized);
  invalidMax.runtime.maxHp = 100;
  invalidEnvelopes.push(invalidMax);
  const missingRuntime = JSON.parse(saved.serialized);
  delete missingRuntime.runtime;
  invalidEnvelopes.push(missingRuntime);

  invalidEnvelopes.forEach((invalid, index) => {
    const text = JSON.stringify(invalid);
    const invalidStorage = storageMock({ [CONTENT.storageKeys.progression]: text });
    const candidate = RUNTIME.createMission2Runtime(null, null, { storage: invalidStorage, assets: assetsStub(), audio: audioStub(), simulationEnabled: false });
    const result = candidate.load(text, null);
    equal(result.ok, false, `Sauvegarde invalide ${index}`);
    equal(candidate.hasSave(), false, `hasSave invalide ${index}`);
    equal(invalidStorage.writes, 0, `Aucune écriture après refus ${index}`);
    equal(invalidStorage.getItem(CONTENT.storageKeys.progression), text, `Sauvegarde préservée ${index}`);
  });

  const writesBeforeDeath = storage.writes;
  const textBeforeDeath = storage.getItem(CONTENT.storageKeys.progression);
  runtime.setHealth(0);
  const deadSave = runtime.save();
  equal(deadSave.ok, false);
  equal(deadSave.reason, "dead");
  check(Boolean(deadSave.message), "Message de sauvegarde refusée");
  equal(storage.writes, writesBeforeDeath, "Aucune écriture à 0 PV");
  equal(storage.getItem(CONTENT.storageKeys.progression), textBeforeDeath);
  const deadDash = runtime.queueDash();
  equal(deadDash.ok, false);
  check(Boolean(deadDash.message), "Message de dash à 0 PV");
  const deadHeal = runtime.requestHeal();
  equal(deadHeal.ok, false);
  check(Boolean(deadHeal.message), "Message de soin à 0 PV");
});

// Chute non létale.
test("Les chutes récupèrent le checkpoint sans dégât ni mort et sautent les triggers", () => {
  const state = rewardedProgress();
  state.deaths = 3;
  const { runtime, storage } = createLoadedRuntime(state, { runtime: runtimeSave(87, 1) });
  const events = [];
  let recovered = null;
  for (let index = 0; index < 500 && !recovered; index += 1) {
    runtime.movePlayer(eyePosition(runtime), 0, { KeyW: true }, 0.01);
    const drained = runtime.drainEvents();
    events.push(...drained);
    recovered = drained.find((event) => event.type === "fallRecovered") || null;
  }
  check(recovered, "La chute doit émettre fallRecovered");
  equal(recovered.hp, 87);
  equal(recovered.maxHp, CONTENT.entry.maxHp);
  equal(recovered.flasks, 1);
  equal(recovered.deaths, 3);
  near(recovered.y, CONTENT.player.eyeHeight, 1e-9, "Coordonnée yeux de récupération");
  near(recovered.z, 0.35, 1e-9, "Retour au checkpoint");
  equal(events.some((event) => event.type === "playerDamage"), false, "Aucun dégât de chute");
  equal(events.some((event) => event.type === "playerDeath"), false, "Aucune mort de chute");
  equal(events.some((event) => event.type === "dialogueRequest"), false, "Aucun trigger après récupération");
  const current = runtime.getState();
  equal(current.player.hp, 87);
  equal(current.player.flasks, 1);
  equal(current.stats.deaths, 3);
  equal(current.flags.rewardReceived, true);
  equal(current.flags.rewardTutorialComplete, false);
  equal(current.capabilities.doubleJump, true);
  check(current.recoveredRelics.includes("poumon-de-cire"), "Relique conservée après chute");
  near(current.player.position.z, 0.35, 1e-9);
  equal(current.tutorial.runDistance, 0, "Tutoriel réinitialisé sans validation forcée");
  const persisted = JSON.parse(storage.getItem(CONTENT.storageKeys.progression));
  equal(persisted.runtime.hp, 87);
  equal(persisted.runtime.flasks, 1);
  equal(persisted.progression.deaths, 3);
});

// Transition via la façade et audio extérieur.
test("La façade transmet une seule hauteur yeux et le caractère extérieur à l’audio", () => {
  const state = riteReadyProgress();
  const storage = storageMock({ [CONTENT.storageKeys.progression]: saveText(state, runtimeSave(91, 1)) });
  const audio = audioStub();
  const campaign = mission2Campaign(storage, createMission1(), audio);
  const loaded = campaign.loadMission2();
  equal(loaded.ok, true);
  campaign.setActive(true);
  campaign.drainEvents();
  const reward = interactTarget(campaign, "air-current");
  equal(reward.id, "mission-2-reward");
  const events = [];
  check(walkTo(campaign, 0, -7, events), "Approche de la galerie");
  const transition = interactTarget(campaign, "gallery-door");
  equal(transition.teleport, true);
  near(transition.y, CONTENT.player.eyeHeight, 1e-9, "Téléport en coordonnées yeux");
  events.push(...campaign.drainEvents());
  const zone = events.find((event) => event.type === "zone" && event.zone === "exitGallery");
  check(zone, "Événement zone manquant");
  near(zone.y, CONTENT.player.eyeHeight, 1e-9, "La façade ne doit pas ajouter une seconde hauteur yeux");
  campaign.update(0, 0, { active: true });
  equal(audio.updates[audio.updates.length - 1].state.outdoor, true, "Vent extérieur dans la galerie");

  const indoorStorage = storageMock({ [CONTENT.storageKeys.progression]: saveText(scriptoriumProgress()) });
  const indoorAudio = audioStub();
  const indoor = mission2Campaign(indoorStorage, createMission1(), indoorAudio);
  equal(indoor.loadMission2().ok, true);
  indoor.setActive(true);
  indoor.update(0, 0, { active: true });
  equal(indoorAudio.updates[indoorAudio.updates.length - 1].state.outdoor, false, "Vent coupé dans le scriptorium");
});

// Parcours logiciel complet de la fin de mission 2.
test("Le parcours rite, récompense, double saut, Elianor et fin reste ordonné", () => {
  const state = riteReadyProgress();
  const { runtime } = createLoadedRuntime(state, { runtime: runtimeSave(91, 1) });
  equal(runtime.getState().player.hp, 91);
  equal(runtime.getState().player.flasks, 1);
  equal(CORE.completeMission(state).ok, false, "La fin ne peut pas précéder la scène finale");

  const reward = interactTarget(runtime, "air-current");
  equal(reward.id, "mission-2-reward");
  let current = runtime.getState();
  equal(current.capabilities.run, true);
  equal(current.capabilities.doubleJump, true);
  equal(current.flags.rewardReceived, true);
  equal(current.player.hp, CONTENT.entry.maxHp, "Le checkpoint de récompense restaure les PV une fois");
  equal(current.player.flasks, CONTENT.entry.flasks);
  check(current.recoveredRelics.includes("coeur-de-cendre") && current.recoveredRelics.includes("poumon-de-cire"), "Inventaire réel conservé");

  const events = [];
  check(walkTo(runtime, 0, -7, events), "Approche de la porte de galerie");
  const transition = interactTarget(runtime, "gallery-door");
  equal(transition.teleport, true);
  near(transition.y, CONTENT.player.eyeHeight, 1e-9);
  events.push(...runtime.drainEvents());
  const zone = events.find((event) => event.type === "zone" && event.zone === "exitGallery");
  check(zone, "Transition vers la galerie");
  near(zone.y, CONTENT.player.eyeHeight, 1e-9);

  let jumped = false;
  let doubled = false;
  let jumpTime = 0;
  let landed = false;
  const jumpTrace = [];
  for (let index = 0; index < 700; index += 1) {
    const time = index * 0.01;
    current = runtime.getState();
    const keys = { KeyW: true, Space: false };
    if (!jumped && current.player.position.z <= 0) {
      keys.Space = true;
      jumped = true;
      jumpTime = time;
    }
    if (jumped && !doubled && time - jumpTime >= 0.4) {
      keys.Space = true;
      doubled = true;
    }
    runtime.movePlayer(eyePosition(runtime), 0, keys, 0.01);
    const drained = runtime.drainEvents();
    events.push(...drained);
    if (drained.some((event) => ["jump", "landed"].includes(event.type))) {
      jumpTrace.push({ events: drained, tutorial: runtime.getState().tutorial, position: runtime.getState().player.position });
    }
    equal(drained.some((event) => event.type === "fallRecovered"), false, "Chute pendant le double saut réussi");
    current = runtime.getState();
    if (current.player.grounded && Math.abs(current.player.position.y - CONTENT.physics.finalPlatformHeight) < 1e-6 && current.player.position.z < -4.7) {
      landed = true;
      break;
    }
  }
  equal(jumped, true, "Saut simple déclenché");
  equal(doubled, true, "Double saut déclenché");
  equal(landed, true, `Atterrissage attendu: ${JSON.stringify(runtime.getState().player.position)}`);
  equal(runtime.getState().flags.rewardTutorialComplete, true, `Tutoriel validé par le vrai déplacement runtime: ${JSON.stringify(runtime.getState().tutorial)} ${JSON.stringify(jumpTrace)}`);

  check(walkTo(runtime, 0, -8.7, events), "Approche d’Elianor et de la route");
  const dialogue = interactTarget(runtime, "elianor-departure");
  equal(dialogue.id, "elianor-after-rite");
  equal(dialogue.pages.length, 2, "Seulement les deux répliques canoniques");
  equal(dialogue.pages[0].text, CONTENT.dialogues["elianor-after-rite"][0].text);
  equal(dialogue.pages[1].text, CONTENT.dialogues["elianor-after-rite"][1].text);
  equal(dialogue.pages.some((page) => page.text.includes("touche ta main")), false, "Aucune action ajoutée entre crochets");
  expectOk(runtime.completeDialogue(dialogue.id), "scène finale");
  const completion = interactTarget(runtime, "ruins-road");
  equal(completion.id, "mission-2-complete");
  events.push(...runtime.drainEvents());
  equal(events.some((event) => event.type === "complete"), true, "Événement de fin");
  current = runtime.getState();
  equal(current.flags.missionComplete, true);
  equal(current.world.doors.ruinsRoad, false, "La mission 3 ne doit pas être ouverte");
  equal(current.flags.elianorFinalSeen, true);
  check(current.recoveredRelics.includes("poumon-de-cire"), "Le Poumon reste dans l’inventaire après la fin");
  equal(runtime.getTargetViews().get("ruins-road").mesh.visible, false, "La route est masquée après missionComplete");
  equal(targetSnapshot(runtime, "ruins-road"), null);
});

// Campagne, sauvegarde et autorité des PV.
test("La campagne recharge les PV autoritaires et refuse une session invalide sans écrasement", () => {
  const storage = storageMock();
  const campaign = mission2Campaign(storage);
  campaign.startMission2();
  const runtime = campaign.getMission2();
  runtime.setHealth(83);
  const saved = campaign.save();
  equal(saved.ok, true);
  equal(campaign.hasSave(), true);
  const validText = storage.getItem(CONTENT.storageKeys.progression);
  runtime.setHealth(31);
  const loaded = campaign.loadMission2();
  equal(loaded.ok, true);
  equal(loaded.hp, 83);
  equal(campaign.getState().player.hp, 83);
  equal(campaign.getState().player.maxHp, CONTENT.entry.maxHp);

  runtime.setHealth(29);
  const invalid = JSON.parse(validText);
  invalid.runtime.hp = 0;
  invalid.runtime.unknown = true;
  const invalidText = JSON.stringify(invalid);
  storage.setItem(CONTENT.storageKeys.progression, invalidText);
  const writesBefore = storage.writes;
  equal(campaign.hasSave(), false);
  const rejected = campaign.loadMission2();
  equal(rejected.ok, false);
  equal(storage.writes, writesBefore, "Aucun write pendant un chargement refusé");
  equal(storage.getItem(CONTENT.storageKeys.progression), invalidText, "L’ancienne donnée n’est pas remplacée");
  equal(campaign.getState().player.hp, 29, "Le runtime courant reste intact après refus");

  const bareStorage = storageMock({ [CONTENT.storageKeys.progression]: CORE.serializeProgression(newCampaign()) });
  const bareCampaign = mission2Campaign(bareStorage);
  equal(bareCampaign.hasSave(), true, "Une ancienne sauvegarde nue reste reconnue");
  const migrated = bareCampaign.loadMission2();
  equal(migrated.ok, true);
  equal(migrated.runtimeMigrated, true);
  equal(migrated.hp, CONTENT.entry.maxHp);
});

test("La campagne mappe la mort une fois et expose les PV déjà appliqués par le runtime", () => {
  const state = fullProgress();
  expectOk(CORE.setCheckpoint(state, "arena-door", { zone: "arena", x: 0, y: 12, z: 6, yaw: 0 }), "position de combat");
  const storage = storageMock({ [CONTENT.storageKeys.progression]: saveText(state, runtimeSave(125, 2)) });
  const campaign = mission2Campaign(storage);
  equal(campaign.loadMission2().ok, true);
  campaign.setActive(true);
  campaign.drainEvents();
  const events = [];
  let firstHit = null;
  for (let index = 0; index < 200 && !firstHit; index += 1) {
    events.push(...campaign.update(0.05, index * 0.05, { active: true }));
    firstHit = events.find((event) => event.type === "mission2PlayerHit") || null;
  }
  check(firstHit, "Le boss doit toucher le joueur immobile dans cette simulation");
  equal(firstHit.hp, campaign.getState().player.hp, "L’événement porte les PV autoritaires, pas une estimation du menu");
  equal(firstHit.hp, CONTENT.entry.maxHp - firstHit.damage);

  campaign.setHealth(1);
  let deaths = 0;
  for (let index = 0; index < 400 && deaths === 0; index += 1) {
    campaign.movePlayer(eyePosition(campaign), campaign.getState().player.yaw, {}, 0.05);
    events.push(...campaign.drainEvents());
    const drained = campaign.update(0.05, 20 + index * 0.05, { active: true });
    events.push(...drained);
    deaths += drained.filter((event) => event.type === "mission2PlayerDeath").length;
  }
  equal(deaths, 1, "Un seul événement de mort");
  equal(campaign.getState().player.hp, 0);
  const beforeRespawnDeaths = campaign.getState().stats.deaths;
  campaign.respawn();
  equal(campaign.getState().stats.deaths, beforeRespawnDeaths + 1, "Seul respawn comptabilisera la mort");
  equal(campaign.getState().player.hp, CONTENT.entry.maxHp);
  const mappedDeaths = events.filter((event) => event.type === "mission2PlayerDeath").length;
  equal(mappedDeaths, 1, "Aucun doublon de mort dans les événements mappés");
});

// Actions et audio.
test("Les actions retournent toujours un message et le soin expose les PV finaux", () => {
  const { runtime, audio } = createLoadedRuntime(newCampaign());
  runtime.update(0, 0, { active: true });
  equal(audio.updates[audio.updates.length - 1].state.outdoor, true, "Entrée extérieure");
  const dash = runtime.queueDash();
  equal(dash.ok, true);
  check(Boolean(dash.message), "Message de dash accepté");
  const fullHeal = runtime.requestHeal();
  equal(fullHeal.ok, false);
  equal(fullHeal.reason, "full-hp");
  check(Boolean(fullHeal.message), "Message de soin à vie pleine");
  equal(runtime.getFioles(), CONTENT.entry.flasks, "Fiole conservée à vie pleine");

  runtime.setHealth(80);
  const heal = runtime.requestHeal();
  equal(heal.ok, true);
  check(Boolean(heal.message), "Message de soin accepté");
  equal(runtime.getFioles(), CONTENT.entry.flasks - 1);
  runtime.drainEvents();
  const events = [];
  for (let index = 0; index < 30; index += 1) {
    runtime.movePlayer(eyePosition(runtime), 0, {}, 0.05);
    events.push(...runtime.drainEvents());
  }
  const healed = events.find((event) => event.type === "healEnd");
  check(healed, "Fin de soin");
  equal(healed.hp, CONTENT.entry.maxHp);
  equal(healed.amount, CONTENT.entry.maxHp - 80);
  equal(runtime.getState().player.hp, healed.hp, "PV finaux autoritaires");
  const rejected = runtime.requestHeal();
  equal(rejected.ok, false);
  equal(rejected.reason, "full-hp");
  check(Boolean(rejected.message), "Message de second refus");
  equal(runtime.getFioles(), CONTENT.entry.flasks - 1, "Aucune fiole supplémentaire consommée");

  const indoor = createLoadedRuntime(scriptoriumProgress());
  indoor.runtime.update(0, 0, { active: true });
  equal(indoor.audio.updates[indoor.audio.updates.length - 1].state.outdoor, false, "Intérieur sans vent extérieur");
});

function run() {
  const results = [];
  const startedChecks = checks;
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
  return {
    schema: "gallia.mission-2.campaign-tests.v1",
    status: failed.length ? "FAIL" : "PASS",
    mode: "PASS_SOFTWARE_ONLY",
    tests: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    checks: checks - startedChecks,
    results,
    limits: [
      "Tests logiciels sous Node avec runtime, campagne, collisions et simulation réels.",
      "Assets et Web Audio sont des espions ou des modes headless, pas un rendu ou une écoute réelle.",
      "Aucun navigateur, WebGL, DOM réel, périphérique physique, mesure de performance ou playtest humain."
    ]
  };
}

if (require.main === module) {
  const report = run();
  const output = process.argv[2] || path.join(__dirname, "reports", "campaign-tests.json");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  report.results.forEach((result) => console.log(`${result.ok ? "PASS" : "FAIL"} ${result.name}${result.error ? `\n${result.error}` : ""}`));
  console.log(`${report.status}: ${report.passed}/${report.tests} tests, ${report.checks} checks`);
  if (report.status !== "PASS") process.exitCode = 1;
}

module.exports = { run };
