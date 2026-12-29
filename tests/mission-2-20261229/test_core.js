"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const CONTENT_PATH = process.env.MISSION2_CONTENT_PATH || path.join(ROOT, "mission-2-40min/js/mission-2-content.js");
const CORE_PATH = process.env.MISSION2_CORE_PATH || path.join(ROOT, "mission-2-40min/js/mission-2-core.js");
const CONTENT = require(CONTENT_PATH);
const core = require(CORE_PATH);

const results = [];
let current = null;

function check(condition, message) {
  current.checks += 1;
  if (!condition) {
    current.failedChecks += 1;
    throw new Error(message || "Contrôle échoué.");
  }
}

function equal(actual, expected, message) {
  let passed = true;
  let detail = "";
  try {
    assert.deepStrictEqual(actual, expected);
  } catch (error) {
    passed = false;
    detail = error.message;
  }
  check(passed, (message || "Valeurs différentes.") + (detail ? " " + detail : ""));
}

function close(actual, expected, message, epsilon = 1e-9) {
  check(Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon,
    (message || "Valeur hors tolérance.") + ` Reçu ${actual}, attendu ${expected}.`);
}

function test(name, callback) {
  const result = { name, checks: 0, failedChecks: 0, status: "PASS", error: null };
  current = result;
  try {
    callback();
  } catch (error) {
    result.status = "FAIL";
    result.error = error.message;
  } finally {
    results.push(result);
    current = null;
  }
}

function airborneState() {
  const state = core.createJumpState();
  core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0.2);
  return state;
}

function progressedState() {
  const state = core.createInitialProgression();
  equal(core.recoverRelic(state, CONTENT.reward.relicId).ok, true, "Récupération du Poumon.");
  equal(core.activateChapelReliquary(state).ok, true, "Activation du reliquaire.");
  equal(core.completeSouffleRite(state).ok, true, "Rite du Souffle.");
  return state;
}

function rewardedState() {
  const state = progressedState();
  equal(core.unlockMission2Reward(state).ok, true, "Récompense de mission 2.");
  return state;
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function relativeToRoot(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join("/");
}

test("contenu canonique et valeurs non arbitrées", () => {
  equal(CONTENT.id, "mission-2");
  equal(CONTENT.durationTargetSeconds, 2400);
  equal(CONTENT.entry.maxHp, 125);
  equal(CONTENT.entry.flasks, 2);
  equal(CONTENT.entry.capabilities, { dash: true, run: false, doubleJump: false });
  equal(CONTENT.player.walkSpeed, 2.4);
  equal(CONTENT.player.runSpeed, 4.6);
  equal(CONTENT.jump.doubleImpulse, 5.8);
  equal(CONTENT.jump.coyoteTime, 0.12);
  equal(CONTENT.jump.inputBuffer, 0.15);
  equal(CONTENT.dash.distance, 7);
  equal(CONTENT.dash.duration, 0.22);
  equal(CONTENT.dash.invulnerability, 0.16);
  equal(CONTENT.dash.recovery, 0.75);
  close(CONTENT.dash.totalCooldown, CONTENT.dash.duration + CONTENT.dash.recovery, "Cooldown total du dash.");
  equal(CONTENT.reward.formula, "Que le souffle franchisse les murs.");
  check(!Object.prototype.hasOwnProperty.call(CONTENT, "gravity"), "La gravité ne doit pas être inventée.");
  check(!Object.prototype.hasOwnProperty.call(CONTENT.jump, "simpleImpulse"), "Le saut simple ne doit pas être inventé.");
});

test("entrée directionnelle normalisée", () => {
  const move = core.normalizeMoveInput(3, 4);
  equal(move.active, true);
  equal(move.rawLength, 5);
  equal(move.length, 1);
  close(move.x, 0.6, "Composante x normalisée.");
  close(move.z, 0.8, "Composante z normalisée.");
});

test("entrées neutres ou invalides sans déplacement", () => {
  equal(core.getMoveVelocity({ run: true }, 0, 0), { x: 0, z: 0, speed: 0, active: false });
  equal(core.getMoveVelocity({ run: true }, NaN, Infinity), { x: 0, z: 0, speed: 0, active: false });
});

test("marche canonique avant la récompense", () => {
  const velocity = core.getMoveVelocity({ run: false }, 3, 4);
  close(velocity.speed, 2.4, "Vitesse de marche.");
  close(velocity.x, 1.44, "Vitesse x sans boost diagonal.");
  close(velocity.z, 1.92, "Vitesse z sans boost diagonal.");
});

test("course automatique après la récompense", () => {
  const velocity = core.getMoveVelocity({ run: true }, 3, 4);
  close(velocity.speed, 4.6, "Vitesse de course.");
  close(velocity.x, 2.76, "Course x normalisée.");
  close(velocity.z, 3.68, "Course z normalisée.");
});

test("entrée analogique bornée sans nouveau modificateur", () => {
  close(core.getMoveVelocity({ run: false }, 0.5, 0).speed, 1.2, "Marche analogique.");
  close(core.getMoveVelocity({ run: true }, 0.5, 0).speed, 2.3, "Course analogique.");
  close(core.getMoveVelocity({ run: true }, 8, 0).speed, 4.6, "Entrée bornée à une direction.");
});

test("saut simple annoncé sans impulsion inventée", () => {
  const state = core.createJumpState();
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: false }, { grounded: true, wallContact: false }, 0);
  equal(events.length, 1);
  equal(events[0].type, "jump");
  equal(events[0].kind, "simple");
  equal(events[0].impulse, null);
  equal(events[0].physicsValueRequired, true);
  equal(state.verticalVelocity, 0);
  equal(state.grounded, false);
});

test("priorité du saut simple pendant le coyote time", () => {
  const state = core.createJumpState();
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0.05);
  close(state.coyoteRemaining, 0.07, "Coyote time restant.");
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  equal(events.length, 1);
  equal(events[0].kind, "simple");
  equal(state.airJumpsUsed, 0);
});

test("coyote time expiré sans double saut débloqué", () => {
  const state = core.createJumpState();
  core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0.12);
  equal(state.coyoteRemaining, 0);
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0);
  equal(events, []);
});

test("mémoire d'entrée de 0,15 s sur l'atterrissage", () => {
  const state = airborneState();
  core.pressJump(state);
  core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0.1);
  close(state.jumpBufferRemaining, 0.05, "Mémoire restante.");
  const events = core.updateJumpState(state, { doubleJump: false }, { grounded: true, wallContact: false }, 0);
  equal(events.map((event) => event.type), ["landed", "jump"]);
  equal(events[1].kind, "simple");
});

test("mémoire d'entrée expirée", () => {
  const state = airborneState();
  core.pressJump(state);
  core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0.15);
  equal(state.jumpBufferRemaining, 0);
  const events = core.updateJumpState(state, { doubleJump: false }, { grounded: true, wallContact: false }, 0);
  equal(events.map((event) => event.type), ["landed"]);
});

test("double saut verrouillé avant la récompense", () => {
  const state = airborneState();
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: false }, { grounded: false, wallContact: false }, 0);
  equal(events, []);
  equal(state.airJumpsUsed, 0);
  equal(state.verticalVelocity, 0);
});

test("double saut canonique après la récompense", () => {
  const state = airborneState();
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  equal(events.length, 1);
  equal(events[0].kind, "double");
  equal(events[0].impulse, 5.8);
  equal(state.verticalVelocity, 5.8);
  equal(state.airJumpsUsed, 1);
});

test("aucun triple saut", () => {
  const state = airborneState();
  core.pressJump(state);
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  equal(events, []);
  equal(state.airJumpsUsed, 1);
});

test("le sol recharge le double saut", () => {
  const state = airborneState();
  core.pressJump(state);
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  core.updateJumpState(state, { doubleJump: true }, { grounded: true, wallContact: false }, 0);
  equal(state.airJumpsUsed, 0);
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0.2);
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  equal(events[0].kind, "double");
  equal(state.airJumpsUsed, 1);
});

test("un mur ne recharge pas le double saut", () => {
  const state = airborneState();
  core.pressJump(state);
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: false }, 0);
  core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: true }, 0);
  equal(state.wallContact, true);
  equal(state.airJumpsUsed, 1);
  core.pressJump(state);
  const events = core.updateJumpState(state, { doubleJump: true }, { grounded: false, wallContact: true }, 0);
  equal(events, []);
});

test("dash verrouillé et direction obligatoire", () => {
  const state = core.createDashState();
  equal(core.startDash(state, { dash: false }, 1, 0), { ok: false, reason: "locked" });
  equal(core.startDash(state, { dash: true }, 0, 0), { ok: false, reason: "direction" });
});

test("dash initialisé avec les valeurs canoniques", () => {
  const state = core.createDashState();
  equal(core.startDash(state, { dash: true }, 3, 4), { ok: true });
  close(state.direction.x, 0.6, "Direction x du dash.");
  close(state.direction.z, 0.8, "Direction z du dash.");
  close(state.remaining, 0.22, "Durée du dash.");
  close(state.cooldown, 0.97, "Cooldown total.");
  close(state.invulnerabilityRemaining, 0.16, "Invulnérabilité.");
});

test("distance de dash plafonnée à sept mètres", () => {
  const state = core.createDashState();
  core.startDash(state, { dash: true }, 1, 0);
  const first = core.updateDash(state, 0.1);
  close(first.distance, (7 / 0.22) * 0.1, "Distance partielle.");
  close(first.cooldown, 0.87, "Cooldown après 0,1 s.");
  const second = core.updateDash(state, 0.12);
  close(second.distanceCompleted, 7, "Distance totale.");
  close(second.cooldown, 0.75, "Récupération restante.");
  equal(second.dashing, false);
  equal(second.invulnerable, false);
  core.updateDash(state, 1);
  close(state.distanceCompleted, 7, "Aucun dépassement après la fin.");
});

test("dash analogique conserve la distance canonique", () => {
  for (const input of [[0.5, 0], [0.3, 0.4]]) {
    const state = core.createDashState();
    equal(core.startDash(state, { dash: true }, input[0], input[1]).ok, true, "Dash analogique accepté.");
    close(Math.hypot(state.direction.x, state.direction.z), 1, "Direction analogique normalisée.");
    const result = core.updateDash(state, 1);
    close(result.distance, 7, "Distance canonique avec entrée partielle.");
    close(result.distanceCompleted, 7, "Distance cumulée canonique avec entrée partielle.");
  }
});

test("direction du dash verrouillée pendant la ruée", () => {
  const state = core.createDashState();
  core.startDash(state, { dash: true }, 1, 0);
  const result = core.updateDash(state, 0.1);
  check(result.dx > 0, "Le dash avance sur x.");
  close(result.dz, 0, "Aucune déviation sur z.");
  close(state.direction.x, 1, "Direction conservée.");
  close(state.direction.z, 0, "Direction latérale conservée.");
});

test("invulnérabilité limitée à 0,16 s", () => {
  const state = core.createDashState();
  core.startDash(state, { dash: true }, 0, -1);
  equal(core.updateDash(state, 0.15).invulnerable, true);
  equal(core.updateDash(state, 0.01).invulnerable, false);
  close(state.remaining, 0.06, "La ruée continue après l'invulnérabilité.");
});

test("récupération du dash avant réutilisation", () => {
  const state = core.createDashState();
  core.startDash(state, { dash: true }, 1, 0);
  core.updateDash(state, 0.22);
  equal(core.startDash(state, { dash: true }, 1, 0), { ok: false, reason: "cooldown" });
  core.updateDash(state, 0.75);
  equal(state.cooldown, 0);
  equal(core.startDash(state, { dash: true }, 1, 0), { ok: true });
});

test("grand pas de temps sans surdistance", () => {
  const state = core.createDashState();
  core.startDash(state, { dash: true }, 0, 1);
  const result = core.updateDash(state, 1);
  close(result.distance, 7, "Distance bornée sur un grand pas.");
  close(result.distanceCompleted, 7, "Distance cumulée bornée.");
  equal(result.dashing, false);
  equal(result.cooldown, 0);
  close(core.updateDash(state, 1).distance, 0, "Aucun second dash implicite.");
});

test("progression initiale conforme à l'entrée de mission", () => {
  const state = core.createInitialProgression();
  equal(state.checkpoint, "entrance");
  equal(state.ritualStep, 1);
  equal(state.capabilities, { dash: true, run: false, doubleJump: false });
  equal(state.recoveredRelics, ["coeur-de-cendre"]);
  equal(state.completedRites, ["sang"]);
  equal(state.flags, { waxKey: true, chapelReliquaryActivated: false });
  equal(core.validateSaveData(state), []);
});

test("rite refusé sans le Poumon", () => {
  const state = core.createInitialProgression();
  equal(core.completeSouffleRite(state), { ok: false, reason: "relic-required" });
});

test("rite refusé sans activation du reliquaire", () => {
  const state = core.createInitialProgression();
  core.recoverRelic(state, CONTENT.reward.relicId);
  equal(core.completeSouffleRite(state), { ok: false, reason: "reliquary-required" });
});

test("récompense refusée avant le rite", () => {
  const state = core.createInitialProgression();
  equal(core.unlockMission2Reward(state), { ok: false, reason: "rite-required" });
  equal(core.setCheckpoint(state, "after-reward"), { ok: false, reason: "reward-required" });
});

test("chaîne relique, reliquaire, rite et récompense", () => {
  const state = core.createInitialProgression();
  equal(core.recoverRelic(state, CONTENT.reward.relicId), { ok: true, added: true });
  equal(core.recoverRelic(state, CONTENT.reward.relicId), { ok: true, added: false });
  equal(core.activateChapelReliquary(state), { ok: true });
  const rite = core.completeSouffleRite(state);
  equal(rite.ok, true);
  equal(rite.formula, "Que le souffle franchisse les murs.");
  equal(state.ritualStep, 2);
  equal(state.checkpoint, "after-rite");
  equal(state.capabilities, { dash: true, run: false, doubleJump: false });
  const reward = core.unlockMission2Reward(state);
  equal(reward.ok, true);
  equal(reward.capabilities, ["run", "doubleJump"]);
  equal(state.capabilities, { dash: true, run: true, doubleJump: true });
  equal(state.checkpoint, "after-reward");
  equal(core.validateSaveData(state), []);
});

test("checkpoints canoniques et refus des identifiants inconnus", () => {
  const state = core.createInitialProgression();
  equal(core.setCheckpoint(state, "scriptorium"), { ok: true });
  equal(state.checkpoint, "scriptorium");
  equal(core.setCheckpoint(state, "gallery-exit"), { ok: false, reason: "checkpoint" });
  equal(core.setCheckpoint(state, "after-rite"), { ok: false, reason: "rite-order" });
});

test("temps de jeu et morts bornés", () => {
  const state = core.createInitialProgression();
  close(core.addPlayTime(state, 12.5), 12.5, "Temps ajouté.");
  equal(core.recordDeath(state), 1);
  equal(core.recordDeath(state), 2);
  let negativeStepRejected = false;
  try { core.addPlayTime(state, -1); } catch (error) { negativeStepRejected = /pas de temps/.test(error.message); }
  check(negativeStepRejected, "Les pas négatifs sont refusés.");
});

test("sauvegarde complète et paramètres séparés", () => {
  const state = rewardedState();
  state.world.doors["monastery-main"] = true;
  state.world.shortcuts["east-gallery"] = true;
  state.world.lore["royal-book"] = true;
  state.world.dialoguesSeen["elianor-scriptorium"] = true;
  core.addPlayTime(state, 42.25);
  core.recordDeath(state);
  const serialized = core.serializeProgression(state);
  const restored = core.deserializeProgression(serialized);
  equal(restored.ok, true);
  equal(restored.state, core.toSaveData(state));
  check(!Object.prototype.hasOwnProperty.call(restored.state, "settings"), "Les paramètres ne sont pas dans la progression.");
  check(CONTENT.storageKeys.progression !== CONTENT.storageKeys.settings, "Les clés de stockage sont distinctes.");
  const copy = core.toSaveData(state);
  copy.world.doors["monastery-main"] = false;
  equal(state.world.doors["monastery-main"], true, "La copie ne mute pas l'original.");
});

test("JSON invalide refusé", () => {
  const restored = core.deserializeProgression("{not-json");
  equal(restored.ok, false);
  equal(restored.errors, ["invalid-json"]);
});

test("mission et checkpoint invalides refusés", () => {
  const wrongMission = core.createInitialProgression();
  wrongMission.missionId = "mission-3";
  check(core.validateSaveData(wrongMission).includes("missionId"), "Mission incorrecte détectée.");
  const wrongCheckpoint = core.createInitialProgression();
  wrongCheckpoint.checkpoint = "gallery-exit";
  check(core.validateSaveData(wrongCheckpoint).includes("checkpoint"), "Checkpoint inconnu détecté.");
});

test("paramètres injectés dans la progression refusés", () => {
  const data = core.createInitialProgression();
  data.settings = { fov: 90 };
  const errors = core.validateSaveData(data);
  check(errors.includes("unknown.settings"), "Clé settings détectée.");
});

test("récompense sauvegardée avant le rite refusée", () => {
  const data = core.createInitialProgression();
  data.capabilities.run = true;
  data.capabilities.doubleJump = true;
  check(core.validateSaveData(data).includes("capabilities.rewardOrder"), "Ordre de récompense détecté.");
});

test("checkpoint de récompense sans capacités refusé", () => {
  const data = rewardedState();
  data.capabilities.run = false;
  data.capabilities.doubleJump = false;
  check(core.validateSaveData(data).includes("checkpoint.rewardCapabilities"), "Récompense absente détectée.");
});

test("couple de capacités incohérent refusé", () => {
  const data = core.createInitialProgression();
  data.capabilities.run = true;
  check(core.validateSaveData(data).includes("capabilities.rewardPair"), "Capacités non appariées détectées.");
});

test("dash d'entrée obligatoire dans la sauvegarde", () => {
  const data = core.createInitialProgression();
  data.capabilities.dash = false;
  check(core.validateSaveData(data).includes("capabilities.dashRequired"), "Dash absent détecté.");
});

test("rite de Souffle obligatoire à l'étape deux", () => {
  const data = core.createInitialProgression();
  data.ritualStep = 2;
  check(core.validateSaveData(data).includes("completedRites.souffle"), "Étape sans rite détectée.");
});

test("reliquaire actif sans Poumon refusé", () => {
  const data = core.createInitialProgression();
  data.flags.chapelReliquaryActivated = true;
  check(core.validateSaveData(data).includes("recoveredRelics.poumonRequired"), "Relique absente détectée.");
});

test("étape deux sans reliquaire actif refusée", () => {
  const data = progressedState();
  data.flags.chapelReliquaryActivated = false;
  check(core.validateSaveData(data).includes("flags.reliquaryRequired"), "Reliquaire absent détecté.");
});

test("temps et morts invalides refusés", () => {
  const data = core.createInitialProgression();
  data.playTimeSeconds = -1;
  data.deaths = 1.5;
  const errors = core.validateSaveData(data);
  check(errors.includes("playTimeSeconds"), "Temps négatif détecté.");
  check(errors.includes("deaths"), "Nombre de morts non entier détecté.");
});

const testsTotal = results.length;
const testsPassed = results.filter((result) => result.status === "PASS").length;
const checksTotal = results.reduce((sum, result) => sum + result.checks, 0);
const checksFailed = results.reduce((sum, result) => sum + result.failedChecks, 0);
const failures = results.filter((result) => result.status !== "PASS");
const report = {
  suite: "mission-2-core-20261229",
  mode: "PASS_SOFTWARE_ONLY",
  status: failures.length ? "FAIL" : "PASS",
  node: process.version,
  testsTotal,
  testsPassed,
  testsFailed: testsTotal - testsPassed,
  checksTotal,
  checksPassed: checksTotal - checksFailed,
  checksFailed,
  failures,
  results,
  sources: {
    content: { path: relativeToRoot(CONTENT_PATH), sha256: sha256(CONTENT_PATH) },
    core: { path: relativeToRoot(CORE_PATH), sha256: sha256(CORE_PATH) },
    tests: { path: relativeToRoot(__filename), sha256: sha256(__filename) }
  },
  limits: "Tests Node du noyau pur. Aucun navigateur, WebGL, niveau, collision, ennemi, boss, audio ou playtest humain."
};

if (process.env.MISSION2_REPORT_PATH) {
  fs.writeFileSync(process.env.MISSION2_REPORT_PATH, JSON.stringify(report, null, 2) + "\n");
} else {
  console.log(JSON.stringify({ status: report.status, tests: `${testsPassed}/${testsTotal}`, checks: `${report.checksPassed}/${checksTotal}`, failures }, null, 2));
}
if (failures.length) process.exitCode = 1;
