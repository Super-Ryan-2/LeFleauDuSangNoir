#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'reports');
const REPORT = path.join(OUT, 'visual-feedback-countertests-20261230.json');
const TEST = 'tests/mission-2-unified-20261229/test_visual_feedback_20261230.js';
const HELPER = 'mission-1-30min/js/standalone-helpers.js';
const PREFIX = 'mission-1-30min/js/standalone-app-prefix.js';
const SYSTEM = 'mission-1-30min/js/mission-1-system.js';
const M2 = 'mission-2-40min/js/mission-2-assets.js';

function replaceOnce(source, before, after, label) {
  const first = source.indexOf(before);
  if (first < 0) throw new Error(`Mutant ${label}: chaîne absente`);
  if (source.indexOf(before, first + before.length) >= 0) throw new Error(`Mutant ${label}: chaîne non unique`);
  return source.slice(0, first) + after + source.slice(first + before.length);
}

function replaceInFunction(source, functionName, before, after, label) {
  const start = source.indexOf(`function ${functionName}`);
  if (start < 0) throw new Error(`Mutant ${label}: fonction absente`);
  const end = source.indexOf('\n}', start);
  const body = source.slice(start, end);
  const changed = replaceOnce(body, before, after, label);
  return source.slice(0, start) + changed + source.slice(end);
}

const MUTANTS = [
  {
    id: 'healthy-control',
    expected: 0,
    signature: 'PASS_SOFTWARE_ONLY',
    mutate() {}
  },
  {
    id: 'black-ground',
    expected: 1,
    signature: 'ground-mud:',
    mutate(root) {
      const file = path.join(root, HELPER);
      const source = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, replaceInFunction(source, 'getGroundTexture()', 'let color = "#383d46";', 'let color = "#000000";', 'black-ground'));
    }
  },
  {
    id: 'decoder-uses-px',
    expected: 1,
    signature: 'décodeur RLE exclusif daRawFill, sans px',
    mutate(root) {
      const file = path.join(root, HELPER);
      const source = fs.readFileSync(file, 'utf8');
      const before = 'if (colorIndex >= 0) daRawFill(context, MISSION1_CHAPEL_PALETTE[colorIndex], x, y, length, 1);';
      const after = 'if (colorIndex >= 0) px(context, MISSION1_CHAPEL_PALETTE[colorIndex], x, y, length, 1);';
      fs.writeFileSync(file, replaceOnce(source, before, after, 'decoder-uses-px'));
    }
  },
  {
    id: 'corrupt-drawing-rle',
    expected: 1,
    signature: 'RLE de chapelle invalide',
    mutate(root) {
      const file = path.join(root, HELPER);
      const source = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, replaceOnce(source, '"rle":[[25,1]', '"rle":[[25,0]', 'corrupt-drawing-rle'));
    }
  },
  {
    id: 'old-drawing-mesh',
    expected: 1,
    signature: 'anciens meshes, chandelier central et calque sombre absents',
    mutate(root) {
      const file = path.join(root, PREFIX);
      const source = fs.readFileSync(file, 'utf8');
      const before = '      proceduralBox(group, "drawing-paper", [1.20, 0.035, 0.85], [0, 0.035, 0], bone, [0, 0.08, 0]);';
      const after = `${before}\n      proceduralBox(group, "drawing-body", [0.20, 0.20, 0.20], [0, 0.20, 0], bone);`;
      fs.writeFileSync(file, replaceOnce(source, before, after, 'old-drawing-mesh'));
    }
  },
  {
    id: 'approach-shade-restored',
    expected: 1,
    signature: 'approachShade explicitement null',
    mutate(root) {
      const file = path.join(root, PREFIX);
      const source = fs.readFileSync(file, 'utf8');
      const before = '  const approachShade = null;';
      const oldApproachColor = '#' + '01' + '02' + '08';
      const after = `  const approachShade = new THREE.Mesh(\n    new THREE.PlaneGeometry(7.4, 34),\n    new THREE.MeshBasicMaterial({ color: '${oldApproachColor}' })\n  );\n  approachShade.name = 'approach-shade';\n  scene.add(approachShade);`;
      fs.writeFileSync(file, replaceOnce(source, before, after, 'approach-shade-restored'));
    }
  },
  {
    id: 'old-m1-ground-tint',
    expected: 1,
    signature: ': teint de surface',
    mutate(root) {
      const file = path.join(root, PREFIX);
      const source = fs.readFileSync(file, 'utf8');
      const before = 'new THREE.MeshLambertMaterial({ map: groundTexture, color: "#d2d0d0" })';
      const oldGroundTint = '#' + '77' + '7d' + '8c';
      const after = `new THREE.MeshLambertMaterial({ map: groundTexture, color: "${oldGroundTint}" })`;
      fs.writeFileSync(file, replaceOnce(source, before, after, 'old-m1-ground-tint'));
    }
  },
  {
    id: 'global-m2-white-altered',
    expected: 1,
    signature: 'M2: blanc global restauré',
    mutate(root) {
      const file = path.join(root, M2);
      const source = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, replaceOnce(source, 'white: "#ffffff"', 'white: "#d2d0d0"', 'global-m2-white-altered'));
    }
  },
  {
    id: 'm2-floor-back-to-white',
    expected: 1,
    signature: ': teint walkable',
    mutate(root) {
      const file = path.join(root, M2);
      const source = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, replaceOnce(source, 'mesh.material.color.set(COLOURS.walkable);', 'mesh.material.color.set(COLOURS.white);', 'm2-floor-back-to-white'));
    }
  }
];

function sanitize(value, work) {
  return String(value)
    .split(work).join('<tmp>')
    .split(ROOT).join('.')
    .replace(/\/home\/user\/[^\s"']+/g, '<local>')
    .replace(/\/tmp\/[^\s"']+/g, '<tmp>');
}

function runCase(testCase) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'gallia-visual-countertest-'));
  try {
    fs.cpSync(ROOT, work, { recursive: true });
    testCase.mutate(work);
    const execution = spawnSync(process.execPath, [TEST], {
      cwd: work,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, NODE_NO_WARNINGS: '1' }
    });
    const reportPath = path.join(work, 'tests/mission-2-unified-20261229/reports/visual-feedback-20261230.json');
    const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : null;
    const output = sanitize(`${execution.stdout || ''}\n${execution.stderr || ''}`, work);
    const status = execution.status === null ? 'timeout-or-spawn-error' : execution.status;
    const failureMessage = report && report.failure ? sanitize(report.failure.message, work) : '';
    const ok = testCase.expected === 0
      ? status === 0 && report && report.ok === true && output.includes('PASS_SOFTWARE_ONLY')
      : status !== 0 && report && report.ok === false && failureMessage.includes(testCase.signature);
    if (!ok) {
      throw new Error(`${testCase.id}: résultat inattendu status=${status}, signature=${JSON.stringify(testCase.signature)}, failure=${JSON.stringify(failureMessage)}, output=${output.slice(-1200)}`);
    }
    return {
      id: testCase.id,
      ok: true,
      expectedStatus: testCase.expected,
      actualStatus: status,
      detectedBy: testCase.expected === 0 ? 'PASS_SOFTWARE_ONLY' : failureMessage,
      checks: report ? report.checks : 0
    };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const results = [];
  let failure = null;
  for (const testCase of MUTANTS) {
    try {
      const result = runCase(testCase);
      results.push(result);
      process.stdout.write(`PASS ${testCase.id}\n`);
    } catch (error) {
      failure = { id: testCase.id, message: sanitize(error.message, '') };
      results.push({ id: testCase.id, ok: false, error: failure.message });
      process.stdout.write(`FAIL ${testCase.id}: ${failure.message}\n`);
      break;
    }
  }
  const report = {
    schema: 'visual-feedback-countertests-20261230-v1',
    mode: failure ? 'FAIL_SOFTWARE_ONLY' : 'PASS_SOFTWARE_ONLY',
    root: '.',
    generatedAt: new Date().toISOString(),
    ok: !failure,
    tests: results,
    passed: results.filter(result => result.ok).length,
    total: MUTANTS.length,
    failure,
    limits: 'Copies jetables sous Node. Aucun navigateur, WebGL, GPU ou playtest humain.'
  };
  fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${report.mode} ${report.passed}/${report.total} contre-tests\n`);
  if (failure) process.exitCode = 1;
}

main();
