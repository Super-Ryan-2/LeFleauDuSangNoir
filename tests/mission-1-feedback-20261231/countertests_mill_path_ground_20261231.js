#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const TEST = path.join(__dirname, 'test_mill_path_ground_20261231.js');
const SYSTEM_RELATIVE = 'mission-1-30min/js/mission-1-system.js';
const BASELINE = process.env.LEFLEAU_BASELINE_ROOT || '';
const original = fs.readFileSync(path.join(ROOT, SYSTEM_RELATIVE), 'utf8');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'lefleau-ground-countertests-'));
const cases = [
  ['generic-floor-restored', 'if (!outdoorPath) {', 'if (true) {', 'ancien plancher générique absent'],
  ['overlap-removed', 'const MISSION1_MILL_ROAD_END_OVERLAP = 0.02;', 'const MISSION1_MILL_ROAD_END_OVERLAP = 0;', 'route 7.4 x 260.02 à y=-0.025'],
  ['outer-ground-removed', 'group.add(outerGround);', '', 'un seul grand sol extérieur'],
  ['outer-repeat-changed', 'outerGroundTexture.repeat.set(72, 120);', 'outerGroundTexture.repeat.set(8.8, 52);', 'échelle UV du grand sol préservée'],
  ['road-width-changed', 'const MISSION1_MILL_ROAD_WIDTH = 7.4;', 'const MISSION1_MILL_ROAD_WIDTH = 7.2;', 'route 7.4 x 260.02 à y=-0.025'],
  ['audio-width-misaligned', 'return audioPointInRect(x, z, roadX, roadZ, MISSION1_MILL_ROAD_WIDTH, zone.depth + MISSION1_MILL_ROAD_END_OVERLAP) ? "stone" : "mud";', 'return audioPointInRect(x, z, roadX, roadZ, 7.2, zone.depth + MISSION1_MILL_ROAD_END_OVERLAP) ? "stone" : "mud";', 'surface visible/audio x=36.3 z=100']
];

function run(root) {
  return spawnSync(process.execPath, [TEST], {
    env: { ...process.env, LEFLEAU_ROOT: root, LEFLEAU_GROUND_REPORT: '', NODE_NO_WARNINGS: '1' },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024
  });
}

if (!BASELINE) throw new Error('LEFLEAU_BASELINE_ROOT doit désigner la copie de référence pour le contre-test baseline.');

const checks = [];
function check(name, condition, details = null) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', details });
}

try {
  const control = run(ROOT);
  check('témoin candidate PASS', control.status === 0, { status: control.status, stdout: control.stdout, stderr: control.stderr });

  const baseline = run(BASELINE);
  const baselineOutput = `${baseline.stdout}\n${baseline.stderr}`;
  check('baseline avec ancien plancher détectée', baseline.status !== 0 && baselineOutput.includes('ancien plancher générique absent'), { status: baseline.status, output: baselineOutput });

  for (const [name, before, after, expectedFailure] of cases) {
    const root = path.join(temporary, name);
    if (!original.includes(before)) throw new Error(`Mutation ${name}: chaîne absente`);
    fs.cpSync(ROOT, root, { recursive: true });
    const systemPath = path.join(root, SYSTEM_RELATIVE);
    fs.writeFileSync(systemPath, original.replace(before, after));
    const result = run(root);
    const output = `${result.stdout}\n${result.stderr}`;
    check(`mutation détectée: ${name}`, result.status !== 0 && output.includes(expectedFailure), { status: result.status, expectedFailure, output });
    fs.rmSync(root, { recursive: true, force: true });
  }
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const passed = checks.filter(entry => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-mill-path-ground-countertests-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  realBrowser: false,
  realWebGL: false,
  gpuCapture: false,
  humanPlaytest: false,
  passed,
  failed,
  total: checks.length,
  mutationsDetected: checks.slice(2).filter(entry => entry.status === 'PASS').length,
  checks,
  limits: ['Mutations et raycasts Three.js sous Node, sans navigateur, WebGL, GPU ou playtest humain.']
};
if (process.env.LEFLEAU_GROUND_COUNTERTEST_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_GROUND_COUNTERTEST_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mutationsDetected: report.mutationsDetected, mode: report.mode }));
for (const entry of checks.filter(item => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
