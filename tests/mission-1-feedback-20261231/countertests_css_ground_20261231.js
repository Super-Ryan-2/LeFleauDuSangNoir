#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const TEST = path.join(__dirname, 'test_css_ground_20261231.js');
const CSS_RELATIVE = 'mission-1-30min/css/menu-prologue-style.css';
const original = fs.readFileSync(path.join(ROOT, CSS_RELATIVE), 'utf8');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'lefleau-css-countertests-'));
const cases = [
  ['old-contrast', 'contrast(1.02)', 'contrast(1.24)', 'contraste limité à 1.02'],
  ['old-saturation', 'saturate(0.72)', 'saturate(0.52)', 'saturation portée à 0.72'],
  ['old-brightness', 'brightness(0.94)', 'brightness(0.86)', 'luminosité portée à 0.94'],
  ['old-radial-start', 'transparent 32%', 'transparent 18%', 'centre sans vignette jusqu’à 32 %'],
  ['old-radial-alpha', 'rgba(0,0,0,0.60) 100%', 'rgba(0,0,0,0.90) 100%', 'bord radial limité à 0.60'],
  ['old-lateral', 'transparent 88%, rgba(0,0,0,0.18)', 'transparent 88%, rgba(0,0,0,0.24)', 'assombrissement latéral limité à 0.18'],
  ['background-clamp', 'contrast(1.02) saturate(0.72) brightness(0.94)', 'contrast(1.24) saturate(0.52) brightness(0.86)', '#050811: aucun canal écrêté par le filtre'],
  ['black-edge', 'transparent 32%, rgba(0,0,0,0.60) 100%', 'transparent 18%, rgba(0,0,0,0.90) 100%', '#050811: fond et sol non nuls au pire bord de vignette']
];

function run(root) {
  return spawnSync(process.execPath, [TEST], {
    env: { ...process.env, LEFLEAU_ROOT: root, LEFLEAU_CSS_REPORT: '' },
    encoding: 'utf8'
  });
}

const checks = [];
function check(name, condition, details = null) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', details });
}

try {
  const control = run(ROOT);
  check('témoin candidate PASS', control.status === 0, { status: control.status, stdout: control.stdout, stderr: control.stderr });
  for (const [name, before, after, expectedFailure] of cases) {
    const root = path.join(temporary, name);
    const cssPath = path.join(root, CSS_RELATIVE);
    fs.mkdirSync(path.dirname(cssPath), { recursive: true });
    if (!original.includes(before)) throw new Error(`Mutation ${name}: chaîne absente`);
    fs.writeFileSync(cssPath, original.replace(before, after));
    const result = run(root);
    const output = `${result.stdout}\n${result.stderr}`;
    check(`mutation détectée: ${name}`, result.status !== 0 && output.includes(expectedFailure), { status: result.status, expectedFailure, output });
  }
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const passed = checks.filter(entry => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-css-ground-countertests-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  realBrowser: false,
  realCssCompositor: false,
  realWebGL: false,
  passed,
  failed,
  total: checks.length,
  mutationsDetected: checks.slice(1).filter(entry => entry.status === 'PASS').length,
  checks,
  limits: ['Mutations statiques et calculs CSS sous Node, sans navigateur ni WebGL.']
};
if (process.env.LEFLEAU_CSS_COUNTERTEST_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_CSS_COUNTERTEST_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mutationsDetected: report.mutationsDetected, mode: report.mode }));
for (const entry of checks.filter(item => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
