"use strict";

const fs = require("fs");
const path = require("path");
const { createHarness } = require("../r5/runtime-harness.js");
const { createMenuHarness } = require("./menu-harness.js");
const CONTENT = require("../../mission-2-40min/js/mission-2-content.js");
const CORE = require("../../mission-2-40min/js/mission-2-core.js");
const RUNTIME = require("../../mission-2-40min/js/mission-2-runtime.js");
const {
  validCampaign,
  scriptoriumProgress,
  runtimeSave
} = require("./campaign-fixtures.js");

const root = path.resolve(__dirname, "../..");
const reportPath = process.argv[2] || path.join(__dirname, "reports", "m1-feedback-20261230.json");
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
function near(actual, expected, tolerance, message) {
  check(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${message || "Valeur trop éloignée"}: actual=${actual}, expected=${expected}`);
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
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createM1() {
  const h = createHarness(root);
  h.loadCore();
  const { scene, camera } = h.createScene();
  const environment = h.createEnvironment(scene);
  Object.assign(h.sandbox, { scene, camera, environment });
  const api = h.evaluate("createMission1System(scene, camera, { villageObjects: [] })");
  return { h, api, camera, state: api.getState() };
}
function neutralize(ctx) {
  for (const actor of ctx.api.getEnemyViews().values()) {
    actor.state = "dead";
    actor.hp = 0;
  }
  ctx.state.boss.state = "dead";
  ctx.state.boss.hp = 0;
}
function interact(ctx, id) {
  const result = ctx.api.interact(ctx.camera.position, null, id);
  check(result && !result.locked, `Interaction ${id} refusée: ${JSON.stringify(result)}`);
  return result;
}
function spawnStable(ctx, label) {
  const before = { x: ctx.camera.position.x, z: ctx.camera.position.z, zone: ctx.state.zone };
  const next = ctx.api.movePlayer(ctx.camera.position, ctx.state.player.yaw || 0, {}, 0.01, false);
  const correction = Math.hypot(next.x - before.x, next.z - before.z);
  ctx.camera.position.set(next.x, next.y, next.z);
  const events = ctx.api.update(0.01, 0, { active: true, mode: "playing", timerActive: false, lanternOn: true, animationEnabled: false });
  equal(ctx.state.zone, before.zone, `${label}: transition en chaîne au spawn`);
  near(correction, 0, 1e-9, `${label}: spawn corrigé par les collisions`);
  equal(events.some((event) => event.type === "automaticTransition"), false, `${label}: transition automatique au spawn`);
}
function walkTo(ctx, x, z, maxSteps = 2500) {
  const startZone = ctx.state.zone;
  let distance = 0;
  for (let index = 0; index < maxSteps; index += 1) {
    if (ctx.state.zone !== startZone) {
      return { changed: true, from: startZone, zone: ctx.state.zone, steps: index, distance, x: ctx.camera.position.x, z: ctx.camera.position.z };
    }
    const dx = x - ctx.camera.position.x;
    const dz = z - ctx.camera.position.z;
    if (Math.hypot(dx, dz) < 0.08) {
      return { changed: false, from: startZone, zone: ctx.state.zone, steps: index, distance, x: ctx.camera.position.x, z: ctx.camera.position.z };
    }
    const yaw = Math.atan2(-dx, -dz);
    const previous = { x: ctx.camera.position.x, z: ctx.camera.position.z };
    const next = ctx.api.movePlayer(ctx.camera.position, yaw, { KeyW: true }, 0.05, false);
    distance += Math.hypot(next.x - previous.x, next.z - previous.z);
    ctx.camera.position.set(next.x, next.y, next.z);
    ctx.api.update(0.05, index * 0.05, { active: true, mode: "playing", timerActive: false, lanternOn: true, animationEnabled: false });
  }
  throw new Error(`Trajet bloqué dans ${startZone} à ${ctx.camera.position.x},${ctx.camera.position.z}, cible ${x},${z}`);
}

function assetsStub() {
  return { setActive() {}, sync() {}, handleEvent() {}, onLanternChanged() {} };
}
function audioStub() {
  return { setActive() {}, handleEvent() {}, update() {}, ensure() { return true; }, setEnabled() {} };
}
function storageMock() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}
function createRuntime() {
  return RUNTIME.createMission2Runtime(null, null, {
    storage: storageMock(),
    assets: assetsStub(),
    audio: audioStub(),
    simulationEnabled: false
  });
}
function legacyV1() {
  return {
    version: 1,
    missionId: CONTENT.id,
    checkpoint: "entrance",
    ritualStep: 1,
    capabilities: { dash: true, run: false, doubleJump: false },
    recoveredRelics: ["coeur-de-cendre"],
    completedRites: ["sang"],
    flags: { waxKey: true, chapelReliquaryActivated: false },
    world: { doors: { monasteryGate: false }, shortcuts: {}, lore: {}, dialoguesSeen: {} },
    playTimeSeconds: 12,
    deaths: 1
  };
}
function oldV2() {
  const baseline = scriptoriumProgress();
  baseline.world.doors.scriptoriumDoor = true;
  baseline.world.doors.archivesDoor = true;
  const old = clone(baseline);
  old.world.doors.monasteryGate = false;
  old.flags.waxKey = true;
  return { baseline, old };
}

test("Le retour après le Cœur refait le chemin par le moulin et le village", () => {
  const ctx = createM1();
  const { api, camera, state } = ctx;
  Object.assign(state.flags, {
    puzzleSolved: true,
    bossDefeated: true,
    heartCollected: false,
    millBarricade1: true,
    millBarricade2: true,
    millPathComplete: true,
    millExteriorComplete: true
  });
  state.zone = "arena";
  state.checkpoint = { id: "arene", zone: "arena", x: 160, z: 10, yaw: 0 };
  neutralize(ctx);
  camera.position.set(160, 1.6, 2.4);
  const heart = interact(ctx, "heart-relic");
  equal(heart.id, "heart-collected");
  equal(state.flags.heartCollected, true);
  deepEqual(state.inventory, ["coeur-de-cendre"]);
  const segments = [walkTo(ctx, 160, 10.2)];
  equal(segments[0].changed, false, "Le joueur marche du Cœur jusqu’à la porte de l’arène");
  equal(segments[0].zone, "arena");

  const first = interact(ctx, "arena-return");
  equal(first.zone, "millInterior", "L’arène ne téléporte plus directement au village");
  equal(state.zone, "millInterior");
  near(camera.position.x, 120, 1e-9);
  near(camera.position.z, -12.5, 1e-9);
  spawnStable(ctx, "retour millInterior");
  deepEqual(state.checkpoint, { id: "arene", zone: "arena", x: 160, z: 10, yaw: 0 }, "Le checkpoint n’est pas écrasé par le retour");

  for (const [x, z] of [[118, -12.5], [118, -7], [118, 6], [118, 12], [120, 13.1]]) {
    segments.push(walkTo(ctx, x, z));
  }
  const millReturn = interact(ctx, "mill-return");
  equal(millReturn.zone, "millExterior");
  near(camera.position.x, 89, 1e-9);
  near(camera.position.z, -5.2, 1e-9);
  spawnStable(ctx, "retour millExterior");
  for (const [x, z] of [[80, -5.2], [80, 0], [80, 12]]) segments.push(walkTo(ctx, x, z));
  const exterior = walkTo(ctx, 80, 17.2);
  segments.push(exterior);
  equal(exterior.changed, true, "La sortie extérieure doit être franchie à pied");
  equal(exterior.zone, "millPath");
  equal(state.zone, "millPath");
  near(camera.position.x, 40, 1e-9);
  near(camera.position.z, -142, 1e-9);
  spawnStable(ctx, "retour millPath");

  const path = walkTo(ctx, 40, 108.4, 4000);
  segments.push(path);
  equal(path.changed, true, "Le chemin doit être remonté jusqu’à Valmire");
  equal(path.zone, "village");
  equal(state.zone, "village");
  near(camera.position.x, 6.2, 1e-9);
  near(camera.position.z, -26, 1e-9);
  spawnStable(ctx, "arrivée village");
  // Le rayon réduit du déclencheur préserve ce passage de retour vers le puits.
  for (const [x, z] of [[1.2, -26], [1.2, -20.5], [2.8, -20.5]]) {
    const segment = walkTo(ctx, x, z);
    segments.push(segment);
    equal(segment.changed, false, "Le trajet vers le puits ne réactive pas le chemin");
    equal(segment.zone, "village", "Le trajet vers le puits reste dans le village");
  }
  const well = interact(ctx, "well");
  equal(well.id, "well-deposit", "Le retour à pied aboutit bien au puits");

  const steps = segments.reduce((total, segment) => total + segment.steps, 0);
  const distance = segments.reduce((total, segment) => total + segment.distance, 0);
  check(steps > 500, `Le retour doit contenir un vrai trajet, pas une téléportation directe: ${steps} pas`);
  check(distance > 200, `Distance à pied insuffisante: ${distance}`);
  deepEqual(state.checkpoint, { id: "arene", zone: "arena", x: 160, z: 10, yaw: 0 }, "Le checkpoint reste préservé sur tout le retour");
  results.push({ name: "Mesures du retour à pied", ok: true, checks: 0, steps, distance, segments });
});

test("Les retours avant le Cœur restent ouverts sans ouvrir le raccourci de l’arène", () => {
  const interior = createM1();
  interior.state.zone = "millInterior";
  interior.camera.position.set(120, 1.6, 13.1);
  neutralize(interior);
  const interiorResult = interact(interior, "mill-return");
  equal(interiorResult.zone, "millExterior");
  equal(interior.state.flags.heartCollected, false);
  spawnStable(interior, "retour intérieur avant Cœur");

  const exterior = createM1();
  exterior.state.zone = "millExterior";
  exterior.state.automaticTransitionLocked = false;
  exterior.camera.position.set(80, 1.6, 12);
  neutralize(exterior);
  const exteriorResult = walkTo(exterior, 80, 17.2);
  equal(exteriorResult.changed, true);
  equal(exteriorResult.zone, "millPath");
  equal(exterior.state.flags.heartCollected, false);
  spawnStable(exterior, "retour extérieur avant Cœur");

  const path = createM1();
  path.state.zone = "millPath";
  path.state.automaticTransitionLocked = false;
  path.camera.position.set(40, 1.6, 106);
  neutralize(path);
  const pathResult = walkTo(path, 40, 108.4);
  equal(pathResult.changed, true);
  equal(pathResult.zone, "village");
  equal(path.state.flags.heartCollected, false);
  spawnStable(path, "retour chemin avant Cœur");

  const arena = createM1();
  arena.state.zone = "arena";
  arena.state.flags.bossDefeated = true;
  arena.state.flags.heartCollected = false;
  arena.camera.position.set(160, 1.6, 10.2);
  neutralize(arena);
  const locked = arena.api.interact(arena.camera.position, null, "arena-return");
  check(!locked || locked.locked === true, "L’arène reste indisponible tant que le Cœur n’est pas pris");
  equal(arena.state.zone, "arena");
});

test("Le fondu du rite M1 précède la mission 2 et transmet le fixture 73 PV et 1 fiole", () => {
  const h = createMenuHarness();
  const m = h.menu;
  m.startPcPlaying();
  m.started = true;
  const state = m.mission1.getState();
  Object.assign(state.flags, { heartCollected: true, heartDeposited: true, bossDefeated: true });
  state.zone = "village";
  state.inventory.push("coeur-de-cendre");
  m.setDialogue({ id: "rite-formula", pages: [
    { title: "Première formule", text: "Que le sang ouvre la voie." },
    { title: "Puits apaisé", text: "[ les flammes noires reculent et le puits se calme. Tu crois avoir accompli une purification ]" },
    { title: "Capacité débloquée", text: "Pas de cendre et vie maximale portée à 125. Le rituel est terminé." }
  ] });
  m.finishDialogue(true);
  equal(state.flags.riteDone, true);
  equal(m.mode, "rite-fade", "Le fondu commence après le dialogue du rite");
  equal(m.mission.getActiveId(), "mission1", "La mission 2 ne commence pas avant le fondu");
  equal(h.document.getElementById("blackout").style.opacity, "0");

  // Fixture de relais : les valeurs courantes sont fixées pendant le fondu pour
  // vérifier leur transmission, sans prétendre qu’elles résultent d’un playtest.
  m.playerHealth = 73;
  state.player.fioles = 1;
  for (let index = 0; index < 10; index += 1) h.advance(50);
  const opacity = Number(h.document.getElementById("blackout").style.opacity);
  check(opacity > 0 && opacity < 1, `Le fondu doit être progressif: ${opacity}`);
  equal(m.mission.getActiveId(), "mission1");
  for (let index = 0; index < 60; index += 1) h.advance(50);
  equal(m.mode, "playing");
  equal(m.mission.getActiveId(), "mission2");
  equal(m.mission.getState().zone, "entrance");
  equal(m.mission.getState().player.hp, 73);
  equal(m.mission.getState().player.flasks, 1);
  equal(m.mission.getState().world.doors.monasteryGate, true);
  equal(m.mission.getState().flags.waxKey, undefined);
  equal(m.playerHealth, 73);

  m.setDialogue({ id: "rite-formula", pages: [{ title: "Rite M2", text: "Fixture du garde-fou de fondu" }] });
  m.finishDialogue(true);
  equal(m.mode, "playing", "Le même identifiant de dialogue ne déclenche pas le fondu M1 pendant M2");
  equal(m.mission.getActiveId(), "mission2");
  deepEqual(h.errors, []);
  equal(h.document.getElementById("fatal").textContent, "");
});

test("Le gap est franchissable depuis le vrai spawn avec 73 PV et 1 fiole", () => {
  const runtime = createRuntime();
  const spawn = runtime.reset({ progression: validCampaign(), runtime: runtimeSave(73, 1) });
  equal(spawn.zone, "entrance");
  near(spawn.z, 8, 1e-9);
  equal(runtime.getState().world.doors.monasteryGate, true);
  equal(runtime.getState().player.hp, 73);
  equal(runtime.getFioles(), 1);
  runtime.setActive(true);
  let position = spawn;
  const events = [];
  for (let index = 0; index < 54; index += 1) {
    position = runtime.movePlayer(position, 0, { KeyW: true }, 0.05);
    events.push(...runtime.drainEvents());
  }
  check(position.z > 0.5 && position.z < 2.5, `Approche du gap inattendue: ${position.z}`);
  runtime.queueDash();
  for (let index = 0; index < 14; index += 1) {
    position = runtime.movePlayer(position, 0, { KeyW: true }, 0.05);
    events.push(...runtime.drainEvents());
  }
  const state = runtime.getState();
  check(state.player.position.z < -5.2, `Gap non franchi: ${state.player.position.z}`);
  equal(state.flags.entranceCrossed, true);
  equal(state.player.hp, 73);
  equal(state.player.flasks, 1);
  equal(events.some((event) => ["fall", "death", "mission2FallRecovered", "mission2PlayerDeath", "positionRejected"].includes(event.type)), false, JSON.stringify(events));
});

test("Les anciennes sauvegardes v2 plates et enveloppées migrent sans relais", () => {
  const { baseline, old } = oldV2();
  const flat = CORE.deserializeProgression(JSON.stringify(old));
  equal(flat.ok, true, JSON.stringify(flat.errors));
  equal(flat.migrated, true);
  equal(flat.requiresCampaign, false);
  deepEqual(flat.state, baseline, "Seuls la clef et le verrou obsolete doivent disparaître");

  const flatRuntime = createRuntime();
  const flatLoaded = flatRuntime.load(JSON.stringify(old));
  equal(flatLoaded.ok, true, JSON.stringify(flatLoaded.errors));
  equal(flatLoaded.migrated, true);
  equal(flatRuntime.getState().flags.waxKey, undefined);
  equal(flatRuntime.getState().world.doors.monasteryGate, true);
  deepEqual(flatRuntime.getState().world, baseline.world);

  const envelopedText = JSON.stringify({ version: 2, missionId: CONTENT.id, progression: old, runtime: runtimeSave(73, 1) });
  const enveloped = CORE.deserializeSession(envelopedText);
  equal(enveloped.ok, true, JSON.stringify(enveloped.errors));
  equal(enveloped.requiresCampaign, false);
  deepEqual(enveloped.state, baseline);
  deepEqual(enveloped.runtime, runtimeSave(73, 1));
  const runtime = createRuntime();
  const loaded = runtime.load(envelopedText);
  equal(loaded.ok, true, JSON.stringify(loaded.errors));
  equal(loaded.hp, 73);
  equal(loaded.flasks, 1);
  equal(runtime.getState().flags.waxKey, undefined);
  equal(runtime.getState().world.doors.monasteryGate, true);
  deepEqual(runtime.getState().world, baseline.world);
  equal(runtime.getState().player.hp, 73);
  equal(runtime.getFioles(), 1);
});

test("Une sauvegarde v2 courante reste inchangée et les mutations invalides sont refusées", () => {
  const { baseline, old } = oldV2();
  const current = CORE.deserializeProgression(JSON.stringify(baseline));
  equal(current.ok, true, JSON.stringify(current.errors));
  equal(current.migrated, false);
  deepEqual(current.state, baseline);
  const runtime = createRuntime();
  const loaded = runtime.load(CORE.serializeSession(baseline, runtimeSave(73, 1)));
  equal(loaded.ok, true, JSON.stringify(loaded.errors));
  equal(loaded.migrated, false);
  equal(loaded.hp, 73);
  equal(loaded.flasks, 1);

  const invalid = clone(old);
  invalid.flags.waxKey = "oui";
  const rejected = CORE.deserializeProgression(JSON.stringify(invalid));
  equal(rejected.ok, false);
  check(rejected.errors.includes("flags.waxKey"), JSON.stringify(rejected.errors));
  const invalidRuntime = createRuntime();
  equal(invalidRuntime.load(JSON.stringify({ version: 2, missionId: CONTENT.id, progression: invalid, runtime: runtimeSave(73, 1) })).ok, false);
  equal(invalidRuntime.isInitialized(), false);

  const mutable = CORE.createCampaignHandoff(validCampaign());
  mutable.world.doors.scriptoriumDoor = true;
  const before = JSON.stringify(mutable);
  const closed = CORE.setDoor(mutable, "monasteryGate", false);
  equal(closed.ok, false);
  equal(JSON.stringify(mutable), before, "Un refus de fermeture ne modifie aucun état");
  equal(CORE.setDoor(mutable, "scriptoriumDoor", false).ok, true, "Les autres portes restent commandables");
  equal(mutable.world.doors.scriptoriumDoor, false);
  equal(CORE.setDoor(mutable, "scriptoriumDoor", true).ok, true);
});

test("Les migrations v1 plates et enveloppées exigent seulement le relais de campagne", () => {
  const legacy = legacyV1();
  const flatWithout = CORE.deserializeProgression(JSON.stringify(legacy));
  equal(flatWithout.ok, false);
  check(flatWithout.errors.includes("campaign-handoff-required"), JSON.stringify(flatWithout.errors));
  const flat = CORE.deserializeProgression(JSON.stringify(legacy), validCampaign());
  equal(flat.ok, true, JSON.stringify(flat.errors));
  equal(flat.requiresCampaign, true);
  equal(flat.state.flags.waxKey, undefined);
  equal(flat.state.world.doors.monasteryGate, true);
  equal(flat.state.playTimeSeconds, 12);
  equal(flat.state.deaths, 1);
  const flatRuntime = createRuntime();
  equal(flatRuntime.load(JSON.stringify(legacy)).ok, false);
  const flatLoaded = flatRuntime.load(JSON.stringify(legacy), validCampaign());
  equal(flatLoaded.ok, true, JSON.stringify(flatLoaded.errors));
  equal(flatRuntime.getState().world.doors.monasteryGate, true);

  const envelopedText = JSON.stringify({ version: 2, missionId: CONTENT.id, progression: legacy, runtime: runtimeSave(73, 1) });
  const envelopedWithout = CORE.deserializeSession(envelopedText);
  equal(envelopedWithout.ok, false);
  check(envelopedWithout.errors.includes("campaign-handoff-required"), JSON.stringify(envelopedWithout.errors));
  const enveloped = CORE.deserializeSession(envelopedText, validCampaign());
  equal(enveloped.ok, true, JSON.stringify(enveloped.errors));
  equal(enveloped.requiresCampaign, true);
  deepEqual(enveloped.runtime, runtimeSave(73, 1));
  const runtime = createRuntime();
  equal(runtime.load(envelopedText).ok, false);
  const loaded = runtime.load(envelopedText, validCampaign());
  equal(loaded.ok, true, JSON.stringify(loaded.errors));
  equal(loaded.hp, 73);
  equal(loaded.flasks, 1);
  equal(runtime.getState().flags.waxKey, undefined);
  equal(runtime.getState().world.doors.monasteryGate, true);
});

const failed = results.filter((entry) => !entry.ok);
const report = {
  schema: "gallia-m1-feedback-20261230-v1",
  status: failed.length ? "FAIL" : "PASS_SOFTWARE_ONLY",
  root: ".",
  tests: results.filter((entry) => entry.checks > 0).length,
  passed: results.filter((entry) => entry.ok && entry.checks > 0).length,
  failed: failed.length,
  checks,
  results,
  limits: [
    "Node, DOM, THREE, WebGL et Web Audio simulés",
    "Les positions de fixture ne constituent pas un playtest humain",
    "Aucun vrai navigateur, rendu GPU, capture réelle, écoute réelle ou mesure de performance"
  ]
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, tests: report.tests, passed: report.passed, failed: report.failed, checks, failures: failed }, null, 2));
process.exitCode = failed.length ? 1 : 0;
