const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createHarness } = require('./runtime-harness.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const reportPath = path.resolve(process.argv[3] || path.join(__dirname, 'reports/feedback-tests.json'));
const baseline = process.argv[4] ? path.resolve(process.argv[4]) : null;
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

function near(actual, expected, epsilon = 0.000001) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon;
}

function newHarness() {
  const harness = createHarness(root);
  harness.loadCore();
  return harness;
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

function updateMission(mission, step, time, active = false) {
  const events = mission.update(step, time, {
    active,
    mode: 'playing',
    timerActive: active,
    lanternOn: true,
    animationEnabled: false
  });
  return events;
}

function particles(mission) {
  return mission.getHitParticles().filter((particle) => particle.life > 0);
}

function particleColor(particle) {
  return particle.mesh.material.color.getHexString();
}

function allParticlesHidden(mission) {
  return mission.getHitParticles().every((particle) => particle.life === 0 && !particle.mesh.visible);
}

function placeRodeur(mission, camera) {
  const actor = mission.getEnemyViews().get('rodeur-street');
  actor.state = 'recover';
  actor.stateTime = 0;
  actor.cooldown = 99;
  actor.mesh.position.set(0, 0.9, 30);
  camera.position.set(0, 1.6, 31.5);
  return actor;
}

function testRodeurHitAndPool() {
  group('feedback-rodeur');
  const { mission, camera } = createIntegrated();
  const actor = placeRodeur(mission, camera);
  check('pool-size-40', mission.getHitParticles().length === 40, mission.getHitParticles().length);
  check('pool-initially-hidden', allParticlesHidden(mission));

  camera.position.z = 33;
  const miss = attack(mission, camera);
  check('miss-no-hit', !miss.result.hit && actor.hp === 45, { result: miss.result, hp: actor.hp });
  check('miss-no-particles', particles(mission).length === 0, particles(mission).length);
  check('miss-no-hit-event', !miss.events.some((event) => event.type === 'hit'), miss.events);

  camera.position.z = 31.5;
  const logicalBefore = { x: actor.mesh.position.x, z: actor.mesh.position.z };
  const hit = attack(mission, camera);
  const spawned = particles(mission);
  check('rodeur-hit-confirmed', hit.result.hit && actor.hp === 25, { result: hit.result, hp: actor.hp });
  check('rodeur-five-particles', spawned.length === 5, spawned.length);
  check('rodeur-black-particles', spawned.every((particle) => particleColor(particle) === '000000'), spawned.map(particleColor));
  check('rodeur-particle-lifetimes', JSON.stringify(spawned.map((particle) => particle.maxLife)) === JSON.stringify([0.16, 0.19, 0.22, 0.16, 0.19]), spawned.map((particle) => particle.maxLife));
  check('rodeur-hit-flash-recoil', near(actor.flash, 0.16) && near(actor.recoil, 0.16), { flash: actor.flash, recoil: actor.recoil });
  check('rodeur-logical-position-on-hit', actor.mesh.position.x === logicalBefore.x && actor.mesh.position.z === logicalBefore.z, { before: logicalBefore, after: actor.mesh.position.toArray() });
  const firstParticlePosition = spawned[0].mesh.position.clone();
  updateMission(mission, 0.05, 0.05, true);
  check('rodeur-visual-flash', actor.mesh.material.color.getHexString() === 'd2d0d0', actor.mesh.material.color.getHexString());
  check('rodeur-visual-recoil', near(actor.mesh.rotation.x, -0.11), actor.mesh.rotation.x);
  check('rodeur-logical-position-after-update', actor.mesh.position.x === logicalBefore.x && actor.mesh.position.z === logicalBefore.z, { before: logicalBefore, after: actor.mesh.position.toArray() });
  check('rodeur-particles-move', spawned[0].mesh.position.distanceTo(firstParticlePosition) > 0.001, { before: firstParticlePosition.toArray(), after: spawned[0].mesh.position.toArray() });
  updateMission(mission, 0.20, 0.25, true);
  check('rodeur-feedback-expires', particles(mission).length === 0 && actor.flash === 0 && actor.recoil === 0 && near(actor.mesh.rotation.x, 0), { active: particles(mission).length, flash: actor.flash, recoil: actor.recoil, tilt: actor.mesh.rotation.x });
  check('rodeur-base-color-restored', actor.mesh.material.color.getHexString() === 'afafb5', actor.mesh.material.color.getHexString());

  for (let index = 0; index < 9; index += 1) {
    const spawnedOk = mission.spawnHitFeedback({ x: index, y: 1, z: 30, zone: 'village', directionX: 0, directionZ: 1 });
    check(`pool-spawn-${index}`, spawnedOk === true, spawnedOk);
  }
  check('pool-recycles-at-40', mission.getHitParticles().length === 40 && particles(mission).length === 40, { size: mission.getHitParticles().length, active: particles(mission).length });
  check('pool-oldest-slots-reused', mission.getHitParticles().slice(0, 5).every((particle) => Math.abs(particle.x - 7) <= 0.051) && mission.getHitParticles().slice(5, 10).every((particle) => Math.abs(particle.x - 8) <= 0.051), mission.getHitParticles().slice(0, 10).map((particle) => particle.x));
  const beforeInvalid = particles(mission).length;
  check('invalid-spawn-rejected', mission.spawnHitFeedback({ x: NaN, y: 1, z: 30 }) === false && particles(mission).length === beforeInvalid, beforeInvalid);
  check('invalid-color-rejected', mission.spawnHitFeedback({ x: 0, y: 1, z: 30, color: '#ff0000' }) === false && particles(mission).length === beforeInvalid, beforeInvalid);
  mission.reset();
  check('purge-reset', allParticlesHidden(mission), mission.getHitParticles().map((particle) => ({ life: particle.life, visible: particle.mesh.visible })));
}

function testMixedParticleColors() {
  group('feedback-couleurs');
  const { mission } = createIntegrated();
  mission.spawnHitFeedback({ x: 0, y: 1, z: 30, zone: 'village' });
  const black = particles(mission);
  mission.spawnHitFeedback({ x: 0, y: 1, z: 30, zone: 'village', color: '#d2d0d0' });
  check('mixed-particle-colors-preserved', black.every((particle) => particleColor(particle) === '000000') && particles(mission).slice(-5).every((particle) => particleColor(particle) === 'd2d0d0'), particles(mission).map(particleColor));
  const realThree = require(path.join(root, 'mission-1-30min/js/three.r128.min.js'));
  const serializedColor = JSON.stringify({ color: new realThree.Color('#d2d0d0').getHexString() });
  check('three-r128-color-serialization', realThree.REVISION === '128' && serializedColor === '{"color":"d2d0d0"}', serializedColor);
}

function testRodeurKillingHit() {
  group('feedback-mort-rodeur');
  const { mission, camera } = createIntegrated();
  const actor = placeRodeur(mission, camera);
  const logicalBefore = { x: actor.mesh.position.x, z: actor.mesh.position.z };
  for (let index = 0; index < 3; index += 1) attack(mission, camera);
  check('rodeur-killing-hit-particles', actor.state === 'dead' && actor.hp === 0 && particles(mission).length === 15, { state: actor.state, hp: actor.hp, active: particles(mission).length });
  updateMission(mission, 0.05, 0.05, true);
  check('rodeur-death-keeps-corpse-rotation', near(actor.mesh.rotation.x, 0) && Math.abs(actor.mesh.rotation.z) > 0.01, { x: actor.mesh.rotation.x, z: actor.mesh.rotation.z });
  check('rodeur-death-flash-visible', actor.mesh.material.color.getHexString() === 'd2d0d0', actor.mesh.material.color.getHexString());
  check('rodeur-death-logical-position', actor.mesh.position.x === logicalBefore.x && actor.mesh.position.z === logicalBefore.z, { before: logicalBefore, after: actor.mesh.position.toArray() });
  updateMission(mission, 0.20, 0.25, true);
  check('rodeur-dead-flash-recovers', actor.flash === 0 && actor.mesh.material.color.getHexString() === 'afafb5', { flash: actor.flash, color: actor.mesh.material.color.getHexString() });
  const activeBeforeDeadMiss = particles(mission).length;
  const deadMiss = attack(mission, camera);
  check('dead-target-no-new-feedback', !deadMiss.result.hit && particles(mission).length === activeBeforeDeadMiss && mission.getState().stats.enemyKills === 1, { result: deadMiss.result, active: particles(mission).length, stats: mission.getState().stats });
}

function testPurgeRespawnAndTransition() {
  group('feedback-purge');
  const { mission, camera } = createIntegrated();
  let actor = placeRodeur(mission, camera);
  attack(mission, camera);
  check('purge-respawn-precondition', particles(mission).length === 5 && actor.flash > 0, { active: particles(mission).length, flash: actor.flash });
  mission.respawn();
  check('purge-respawn', allParticlesHidden(mission) && actor.flash === 0 && actor.recoil === 0, { hidden: allParticlesHidden(mission), flash: actor.flash, recoil: actor.recoil });

  actor = placeRodeur(mission, camera);
  attack(mission, camera);
  check('purge-transition-precondition', particles(mission).length === 5, particles(mission).length);
  const transitioned = mission.interact({ x: -3, z: 3.8 }, null, 'house1-door');
  check('purge-transition', transitioned && mission.getState().zone === 'house1' && allParticlesHidden(mission) && actor.flash === 0 && actor.recoil === 0, { transitioned, zone: mission.getState().zone, hidden: allParticlesHidden(mission), flash: actor.flash, recoil: actor.recoil });
}

function testExteriorPnjAndMael() {
  group('feedback-pnj-exterieur');
  const exterior = createIntegrated();
  const actor = exterior.arrival.actors[0];
  actor.mesh.position.set(0, 0.9, 30);
  exterior.camera.position.set(0, 1.6, 31.5);
  exterior.arrival.update(0, 0, false, true, 'village');
  const logicalBefore = { x: actor.mesh.position.x, z: actor.mesh.position.z };
  const hit = attack(exterior.mission, exterior.camera);
  check('exterior-pnj-hit', hit.result.hit && actor.hp === 25 && particles(exterior.mission).length === 5, { result: hit.result, hp: actor.hp, active: particles(exterior.mission).length });
  check('exterior-pnj-particle-zone', particles(exterior.mission).every((particle) => particle.zone === 'village' && particle.mesh.visible), particles(exterior.mission).map((particle) => ({ zone: particle.zone, visible: particle.mesh.visible })));
  check('exterior-pnj-neutral-particles', particles(exterior.mission).every((particle) => particleColor(particle) === 'd2d0d0'), particles(exterior.mission).map(particleColor));
  check('exterior-pnj-hit-state', near(actor.flash, 0.16) && near(actor.recoil, 0.16), { flash: actor.flash, recoil: actor.recoil });
  exterior.arrival.update(0, 0, false, true, 'village');
  check('exterior-pnj-visual-recoil', near(actor.mesh.rotation.x, -0.14), actor.mesh.rotation.x);
  check('exterior-pnj-logical-position', actor.mesh.position.x === logicalBefore.x && actor.mesh.position.z === logicalBefore.z, { before: logicalBefore, after: actor.mesh.position.toArray() });
  exterior.arrival.update(0.05, 0.05, false, true, 'village');
  updateMission(exterior.mission, 0.05, 0.05, false);
  check('exterior-pnj-recoil-decays', near(actor.recoil, 0.11) && near(actor.mesh.rotation.x, -0.09625), { recoil: actor.recoil, tilt: actor.mesh.rotation.x });
  for (let index = 0; index < 3; index += 1) exterior.arrival.update(0.05, 0.10 + index * 0.05, false, true, 'village');
  check('exterior-pnj-recoil-ends', actor.recoil === 0 && near(actor.mesh.rotation.x, 0), { recoil: actor.recoil, tilt: actor.mesh.rotation.x });

  group('feedback-mael');
  const maelTest = createIntegrated();
  const maelPosition = maelTest.harness.evaluate('MAEL_POSITION');
  maelTest.camera.position.set(maelPosition[0], 1.6, maelPosition[2] + 1.5);
  maelTest.interactions.update(0, false, 0);
  const maelLogicalBefore = { x: maelTest.interactions.mael.mesh.position.x, z: maelTest.interactions.mael.mesh.position.z };
  const maelHit = attack(maelTest.mission, maelTest.camera);
  check('mael-hit-feedback', maelHit.result.hit && maelTest.interactions.mael.hp === 25 && particles(maelTest.mission).length === 5, { result: maelHit.result, hp: maelTest.interactions.mael.hp, active: particles(maelTest.mission).length });
  check('mael-neutral-particles', particles(maelTest.mission).every((particle) => particleColor(particle) === 'd2d0d0'), particles(maelTest.mission).map(particleColor));
  check('mael-hit-state', near(maelTest.interactions.mael.flash, 0.16) && near(maelTest.interactions.mael.recoil, 0.16), { flash: maelTest.interactions.mael.flash, recoil: maelTest.interactions.mael.recoil });
  maelTest.interactions.update(0, false, 0);
  check('mael-visual-recoil', near(maelTest.interactions.mael.mesh.rotation.x, -0.14), maelTest.interactions.mael.mesh.rotation.x);
  check('mael-logical-position', maelTest.interactions.mael.mesh.position.x === maelLogicalBefore.x && maelTest.interactions.mael.mesh.position.z === maelLogicalBefore.z, { before: maelLogicalBefore, after: maelTest.interactions.mael.mesh.position.toArray() });
  maelTest.interactions.update(0.05, false, 0.05);
  check('mael-recoil-decays', near(maelTest.interactions.mael.recoil, 0.11) && near(maelTest.interactions.mael.mesh.rotation.x, -0.09625), { recoil: maelTest.interactions.mael.recoil, tilt: maelTest.interactions.mael.mesh.rotation.x });
}

function testInteriorPnj() {
  group('feedback-pnj-interieur');
  const { camera, arrival, mission } = createIntegrated();
  const actor = arrival.actors[1];
  const entry = arrival.getInteriorActors().find((candidate) => candidate.actor === actor);
  actor.hidden = true;
  actor.progress = 1;
  actor.mesh.position.set(999, 0.9, 999);
  actor.mesh.visible = false;
  entry.presenceState = 'inside';
  entry.x = -120;
  entry.z = 0;
  entry.mesh.visible = true;
  mission.getState().zone = 'house2';
  camera.position.set(-120, 1.6, 1.5);
  arrival.updateInteriors(0, false, 0, 'house2');
  const logicalBefore = { x: entry.x, z: entry.z };
  const hit = attack(mission, camera);
  const spawned = particles(mission);
  check('interior-pnj-hit', hit.result.hit && actor.hp === 25 && spawned.length === 5, { result: hit.result, hp: actor.hp, active: spawned.length });
  check('interior-pnj-uses-hit-mesh', spawned.every((particle) => particle.zone === 'house2' && Math.abs(particle.x - entry.mesh.position.x) < 0.5 && Math.abs(particle.z - entry.mesh.position.z) < 0.5), spawned.map((particle) => ({ x: particle.x, z: particle.z, zone: particle.zone })));
  check('interior-pnj-neutral-particles', spawned.every((particle) => particleColor(particle) === 'd2d0d0'), spawned.map(particleColor));
  check('interior-pnj-not-exterior-mesh', spawned.every((particle) => Math.abs(particle.x - 999) > 1 && Math.abs(particle.z - 999) > 1), spawned.map((particle) => ({ x: particle.x, z: particle.z })));
  arrival.updateInteriors(0, false, 0, null);
  check('interior-pnj-visual-recoil', near(entry.mesh.rotation.x, -0.14), entry.mesh.rotation.x);
  check('interior-pnj-logical-position', entry.x === logicalBefore.x && entry.z === logicalBefore.z, { before: logicalBefore, after: { x: entry.x, z: entry.z } });
  for (let index = 0; index < 4; index += 1) {
    arrival.update(0.05, 0.05 + index * 0.05, false, false, null);
    arrival.updateInteriors(0.05 + index * 0.05, false, 0.05, null);
  }
  check('interior-pnj-recoil-decays', actor.recoil === 0 && near(entry.mesh.rotation.x, 0), { recoil: actor.recoil, tilt: entry.mesh.rotation.x });
  check('interior-pnj-position-stable-during-decay', entry.x === logicalBefore.x && entry.z === logicalBefore.z, { before: logicalBefore, after: { x: entry.x, z: entry.z } });
}

function testBossFeedback() {
  group('feedback-boss');
  const { mission, camera } = createIntegrated();
  const state = mission.getState();
  state.zone = 'arena';
  state.flags.puzzleSolved = true;
  state.boss.state = 'recovery';
  state.boss.timer = 10;
  state.boss.hp = 100;
  state.boss.x = 160;
  state.boss.z = -2;
  camera.position.set(160, 1.6, 0);
  const logicalBefore = { x: state.boss.x, z: state.boss.z };
  const hit = attack(mission, camera);
  check('boss-hit-feedback', hit.result.hit && state.boss.hp === 60 && particles(mission).length === 5, { result: hit.result, hp: state.boss.hp, active: particles(mission).length });
  check('boss-particle-zone', particles(mission).every((particle) => particle.zone === 'arena' && particle.mesh.visible), particles(mission).map((particle) => ({ zone: particle.zone, visible: particle.mesh.visible })));
  check('boss-black-particles', particles(mission).every((particle) => particleColor(particle) === '000000'), particles(mission).map(particleColor));
  check('boss-flash-without-recoil-state', near(state.boss.flash, 0.16) && state.boss.recoil === undefined, { flash: state.boss.flash, recoil: state.boss.recoil });
  updateMission(mission, 0.05, 0.05, true);
  check('boss-no-visual-recoil', near(mission.getBossMesh().rotation.x, 0), mission.getBossMesh().rotation.x);
  check('boss-logical-position', state.boss.x === logicalBefore.x && state.boss.z === logicalBefore.z, { before: logicalBefore, after: { x: state.boss.x, z: state.boss.z } });
  check('boss-flash-decays', near(state.boss.flash, 0.11) && mission.getBossMesh().material.color.getHexString() === 'd2d0d0', { flash: state.boss.flash, color: mission.getBossMesh().material.color.getHexString() });

  state.boss.hp = 20;
  state.boss.state = 'recovery';
  state.boss.timer = 10;
  const killing = attack(mission, camera);
  check('boss-killing-hit-particles', killing.result.hit && state.boss.state === 'dead' && particles(mission).length === 10, { result: killing.result, state: state.boss.state, active: particles(mission).length });
  updateMission(mission, 0.05, 0.10, true);
  check('boss-death-flash-visible', near(state.boss.flash, 0.11) && mission.getBossMesh().material.color.getHexString() === 'd2d0d0', { flash: state.boss.flash, color: mission.getBossMesh().material.color.getHexString() });
  updateMission(mission, 0.20, 0.30, true);
  check('boss-dead-flash-recovers', state.boss.flash === 0 && mission.getBossMesh().material.color.getHexString() === 'ffffff', { flash: state.boss.flash, color: mission.getBossMesh().material.color.getHexString() });
  check('boss-death-pose-not-recoil', near(mission.getBossMesh().rotation.x, -Math.PI / 2) && state.boss.recoil === undefined, { tilt: mission.getBossMesh().rotation.x, recoil: state.boss.recoil });
  mission.reset();
  check('purge-boss-reset', allParticlesHidden(mission) && mission.getState().boss.flash === 0, { hidden: allParticlesHidden(mission), flash: mission.getState().boss.flash });
}

function testPreservedFiles() {
  group('preservation-fichiers');
  const preserved = [
    ['menu', 'mission-1-30min/js/menu-prologue-init.js'],
    ['helpers', 'mission-1-30min/js/standalone-helpers.js'],
    ['prefix', 'mission-1-30min/js/standalone-app-prefix.js'],
    ['content', 'mission-1-30min/js/mission-1-content.js'],
    ['rodeur-system', 'mission-1-30min/js/rodeur-system.js'],
    ['html', 'LeFleauDuSangNoir-Mission1-30min.html']
  ];
  preserved.forEach(([label, relative]) => {
    const candidatePath = path.join(root, relative);
    check(`preservation-${label}-exists`, fs.existsSync(candidatePath), candidatePath);
    if (baseline && label === 'helpers') {
      const candidateHash = crypto.createHash('sha256').update(fs.readFileSync(candidatePath)).digest('hex');
      const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/da-manifest.json'), 'utf8'));
      const declaredHash = manifest.mission1Candidate && manifest.mission1Candidate.r5 && manifest.mission1Candidate.r5.helperSha256;
      const syncHash = manifest.mission1Candidate && manifest.mission1Candidate.embeddedManifestSync && manifest.mission1Candidate.embeddedManifestSync.helpersSha256;
      check('helpers-r5-declared-hash', candidateHash === declaredHash && candidateHash === syncHash, { candidateHash, declaredHash, syncHash });
    } else if (baseline) {
      const baselinePath = path.join(baseline, relative);
      const candidateHash = crypto.createHash('sha256').update(fs.readFileSync(candidatePath)).digest('hex');
      const baselineHash = crypto.createHash('sha256').update(fs.readFileSync(baselinePath)).digest('hex');
      check(`preservation-${label}`, candidateHash === baselineHash, { candidateHash, baselineHash });
    }
  });
  const menu = fs.readFileSync(path.join(root, 'mission-1-30min/js/menu-prologue-init.js'), 'utf8');
  check('menu-script-order-preserved', menu.includes('arrival.attachInteriors(mission.getZoneGroups(), mission)') && menu.includes('...arrival.getAttackTargets()') && menu.includes('...interactions.getAttackTargets()'));
}

const tests = [
  testRodeurHitAndPool,
  testMixedParticleColors,
  testRodeurKillingHit,
  testPurgeRespawnAndTransition,
  testExteriorPnjAndMael,
  testInteriorPnj,
  testBossFeedback,
  testPreservedFiles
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
  baseline,
  groups,
  checksPassed: checks.filter((entry) => entry.status === 'PASS').length,
  checksTotal: checks.length,
  error,
  limits: 'Exécution Node avec THREE et canvas factices. Cela ne prouve ni WebGL, ni le rendu GPU, ni les entrées physiques, ni le déploiement Pages, ni le ressenti de jeu.',
  checks
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ status, groups, checksPassed: report.checksPassed, checksTotal: report.checksTotal, error: error && error.message, reportPath }, null, 2));
if (status !== 'PASS_SOFTWARE_ONLY') process.exitCode = 1;
