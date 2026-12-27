'use strict';

const fs = require('fs');
const path = require('path');
const { createHarness } = require('./runtime-harness.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const reportPath = path.resolve(process.argv[3] || path.join(__dirname, 'reports/runtime-tests.json'));
const checks = [];
const groups = {};
let currentGroup = 'general';

function group(name) {
  currentGroup = name;
  groups[name] = groups[name] || { passed: 0, total: 0 };
}

function check(name, condition, detail = null) {
  const entry = { group: currentGroup, name, status: condition ? 'PASS' : 'FAIL', detail };
  checks.push(entry);
  groups[currentGroup].total += 1;
  if (condition) groups[currentGroup].passed += 1;
  if (!condition) throw new Error(`${currentGroup}/${name}: ${JSON.stringify(detail)}`);
}

function newHarness() {
  const harness = createHarness(root);
  harness.loadCore();
  return harness;
}

function createMission(harness, options = {}) {
  const { scene, camera } = harness.createScene();
  harness.sandbox.testScene = scene;
  harness.sandbox.testCamera = camera;
  harness.sandbox.testOptions = options;
  const mission = harness.evaluate('createMission1System(testScene, testCamera, testOptions)');
  return { mission, scene, camera };
}

function createIntegrated() {
  const harness = newHarness();
  const { scene, camera } = harness.createScene();
  const environment = harness.createEnvironment(scene);
  Object.assign(harness.sandbox, { testScene: scene, testCamera: camera, testEnvironment: environment });
  const arrival = harness.evaluate('createArrivalSystem(testScene, testCamera, testEnvironment)');
  const interactions = harness.evaluate('createVillageInteractionSystem(testScene, testCamera, testEnvironment)');
  Object.assign(harness.sandbox, { testArrival: arrival, testInteractions: interactions });
  const mission = harness.evaluate(`createMission1System(testScene, testCamera, {
    getAdditionalAttackTargets: () => [...testArrival.getAttackTargets(), ...testInteractions.getAttackTargets()]
  })`);
  arrival.attachInteriors(mission.getZoneGroups(), mission);
  return { harness, scene, camera, arrival, interactions, mission };
}

function attack(mission, camera, yaw = 0) {
  mission.drainEvents();
  const result = mission.playerAttack(camera.position, yaw);
  return { result, events: mission.drainEvents() };
}

function updateVisuals(mission, time = 0) {
  mission.update(0, time, { active: false, mode: 'playing', timerActive: false, lanternOn: true, animationEnabled: false });
  mission.drainEvents();
}

function testFormulaAndTextures() {
  group('formule-et-textures');
  const h = newHarness();
  const sequences = h.evaluate(`({
    main: [45, 25, 5, 0].map((hp) => getRodeurBloodStage(hp, 45)),
    summon: [25, 5, 0].map((hp) => getRodeurBloodStage(hp, 25)),
    invalid: [getRodeurBloodStage(NaN, 45), getRodeurBloodStage(20, 0), getRodeurBloodStage(-1, 45)]
  })`);
  check('main-45-25-5-0', JSON.stringify(sequences.main) === JSON.stringify([0, 1, 2, 3]), sequences.main);
  check('summon-25-5-0', JSON.stringify(sequences.summon) === JSON.stringify([0, 2, 3]), sequences.summon);
  check('invalid-and-death', JSON.stringify(sequences.invalid) === JSON.stringify([0, 0, 3]), sequences.invalid);
  const monotonic = h.evaluate(`Array.from({ length: 46 }, (_, hp) => getRodeurBloodStage(hp, 45))`);
  check('stage-monotonic-hp', monotonic.every((stage, hp) => hp === 0 || stage <= monotonic[hp - 1]), monotonic);

  h.evaluate(`globalThis.__pxCalls = 0; globalThis.__originalPx = px; px = function (...args) { globalThis.__pxCalls += 1; return globalThis.__originalPx(...args); };`);
  const textureCount = h.evaluate(`(() => {
    let count = 0;
    for (const view of ['front', 'side', 'back']) {
      for (let stage = 0; stage <= 3; stage += 1) {
        count += getRodeurTextures(view, false, stage).length;
        count += getRodeurTextures(view, true, stage).length;
      }
    }
    return count;
  })()`);
  check('sixty-rodeur-textures', textureCount === 60, textureCount);
  check('rodeur-decoder-never-px', h.evaluate('globalThis.__pxCalls') === 0, h.evaluate('globalThis.__pxCalls'));
  const filters = h.evaluate(`(() => {
    const texture = getRodeurTextures('front', false, 3)[0];
    return { mag: texture.magFilter, min: texture.minFilter, mipmaps: texture.generateMipmaps, nearest: THREE.NearestFilter, smoothing: texture.image.getContext('2d').imageSmoothingEnabled };
  })()`);
  check('nearest-no-mipmaps', filters.mag === filters.nearest && filters.min === filters.nearest && filters.mipmaps === false && filters.smoothing === false, filters);
  h.evaluate('globalThis.__pxCalls = 0; getVillagerTextures(0, "front");');
  check('preserved-decoder-still-available', h.evaluate('globalThis.__pxCalls') > 0, h.evaluate('globalThis.__pxCalls'));
  h.evaluate('px = globalThis.__originalPx;');
}

function testRodeurRuntime() {
  group('runtime-rodeurs');
  const h = newHarness();
  const { mission, camera } = createMission(h);
  const actors = mission.getEnemyViews();
  check('seven-actors', actors.size === 7, actors.size);
  check('five-main-45', [...actors.values()].filter((actor) => !actor.definition.summoned && actor.maxHp === 45).length === 5);
  check('two-summons-25', [...actors.values()].filter((actor) => actor.definition.summoned && actor.maxHp === 25).length === 2);
  check('four-stages-shared', [...actors.values()].every((actor) => actor.bloodStage === 0 && actor.bloodViews.front.walk.length === 4 && actor.views.front.walk.length === 4 && actor.bloodViews === actors.get('rodeur-street').bloodViews));

  const actor = actors.get('rodeur-street');
  actor.mesh.position.set(0, 0.9, 30);
  camera.position.set(0, 1.6, 31.5);
  const progressBefore = JSON.stringify(mission.getProgress());
  const expected = [[25, 1], [5, 2], [0, 3]];
  expected.forEach(([hp, stage], index) => {
    const { result, events } = attack(mission, camera);
    check(`main-hit-${index}`, result.hit && actor.hp === hp && actor.bloodStage === stage, { hp: actor.hp, stage: actor.bloodStage, events });
    check(`main-hit-event-${index}`, events.some((event) => event.type === 'hit' && event.bloodStage === stage && event.hp === hp), events);
    updateVisuals(mission, index * 0.1);
    const mapStage = actor.bloodViews.front.walk.findIndex((frames) => frames[0] === actor.mesh.material.map);
    check(`main-map-stage-${index}`, mapStage === stage && actor.lastFrameKey.endsWith(`:${stage}`), { mapStage, key: actor.lastFrameKey });
  });
  check('main-kill-once', actor.state === 'dead' && mission.getState().stats.enemyKills === 1, mission.getState().stats);
  check('objectives-unchanged-by-kill', JSON.stringify(mission.getProgress()) === progressBefore);
  const fourth = attack(mission, camera);
  check('dead-not-hit-again', !fourth.result.hit && mission.getState().stats.enemyKills === 1, fourth);

  mission.reset();
  updateVisuals(mission);
  check('reset-restores-blood', actor.hp === 45 && actor.bloodStage === 0 && actor.state === 'idle' && actor.mesh.material.map === actor.bloodViews.front.walk[0][0], { hp: actor.hp, stage: actor.bloodStage, state: actor.state });

  const summon = actors.get('boss-add-1');
  mission.getState().zone = 'arena';
  summon.state = 'chase';
  summon.mesh.visible = true;
  summon.mesh.position.set(160, 0.9, 0);
  camera.position.set(160, 1.6, 1.5);
  const summonExpected = [[5, 2], [0, 3]];
  summonExpected.forEach(([hp, stage], index) => {
    const { result, events } = attack(mission, camera);
    check(`summon-hit-${index}`, result.hit && summon.hp === hp && summon.bloodStage === stage, { result, hp: summon.hp, stage: summon.bloodStage, events });
    updateVisuals(mission, 0.2 + index * 0.1);
    check(`summon-map-${index}`, summon.mesh.material.map === summon.bloodViews.front.walk[stage][0], summon.lastFrameKey);
  });
}

function testMael() {
  group('mael-tuable');
  const { harness, camera, interactions, mission } = createIntegrated();
  const maelPosition = harness.evaluate('MAEL_POSITION');
  camera.position.set(maelPosition[0], 1.6, maelPosition[2] + 1);
  check('mael-initial-interaction', Boolean(interactions.interact(camera.position, null, 'mael')));
  const progressBefore = JSON.stringify(mission.getProgress());
  interactions.mael.mesh.position.set(0, 0.81, 30);
  camera.position.set(0, 1.6, 31.5);
  const behind = attack(mission, camera, Math.PI);
  check('mael-arc-preserved', !behind.result.hit && interactions.mael.hp === 45, behind);
  camera.position.z = 33;
  const outOfRange = attack(mission, camera);
  check('mael-range-preserved', !outOfRange.result.hit && interactions.mael.hp === 45, outOfRange);
  camera.position.z = 31.5;
  [[25, 'alive'], [5, 'alive'], [0, 'dead']].forEach(([hp, state], index) => {
    const { result, events } = attack(mission, camera);
    check(`mael-hit-${index}`, result.hit && interactions.mael.hp === hp && interactions.mael.state === state, { hp: interactions.mael.hp, state: interactions.mael.state, events });
    check(`mael-event-${index}`, events.some((event) => event.type === 'pnjHit' && event.id === 'mael' && event.hp === hp), events);
    if (index === 2) check('mael-kill-event', events.filter((event) => event.type === 'pnjKill' && event.id === 'mael').length === 1 && !events.some((event) => event.type === 'kill'), events);
  });
  check('mael-no-enemy-kill-stat', mission.getState().stats.enemyKills === 0, mission.getState().stats);
  check('mael-objectives-unchanged', JSON.stringify(mission.getProgress()) === progressBefore);
  camera.position.set(maelPosition[0], 1.6, maelPosition[2] + 1);
  check('mael-interaction-disabled', interactions.interact(camera.position, null, 'mael') === null && interactions.getAttackTargets().length === 0);
  for (let index = 0; index < 20; index += 1) interactions.update(index * 0.05, false, 0.05);
  check('mael-death-completes', !interactions.mael.mesh.visible && interactions.mael.deathTime >= 0.9, { visible: interactions.mael.mesh.visible, time: interactions.mael.deathTime });
  interactions.reset();
  check('mael-reset', interactions.mael.hp === 45 && interactions.mael.state === 'alive' && interactions.mael.mesh.visible && Boolean(interactions.interact(camera.position, null, 'mael')));
}

function testExteriorPnj() {
  group('pnj-exterieur');
  const { camera, arrival, mission } = createIntegrated();
  const actor = arrival.actors[0];
  const interior = arrival.getInteriorActors().find((entry) => entry.actor === actor);
  actor.mesh.position.set(0, 0.9, 30);
  camera.position.set(0, 1.6, 31.5);
  [[25, 1], [5, 2], [0, 3]].forEach(([hp], index) => {
    const { result, events } = attack(mission, camera);
    check(`exterior-hit-${index}`, result.hit && actor.hp === hp && events.some((event) => event.type === 'pnjHit' && event.id === 'arrival-villager-0'), { hp: actor.hp, events });
  });
  check('exterior-kill-state', actor.state === 'dead' && !actor.hidden && !interior.mesh.visible && mission.getState().stats.enemyKills === 0, { state: actor.state, hidden: actor.hidden, interior: interior.mesh.visible });
  for (let index = 0; index < 20; index += 1) {
    arrival.update(0.05, index * 0.05, false, true, 'village');
    arrival.updateInteriors(index * 0.05, false, 0.05, 'village');
  }
  check('exterior-no-interior-duplicate', !actor.mesh.visible && !interior.mesh.visible && !arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-0'));
  arrival.reset();
  check('exterior-reset', actor.hp === 45 && actor.state === 'alive' && actor.mesh.visible && !actor.hidden && !interior.mesh.visible);
}

function assertInteriorContained(entry, mission, label) {
  const zone = mission.getState().zone;
  const definition = MISSION1_ZONE_DEFINITIONS_FOR_TEST(mission, zone);
  const geometry = mission.getZoneGeometry();
  const radius = 0.24;
  const [cx, cz] = definition.center;
  check(`${label}-bounds`, entry.x >= cx - definition.width / 2 + radius - 0.0001 && entry.x <= cx + definition.width / 2 - radius + 0.0001 && entry.z >= cz - definition.depth / 2 + radius - 0.0001 && entry.z <= cz + definition.depth / 2 - radius + 0.0001, { x: entry.x, z: entry.z });
  check(`${label}-obstacles`, geometry.obstacles.every((obstacle) => Math.hypot(entry.x - obstacle.x, entry.z - obstacle.z) >= obstacle.r + radius - 0.0001), { x: entry.x, z: entry.z });
}

function MISSION1_ZONE_DEFINITIONS_FOR_TEST(mission, zone) {
  const definitions = {
    house1: { center: [-80, 0], width: 20, depth: 24 },
    house2: { center: [-120, 0], width: 24, depth: 26 },
    house3: { center: [-160, 0], width: 20, depth: 24 }
  };
  return definitions[zone];
}

function testInteriorFleeAndKill() {
  group('fuite-interieure');
  const { camera, arrival, mission } = createIntegrated();
  const actor = arrival.actors[1];
  const entry = arrival.getInteriorActors().find((candidate) => candidate.actor === actor);
  actor.hidden = true;
  actor.progress = 1;
  actor.mesh.visible = false;
  entry.presenceState = 'inside';
  entry.x = -122.5;
  entry.z = 7.2;
  entry.mesh.visible = true;
  mission.getState().zone = 'house2';
  camera.position.set(-120, 1.6, 10.5);
  const initialDistance = Math.hypot(entry.x - camera.position.x, entry.z - camera.position.z);
  for (let index = 0; index < 10; index += 1) {
    arrival.updateInteriors(1 + index * 0.05, true, 0.05, 'house2');
    assertInteriorContained(entry, mission, `flee-${index}`);
  }
  const fledDistance = Math.hypot(entry.x - camera.position.x, entry.z - camera.position.z);
  check('flee-moves-away', entry.presenceState === 'fleeing' && fledDistance > initialDistance + 0.5, { initialDistance, fledDistance, x: entry.x, z: entry.z });
  const frozen = { x: entry.x, z: entry.z, map: entry.mesh.material.map, state: entry.presenceState };
  arrival.updateInteriors(2, true, 0, null);
  check('pause-freezes-flee', frozen.x === entry.x && frozen.z === entry.z && frozen.map === entry.mesh.material.map && frozen.state === entry.presenceState, frozen);
  const exitX = entry.x;
  const exitZ = entry.z;
  arrival.updateInteriors(2.05, true, 0.05, 'village');
  check('exit-preserves-position', entry.presenceState === 'inside' && entry.x === exitX && entry.z === exitZ, { x: entry.x, z: entry.z, state: entry.presenceState });
  arrival.updateInteriors(2.10, true, 0.05, 'house2');
  check('reentry-resumes_without_reset', entry.presenceState === 'fleeing' && (entry.x !== exitX || entry.z !== exitZ) && (entry.x !== -122.5 || entry.z !== 7.2), { x: entry.x, z: entry.z });
  for (let index = 0; index < 80; index += 1) {
    arrival.updateInteriors(2.15 + index * 0.05, true, 0.05, 'house2');
    assertInteriorContained(entry, mission, `corner-${index}`);
  }

  entry.presenceState = 'inside';
  entry.x = -120;
  entry.z = 0;
  camera.position.set(-120, 1.6, 1.5);
  arrival.updateInteriors(7, false, 0, 'house2');
  const targets = arrival.getAttackTargets().filter((target) => target.zone === 'house2');
  check('single-interior-target', targets.length === 1 && targets[0].id === 'arrival-villager-1', targets.map((target) => target.id));
  [[25, 1], [5, 2], [0, 3]].forEach(([hp], index) => {
    const { result, events } = attack(mission, camera);
    const hits = events.filter((event) => event.type === 'pnjHit' && event.id === 'arrival-villager-1');
    check(`interior-hit-${index}`, result.hit && actor.hp === hp && hits.length === 1, { hp: actor.hp, events });
  });
  for (let index = 0; index < 20; index += 1) {
    arrival.update(0.05, 8 + index * 0.05, false, false, 'house2');
    arrival.updateInteriors(8 + index * 0.05, false, 0.05, 'house2');
  }
  check('interior-death-no-duplicate', actor.state === 'dead' && actor.hidden && !actor.mesh.visible && !entry.mesh.visible && !arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-1'));
}

function testFourthAndHandoff() {
  group('continuite-et-quatrieme');
  const { camera, arrival, mission } = createIntegrated();
  const fourth = arrival.actors[3];
  // Le harnais R5 place ses fausses maisons hors des limites du village.
  // Ramener ce cas unitaire près du spawn isole la traversée de ces colliders factices.
  fourth.config.start = [0, 0, 31];
  fourth.target = [0, 0, 30];
  fourth.doorPosition = [0, 0, 29.05];
  fourth.doorEntryPosition = [0, 0, 28.6];
  fourth.distance = 1;
  fourth.config.delay = 0;
  fourth.progress = 0.999;
  arrival.trigger();
  const closed = arrival.update(0.1, 1, false, true, 'village');
  check('fourth-starts-door-entry', closed === 0 && fourth.arrived && !fourth.hidden && fourth.mesh.visible && fourth.progress === 1 && Boolean(fourth.doorEntryStart), { closed, arrived: fourth.arrived, hidden: fourth.hidden, visible: fourth.mesh.visible, entry: fourth.doorEntryStart });
  check('fourth-no-interior', !arrival.getInteriorActors().some((entry) => entry.actor === fourth) && arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'));
  const position = fourth.mesh.position.clone();
  const closedAgain = arrival.update(0.1, 1.1, false, true, 'village');
  const entryDistance = fourth.mesh.position.distanceTo(position);
  check('fourth-entry-advances', closedAgain === 0 && entryDistance > 0 && entryDistance < 0.95 && !fourth.hidden, { closedAgain, entryDistance, position: fourth.mesh.position.toArray() });
  const fourthDoor = arrival.doors[3];
  let previousFourthDoorMap = fourthDoor.material.map;
  let fourthDoorCloseCount = 0;
  for (let index = 2; index <= 7; index += 1) {
    arrival.update(0.1, 1 + index * 0.1, false, true, 'village');
    if (fourthDoor.material.map !== previousFourthDoorMap) fourthDoorCloseCount += 1;
    previousFourthDoorMap = fourthDoor.material.map;
  }
  check('fourth-hides-after-threshold', fourthDoorCloseCount === 1 && fourth.hidden && !fourth.mesh.visible && fourth.doorEntryStart === null, { fourthDoorCloseCount, hidden: fourth.hidden, visible: fourth.mesh.visible, entry: fourth.doorEntryStart });
  const settledFourthDoorMap = fourthDoor.material.map;
  const finalClosedTotal = arrival.update(0.1, 1.6, false, true, 'village');
  check('fourth-door-closes-once', fourthDoor.material.map === settledFourthDoorMap && fourth.hidden && !fourth.mesh.visible, { finalClosedTotal, hidden: fourth.hidden, visible: fourth.mesh.visible });
  check('fourth-no-teleport-or-duplicate', !arrival.getInteriorActors().some((entry) => entry.actor === fourth)
    && Math.hypot(fourth.mesh.position.x - fourth.doorEntryPosition[0], fourth.mesh.position.z - fourth.doorEntryPosition[2]) < 0.000001
    && !arrival.getAttackTargets().some((target) => target.id === 'arrival-villager-3'));
  arrival.reset();
  fourth.mesh.position.set(0, 0.9, 30);
  camera.position.set(0, 1.6, 31.5);
  for (let index = 0; index < 3; index += 1) attack(mission, camera);
  check('fourth-killable', fourth.hp === 0 && fourth.state === 'dead', { hp: fourth.hp, state: fourth.state });

  arrival.reset();
  const actor = arrival.actors[0];
  const entry = arrival.getInteriorActors().find((candidate) => candidate.actor === actor);
  actor.config.delay = 0;
  actor.progress = 0.999;
  arrival.trigger();
  arrival.update(0.1, 1, false, true, 'village');
  arrival.updateInteriors(1.1, false, 0.05, 'village');
  check('late-handoff-single-inside', actor.hidden && !actor.mesh.visible && entry.mesh.visible && entry.presenceState === 'inside', { hidden: actor.hidden, exterior: actor.mesh.visible, interior: entry.mesh.visible, state: entry.presenceState });

  arrival.reset();
  actor.config.delay = 0;
  actor.distance = 10;
  actor.progress = 0.8;
  arrival.trigger();
  arrival.update(0.05, 1, false, false, 'house1');
  check('early-handoff-entering', actor.hidden && !actor.mesh.visible && entry.presenceState === 'entering' && entry.x === -80 && entry.z === 10.5, { state: entry.presenceState, x: entry.x, z: entry.z });
  let previous = { x: entry.x, z: entry.z };
  let maximumStep = 0;
  mission.getState().zone = 'house1';
  camera.position.set(-80, 1.6, 9.5);
  for (let index = 1; index <= 24; index += 1) {
    const time = 1 + index * 0.05;
    arrival.updateInteriors(time, true, 0.05, 'house1');
    maximumStep = Math.max(maximumStep, Math.hypot(entry.x - previous.x, entry.z - previous.z));
    previous = { x: entry.x, z: entry.z };
    assertInteriorContained(entry, mission, `handoff-${index}`);
    check(`handoff-no-duplicate-${index}`, actor.hidden && !actor.mesh.visible);
  }
  check('handoff-no-pop', maximumStep < 0.5, maximumStep);
}

function testAllInteriorFlee() {
  group('fuite-trois-maisons');
  for (const actorIndex of [0, 1, 2]) {
    const { camera, arrival, mission } = createIntegrated();
    const actor = arrival.actors[actorIndex];
    const entry = arrival.getInteriorActors().find((candidate) => candidate.actor === actor);
    const zone = actor.config.interiorZone;
    actor.hidden = true;
    actor.progress = 1;
    actor.mesh.visible = false;
    entry.presenceState = 'inside';
    entry.x = actor.config.interiorPosition[0];
    entry.z = actor.config.interiorPosition[2];
    entry.mesh.visible = true;
    mission.getState().zone = zone;
    const definition = MISSION1_ZONE_DEFINITIONS_FOR_TEST(mission, zone);
    const geometry = mission.getZoneGeometry();
    const cabinet = geometry.obstacles.find((obstacle) => obstacle.kind === 'cabinet');
    const directionX = cabinet.x - entry.x;
    const directionZ = cabinet.z - entry.z;
    const directionLength = Math.hypot(directionX, directionZ);
    camera.position.set(entry.x - directionX / directionLength * 3, 1.6, entry.z - directionZ / directionLength * 3);
    const initialDistance = Math.hypot(entry.x - camera.position.x, entry.z - camera.position.z);
    const containmentFailures = [];
    let maximumStep = 0;
    let minimumCabinetClearance = Infinity;
    let distanceAfterTen = initialDistance;
    let previous = { x: entry.x, z: entry.z };
    for (let index = 1; index <= 80; index += 1) {
      arrival.updateInteriors(1 + index * 0.05, true, 0.05, zone);
      const stepDistance = Math.hypot(entry.x - previous.x, entry.z - previous.z);
      maximumStep = Math.max(maximumStep, stepDistance);
      previous = { x: entry.x, z: entry.z };
      const [cx, cz] = definition.center;
      const radius = 0.24;
      const insideBounds = entry.x >= cx - definition.width / 2 + radius - 0.0001 && entry.x <= cx + definition.width / 2 - radius + 0.0001
        && entry.z >= cz - definition.depth / 2 + radius - 0.0001 && entry.z <= cz + definition.depth / 2 - radius + 0.0001;
      const outsideObstacles = geometry.obstacles.every((obstacle) => Math.hypot(entry.x - obstacle.x, entry.z - obstacle.z) >= obstacle.r + radius - 0.0001);
      const outsideRects = geometry.rects.every((rect) => Math.abs(entry.x - rect.x) >= rect.w / 2 + radius - 0.0001 || Math.abs(entry.z - rect.z) >= rect.d / 2 + radius - 0.0001);
      if (!insideBounds || !outsideObstacles || !outsideRects) containmentFailures.push({ index, x: entry.x, z: entry.z, insideBounds, outsideObstacles, outsideRects });
      minimumCabinetClearance = Math.min(minimumCabinetClearance, Math.hypot(entry.x - cabinet.x, entry.z - cabinet.z) - cabinet.r - radius);
      if (index === 10) distanceAfterTen = Math.hypot(entry.x - camera.position.x, entry.z - camera.position.z);
    }
    check(`${zone}-flees`, distanceAfterTen > initialDistance + 0.5, { initialDistance, distanceAfterTen });
    check(`${zone}-all-steps-contained`, containmentFailures.length === 0, containmentFailures.slice(0, 3));
    check(`${zone}-obstacle-contact`, minimumCabinetClearance <= 0.05 && minimumCabinetClearance >= -0.0001, { minimumCabinetClearance, cabinet });
    check(`${zone}-no-pop`, maximumStep < 0.5, maximumStep);
    check(`${zone}-still-fleeing`, entry.presenceState === 'fleeing', entry.presenceState);
  }
}

function testStaticIntegration() {
  group('integration-statique');
  const menu = fs.readFileSync(path.join(root, 'mission-1-30min/js/menu-prologue-init.js'), 'utf8');
  const mission = fs.readFileSync(path.join(root, 'mission-1-30min/js/mission-1-system.js'), 'utf8');
  check('additional-target-provider', menu.includes('getAdditionalAttackTargets: () => [') && menu.includes('...arrival.getAttackTargets()') && menu.includes('...interactions.getAttackTargets()'));
  check('mission-geometry-for-flee', menu.includes('arrival.attachInteriors(mission.getZoneGroups(), mission)'));
  check('world-step-and-zone-passed', menu.includes('arrival.updateInteriors(worldTime, animationEnabled, worldStep, worldRunning ? mission.getState().zone : null)') && menu.includes('interactions.update(worldTime, animationEnabled, worldStep)'));
  check('pnj-events-separate', mission.includes('emit("pnjHit"') && mission.includes('emit("pnjKill"') && menu.includes('confirmedPnjKills'));
  const respawn = menu.slice(menu.indexOf('function respawnPlayer()'), menu.indexOf('function handleGameEvents'));
  check('respawn-existing-pnj-continuity-preserved', !respawn.includes('arrival.reset()') && !respawn.includes('interactions.reset()'));
}

const tests = [
  testFormulaAndTextures,
  testRodeurRuntime,
  testMael,
  testExteriorPnj,
  testInteriorFleeAndKill,
  testFourthAndHandoff,
  testAllInteriorFlee,
  testStaticIntegration
];

let status = 'PASS_SOFTWARE_ONLY';
let error = null;
try {
  tests.forEach((test) => test());
} catch (caught) {
  status = 'FAIL';
  error = { message: caught.message, stack: caught.stack };
}

const report = {
  status,
  root,
  groups,
  checksPassed: checks.filter((entry) => entry.status === 'PASS').length,
  checksTotal: checks.length,
  error,
  limits: 'Exécution Node avec THREE et canvas factices. Cela ne prouve ni WebGL, ni le rendu GPU, ni les entrées physiques, ni le déploiement Pages.',
  checks
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ status, groups, checksPassed: report.checksPassed, checksTotal: report.checksTotal, error: error && error.message, reportPath }, null, 2));
if (status !== 'PASS_SOFTWARE_ONLY') process.exitCode = 1;
