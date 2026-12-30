#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'reports');
const REPORT = path.join(OUT, 'feedback-scope-countertests-20261230.json');
const COLOR_TEST = 'tests/mission-2-unified-20261229/test_color_scope.js';
const DA_TEST = 'tests/mission-2-unified-20261229/test_da_manifest.js';
const HELPER = 'mission-1-30min/js/standalone-helpers.js';
const PREFIX = 'mission-1-30min/js/standalone-app-prefix.js';
const M2 = 'mission-2-40min/js/mission-2-assets.js';
const DOC = 'docs/da-manifest.json';
const BASELINE = process.env.GALLIA_FEEDBACK_BASELINE || '';
const ALLOWLIST = process.env.GALLIA_FEEDBACK_ALLOWLIST || path.join(ROOT, 'tests/mission-2-unified-20261229/candidate-paths.txt');

function replaceOnce(source, before, after, label) {
  const first = source.indexOf(before);
  if (first < 0) throw new Error(`Mutant ${label}: chaîne absente`);
  if (source.indexOf(before, first + before.length) >= 0) throw new Error(`Mutant ${label}: chaîne non unique`);
  return source.slice(0, first) + after + source.slice(first + before.length);
}

function mutateFile(root, relative, before, after, label) {
  const file = path.join(root, relative);
  const source = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, replaceOnce(source, before, after, label));
}

function writeManifest(root, manifest) {
  const docPath = path.join(root, DOC);
  fs.writeFileSync(docPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const embedded = Object.fromEntries(Object.entries(manifest).filter(([key]) => key !== 'mission1Candidate'));
  const helperPath = path.join(root, HELPER);
  const helper = fs.readFileSync(helperPath, 'utf8');
  const updated = helper.replace(/^const DA_MANIFEST = .*;$/m, `const DA_MANIFEST = ${JSON.stringify(embedded)};`);
  if (updated === helper) throw new Error('DA_MANIFEST embarqué non remplacé');
  fs.writeFileSync(helperPath, updated);
}

function mutateManifest(root, mutate) {
  const docPath = path.join(root, DOC);
  const manifest = JSON.parse(fs.readFileSync(docPath, 'utf8'));
  mutate(manifest);
  writeManifest(root, manifest);
}

function replaceString(value, before, after) {
  if (typeof value === 'string') return value === before ? after : value;
  if (Array.isArray(value)) return value.map(entry => replaceString(entry, before, after));
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) value[key] = replaceString(entry, before, after);
  }
  return value;
}

function syncM2SourceHash(root) {
  const docPath = path.join(root, DOC);
  const manifest = JSON.parse(fs.readFileSync(docPath, 'utf8'));
  const previous = manifest.mission2Candidate.sourceSha256;
  const current = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, M2))).digest('hex');
  replaceString(manifest, previous, current);
  writeManifest(root, manifest);
}

const MUTANTS = [
  { id: 'healthy-control', kind: 'both', expected: 0, mutate() {} },
  {
    id: 'dynamic-forbidden-pixel',
    kind: 'da',
    expected: 1,
    signature: 'Couleur de pixel hors palettes surface/feu',
    mutate(root) {
      mutateFile(root, M2, 'let color = COLOURS.stone;', "let color = `#${'12'}${'34'}${'56'}${'78'}`;", 'dynamic-forbidden-pixel');
      syncM2SourceHash(root);
    }
  },
  {
    id: 'white-moved-to-pixel',
    kind: 'color',
    expected: 1,
    signature: 'Lignes de couleur ajoutées non autorisées',
    mutate(root) {
      mutateFile(root, PREFIX, 'mesh.userData.baseColor = "#ffffff";', 'mesh.userData.baseColor = "#d2d0d0";\n  mesh.userData.pixelColor = "#ffffff";', 'white-moved-to-pixel');
    }
  },
  {
    id: 'helper-change-outside-blocks',
    kind: 'color',
    expected: 1,
    signature: 'standalone-helpers.js diffère hors',
    mutate(root) {
      mutateFile(root, HELPER, 'function getDoorTexture(open = false) {', 'function getDoorTexture(open = false) {\n  const outsideFeedback = true;', 'helper-change-outside-blocks');
    }
  },
  {
    id: 'stale-m2-source-sha',
    kind: 'da',
    expected: 1,
    signature: 'SHA-256 de la source candidate',
    mutate(root) {
      fs.appendFileSync(path.join(root, M2), '\n// Mutant de contre-test sans synchronisation DA.\n');
    }
  },
  {
    id: 'embedded-manifest-desynchronized',
    kind: 'da',
    expected: 1,
    signature: 'Le manifeste hors mission1Candidate doit égaler DA_MANIFEST',
    mutate(root) {
      const docPath = path.join(root, DOC);
      const manifest = JSON.parse(fs.readFileSync(docPath, 'utf8'));
      manifest.mission1Feedback.walkableRule += ' Mutant non synchronisé.';
      fs.writeFileSync(docPath, `${JSON.stringify(manifest, null, 2)}\n`);
    }
  },
  {
    id: 'blocked-declaration-enabled',
    kind: 'da',
    expected: 1,
    signature: 'Une déclaration bloquée ne doit pas être activée: mission-2-actors',
    mutate(root) {
      mutateManifest(root, manifest => { manifest.assets['mission-2-actors'] = { status: 'ACTIF' }; });
    }
  },
  {
    id: 'false-artistic-approval',
    kind: 'da',
    expected: 1,
    signature: 'Approbation non fondée',
    mutate(root) {
      mutateManifest(root, manifest => {
        manifest.mission1Feedback.status = 'APPROUVÉ PAR RYAN';
        manifest.mission1Feedback.artisticApproval = 'APPROUVÉE';
      });
    }
  }
];

function sanitize(value, work) {
  let text = String(value);
  if (work) text = text.split(work).join('<tmp>');
  text = text.split(ROOT).join('.');
  if (BASELINE) text = text.split(BASELINE).join('<baseline>');
  return text.replace(/\/home\/user\/[^\s"']+/g, '<local>').replace(/\/tmp\/[^\s"']+/g, '<tmp>');
}

function execute(work, kind) {
  const reportPath = path.join(work, `tests/mission-2-unified-20261229/reports/countertest-${kind}-20261230.json`);
  fs.rmSync(reportPath, { force: true });
  const args = kind === 'color' ? [
    COLOR_TEST,
    '--before', BASELINE,
    '--after', work,
    '--allowlist', ALLOWLIST,
    '--baseline-paths', path.join(work, 'tests/mission-2-unified-20261229/color-baseline-paths.json'),
    '--report', reportPath
  ] : [DA_TEST, reportPath];
  const execution = spawnSync(process.execPath, args, {
    cwd: work,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, NODE_NO_WARNINGS: '1' }
  });
  const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : null;
  return {
    status: execution.status === null ? 'timeout-or-spawn-error' : execution.status,
    output: sanitize(`${execution.stdout || ''}\n${execution.stderr || ''}`, work),
    report
  };
}

function runCase(testCase) {
  if (testCase.kind !== 'da' && !BASELINE) throw new Error('GALLIA_FEEDBACK_BASELINE est requis pour les contre-tests color.');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'gallia-feedback-scope-'));
  try {
    fs.cpSync(ROOT, work, { recursive: true });
    testCase.mutate(work);
    const kinds = testCase.kind === 'both' ? ['color', 'da'] : [testCase.kind];
    const executions = kinds.map(kind => ({ kind, ...execute(work, kind) }));
    const ok = testCase.expected === 0
      ? executions.every(execution => execution.status === 0 && execution.report && execution.report.status === 'PASS_SOFTWARE_ONLY')
      : executions.some(execution => {
        const failureText = `${execution.report && Array.isArray(execution.report.failures) ? execution.report.failures.join('\n') : ''}\n${execution.output}`;
        return execution.status !== 0 && failureText.includes(testCase.signature);
      });
    if (!ok) {
      throw new Error(`${testCase.id}: résultat inattendu ${JSON.stringify(executions.map(execution => ({ kind: execution.kind, status: execution.status, output: execution.output.slice(-1600), failures: execution.report && execution.report.failures })))}`);
    }
    return {
      id: testCase.id,
      ok: true,
      expectedStatus: testCase.expected,
      executions: executions.map(execution => ({
        kind: execution.kind,
        status: execution.status,
        reportStatus: execution.report ? execution.report.status : 'NO_REPORT_ON_THROW',
        detectedBy: testCase.expected === 0 ? 'PASS_SOFTWARE_ONLY' : testCase.signature
      }))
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
    schema: 'feedback-scope-countertests-20261230-v1',
    mode: failure ? 'FAIL_SOFTWARE_ONLY' : 'PASS_SOFTWARE_ONLY',
    root: '.',
    generatedAt: new Date().toISOString(),
    ok: !failure,
    tests: results,
    passed: results.filter(result => result.ok).length,
    total: MUTANTS.length,
    failure,
    baselineProvided: Boolean(BASELINE),
    limits: 'Copies jetables sous Node avec baseline externe pour le diff de couleurs. Aucun navigateur, WebGL, GPU ou playtest humain.'
  };
  fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${report.mode} ${report.passed}/${report.total} contre-tests\n`);
  if (failure) process.exitCode = 1;
}

main();
