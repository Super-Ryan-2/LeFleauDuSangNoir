'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const BASELINE = process.env.GALLIA_FEEDBACK_BASELINE || '';
const REPORT = path.join(__dirname, 'reports', 'entrypoint-countertests-20261230.json');
const MAIN = 'LeFleauDuSangNoir.html';
const ALIAS = 'LeFleauDuSangNoir-Mission1-30min.html';
const SYNTAX = 'tests/mission-2-full-20261229/run_syntax.js';
const PRESERVATION = 'tests/mission-2-20261229/preservation.js';
const ALLOWLIST = 'tests/mission-2-unified-20261229/candidate-paths.txt';
const DELETIONS = 'tests/mission-2-unified-20261229/deleted-paths.txt';

function execute(work, relative, args = []) {
  return spawnSync(process.execPath, [path.join(work, relative), ...args], {
    cwd: work,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, NODE_NO_WARNINGS: '1' }
  });
}

function readJson(work, relative) {
  const file = path.join(work, relative);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function preservationArgs(work, report) {
  return [
    '--before', BASELINE,
    '--after', work,
    '--allowlist', path.join(work, ALLOWLIST),
    '--deletions', path.join(work, DELETIONS),
    '--report', path.join(work, report)
  ];
}

function runCase(id, mutate, verify) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'gallia-entrypoint-'));
  try {
    fs.cpSync(ROOT, work, { recursive: true });
    mutate(work);
    const details = verify(work);
    return { id, ok: true, details };
  } catch (error) {
    return { id, ok: false, error: error.message };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function main() {
  if (!BASELINE) throw new Error('GALLIA_FEEDBACK_BASELINE est requis.');
  const cases = [
    ['healthy-control', () => {}, (work) => {
      const syntaxReport = 'tests/mission-2-full-20261229/reports/syntax.json';
      const preservationReport = 'tests/mission-2-20261229/reports/entrypoint-countertest-preservation.json';
      const syntax = execute(work, SYNTAX);
      const preservation = execute(work, PRESERVATION, preservationArgs(work, preservationReport));
      const syntaxJson = readJson(work, syntaxReport);
      const preservationJson = readJson(work, preservationReport);
      expect(syntax.status === 0 && syntaxJson && syntaxJson.status === 'PASS', 'Le candidat sain échoue en syntaxe.');
      expect(preservation.status === 0 && preservationJson && preservationJson.status.startsWith('PASS'), 'Le candidat sain échoue en préservation.');
      expect(preservationJson.allowedDeletedFiles.length === 1 && preservationJson.allowedDeletedFiles[0] === ALIAS, 'La suppression autorisée exacte n’est pas mesurée.');
      expect(preservationJson.unexpectedDeletedFiles.length === 0 && preservationJson.unusedAllowedDeletions.length === 0, 'La politique de suppression du candidat sain est ambiguë.');
      return { syntax: syntaxJson.status, preservation: preservationJson.status, allowedDeletedFiles: preservationJson.allowedDeletedFiles };
    }],
    ['alias-restored', (work) => {
      fs.copyFileSync(path.join(work, MAIN), path.join(work, ALIAS));
    }, (work) => {
      const report = 'tests/mission-2-full-20261229/reports/syntax.json';
      const execution = execute(work, SYNTAX);
      const json = readJson(work, report);
      expect(execution.status !== 0 && json && json.status === 'FAIL' && json.html.checks.aliasAbsent === false, 'La restauration de l’alias n’est pas détectée.');
      return { detectedBy: 'aliasAbsent' };
    }],
    ['unauthorized-deletion', (work) => {
      fs.rmSync(path.join(work, 'mission-1-30min/js/audio-system.js'));
    }, (work) => {
      const report = 'tests/mission-2-20261229/reports/entrypoint-countertest-preservation.json';
      const execution = execute(work, PRESERVATION, preservationArgs(work, report));
      const json = readJson(work, report);
      expect(execution.status !== 0 && json && json.status === 'FAIL' && json.unexpectedDeletedFiles.includes('mission-1-30min/js/audio-system.js'), 'Une suppression hors deleted-paths.txt n’est pas détectée.');
      return { detectedBy: 'unexpectedDeletedFiles' };
    }],
    ['deletion-not-declared', (work) => {
      fs.writeFileSync(path.join(work, DELETIONS), '');
    }, (work) => {
      const report = 'tests/mission-2-20261229/reports/entrypoint-countertest-preservation.json';
      const execution = execute(work, PRESERVATION, preservationArgs(work, report));
      const json = readJson(work, report);
      expect(execution.status !== 0 && json && json.status === 'FAIL' && json.unexpectedDeletedFiles.includes(ALIAS), 'La suppression de l’alias sans allowance n’est pas détectée.');
      return { detectedBy: 'unexpectedDeletedFiles' };
    }]
  ];
  const results = cases.map(([id, mutate, verify]) => runCase(id, mutate, verify));
  const failed = results.filter((result) => !result.ok);
  const report = {
    schema: 'entrypoint-countertests-20261230-v1',
    mode: failed.length ? 'FAIL_SOFTWARE_ONLY' : 'PASS_SOFTWARE_ONLY',
    root: '.',
    generatedAt: new Date().toISOString(),
    ok: failed.length === 0,
    tests: results,
    passed: results.length - failed.length,
    total: results.length,
    baselineProvided: true,
    countersAdditive: false,
    limits: 'Copies jetables sous Node avec baseline externe. Aucun navigateur, WebGL, GPU, écoute réelle ou playtest humain.'
  };
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.mode, passed: report.passed, total: report.total, failed: failed.map((result) => result.id), reportPath: REPORT }, null, 2));
  if (failed.length) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(error.stack || String(error));
  process.exitCode = 1;
}
