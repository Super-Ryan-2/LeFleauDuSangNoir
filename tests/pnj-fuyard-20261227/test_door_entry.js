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

function signedFacadeDepth(world, point) {
  const local = world.house.group.worldToLocal(new world.harness.THREE.Vector3(point[0], 0, point[2]));
  return world.house.depth / 2 - local.z;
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
  scene.updateMatrixWorld(true);
  const house = environment.houses[3];
  const facade = house.front.getWorldPosition(new harness.THREE.Vector3());
  const doorMesh = arrival.doors[3].getWorldPosition(new harness.THREE.Vector3());
  const expectedEntry = house.group.localToWorld(new harness.THREE.Vector3(0, 0, house.depth / 2 - 0.45));
  return {
    harness,
    scene,
    camera,
    arrival,
    house,
    facadePosition: [facade.x, 0, facade.z],
    doorMeshPosition: [doorMesh.x, 0, doorMesh.z],
    expectedEntryPosition: [expectedEntry.x, 0, expectedEntry.z],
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
  let previousRemaining = flatDistance(fourth, fourth.doorEntryPosition);
  let frames = 0;
  let closedTotal = 0;
  let fourthDoorClosed = 0;
  let maximumStep = 0;
  let monotonic = true;
  let finite = true;
  let itemSynchronized = true;
  let doorOpenUntilCompletion = true;
  let visibleUntilHidden = true;
  let crossedFacadeWhileVisible = false;
  let maximumInsideDepthWhileVisible = -Infinity;
  while (fourth.doorEntryStart && frames < 200) {
    const result = update(world, step, exteriorVisible, activeZone);
    closedTotal += result.closedTotal;
    fourthDoorClosed += result.fourthDoorClosed;
    frames += 1;
    const current = position(fourth);
    const stepDistance = Math.hypot(current[0] - previous[0], current[2] - previous[2]);
    const remaining = flatDistance(fourth, fourth.doorEntryPosition);
    const insideDepth = signedFacadeDepth(world, current);
    maximumStep = Math.max(maximumStep, stepDistance);
    if (remaining > previousRemaining + 0.000001) monotonic = false;
    if (![...current, fourth.item.x, fourth.item.z, insideDepth].every(Number.isFinite)) finite = false;
    if (!near(fourth.item.x, current[0]) || !near(fourth.item.z, current[2])) itemSynchronized = false;
    if (!fourth.hidden && door.material.map !== openMap) doorOpenUntilCompletion = false;
    if (exteriorVisible && !fourth.hidden && !fourth.mesh.visible) visibleUntilHidden = false;
    if (!fourth.hidden && fourth.mesh.visible && insideDepth > 0) {
      crossedFacadeWhileVisible = true;
      maximumInsideDepthWhileVisible = Math.max(maximumInsideDepthWhileVisible, insideDepth);
    }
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
    visibleUntilHidden,
    crossedFacadeWhileVisible,
    maximumInsideDepthWhileVisible,
    finalPosition: position(fourth),
    finalInsideDepth: signedFacadeDepth(world, position(fourth)),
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
    doorMeshPosition: main.doorMeshPosition,
    facadePosition: main.facadePosition,
    doorEntryPosition: fourth.doorEntryPosition,
    expectedEntryPosition: main.expectedEntryPosition,
    entryStartInsideDepth: signedFacadeDepth(main, entryStart),
    distanceToDoorMan: Math.hypot(entryStart[0] - 3, entryStart[2] + 6.2)
  };
  check('real-arrival-target', near(fourth.target[0], 3.678) && near(fourth.target[2], -6.2), fourth.target);
  check('capture-door-man-overlap', near(metrics.arrival.distanceToDoorMan, 0.678, 0.0001), metrics.arrival.distanceToDoorMan);
  check('fourth-entry-starts-at-arrival', !arrivalResult.arrivedWithoutEntry && Boolean(fourth.doorEntryStart)
    && fourth.arrived && fourth.progress === 1 && !fourth.hidden && fourth.mesh.visible && arrivalResult.fourthDoorCloseCount === 0,
  { arrivalResult, arrived: fourth.arrived, progress: fourth.progress, hidden: fourth.hidden, visible: fourth.mesh.visible });
  check('real-door-and-facade-measured', near(main.doorMeshPosition[0], 4.673) && near(main.facadePosition[0], 4.708)
    && near(fourth.doorPosition[0], main.doorMeshPosition[0]) && near(fourth.doorPosition[2], main.doorMeshPosition[2])
    && near(fourth.doorEntryPosition[0], 5.158) && near(fourth.doorEntryPosition[2], -6.2), metrics.arrival);
  check('entry-starts-outside-facade', signedFacadeDepth(main, entryStart) < 0, metrics.arrival.entryStartInsideDepth);
  check('door-open-at-entry-start', main.arrival.doors[3].material.map === main.openDoorMaps[3]);
  check('fourth-has-no-interior', fourth.config.interiorZone === null && fourth.config.enterAndHide === true
    && !main.arrival.getInteriorActors().some((entry) => entry.actor === fourth));

  const entry = completeEntry(main);
  metrics.mainEntry = entry;
  check('entry-advances-monotonically', entry.frames > 0 && entry.maximumStep > 0 && entry.monotonic && entry.finite, entry);
  check('entry-no-pop-60-fps', entry.frames >= 35 && entry.frames <= 42 && entry.maximumStep < 0.06, entry);
  check('entry-logical-position-synchronized', entry.itemSynchronized && entry.visibleUntilHidden, entry);
  check('fourth-hides-at-threshold', entry.hidden && !entry.visible && !entry.entryActive, entry);
  check('door-open-until-completion', entry.doorOpenUntilCompletion, entry);
  check('entry-crosses-facade-before-hiding', entry.crossedFacadeWhileVisible
    && entry.maximumInsideDepthWhileVisible > 0 && entry.maximumInsideDepthWhileVisible <= 0.450001, entry);
  check('entry-ends-inside-real-threshold', near(entry.finalPosition[0], main.expectedEntryPosition[0])
    && near(entry.finalPosition[2], main.expectedEntryPosition[2])
    && flatDistance(fourth, fourth.doorEntryPosition) < 0.000001
    && near(entry.finalInsideDepth, 0.45), { finalPosition: entry.finalPosition, finalInsideDepth: entry.finalInsideDepth,
      doorPosition: fourth.doorPosition, doorEntryPosition: fourth.doorEntryPosition, facadePosition: main.facadePosition });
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

  const lateDeathWorld = createWorld();
  advanceToEntry(lateDeathWorld);
  let lateDeathSetup = null;
  for (let index = 0; index < 100 && !lateDeathSetup; index += 1) {
    update(lateDeathWorld, 1 / 60);
    const insideDepth = signedFacadeDepth(lateDeathWorld, position(lateDeathWorld.fourth));
    if (insideDepth > 0.1 && lateDeathWorld.fourth.mesh.visible && lateDeathWorld.fourth.doorEntryStart) {
      lateDeathSetup = { position: position(lateDeathWorld.fourth), insideDepth };
    }
  }
  check('late-death-setup-inside-before-hiding', Boolean(lateDeathSetup), lateDeathSetup);
  const lateAttackTarget = lateDeathWorld.arrival.getAttackTargets().find((target) => target.id === 'arrival-villager-3');
  const lateDamage = lateAttackTarget ? lateAttackTarget.damage(45) : null;
  const lateDeathCloseCount = lateDeathWorld.fourthDoorCloseCount;
  update(lateDeathWorld, 1 / 60);
  const lateDeathPosition = position(lateDeathWorld.fourth);
  const lateDeathDepth = signedFacadeDepth(lateDeathWorld, lateDeathPosition);
  metrics.lateDeathDuringEntry = {
    setup: lateDeathSetup,
    damage: lateDamage,
    position: lateDeathPosition,
    insideDepth: lateDeathDepth,
    hidden: lateDeathWorld.fourth.hidden,
    item: [lateDeathWorld.fourth.item.x, lateDeathWorld.fourth.item.z]
  };
  check('late-death-body-stays-outside', lateDamage && lateDamage.killed && lateDeathWorld.fourth.state === 'dead'
    && lateDeathWorld.fourth.doorEntryStart === null && !lateDeathWorld.fourth.hidden
    && lateDeathDepth <= -0.219999
    && near(lateDeathWorld.fourth.item.x, lateDeathPosition[0]) && near(lateDeathWorld.fourth.item.z, lateDeathPosition[2])
    && lateDeathWorld.fourthDoorCloseCount === lateDeathCloseCount
    && lateDeathWorld.arrival.doors[3].material.map === lateDeathWorld.openDoorMaps[3], metrics.lateDeathDuringEntry);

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
  check('entry-no-pop-20-fps', lowFpsEntry.frames >= 12 && lowFpsEntry.frames <= 14
    && lowFpsEntry.maximumStep < 0.18 && lowFpsEntry.monotonic && lowFpsEntry.hidden && lowFpsEntry.fourthDoorClosed === 1
    && lowFpsEntry.crossedFacadeWhileVisible && near(lowFpsEntry.finalInsideDepth, 0.45)
    && flatDistance(lowFps.fourth, lowFps.fourth.doorEntryPosition) < 0.000001, lowFpsEntry);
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
