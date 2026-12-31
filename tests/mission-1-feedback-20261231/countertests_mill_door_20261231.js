#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const TEST = path.join(__dirname, 'test_mill_door_20261231.js');
const CONTENT_RELATIVE = 'mission-1-30min/js/mission-1-content.js';
const BASELINE = process.env.LEFLEAU_BASELINE_ROOT || '';
const original = fs.readFileSync(path.join(ROOT, CONTENT_RELATIVE), 'utf8');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'lefleau-door-countertests-'));
const targetLine = 'm1Target("mill-door", "REJOINDRE LE CHEMIN DU MOULIN", 2.5, -27, "door", {';
const cases = [
  ['facade-restored', targetLine, 'm1Target("mill-door", "REJOINDRE LE CHEMIN DU MOULIN", MILL_FACADE_POINT.x, MILL_FACADE_POINT.z, "door", {', 'déclencheur sur le chemin à (2.5,-27)'],
  ['destination-direct-mill', targetLine + '\n        action: "transition", to: "millPath", required: true, hideIcon: true,', targetLine + '\n        action: "transition", to: "millExterior", required: true, hideIcon: true,', 'destination millPath préservée'],
  ['spawn-changed', 'spawn: { x: 40, z: 100, yaw: 0 },', 'spawn: { x: 40, z: 99, yaw: 0 },', 'spawn du chemin préservé'],
  ['automatic-disabled', 'data: { automatic: true, interactionRadius: 0.8, aimY: 1.0 },', 'data: { automatic: false, interactionRadius: 0.8, aimY: 1.0 },', 'nouveau point du chemin avec transition'],
  ['radius-restored', 'interactionRadius: 0.8', 'interactionRadius: 1.3', 'point de retour à 1.0 m sans transition'],
  ['return-spawn-on-trigger', 'spawn: { x: 6.2, z: -26, yaw: Math.PI }', 'spawn: { x: 2.5, z: -27, yaw: Math.PI }', 'retour vers village préservé'],
  ['path-rodeur-removed', '      m1Enemy("rodeur-path-1", "millPath", 38, 64, { phase: 1 }),\n', '', 'trois Rôdeurs du chemin préservés']
];

function run(root) {
  return spawnSync(process.execPath, [TEST], {
    env: { ...process.env, LEFLEAU_ROOT: root, LEFLEAU_DOOR_REPORT: '', NODE_NO_WARNINGS: '1' },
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
  check('baseline avec déclencheur sur façade détectée', baseline.status !== 0 && baselineOutput.includes('ancienne façade sans transition'), { status: baseline.status, output: baselineOutput });

  for (const [name, before, after, expectedFailure] of cases) {
    const root = path.join(temporary, name);
    if (!original.includes(before)) throw new Error(`Mutation ${name}: chaîne absente`);
    fs.cpSync(ROOT, root, { recursive: true });
    const contentPath = path.join(root, CONTENT_RELATIVE);
    fs.writeFileSync(contentPath, original.replace(before, after));
    const result = run(root);
    const output = `${result.stdout}\n${result.stderr}`;
    check(`mutation détectée: ${name}`, result.status !== 0 && output.includes(expectedFailure), { status: result.status, expectedFailure, output });
    fs.rmSync(root, { recursive: true, force: true });
  }
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const passed = checks.filter((entry) => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-mill-door-countertests-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  realBrowser: false,
  realWebGL: false,
  gpuCapture: false,
  humanPlaytest: false,
  passed,
  failed,
  total: checks.length,
  mutationsDetected: checks.slice(2).filter((entry) => entry.status === 'PASS').length,
  checks,
  limits: ['Mutations et transitions simulées sous Node, sans navigateur, WebGL, GPU ou playtest humain.']
};
if (process.env.LEFLEAU_DOOR_COUNTERTEST_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_DOOR_COUNTERTEST_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mutationsDetected: report.mutationsDetected, mode: report.mode }));
for (const entry of checks.filter((item) => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
