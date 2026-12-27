'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createHarness } = require('../r5/runtime-harness.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const reportPath = path.resolve(process.argv[3] || path.join(__dirname, 'reports/door-entry.json'));
const checks = [];
const metrics = {};
let status = 'PASS_SOFTWARE_ONLY';
let error = null;

function check(name, condition, detail = null) {
  const entry = { name, status: condition ? 'PASS' : 'FAIL', detail };
  checks.push(entry);
  if (!condition) throw new Error(`${name}: ${JSON.stringify(detail)}`);
}

function near(actual, expected, epsilon = 0.000001) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon;
}

function position(actor) {
  return actor.mesh.position.toArray();
}

function flatDistance(actor, point) {
  return Math.hypot(actor.mesh.position.x - point[0], actor.mesh.position.z - point[2]);
}

function createWorld() {
  const harness = createHarness(root);
  harness.loadCore();
  const { scene, camera } = harness.createScene();
  harness.sandbox.testScene = scene;
  harness.sandbox.testCamera = camera;
  const environment = harness.evaluate('buildEnvironment(testScene)');
  harness.sandbox.testEnvironment = environment;
  const arrival = harness.evaluate('createArrivalSystem(testScene, testCamera, testEnvironment)');
  harness.sandbox.testArrival = arrival;
  harness.sandbox.testZoneGroups = {
    house1: new harness.THREE.Group(),
    house2: new harness.THREE.Group(),
    house3: new harness.THREE.Group()
  };
  harness.evaluate('testScene.add(testZoneGroups.house1, testZoneGroups.house2, testZoneGroups.house3)');
  harness.evaluate('testArrival.attachInteriors(testZoneGroups)');
  camera.position.set(3, 1.6, -3.5);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = 0;
  return {
    harness,
    scene,
    camera,
    arrival,
    fourth: arrival.actors[3],
    openDoorMaps: arrival.doors.map((door) => door.material.map),
    fourthDoorCloseCount: 0,
    time: 0
  };
}

// arrival.update() agrège les quatre portes. Suivre séparément la porte du
// quatrième fuyard évite de compter les fermetures des trois autres relais.
function update(world, step, exteriorVisible = true, activeZone = 'village') {
  world.time += step;
  const door = world.arrival.doors[3];
  const wasOpen = door.material.map === world.openDoorMaps[3];
  const closedTotal = world.arrival.update(step, world.time, true, exteriorVisible, activeZone);
  const isOpen = door.material.map === world.openDoorMaps[3];
  const fourthDoorClosed = wasOpen && !isOpen ? 1 : 0;
  world.fourthDoorCloseCount += fourthDoorClosed;
  world.arrival.updateInteriors(world.time, true, step, activeZone);
  return { closedTotal, fourthDoorClosed, fourthDoorCloseCount: world.fourthDoorCloseCount, fourthDoorOpen: isOpen };
}

function advanceToEntry(world, step = 1 / 60, exteriorVisible = true, activeZone = 'village') {
  world.arrival.trigger();
  let closedTotal = 0;
  let result = null;
  for (let frame = 1; frame <= 1000; frame += 1) {
    result = update(world, step, exteriorVisible, activeZone);
    closedTotal += result.closedTotal;
    if (world.fourth.doorEntryStart) {
      return { frames: frame, closedTotal, fourthDoorCloseCount: result.fourthDoorCloseCount, arrivedWithoutEntry: false };
    }
    if (world.fourth.arrived && world.fourth.progress >= 1) {
      return { frames: frame, closedTotal, fourthDoorCloseCount: result.fourthDoorCloseCount, arrivedWithoutEntry: true };
    }
  }
  throw new Error('Le quatrième fuyard ne termine pas sa course');
}

function completeEntry(world, step = 1 / 60, exteriorVisible = true, activeZone = 'village') {
  const { fourth, arrival } = world;
  const door = arrival.doors[3];
  const openMap = world.openDoorMaps[3];
  const closeCountBefore = world.fourthDoorCloseCount;
  let previous = position(fourth);
  let previousRemaining = flatDistance(fourth, fourth.doorPosition);
  let frames = 0;
  let closedTotal = 0;
  let fourthDoorClosed = 0;
  let maximumStep = 0;
  let monotonic = true;
  let finite = true;
  let itemSynchronized = true;
  let doorOpenUntilCompletion = true;
  let visibleWhileOutside = true;
  while (fourth.doorEntryStart && frames < 200) {
    const result = update(world, step, exteriorVisible, activeZone);
    closedTotal += result.closedTotal;
    fourthDoorClosed += result.fourthDoorClosed;
    frames += 1;
    const current = position(fourth);
    const stepDistance = Math.hypot(current[0] - previous[0], current[2] - previous[2]);
    const remaining = flatDistance(fourth, fourth.doorPosition);
    maximumStep = Math.max(maximumStep, stepDistance);
    if (remaining > previousRemaining + 0.000001) monotonic = false;
    if (![...current, fourth.item.x, fourth.item.z].every(Number.isFinite)) finite = false;
    if (!near(fourth.item.x, current[0]) || !near(fourth.item.z, current[2])) itemSynchronized = false;
    if (!fourth.hidden && door.material.map !== openMap) doorOpenUntilCompletion = false;
    if (exteriorVisible && !fourth.hidden && !fourth.mesh.visible) visibleWhileOutside = false;
    previous = current;
    previousRemaining = remaining;
  }
  return {
    frames,
    closedTotal,
    fourthDoorClosed,
    fourthDoorCloseCount: world.fourthDoorCloseCount - closeCountBefore,
    maximumStep,
    monotonic,
    finite,
    itemSynchronized,
    doorOpenUntilCompletion,
    visibleWhileOutside,
    finalPosition: position(fourth),
    hidden: fourth.hidden,
    visible: fourth.mesh.visible,
    entryActive: Boolean(fourth.doorEntryStart)
  };
}

function run() {
  const main = createWorld();
  const fourth = main.fourth;
  const arrivalResult = advanceToEntry(main);
  const entryStart = position(fourth);
  metrics.arrival = {
    ...arrivalResult,
    entryStart,
    target: fourth.target,
    doorPosition: fourth.doorPosition,
    distanceToDoorMan: Math.hypot(entryStart[0] - 3, entryStart[2] + 6.2)
  };
  check('real-arrival-target', near(fourth.target[0], 3.678) && near(fourth.target[2], -6.2), fourth.target);
  check('capture-door-man-overlap', near(metrics.arrival.distanceToDoorMan, 0.678, 0.0001), metrics.arrival.distanceToDoorMan);
  check('fourth-entry-starts-at-arrival', !arrivalResult.arrivedWithoutEntry && Boolean(fourth.doorEntryStart)
    && fourth.arrived && fourth.progress === 1 && !fourth.hidden && fourth.mesh.visible && arrivalResult.fourthDoorCloseCount === 0,
  { arrivalResult, arrived: fourth.arrived, progress: fourth.progress, hidden: fourth.hidden, visible: fourth.mesh.visible });
  check('door-open-at-entry-start', main.arrival.doors[3].material.map === main.openDoorMaps[3]);
  check('fourth-has-no-interior', fourth.config.interiorZone === null && fourth.config.enterAndHide === true
    && !main.arrival.getInteriorActors().some((entry) => entry.actor === fourth));

  const entry = completeEntry(main);
  metrics.mainEntry = entry;
  check('entry-advances-monotonically', entry.frames > 0 && entry.maximumStep > 0 && entry.monotonic && entry.finite, entry);
  check('entry-no-pop-60-fps', entry.frames >= 20 && entry.frames <= 40 && entry.maximumStep < 0.06, entry);
  check('entry-logical-position-synchronized', entry.itemSynchronized && entry.visibleWhileOutside, entry);
  check('fourth-hides-at-threshold', entry.hidden && !entry.visible && !entry.entryActive, entry);
  check('door-open-until-completion', entry.doorOpenUntilCompletion, entry);
  check('entry-ends-at-real-door', near(entry.finalPosition[0], 4.628) && near(entry.finalPosition[2], -6.2)
    && flatDistance(fourth, fourth.doorPosition) < 0.000001, { finalPosition: entry.finalPosition, doorPosition: fourth.doorPosition });
  check('no-interior-teleport-or-duplicate', !main.arrival.getInteriorActors().some((item) => item.actor === fourth)
    && !main.arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'));
  check('door-closes-once', main.arrival.doors[3].material.map !== main.openDoorMaps[3] && entry.fourthDoorCloseCount === 1, entry);

  const hiddenPosition = position(fourth);
  const closeCountBeforePersistence = main.fourthDoorCloseCount;
  for (let index = 0; index < 600; index += 1) update(main, 1 / 60);
  check('hidden-persists-in-village', fourth.hidden && !fourth.mesh.visible && main.fourthDoorCloseCount === closeCountBeforePersistence
    && position(fourth).every((value, index) => near(value, hiddenPosition[index])), { fourthDoorCloseCount: main.fourthDoorCloseCount, position: position(fourth) });
  for (let index = 0; index < 60; index += 1) update(main, 1 / 60, false, 'house1');
  for (let index = 0; index < 60; index += 1) update(main, 1 / 60, true, 'village');
  check('no-reappearance-after-zone-change', fourth.hidden && !fourth.mesh.visible
    && !main.arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'));
  check('three-original-relays-preserved', main.arrival.actors.slice(0, 3).every((actor) => actor.arrived && actor.hidden && !actor.mesh.visible)
    && main.arrival.getInteriorActors().length === 3, main.arrival.actors.slice(0, 3).map((actor) => ({ arrived: actor.arrived, hidden: actor.hidden, visible: actor.mesh.visible })));

  const paused = createWorld();
  advanceToEntry(paused);
  update(paused, 1 / 60);
  const pausedPosition = position(paused.fourth);
  const pausedElapsed = paused.fourth.doorEntryElapsed;
  const pauseCloseCount = paused.fourthDoorCloseCount;
  paused.time += 5;
  const pauseResult = update(paused, 0);
  metrics.pause = { position: position(paused.fourth), elapsed: paused.fourth.doorEntryElapsed, result: pauseResult };
  check('pause-freezes-position-and-time', pauseResult.fourthDoorClosed === 0 && paused.fourthDoorCloseCount === pauseCloseCount
    && paused.fourth.doorEntryElapsed === pausedElapsed
    && position(paused.fourth).every((value, index) => near(value, pausedPosition[index]))
    && paused.arrival.doors[3].material.map === paused.openDoorMaps[3] && !paused.fourth.hidden, metrics.pause);
  const resumed = completeEntry(paused);
  check('resume-completes-entry', resumed.hidden && resumed.fourthDoorClosed === 1, resumed);

  const resetWorld = createWorld();
  advanceToEntry(resetWorld);
  for (let index = 0; index < 4; index += 1) update(resetWorld, 1 / 60);
  resetWorld.arrival.reset();
  const resetFourth = resetWorld.fourth;
  metrics.reset = { position: position(resetFourth), progress: resetFourth.progress, mode: resetWorld.arrival.getMode() };
  check('reset-during-entry-restores-actor', resetFourth.progress === 0 && !resetFourth.arrived && !resetFourth.hidden
    && resetFourth.mesh.visible && resetFourth.doorEntryStart === null && resetFourth.doorEntryElapsed === 0
    && resetFourth.hp === 45 && resetFourth.state === 'alive' && resetWorld.arrival.getMode() === 'waiting'
    && near(resetFourth.mesh.position.x, 2) && near(resetFourth.mesh.position.z, -4.4)
    && resetWorld.arrival.doors[3].material.map === resetWorld.openDoorMaps[3], metrics.reset);

  const deathWorld = createWorld();
  advanceToEntry(deathWorld);
  for (let index = 0; index < 3; index += 1) update(deathWorld, 1 / 60);
  const attackTarget = deathWorld.arrival.getAttackTargets().find((target) => target.id === 'arrival-villager-3');
  const damage = attackTarget ? attackTarget.damage(45) : null;
  const deathCloseCount = deathWorld.fourthDoorCloseCount;
  update(deathWorld, 1 / 60);
  metrics.deathDuringEntry = { damage, position: position(deathWorld.fourth), hidden: deathWorld.fourth.hidden };
  check('death-during-entry-cancels-hiding', damage && damage.killed && deathWorld.fourth.state === 'dead'
    && deathWorld.fourth.doorEntryStart === null && !deathWorld.fourth.hidden
    && deathWorld.fourthDoorCloseCount === deathCloseCount
    && deathWorld.arrival.doors[3].material.map === deathWorld.openDoorMaps[3], metrics.deathDuringEntry);
  for (let index = 0; index < 60; index += 1) update(deathWorld, 1 / 60);
  check('death-outside-completes-without-door-close', deathWorld.fourth.deathTime >= 0.9 && !deathWorld.fourth.mesh.visible
    && deathWorld.fourthDoorCloseCount === deathCloseCount
    && deathWorld.arrival.doors[3].material.map === deathWorld.openDoorMaps[3]
    && !deathWorld.arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'));

  const offscreen = createWorld();
  advanceToEntry(offscreen);
  const offscreenEntry = completeEntry(offscreen, 1 / 60, false, 'house1');
  for (let index = 0; index < 120; index += 1) update(offscreen, 1 / 60, true, 'village');
  metrics.offscreen = offscreenEntry;
  check('offscreen-entry-finishes-without-reappearance', offscreenEntry.hidden && offscreenEntry.fourthDoorClosed === 1
    && offscreen.fourth.hidden && !offscreen.fourth.mesh.visible
    && !offscreen.arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'), offscreenEntry);

  const lowFps = createWorld();
  advanceToEntry(lowFps, 0.05);
  const lowFpsEntry = completeEntry(lowFps, 0.05);
  metrics.lowFps = lowFpsEntry;
  check('entry-no-pop-20-fps', lowFpsEntry.frames >= 9 && lowFpsEntry.frames <= 12
    && lowFpsEntry.maximumStep < 0.17 && lowFpsEntry.monotonic && lowFpsEntry.hidden && lowFpsEntry.fourthDoorClosed === 1
    && flatDistance(lowFps.fourth, lowFps.fourth.doorPosition) < 0.000001, lowFpsEntry);
}

try {
  run();
} catch (caught) {
  status = 'FAIL';
  error = { message: caught.message, stack: caught.stack };
}

const arrivalPath = path.join(root, 'mission-1-30min/js/arrival-system.js');
const report = {
  status,
  source: 'mission-1-30min/js/arrival-system.js',
  arrivalSha256: crypto.createHash('sha256').update(fs.readFileSync(arrivalPath)).digest('hex'),
  checksPassed: checks.filter((entry) => entry.status === 'PASS').length,
  checksTotal: checks.length,
  error,
  metrics,
  limits: 'Simulation Node avec le vrai buildEnvironment et THREE r128, canvas factices. Ni navigateur, ni WebGL, ni rendu GPU, ni performances, ni deployment Pages.',
  checks
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status, checksPassed: report.checksPassed, checksTotal: report.checksTotal, error: error && error.message, metrics, reportPath }, null, 2));
if (status !== 'PASS_SOFTWARE_ONLY') process.exitCode = 1;
