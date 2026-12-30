"use strict";

const fs = require("fs");
const path = require("path");
const CONTENT = require("../../mission-2-40min/js/mission-2-content.js");
const CORE = require("../../mission-2-40min/js/mission-2-core.js");
const RUNTIME = require("../../mission-2-40min/js/mission-2-runtime.js");
const CAMPAIGN = require("../../mission-2-40min/js/mission-2-campaign.js");

const reportPath = process.argv[2] || path.join(__dirname, "reports", "handoff-envelope.json");
const results = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) throw new Error(message || "Échec du contrôle");
}

function equal(actual, expected, message) {
  check(Object.is(actual, expected), `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}`);
}

function deepEqual(actual, expected, message) {
  check(JSON.stringify(actual) === JSON.stringify(expected), `${message || "Structures différentes"}: actual=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
}

function test(name, fn) {
  const before = checks;
  try {
    fn();
    results.push({ name, ok: true, checks: checks - before });
  } catch (error) {
    results.push({ name, ok: false, checks: checks - before, error: error.stack || String(error) });
  }
}

function validProgression() {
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

function runtimeSave(hp = CONTENT.entry.maxHp, flasks = CONTENT.entry.flasks) {
  return { version: 1, hp, maxHp: CONTENT.entry.maxHp, flasks };
}

function envelope(hp = 73, flasks = 1) {
  return { progression: validProgression(), runtime: runtimeSave(hp, flasks) };
}

function storageMock() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

function assetsStub() {
  return { setActive() {}, sync() {}, handleEvent() {}, onLanternChanged() {} };
}

function audioStub() {
  return { setActive() {}, handleEvent() {}, update() {}, ensure() { return true; }, setEnabled() {} };
}

function createRuntime(storage = storageMock()) {
  return RUNTIME.createMission2Runtime(null, null, {
    storage,
    assets: assetsStub(),
    audio: audioStub(),
    simulationEnabled: false
  });
}

function mission1Stub(options = {}) {
  return {
    active: true,
    receivedRuntime: [],
    getState() {
      return { missionId: "mission-1", player: { hp: 87, maxHp: 125, flasks: 1, fioles: 1 } };
    },
    getMaxHp() { return 125; },
    getFioles() { return 1; },
    getCampaignHandoff(runtime) {
      this.receivedRuntime.push(runtime);
      if (options.invalidRuntime) return { progression: validProgression(), runtime: runtimeSave(0, 1) };
      if (options.flat) return Object.assign(validProgression(), { waxKey: true, monasteryGateOpen: false });
      return { progression: validProgression(), runtime: runtime || runtimeSave() };
    },
    setActive(value) { this.active = Boolean(value); }
  };
}

function createCampaign(mission1, storage = storageMock()) {
  return CAMPAIGN.createCampaignController({
    mission1,
    scene: null,
    camera: null,
    storage,
    assetsFactory: assetsStub,
    audioFactory: audioStub,
    simulationEnabled: false
  });
}

function expectThrow(fn, label) {
  let threw = false;
  try { fn(); } catch (error) { threw = true; }
  check(threw, label);
}

test("Le relais plat reste compatible et reçoit les valeurs par défaut explicites", () => {
  const flat = Object.assign(validProgression(), { waxKey: true, monasteryGateOpen: false });
  const state = CORE.createCampaignHandoff(flat);
  equal(state.entrySource, "campaign");
  equal(state.flags.waxKey, undefined);
  equal(state.world.doors.monasteryGate, true);
  const normalized = CORE.normalizeCampaignHandoff(flat);
  deepEqual(normalized.runtime, runtimeSave());
  equal(normalized.progression.entrySource, "campaign");
});

test("Le relais enveloppé conserve progression, PV et fioles sans clé inconnue", () => {
  const normalized = CORE.normalizeCampaignHandoff(envelope(73, 1));
  equal(normalized.progression.version, 2);
  deepEqual(normalized.runtime, runtimeSave(73, 1));
  equal(CORE.createCampaignHandoff(envelope(73, 1)).entrySource, "campaign");
  equal(CORE.createInitialProgression(envelope(73, 1)).missionId, "mission-2");
});

test("Les relais enveloppé et runtime invalides sont tous refusés", () => {
  const invalid = [
    { progression: validProgression() },
    { runtime: runtimeSave() },
    Object.assign(envelope(), { unknown: true }),
    { progression: validProgression(), runtime: runtimeSave(0, 1) },
    { progression: validProgression(), runtime: runtimeSave(126, 1) },
    { progression: validProgression(), runtime: runtimeSave(73, 3) },
    { progression: validProgression(), runtime: { version: 1, hp: 73, maxHp: 100, flasks: 1 } },
    { progression: validProgression(), runtime: Object.assign(runtimeSave(73, 1), { unknown: true }) }
  ];
  invalid.forEach((candidate, index) => expectThrow(() => CORE.normalizeCampaignHandoff(candidate), `Relais invalide ${index} accepté`));
});

test("Le runtime initialise les PV et fioles autoritaires des deux formes de relais", () => {
  const carried = createRuntime();
  const spawn = carried.reset(envelope(73, 1));
  equal(spawn.y, CONTENT.player.eyeHeight);
  equal(carried.getState().player.hp, 73);
  equal(carried.getState().player.maxHp, 125);
  equal(carried.getFioles(), 1);
  const legacy = createRuntime();
  legacy.reset(validProgression());
  equal(legacy.getState().player.hp, 125);
  equal(legacy.getFioles(), 2);
  expectThrow(() => createRuntime().reset({ progression: validProgression(), runtime: runtimeSave(0, 1) }), "Runtime mort au relais accepté");
});

test("La campagne transmet explicitement les PV et fioles courants de la mission 1", () => {
  const mission1 = mission1Stub();
  const campaign = createCampaign(mission1);
  const spawn = campaign.startMission2();
  equal(spawn.zone, "entrance");
  equal(mission1.receivedRuntime.length, 1);
  deepEqual(mission1.receivedRuntime[0], runtimeSave(87, 1));
  equal(campaign.getActiveId(), "mission2");
  equal(mission1.active, false);
  equal(campaign.getState().player.hp, 87);
  equal(campaign.getState().player.flasks, 1);
});

test("Un relais invalide ne bascule pas la campagne et ne désactive pas la mission 1", () => {
  const mission1 = mission1Stub({ invalidRuntime: true });
  const campaign = createCampaign(mission1);
  expectThrow(() => campaign.startMission2(), "Bascule avec PV zero acceptée");
  equal(campaign.getActiveId(), "mission1");
  equal(mission1.active, true);
});

test("La sauvegarde et le chargement conservent les valeurs relais", () => {
  const storage = storageMock();
  const mission1 = mission1Stub();
  const campaign = createCampaign(mission1, storage);
  campaign.startMission2();
  equal(campaign.save().ok, true);
  campaign.setHealth(41);
  equal(campaign.loadMission2().ok, true);
  equal(campaign.getState().player.hp, 87);
  equal(campaign.getState().player.flasks, 1);
  const persisted = JSON.parse(storage.getItem(CONTENT.storageKeys.progression));
  deepEqual(persisted.runtime, runtimeSave(87, 1));
});

test("Redémarrer la mission 2 réinitialise la progression et recharge les ressources", () => {
  const mission1 = mission1Stub();
  const campaign = createCampaign(mission1);
  campaign.startMission2();
  campaign.setHealth(32);
  const spawn = campaign.restartMission2();
  equal(spawn.zone, "entrance");
  equal(campaign.getState().player.hp, 125);
  equal(campaign.getState().player.flasks, 2);
  equal(campaign.getState().checkpoint, "entrance");
  equal(campaign.getActiveId(), "mission2");
});

test("Continuer puis redémarrer ne dépend plus de la mission 1 réinitialisée", () => {
  const storage = storageMock();
  const mission1 = mission1Stub();
  mission1.reset = function reset() {
    this.active = true;
    this.getCampaignHandoff = () => ({ progression: validProgression(), runtime: runtimeSave(0, 1) });
    return { x: 0, y: 1.6, z: 38, yaw: 0 };
  };
  const campaign = createCampaign(mission1, storage);
  campaign.startMission2();
  campaign.setHealth(83);
  equal(campaign.save().ok, true);
  campaign.reset();
  equal(campaign.loadMission2().ok, true);
  equal(campaign.getState().player.hp, 83);
  let spawn = campaign.restartMission2();
  equal(spawn.zone, "entrance");
  equal(campaign.getState().player.hp, 125);
  equal(campaign.getState().player.flasks, 2);

  const fresh = createCampaign(mission1Stub({ invalidRuntime: true }), storage);
  equal(fresh.loadMission2().ok, true);
  spawn = fresh.restartMission2();
  equal(spawn.zone, "entrance");
  equal(fresh.getState().checkpoint, "entrance");
  equal(fresh.getActiveId(), "mission2");

  storage.removeItem(CONTENT.storageKeys.campaign);
  const oldSave = createCampaign(mission1Stub({ invalidRuntime: true }), storage);
  equal(oldSave.loadMission2().ok, true, "Une ancienne sauvegarde reste chargeable sans relais persisté");
  spawn = oldSave.restartMission2();
  equal(spawn.zone, "entrance");
  equal(oldSave.getState().player.hp, 125);
  equal(oldSave.getState().recoveredRelics.includes("coeur-de-cendre"), true);
  equal(oldSave.getState().completedRites.includes("sang"), true);
});

test("Un ancien relais plat avec clef reste accepté par la campagne", () => {
  const mission1 = mission1Stub({ flat: true });
  const campaign = createCampaign(mission1);
  campaign.startMission2();
  equal(campaign.getActiveId(), "mission2");
  equal(campaign.getState().player.hp, 125);
  equal(campaign.getState().player.flasks, 2);
});

const failed = results.filter((result) => !result.ok);
const report = {
  schema: "gallia.mission-2.handoff-envelope.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: "PASS_SOFTWARE_ONLY",
  tests: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  checks,
  results,
  limits: [
    "Tests Node du noyau, du runtime et de la campagne réels avec assets et audio simulés.",
    "Aucun vrai navigateur, WebGL, DOM réel, écoute réelle, périphérique ou playtest humain."
  ]
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
results.forEach((result) => console.log(`${result.ok ? "PASS" : "FAIL"} ${result.name}${result.error ? `\n${result.error}` : ""}`));
console.log(`${report.status}: ${report.passed}/${report.tests} tests, ${report.checks} checks`);
if (failed.length) process.exitCode = 1;

module.exports = { run: () => report };
