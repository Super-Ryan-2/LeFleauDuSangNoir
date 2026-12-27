'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createHarness } = require('../r5/runtime-harness.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const reportPath = path.resolve(process.argv[3] || path.join(__dirname, 'reports/dead-rotation-tests.json'));
const checks = [];
const measurements = [];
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

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

try {
  const sourcePath = path.join(root, 'mission-1-30min/js/mission-1-system.js');
  const threePath = path.join(root, 'mission-1-30min/js/three.r128.min.js');
  const source = fs.readFileSync(sourcePath, 'utf8');
  const rotationInstructions = [...source.matchAll(/mereMesh\.rotation\.set\([^;]+;/g)].map((match) => match[0]);
  const deadInstruction = rotationInstructions.find((instruction) => instruction.includes('-Math.PI / 2')) || null;
  check('source-dead-rotation-found', Boolean(deadInstruction), deadInstruction);

  const harness = createHarness(root);
  harness.loadCore();
  const { scene, camera } = harness.createScene();
  Object.assign(harness.sandbox, { testScene: scene, testCamera: camera, testOptions: {} });
  const mission = harness.evaluate('createMission1System(testScene, testCamera, testOptions)');
  const state = mission.getState();
  const mesh = mission.getBossMesh();
  const billboard = mission.getMereBillboard();
  const frames = mission.getMereFrames();
  const THREE = harness.THREE;

  check('palette-100-preserved', harness.evaluate('GENERATED_CHARACTER_PALETTE.length') === 100, harness.evaluate('GENERATED_CHARACTER_PALETTE.length'));
  check('validated-frames-33-preserved', harness.evaluate('DA_MANIFEST.preservedAssets.validatedFrames') === 33, harness.evaluate('DA_MANIFEST.preservedAssets.validatedFrames'));
  check('rodeur-frames-60-preserved', harness.evaluate("Object.keys(GENERATED_CHARACTER_FRAMES).filter((key) => key.startsWith('rodeur-')).length") === 60, harness.evaluate("Object.keys(GENERATED_CHARACTER_FRAMES).filter((key) => key.startsWith('rodeur-')).length"));
  check('black-blood-preserved', harness.evaluate('DA_MANIFEST.preservedAssets.blackBlood') === '#000000' && harness.evaluate('GENERATED_CHARACTER_PALETTE[0]') === '#000000');
  check('boss-450-preserved', state.boss.hp === 450 && state.boss.maxHp === 450, { hp: state.boss.hp, maxHp: state.boss.maxHp });
  const actors = [...mission.getEnemyViews().values()];
  check('five-main-and-two-summons-preserved', actors.filter((actor) => !actor.definition.summoned && actor.maxHp === 45).length === 5 && actors.filter((actor) => actor.definition.summoned && actor.maxHp === 25).length === 2);

  state.zone = 'arena';
  state.boss.state = 'chase';
  camera.position.set(state.boss.x, 1.6, state.boss.z + 6);

  function update(step, time, active = false) {
    mission.update(step, time, {
      active,
      mode: 'playing',
      timerActive: active,
      lanternOn: true,
      animationEnabled: false
    });
    mission.drainEvents();
  }

  function snapshot() {
    scene.updateMatrixWorld(true);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld).toArray();
    const corners = [
      new THREE.Vector3(-0.5, -0.5, 0),
      new THREE.Vector3(-0.5, 0.5, 0),
      new THREE.Vector3(0.5, -0.5, 0),
      new THREE.Vector3(0.5, 0.5, 0)
    ].map((corner) => mesh.localToWorld(corner).toArray());
    const bounds = billboard.deadOpaqueBounds;
    const centerX = (bounds[0] + bounds[2] + 1) / 2;
    const centerY = (bounds[1] + bounds[3] + 1) / 2;
    // PlaneGeometry(1, 1) est mise à l’échelle par mesh.scale. Le centre
    // reste donc en coordonnées locales normalisées avant localToWorld.
    const opaqueCenter = mesh.localToWorld(new THREE.Vector3(
      (centerX - 32) / 64,
      (40 - centerY) / 80,
      0
    )).toArray();
    return {
      order: mesh.rotation.order,
      rotation: [mesh.rotation.x, mesh.rotation.y, mesh.rotation.z],
      quaternion: mesh.quaternion.toArray(),
      position: mesh.position.toArray(),
      normal,
      corners,
      opaqueCenter,
      visible: mesh.visible,
      deadFrame: mesh.material.map === frames.dead,
      idleFrame: mesh.material.map === frames.idle,
      heartVisible: mission.getBossHeart().visible,
      handsVisible: mission.getBossHands().filter((hand) => hand.visible).length
    };
  }

  update(0, 0);
  const initialLiving = snapshot();
  check('living-initial-idle-frame', initialLiving.idleFrame && initialLiving.visible, initialLiving);
  check('living-initial-height-preserved', near(initialLiving.position[1], billboard.height / 2), initialLiving.position);
  check('living-initial-normal-horizontal', near(initialLiving.normal[1], 0), initialLiving.normal);

  const yaws = [0, Math.PI / 7, Math.PI / 2, Math.PI, -Math.PI / 3, 4.2, -1.3, Math.PI * 1.75];
  yaws.forEach((yaw, index) => {
    state.boss.hp = 0;
    state.boss.state = 'dead';
    state.boss.deathYaw = yaw;
    state.boss.deathTimer = 0;
    update(0, 1 + index * 0.1);
    const current = snapshot();
    const prefix = `yaw-${index}`;
    const cornersAtGround = current.corners.every((corner) => near(corner[1], 0.08));
    const finite = [...current.position, ...current.normal, ...current.corners.flat(), ...current.opaqueCenter].every(Number.isFinite);
    const centerOk = near(current.opaqueCenter[0], state.boss.x) && near(current.opaqueCenter[1], 0.08) && near(current.opaqueCenter[2], state.boss.z);
    const normalOk = near(current.normal[0], 0) && near(Math.abs(current.normal[1]), 1) && near(current.normal[2], 0);

    check(`${prefix}-order-yxz`, current.order === 'YXZ', current.order);
    check(`${prefix}-normal-vertical`, normalOk, current.normal);
    check(`${prefix}-corners-at-ground`, cornersAtGround, current.corners);
    check(`${prefix}-opaque-center`, centerOk, { center: current.opaqueCenter, boss: [state.boss.x, 0.08, state.boss.z] });
    check(`${prefix}-finite`, finite, current.position);
    check(`${prefix}-dead-frame-visible`, current.deadFrame && current.visible && !current.heartVisible && current.handsVisible === 0, current);
    measurements.push({ yaw, ...current, cornersAtGround, centerOk, normalOk, finite });
  });

  const beforePersistence = snapshot();
  update(3, 20, true);
  const afterPersistence = snapshot();
  check('death-timer-advances', state.boss.deathTimer >= 3, state.boss.deathTimer);
  check('dead-persistent-frame-visible', afterPersistence.deadFrame && afterPersistence.visible && !afterPersistence.heartVisible && afterPersistence.handsVisible === 0, afterPersistence);
  check('dead-persistent-transform', vectorNear(afterPersistence.position, beforePersistence.position) && vectorNear(afterPersistence.quaternion, beforePersistence.quaternion), { before: beforePersistence.position, after: afterPersistence.position });

  state.boss.hp = 450;
  state.boss.state = 'chase';
  state.boss.attack = null;
  state.boss.groundSlamPose = 0;
  update(0, 21);
  const restoredLiving = snapshot();
  check('living-restored-idle-frame', restoredLiving.idleFrame && restoredLiving.visible, restoredLiving);
  check('living-restored-height', near(restoredLiving.position[1], billboard.height / 2) && near(restoredLiving.rotation[0], 0), restoredLiving);
  check('living-restored-normal-horizontal', near(restoredLiving.normal[1], 0), restoredLiving.normal);
  check('living-restored-450', state.boss.hp === 450 && state.boss.maxHp === 450, { hp: state.boss.hp, maxHp: state.boss.maxHp });
} catch (caught) {
  executionError = { message: caught.message, stack: caught.stack };
  check('test-execution', false, executionError);
}

const checksPassed = checks.filter((entry) => entry.status === 'PASS').length;
const status = !executionError && checksPassed === checks.length ? 'PASS_SOFTWARE_ONLY' : 'FAIL';
const report = {
  status,
  root,
  sourceSha256: sha256(path.join(root, 'mission-1-30min/js/mission-1-system.js')),
  threeSha256: sha256(path.join(root, 'mission-1-30min/js/three.r128.min.js')),
  deadInstruction: (() => {
    const source = fs.readFileSync(path.join(root, 'mission-1-30min/js/mission-1-system.js'), 'utf8');
    const instructions = [...source.matchAll(/mereMesh\.rotation\.set\([^;]+;/g)].map((match) => match[0]);
    return instructions.find((instruction) => instruction.includes('-Math.PI / 2')) || null;
  })(),
  execution: 'Instruction extraite pour traçabilité, puis comportement réel exécuté via createMission1System et updateVisuals avec le THREE.js local.',
  checksPassed,
  checksTotal: checks.length,
  executionError,
  limits: 'Node avec le vrai THREE.js r128 et des canvas factices. Cela ne prouve ni le rendu WebGL, ni la caméra réelle, ni le déploiement Pages, ni la validation artistique.',
  checks,
  measurements
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ status, checksPassed, checksTotal: checks.length, executionError, reportPath }, null, 2));
if (status !== 'PASS_SOFTWARE_ONLY') process.exitCode = 1;
