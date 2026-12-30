"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "../..");
const reportPath = path.join(__dirname, "reports", "legacy-script-order-countertests.json");
const orderCheck = "ordre relatif des 12 scripts classiques préservé avec les 8 scripts M2 insérés";
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-legacy-script-order-"));
const checks = [];

function check(name, ok, details = null) {
  checks.push({ name, ok: Boolean(ok), details });
}

function execute(relativeScript, env = {}) {
  return spawnSync(process.execPath, [path.join(temporary, relativeScript)], {
    cwd: temporary,
    env: Object.assign({}, process.env, env),
    encoding: "utf8",
    timeout: 120000
  });
}

function readJson(relativePath) {
  try {
    return JSON.parse(fs.readFileSync(path.join(temporary, relativePath), "utf8"));
  } catch (error) {
    return null;
  }
}

function runSuite() {
  const villageScript = "tests/village-moulin-20261228/test_village_moulin.js";
  const soundScript = "tests/sound-design-20261228/test_sound_design.js";
  const syntaxScript = "tests/mission-2-full-20261229/run_syntax.js";
  const villageReport = "tests/village-moulin-20261228/reports/village-moulin.json";
  const soundReport = "tests/sound-design-20261228/reports/sound-design.json";
  const syntaxReport = "tests/mission-2-full-20261229/reports/syntax.json";
  const village = execute(villageScript);
  const sound = execute(soundScript, { LEFLEAU_SOUND_REPORT: path.join(temporary, soundReport) });
  const syntax = execute(syntaxScript);
  return {
    village: { result: village, report: readJson(villageReport) },
    sound: { result: sound, report: readJson(soundReport) },
    syntax: { result: syntax, report: readJson(syntaxReport) }
  };
}

function failedCheckNames(report) {
  return report && Array.isArray(report.checks)
    ? report.checks.filter((entry) => entry.status === "FAIL").map((entry) => entry.name)
    : [];
}

try {
  fs.cpSync(root, temporary, { recursive: true });
  const original = runSuite();
  check("original-village-passe", original.village.result.status === 0 && original.village.report && original.village.report.status === "PASS_SOFTWARE_ONLY", {
    status: original.village.result.status,
    reportStatus: original.village.report && original.village.report.status
  });
  check("original-sound-passe", original.sound.result.status === 0 && original.sound.report && original.sound.report.failed === 0, {
    status: original.sound.result.status,
    failed: original.sound.report && original.sound.report.failed
  });
  check("original-syntaxe-passe", original.syntax.result.status === 0 && original.syntax.report && original.syntax.report.status === "PASS", {
    status: original.syntax.result.status,
    reportStatus: original.syntax.report && original.syntax.report.status
  });

  const alias = path.join(temporary, "LeFleauDuSangNoir-Mission1-30min.html");
  const audio = "src=\"mission-1-30min/js/audio-system.js\"";
  const rodeur = "src=\"mission-1-30min/js/rodeur-system.js\"";
  let html = fs.readFileSync(alias, "utf8");
  check("mutant-sources-uniques", html.split(audio).length === 2 && html.split(rodeur).length === 2);
  html = html.replace(audio, "src=\"__PERMUTATION__\"").replace(rodeur, audio).replace("src=\"__PERMUTATION__\"", rodeur);
  fs.writeFileSync(alias, html);

  const mutant = runSuite();
  const villageFailures = failedCheckNames(mutant.village.report);
  const soundFailures = failedCheckNames(mutant.sound.report);
  check("mutant-village-detecte", mutant.village.result.status !== 0 && villageFailures.includes(orderCheck), { failures: villageFailures });
  check("mutant-sound-detecte", mutant.sound.result.status !== 0 && soundFailures.includes(orderCheck), { failures: soundFailures });
  check("mutant-syntaxe-detecte", mutant.syntax.result.status !== 0 && mutant.syntax.report && mutant.syntax.report.status === "FAIL"
    && mutant.syntax.report.html.checks.aliasScriptOrder === false
    && mutant.syntax.report.html.checks.identicalHtmlEntrypoints === false, {
    status: mutant.syntax.result.status,
    checks: mutant.syntax.report && mutant.syntax.report.html.checks
  });
} catch (error) {
  check("execution-sans-exception", false, { message: error.message, stack: error.stack });
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const failed = checks.filter((entry) => !entry.ok);
const report = {
  schema: "gallia.mission-2.legacy-script-order-countertests.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: "SOFTWARE_ONLY",
  mutant: "Permutation de audio-system.js et rodeur-system.js dans le seul alias HTML",
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
  details: checks,
  countersAdditive: false,
  limits: "Copie jetable et simulations Node. Aucun navigateur, WebGL, audio réel ou playtest humain."
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, checks: report.checks, passed: report.passed, failed: report.failed, reportPath }, null, 2));
if (failed.length) process.exitCode = 1;
