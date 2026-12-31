#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = process.env.LEFLEAU_ROOT
  ? path.resolve(process.env.LEFLEAU_ROOT)
  : path.resolve(__dirname, '../..');
const { createHarness } = require(path.join(ROOT, 'tests/r5/runtime-harness.js'));
const contentPath = path.join(ROOT, 'mission-1-30min/js/mission-1-content.js');
const contentSource = fs.readFileSync(contentPath, 'utf8');
const checks = [];

function check(name, condition, details = null) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', details });
  return Boolean(condition);
}

function near(actual, expected, tolerance = 1e-9) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}

const harness = createHarness(ROOT);
harness.loadCore();
const { scene, camera } = harness.createScene();
harness.sandbox.testScene = scene;
harness.sandbox.testCamera = camera;
harness.sandbox.testOptions = {};
harness.sandbox.testEnvironment = harness.evaluate('buildEnvironment(testScene)');
const mission = harness.evaluate('createMission1System(testScene, testCamera, testOptions)');
mission.drainEvents();
const definitions = harness.evaluate('MISSION1_ZONE_DEFINITIONS');
const village = definitions.village;
const millPath = definitions.millPath;
const target = village.targets.find((candidate) => candidate.id === 'mill-door');
const exit = millPath.targets.find((candidate) => candidate.id === 'mill-path-exit');
const returnTarget = millPath.targets.find((candidate) => candidate.id === 'mill-path-return');
const oldFacade = harness.evaluate('MILL_FACADE_POINT');

check('cible mill-door présente', Boolean(target));
check('déclencheur sur le chemin à (2.5,-27)', Boolean(target) && near(target.x, 2.5) && near(target.z, -27), target ? { x: target.x, z: target.z } : null);
check('destination millPath préservée', Boolean(target) && target.action === 'transition' && target.to === 'millPath', target && target.to);
check('spawn du chemin préservé', Boolean(target && target.spawn) && near(target.spawn.x, 40) && near(target.spawn.z, 100) && near(target.spawn.yaw, 0), target && target.spawn);
check('déclenchement automatique conservé', Boolean(target && target.data) && target.data.automatic === true, target && target.data);
check('repère ramené à hauteur du chemin', Boolean(target && target.data) && near(target.data.aimY, 1.0), target && target.data);
check('aucune façade ou icône ajoutée', Boolean(target) && target.hideIcon === true && target.presentation === 'existingFacade', target ? { hideIcon: target.hideIcon, presentation: target.presentation } : null);
check('identifiant et libellé conservés', Boolean(target) && target.id === 'mill-door' && target.label === 'REJOINDRE LE CHEMIN DU MOULIN', target && { id: target.id, label: target.label });

const transform = target ? mission.getTargetTransform(target) : null;
check('rayon réel limité à 0.8 m pour préserver le retour', Boolean(transform) && near(transform.radius, 0.8) && near(transform.automaticHalfWidth, 0), transform);
const returnDistance = target && returnTarget && returnTarget.spawn
  ? Math.hypot(returnTarget.spawn.x - target.x, returnTarget.spawn.z - target.z)
  : NaN;
check('spawn de retour hors du rayon du déclencheur', near(returnDistance, Math.hypot(3.7, 1), 1e-9) && Boolean(transform) && returnDistance > transform.radius, { returnDistance, radius: transform && transform.radius });
const facadeDistance = target ? Math.hypot(oldFacade.x - target.x, oldFacade.z - target.z) : NaN;
check('ancienne façade hors du rayon du déclencheur', Boolean(transform) && facadeDistance > transform.radius, { facadeDistance, radius: transform && transform.radius, oldFacade });

check('sortie vers extérieur préservée', Boolean(exit) && exit.to === 'millExterior' && near(exit.x, 40) && near(exit.z, -147) && exit.spawn && near(exit.spawn.x, 80) && near(exit.spawn.z, 16), exit && { to: exit.to, x: exit.x, z: exit.z, spawn: exit.spawn });
check('retour vers village préservé', Boolean(returnTarget) && returnTarget.to === 'village' && near(returnTarget.x, 40) && near(returnTarget.z, 108.4) && returnTarget.spawn && near(returnTarget.spawn.x, 6.2) && near(returnTarget.spawn.z, -26) && near(returnTarget.spawn.yaw, Math.PI), returnTarget && { to: returnTarget.to, x: returnTarget.x, z: returnTarget.z, spawn: returnTarget.spawn });
check('parcours village -> millPath -> millExterior conservé', Boolean(target && exit && returnTarget) && target.to === 'millPath' && exit.to === 'millExterior' && returnTarget.to === 'village');

const pathEnemies = millPath.enemies;
const allMainEnemies = Object.values(definitions).flatMap((zone) => zone.enemies);
check('trois Rôdeurs du chemin préservés', pathEnemies.length === 3 && JSON.stringify(pathEnemies.map((enemy) => [enemy.id, enemy.x, enemy.z, enemy.phase])) === JSON.stringify([['rodeur-path-1', 38, 64, 1], ['rodeur-path-2', 38, -2, 2], ['rodeur-path-3', 38, -120, 0]]), pathEnemies);
check('cinq rencontres principales à 45 PV', allMainEnemies.length === 5 && allMainEnemies.every((enemy) => enemy.hp === 45 && !enemy.summoned), allMainEnemies.map((enemy) => ({ id: enemy.id, hp: enemy.hp, summoned: enemy.summoned })));
const enemyViews = mission.getEnemyViews();
const adds = ['boss-add-1', 'boss-add-2'].map((id) => enemyViews.get(id));
check('deux invocations préservées', enemyViews.size === 7 && adds.every((actor) => actor && actor.maxHp === 25 && actor.definition.summoned && actor.state === 'dormant'), { actors: enemyViews.size, adds: adds.map((actor) => actor && { hp: actor.maxHp, state: actor.state }) });
check('Mère à 450 PV préservée', mission.getState().boss.maxHp === 450 && mission.getState().boss.hp === 450, mission.getState().boss);

function place(zone, x, z) {
  mission.reset();
  mission.getState().zone = zone;
  mission.getState().automaticTransitionLocked = false;
  camera.position.set(x, 1.6, z);
  mission.setActive(true);
  mission.drainEvents();
}

function step() {
  return mission.update(0, 0, { active: true, animationEnabled: false, lanternOn: true, mode: 'playing', timerActive: false });
}

function automaticEvents(events) {
  return events.filter((event) => event.type === 'automaticTransition');
}

place('village', oldFacade.x, oldFacade.z);
const facadeEvents = step();
check('ancienne façade sans transition', mission.getState().zone === 'village' && automaticEvents(facadeEvents).length === 0, { zone: mission.getState().zone, events: automaticEvents(facadeEvents) });

place('village', 2.5, -26);
const outsideEvents = step();
check('point de retour à 1.0 m sans transition', mission.getState().zone === 'village' && automaticEvents(outsideEvents).length === 0, { zone: mission.getState().zone, events: automaticEvents(outsideEvents) });

place('village', 2.5, -26.3);
const insideEvents = step();
const insideAutomatic = automaticEvents(insideEvents);
check('point à 0.7 m avec transition', mission.getState().zone === 'millPath' && insideAutomatic.length === 1 && insideAutomatic[0].id === 'mill-door', { zone: mission.getState().zone, events: insideAutomatic });

place('village', 2.5, -27);
const doorEvents = step();
const doorAutomatic = automaticEvents(doorEvents);
check('nouveau point du chemin avec transition', mission.getState().zone === 'millPath' && doorAutomatic.length === 1 && doorAutomatic[0].id === 'mill-door' && doorAutomatic[0].zone === 'millPath', { zone: mission.getState().zone, events: doorAutomatic });
check('arrivée effective à (40,100,yaw 0)', near(camera.position.x, 40) && near(camera.position.z, 100) && doorAutomatic.length === 1 && near(doorAutomatic[0].x, 40) && near(doorAutomatic[0].z, 100) && near(doorAutomatic[0].yaw, 0), { camera: { x: camera.position.x, z: camera.position.z }, events: doorAutomatic });

place('millPath', 40, 108.4);
const returnEvents = step();
const returnAutomatic = automaticEvents(returnEvents);
check('retour effectif au village', mission.getState().zone === 'village' && returnAutomatic.length === 1 && returnAutomatic[0].id === 'mill-path-return' && near(camera.position.x, 6.2) && near(camera.position.z, -26) && near(returnAutomatic[0].yaw, Math.PI), { zone: mission.getState().zone, camera: { x: camera.position.x, z: camera.position.z }, events: returnAutomatic });
const lockedEvents = step();
const unlockedEvents = step();
check('retour sans réentrance immédiate', mission.getState().zone === 'village' && automaticEvents(lockedEvents).length === 0 && automaticEvents(unlockedEvents).length === 0 && near(camera.position.x, 6.2) && near(camera.position.z, -26), { zone: mission.getState().zone, lockedEvents: automaticEvents(lockedEvents), unlockedEvents: automaticEvents(unlockedEvents) });

const passed = checks.filter((entry) => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-mill-door-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  root: '.',
  contentSha256: crypto.createHash('sha256').update(contentSource).digest('hex'),
  realBrowser: false,
  realWebGL: false,
  gpuCapture: false,
  humanPlaytest: false,
  passed,
  failed,
  total: checks.length,
  target: target ? { id: target.id, x: target.x, z: target.z, to: target.to, spawn: target.spawn, data: target.data, radius: transform && transform.radius } : null,
  oldFacade,
  returnDistance,
  checks,
  limits: [
    'Définitions et transitions simulées sous Node seulement.',
    'Aucun navigateur, WebGL, rendu GPU, playtest humain ou validation artistique.',
    'La lisibilité du repère F3 et le parcours réel restent à valider dans le navigateur.'
  ]
};
if (process.env.LEFLEAU_DOOR_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_DOOR_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mode: report.mode, report: process.env.LEFLEAU_DOOR_REPORT || null }));
for (const entry of checks.filter((item) => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
