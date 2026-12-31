#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = process.env.LEFLEAU_ROOT
  ? path.resolve(process.env.LEFLEAU_ROOT)
  : path.resolve(__dirname, '../..');
const { createHarness } = require(path.join(ROOT, 'tests/r5/runtime-harness.js'));
const systemPath = path.join(ROOT, 'mission-1-30min/js/mission-1-system.js');
const systemSource = fs.readFileSync(systemPath, 'utf8');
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
const THREE = harness.sandbox.THREE;
const textureCache = harness.evaluate('TEXTURE_CACHE');

function textureKey(map) {
  if (!map) return null;
  let found = null;
  textureCache.forEach((texture, key) => {
    if (!found && (map === texture || (map.image && map.image === texture.image))) found = key;
  });
  return found;
}

function actuallyVisible(object) {
  let current = object;
  while (current) {
    if (current.visible === false) return false;
    current = current.parent;
  }
  return true;
}

function groundHits(x, z) {
  mission.getState().zone = 'millPath';
  for (const [id, zoneGroup] of Object.entries(mission.getZoneGroups())) zoneGroup.visible = id === 'millPath';
  scene.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
  raycaster.camera = camera;
  const hits = raycaster.intersectObjects(scene.children, true);
  const grounds = [];
  for (const hit of hits) {
    const object = hit.object;
    if (!actuallyVisible(object)) continue;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      const key = textureKey(material && material.map);
      if (key !== 'ground-mud' && key !== 'road-cobbles') continue;
      grounds.push({
        name: object.name || '(sans nom)',
        texture: key,
        y: hit.point.y,
        u: hit.uv ? hit.uv.x : null,
        v: hit.uv ? hit.uv.y : null
      });
      break;
    }
  }
  return grounds;
}

function groundAt(x, z) {
  const grounds = groundHits(x, z);
  const top = grounds[0] || null;
  const audio = mission.getAudioSurface({ x, z }, 'millPath');
  const matches = top ? ((top.texture === 'road-cobbles' && audio === 'stone') || (top.texture === 'ground-mud' && audio === 'mud')) : false;
  return { top, audio, matches, grounds, surfaceCount: grounds.length };
}

const millGroup = mission.getZoneGroups().millPath;
const meshes = [];
millGroup.traverse(object => { if (object.isMesh) meshes.push(object); });
const outerGrounds = meshes.filter(object => object.name === 'mission1-mill-outer-ground');
const roads = meshes.filter(object => object.name === 'mission1-mill-road');
check('ancien plancher générique absent', !scene.getObjectByName('mission1-millPath-floor'));
check('un seul grand sol extérieur', outerGrounds.length === 1, outerGrounds.length);
check('une seule route', roads.length === 1, roads.length);

const outer = outerGrounds[0];
const road = roads[0];
check('grand sol 360 x 600 à y=-0.09', Boolean(outer) && near(outer.geometry.parameters.width, 360) && near(outer.geometry.parameters.height, 600) && near(outer.position.y, -0.09), outer ? { width: outer.geometry.parameters.width, height: outer.geometry.parameters.height, y: outer.position.y } : null);
check('échelle UV du grand sol préservée', Boolean(outer) && near(outer.material.map.repeat.x, 72) && near(outer.material.map.repeat.y, 120), outer ? { x: outer.material.map.repeat.x, y: outer.material.map.repeat.y } : null);
check('route 7.4 x 260.02 à y=-0.025', Boolean(road) && near(road.geometry.parameters.width, 7.4) && near(road.geometry.parameters.height, 260.02) && near(road.position.y, -0.025), road ? { width: road.geometry.parameters.width, height: road.geometry.parameters.height, y: road.position.y } : null);
check('longueur logique et collisions inchangées', Boolean(road) && road.userData.logicalLength === 260 && near(road.userData.endOverlap, 0.02), road ? road.userData : null);

const preservedNames = [
  'village-square-road',
  'village-mill-path',
  'village-mill-path-onward',
  'village-mill-path-joint',
  'mission1-house1-floor',
  'mission1-house2-floor',
  'mission1-house3-floor',
  'mission1-chapel-floor',
  'mission1-millExterior-floor',
  'mission1-millInterior-floor',
  'mission1-arena-floor'
];
for (const name of preservedNames) check(`sol préservé ${name}`, Boolean(scene.getObjectByName(name)));

const boundaryCases = [
  [40, 109, 'road-cobbles', 'stone'], [50, 109, 'ground-mud', 'mud'],
  [40, 110, 'road-cobbles', 'stone'], [50, 110, 'ground-mud', 'mud'],
  [40, 111, 'ground-mud', 'mud'], [50, 111, 'ground-mud', 'mud'],
  [40, -149, 'road-cobbles', 'stone'], [50, -149, 'ground-mud', 'mud'],
  [40, -150, 'road-cobbles', 'stone'], [50, -150, 'ground-mud', 'mud'],
  [40, -151, 'ground-mud', 'mud'], [50, -151, 'ground-mud', 'mud'],
  [36.3, 100, 'road-cobbles', 'stone'], [36.29, 100, 'ground-mud', 'mud'],
  [43.7, 100, 'road-cobbles', 'stone'], [43.71, 100, 'ground-mud', 'mud']
];
const samples = [];
for (const [x, z, texture, audio] of boundaryCases) {
  const result = groundAt(x, z);
  samples.push({ x, z, ...result });
  check(`surface visible/audio x=${x} z=${z}`, result.matches && result.top.texture === texture && result.audio === audio, result);
  const expectedCount = texture === 'road-cobbles' ? 2 : 1;
  const stackOk = result.surfaceCount === expectedCount && (expectedCount === 1 || (
    result.grounds[0].name === 'mission1-mill-road' &&
    result.grounds[1].name === 'mission1-mill-outer-ground' &&
    near(result.grounds[0].y - result.grounds[1].y, 0.065)
  ));
  check(`empilement route/sol sans doublon x=${x} z=${z}`, stackOk, result.grounds);
}

const continuity = [109, 110, 111].map(z => groundAt(50, z));
for (let index = 0; index < continuity.length; index += 1) {
  const sample = continuity[index];
  check(`même sol continu à z=${109 + index}`, Boolean(sample.top) && sample.top.name === 'mission1-mill-outer-ground' && near(sample.top.y, -0.09), sample.top);
}
for (let index = 1; index < continuity.length; index += 1) {
  const previous = continuity[index - 1].top;
  const current = continuity[index].top;
  const step = previous && current ? current.v - previous.v : NaN;
  check(`pas UV continu ${109 + index - 1} vers ${109 + index}`, near(step, -1 / 600, 1e-8), { previous: previous && previous.v, current: current && current.v, step, expected: -1 / 600 });
}

const passed = checks.filter(entry => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-mill-path-ground-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  root: '.',
  systemSha256: crypto.createHash('sha256').update(systemSource).digest('hex'),
  realBrowser: false,
  realWebGL: false,
  gpuCapture: false,
  humanPlaytest: false,
  passed,
  failed,
  total: checks.length,
  samples,
  checks,
  limits: [
    'Raycasts Three.js et logique audio dans Node seulement.',
    'Aucun navigateur, WebGL, rendu GPU, playtest humain ou validation artistique.',
    'La continuité perçue et la qualité du sol restent à valider sur captures réelles.'
  ]
};
if (process.env.LEFLEAU_GROUND_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_GROUND_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mode: report.mode, report: process.env.LEFLEAU_GROUND_REPORT || null }));
for (const entry of checks.filter(item => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
