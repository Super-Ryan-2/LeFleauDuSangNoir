'use strict';

const fs = require('fs');
const path = require('path');
const { createHarness } = require('../r5/runtime-harness.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const reportPath = path.resolve(process.argv[3] || path.join(__dirname, 'reports/animation-tests.json'));
const baseline = process.argv[4] ? path.resolve(process.argv[4]) : null;
const checks = [];
let executionError = null;

function check(name, condition, detail = null) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', detail });
}

function near(actual, expected, tolerance = 1e-6) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}

function vectorNear(actual, expected, tolerance = 1e-6) {
  return actual.length === expected.length && actual.every((value, index) => near(value, expected[index], tolerance));
}

function assignedFrom(rootPath, relative, name) {
  const text = fs.readFileSync(path.join(rootPath, relative), 'utf8');
  const prefix = `const ${name} = `;
  const line = text.split('\n').find((candidate) => candidate.startsWith(prefix));
  if (!line) throw new Error(`Constante absente: ${name}`);
  return JSON.parse(line.slice(prefix.length).trim().replace(/;$/, ''));
}

function functionSection(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`Section absente: ${startMarker}`);
  return text.slice(start, end);
}

function createMission() {
  const harness = createHarness(root);
  harness.loadCore();
  const { scene, camera } = harness.createScene();
  Object.assign(harness.sandbox, { testScene: scene, testCamera: camera, testOptions: {} });
  const mission = harness.evaluate('createMission1System(testScene, testCamera, testOptions)');
  const state = mission.getState();
  state.zone = 'arena';
  state.flags.puzzleSolved = true;
  state.boss.x = 160;
  state.boss.z = 0;
  state.boss.state = 'chase';
  state.boss.cooldown = 99;
  camera.position.set(160, 1.6, 6);
  return { harness, mission, state, camera, scene };
}

function updateVisuals(mission, time = 0) {
  mission.update(0, time, {
    active: false,
    mode: 'playing',
    timerActive: false,
    lanternOn: true,
    animationEnabled: false
  });
  mission.drainEvents();
}

function updateActive(mission, step, time) {
  const events = mission.update(step, time, {
    active: true,
    mode: 'playing',
    timerActive: true,
    lanternOn: true,
    animationEnabled: false
  });
  return events;
}

function variant(mission) {
  const frames = mission.getMereFrames();
  const map = mission.getBossMesh().material.map;
  return Object.keys(frames).find((key) => frames[key] === map) || 'UNKNOWN';
}

function handsHidden(mission) {
  return mission.getBossHands().every((hand) => !hand.visible);
}

function telegraphsHidden(mission) {
  const telegraphs = mission.getTelegraphs();
  return !telegraphs.sweep.visible && !telegraphs.fireline.visible &&
    telegraphs.groundSlam.every((mesh) => !mesh.visible) && telegraphs.rain.every((mesh) => !mesh.visible);
}

function expectedHeartPosition(harness, mission, camera, variantName) {
  const state = mission.getState();
  const billboard = mission.getMereBillboard();
  const anchors = harness.evaluate('MISSION1_MERE_HEART_PIXELS');
  const pixel = anchors[variantName];
  const yaw = Math.atan2(camera.position.x - state.boss.x, camera.position.z - state.boss.z);
  const localX = (pixel[0] + 0.5 - 32) / 64 * billboard.width;
  const localY = (0.5 - (pixel[1] + 0.5) / 80) * billboard.height;
  return [
    state.boss.x + Math.cos(yaw) * localX + Math.sin(yaw) * 0.08,
    billboard.height / 2 + localY,
    state.boss.z - Math.sin(yaw) * localX + Math.cos(yaw) * 0.08
  ];
}

function testDecoderAndPreservation() {
  const helperRelative = 'mission-1-30min/js/standalone-helpers.js';
  const harness = createHarness(root);
  harness.load(helperRelative);
  harness.evaluate(`globalThis.__merePxCalls = 0;
    globalThis.__mereRawCalls = 0;
    globalThis.__mereOriginalPx = px;
    globalThis.__mereOriginalRaw = daRawFill;
    px = function (...args) { globalThis.__merePxCalls += 1; return globalThis.__mereOriginalPx(...args); };
    daRawFill = function (...args) { globalThis.__mereRawCalls += 1; return globalThis.__mereOriginalRaw(...args); };`);
  const textures = harness.evaluate(`['idle', 'walk', 'ashRain', 'groundSlam', 'dead'].map((name) => {
    const texture = mission1MerePixelTexture(name);
    return {
      name,
      mag: texture.magFilter,
      min: texture.minFilter,
      nearest: THREE.NearestFilter,
      mipmaps: texture.generateMipmaps,
      smoothing: texture.image.getContext('2d').imageSmoothingEnabled
    };
  })`);
  check('mere-five-textures-decoded', textures.length === 5, textures.map((texture) => texture.name));
  textures.forEach((texture) => {
    check(`mere-nearest-${texture.name}`, texture.mag === texture.nearest && texture.min === texture.nearest && texture.mipmaps === false && texture.smoothing === false, texture);
  });
  check('mere-decoder-daRawFill', harness.evaluate('globalThis.__mereRawCalls') > 0, harness.evaluate('globalThis.__mereRawCalls'));
  check('mere-decoder-never-px', harness.evaluate('globalThis.__merePxCalls') === 0, harness.evaluate('globalThis.__merePxCalls'));
  check('mere-palette-43', harness.evaluate('MISSION1_MERE_PALETTE.length') === 43, harness.evaluate('MISSION1_MERE_PALETTE.length'));
  check('mere-frame-keys', JSON.stringify(harness.evaluate('Object.keys(MISSION1_MERE_FRAMES)')) === JSON.stringify(['idle', 'walk', 'ashRain', 'groundSlam', 'dead']), harness.evaluate('Object.keys(MISSION1_MERE_FRAMES)'));
  check('mere-heart-anchors', JSON.stringify(harness.evaluate('MISSION1_MERE_HEART_PIXELS')) === JSON.stringify({ idle: [31, 23], walk: [33, 24], ashRain: [31, 35], groundSlam: [31, 47] }), harness.evaluate('MISSION1_MERE_HEART_PIXELS'));

  if (baseline) {
    for (const name of ['GENERATED_CHARACTER_PALETTE', 'GENERATED_CHARACTER_FRAMES', 'GENERATED_CHARACTER_META', 'MISSION1_HEART_RELIC_FRAME', 'MISSION1_MERE_PALETTE']) {
      const before = assignedFrom(baseline, helperRelative, name);
      const after = assignedFrom(root, helperRelative, name);
      check(`preserved-${name}`, JSON.stringify(before) === JSON.stringify(after));
    }
    const beforeFrames = assignedFrom(baseline, helperRelative, 'MISSION1_MERE_FRAMES');
    const afterFrames = assignedFrom(root, helperRelative, 'MISSION1_MERE_FRAMES');
    check('preserved-dead-rle-exact', JSON.stringify(beforeFrames.dead) === JSON.stringify(afterFrames.dead));
    const beforeSystem = fs.readFileSync(path.join(baseline, 'mission-1-30min/js/mission-1-system.js'), 'utf8');
    const afterSystem = fs.readFileSync(path.join(root, 'mission-1-30min/js/mission-1-system.js'), 'utf8');
    for (const [name, start, end] of [
      ['groundSlamHandTargets', '  function groundSlamHandTargets() {', '  function chooseBossAttack() {'],
      ['chooseBossAttack', '  function chooseBossAttack() {', '  function executeBossAttack() {'],
      ['executeBossAttack', '  function executeBossAttack() {', '  function updateBoss(step) {']
    ]) {
      check(`mechanics-source-preserved-${name}`, functionSection(beforeSystem, start, end) === functionSection(afterSystem, start, end));
    }
    check('html-twelve-scripts-preserved', fs.readFileSync(path.join(baseline, 'LeFleauDuSangNoir-Mission1-30min.html'), 'utf8') === fs.readFileSync(path.join(root, 'LeFleauDuSangNoir-Mission1-30min.html'), 'utf8'));
  }
}

function testMappingAndHeartAnchors() {
  const { harness, mission, state, camera } = createMission();
  const frames = mission.getMereFrames();
  const billboard = mission.getMereBillboard();
  check('boss-450-preserved', state.boss.hp === 450 && state.boss.maxHp === 450, { hp: state.boss.hp, maxHp: state.boss.maxHp });
  check('billboard-4x5-preserved', billboard.width === 4 && billboard.height === 5 && JSON.stringify(billboard.deadOpaqueBounds) === JSON.stringify([2, 38, 61, 77]), billboard);
  check('billboard-no-fixed-heart', billboard.heartPixelX === undefined && billboard.heartPixelY === undefined, billboard);
  check('fresh-boss-not-moving', state.boss.moving === false, state.boss.moving);
  check('logical-hands-preserved', mission.getBossHands().length === 2 && handsHidden(mission), mission.getBossHands().map((hand) => hand.visible));

  updateVisuals(mission, 0);
  check('mapping-idle', variant(mission) === 'idle', variant(mission));
  check('heart-anchor-idle', vectorNear(mission.getBossHeart().position.toArray(), expectedHeartPosition(harness, mission, camera, 'idle')), { actual: mission.getBossHeart().position.toArray(), expected: expectedHeartPosition(harness, mission, camera, 'idle') });

  state.boss.moving = true;
  updateVisuals(mission, 0.1);
  check('mapping-walk', variant(mission) === 'walk', variant(mission));
  check('heart-anchor-walk', vectorNear(mission.getBossHeart().position.toArray(), expectedHeartPosition(harness, mission, camera, 'walk')), { actual: mission.getBossHeart().position.toArray(), expected: expectedHeartPosition(harness, mission, camera, 'walk') });

  const cases = [
    {
      name: 'rain', expected: 'ashRain',
      attack: { type: 'rain', circles: [{ x: 160, z: 6, r: 1.5 }, { x: 163, z: 6, r: 1.5 }, { x: 157, z: 6, r: 1.5 }] },
      telegraph: () => mission.getTelegraphs().rain.every((mesh) => mesh.visible)
    },
    {
      name: 'sweep', expected: 'ashRain',
      attack: { type: 'sweep', angle: 0, nx: 0, nz: 1, range: 3 },
      telegraph: () => mission.getTelegraphs().sweep.visible
    },
    {
      name: 'fireline', expected: 'ashRain',
      attack: { type: 'fireline', x1: 160, z1: 0, x2: 160, z2: 8 },
      telegraph: () => mission.getTelegraphs().fireline.visible
    },
    {
      name: 'groundSlam', expected: 'groundSlam',
      attack: { type: 'groundSlam', range: 0.88, duration: 1.1, hands: [{ x: 159.3, z: 6, r: 0.88 }, { x: 160.7, z: 6, r: 0.88 }] },
      telegraph: () => mission.getTelegraphs().groundSlam.every((mesh) => mesh.visible)
    }
  ];

  cases.forEach((entry, index) => {
    state.boss.moving = false;
    state.boss.state = 'windup';
    state.boss.timer = 1;
    state.boss.groundSlamPose = 0;
    state.boss.attack = entry.attack;
    const logicalBefore = JSON.stringify(state.boss.attack);
    updateVisuals(mission, 1 + index * 0.1);
    check(`mapping-${entry.name}`, variant(mission) === entry.expected, variant(mission));
    check(`telegraph-${entry.name}-preserved`, entry.telegraph(), {
      sweep: mission.getTelegraphs().sweep.visible,
      fireline: mission.getTelegraphs().fireline.visible,
      groundSlam: mission.getTelegraphs().groundSlam.map((mesh) => mesh.visible),
      rain: mission.getTelegraphs().rain.map((mesh) => mesh.visible)
    });
    check(`hands-hidden-${entry.name}`, handsHidden(mission), mission.getBossHands().map((hand) => hand.visible));
    check(`logical-attack-preserved-${entry.name}`, JSON.stringify(state.boss.attack) === logicalBefore, state.boss.attack);
    check(`heart-anchor-${entry.expected}-${entry.name}`, vectorNear(mission.getBossHeart().position.toArray(), expectedHeartPosition(harness, mission, camera, entry.expected)), { actual: mission.getBossHeart().position.toArray(), expected: expectedHeartPosition(harness, mission, camera, entry.expected) });
  });

  state.boss.state = 'recovery';
  state.boss.timer = 10;
  state.boss.groundSlamPose = 0.22;
  updateVisuals(mission, 2);
  check('mapping-groundSlam-impact', variant(mission) === 'groundSlam', variant(mission));
  check('hands-hidden-groundSlam-impact', handsHidden(mission));
  check('telegraphs-hidden-impact', telegraphsHidden(mission));
  check('heart-anchor-groundSlam-impact', vectorNear(mission.getBossHeart().position.toArray(), expectedHeartPosition(harness, mission, camera, 'groundSlam')), mission.getBossHeart().position.toArray());

  state.boss.groundSlamPose = 0;
  state.boss.attack = { type: 'rain', circles: [] };
  updateVisuals(mission, 2.1);
  check('mapping-generic-recovery-idle', variant(mission) === 'idle', variant(mission));
  check('telegraphs-hidden-recovery', telegraphsHidden(mission));

  state.boss.state = 'dead';
  state.boss.hp = 0;
  state.boss.deathYaw = 0;
  state.boss.attack = null;
  updateVisuals(mission, 2.2);
  check('mapping-dead-preserved', variant(mission) === 'dead' && mission.getBossMesh().material.map === frames.dead, variant(mission));
  check('dead-heart-and-hands-hidden', !mission.getBossHeart().visible && handsHidden(mission));
}

function testMeasuredMovement() {
  const { mission, state, camera } = createMission();
  updateActive(mission, 0.1, 0.1);
  const moved = Math.hypot(state.boss.x - 160, state.boss.z - 0);
  check('walk-after-real-displacement', moved > 0.001 && state.boss.moving === true && variant(mission) === 'walk', { moved, moving: state.boss.moving, variant: variant(mission), x: state.boss.x, z: state.boss.z });

  const beforeIdle = { x: state.boss.x, z: state.boss.z };
  camera.position.set(state.boss.x, 1.6, state.boss.z + 1.5);
  updateActive(mission, 0.1, 0.2);
  const idleDisplacement = Math.hypot(state.boss.x - beforeIdle.x, state.boss.z - beforeIdle.z);
  check('idle-without-displacement', idleDisplacement === 0 && state.boss.moving === false && variant(mission) === 'idle', { idleDisplacement, moving: state.boss.moving, variant: variant(mission) });

  state.boss.x = 160;
  state.boss.z = 10.78;
  state.boss.state = 'chase';
  state.boss.cooldown = 99;
  state.boss.attack = null;
  camera.position.set(160, 1.6, 16);
  updateActive(mission, 0.1, 0.3);
  const blockedDisplacement = Math.hypot(state.boss.x - 160, state.boss.z - 10.78);
  check('idle-when-collision-blocks-movement', blockedDisplacement <= 0.000001 && state.boss.moving === false && variant(mission) === 'idle', { blockedDisplacement, moving: state.boss.moving, variant: variant(mission), x: state.boss.x, z: state.boss.z });
}

function testGroundSlamMechanics() {
  const { mission, state, camera } = createMission();
  const hands = [{ x: 160, z: 6, r: 0.88 }, { x: 161, z: 6, r: 0.88 }];
  state.boss.x = 160;
  state.boss.z = 0;
  state.boss.state = 'windup';
  state.boss.timer = 0.01;
  state.boss.groundSlamPose = 0;
  state.boss.attack = { type: 'groundSlam', range: 0.88, duration: 1.1, hands };
  camera.position.set(160, 1.6, 6);
  state.player.jumpHeight = 1;
  const logicalBefore = JSON.stringify(state.boss.attack);
  const events = updateActive(mission, 0.02, 0.02);
  const hit = events.find((event) => event.type === 'playerHit');
  check('groundSlam-25-damage-during-jump', hit && hit.damage === 25 && hit.attack === 'groundSlam', events);
  check('groundSlam-recovery-preserved', state.boss.state === 'recovery' && near(state.boss.timer, 1.4) && near(state.boss.cooldown, 0.45), { state: state.boss.state, timer: state.boss.timer, cooldown: state.boss.cooldown });
  check('groundSlam-pose-022', near(state.boss.groundSlamPose, 0.22) && variant(mission) === 'groundSlam', { pose: state.boss.groundSlamPose, variant: variant(mission) });
  check('groundSlam-logical-targets-preserved', JSON.stringify(state.boss.attack) === logicalBefore, state.boss.attack);
  check('groundSlam-hands-hidden-at-impact', handsHidden(mission) && telegraphsHidden(mission));

  updateActive(mission, 0.1, 0.12);
  check('groundSlam-pose-remaining-012', near(state.boss.groundSlamPose, 0.12) && variant(mission) === 'groundSlam', { pose: state.boss.groundSlamPose, variant: variant(mission) });
  updateActive(mission, 0.12, 0.24);
  check('groundSlam-pose-expires', state.boss.groundSlamPose === 0 && variant(mission) === 'idle' && handsHidden(mission), { pose: state.boss.groundSlamPose, variant: variant(mission) });
  check('boss-hp-unchanged-by-own-attack', state.boss.hp === 450 && state.boss.maxHp === 450, { hp: state.boss.hp, maxHp: state.boss.maxHp });
}

try {
  testDecoderAndPreservation();
  testMappingAndHeartAnchors();
  testMeasuredMovement();
  testGroundSlamMechanics();
} catch (caught) {
  executionError = { message: caught.message, stack: caught.stack };
  check('test-execution', false, executionError);
}

const checksPassed = checks.filter((entry) => entry.status === 'PASS').length;
const failed = checks.filter((entry) => entry.status === 'FAIL');
const status = !executionError && failed.length === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL';
const report = {
  status,
  root,
  baseline,
  checksPassed,
  checksTotal: checks.length,
  failed,
  executionError,
  limits: 'Node avec le vrai THREE.js r128 et des canvas factices. Aucun vrai navigateur, WebGL, GPU, appareil physique, déploiement Pages ou playtest humain.',
  checks
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ status, checksPassed, checksTotal: checks.length, failed: failed.map((entry) => entry.name), executionError, reportPath }, null, 2));
if (status !== 'PASS_SOFTWARE_ONLY') process.exitCode = 1;
