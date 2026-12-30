"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "../..");
const reportPath = path.join(__dirname, "reports", "m1-feedback-20261230-countertests.json");
const mainTest = "tests/mission-2-unified-20261229/test_m1_feedback_20261230.js";
const restorationTest = "tests/mission-2-unified-20261229/test_mission1_restoration.js";
const contentFile = "mission-1-30min/js/mission-1-content.js";
const coreFile = "mission-2-40min/js/mission-2-core.js";

const mutants = [
  {
    id: "arena-teleporte-directement-au-village",
    file: contentFile,
    from: "m1Target(\"arena-return\", \"REVENIR DANS LE MOULIN\", 160, 11.55, \"exit\", {\n        action: \"transition\", to: \"millInterior\"",
    to: "m1Target(\"arena-return\", \"REVENIR DANS LE MOULIN\", 160, 11.55, \"exit\", {\n        action: \"transition\", to: \"village\"",
    suite: "main",
    expected: "Le retour après le Cœur refait le chemin par le moulin et le village"
  },
  {
    id: "retour-chemin-verrouille-avant-coeur",
    file: contentFile,
    from: "m1Target(\"mill-path-return\", \"REVENIR À VALMIRE\", 40, 108.4, \"exit\", {\n        action: \"transition\", to: \"village\", required: true,",
    to: "m1Target(\"mill-path-return\", \"REVENIR À VALMIRE\", 40, 108.4, \"exit\", {\n        action: \"transition\", to: \"village\", required: true, requires: [\"heartCollected\"],",
    suite: "main",
    expected: "Les retours avant le Cœur restent ouverts sans ouvrir le raccourci de l’arène"
  },
  {
    id: "migration-v2-exige-inutils-relais",
    file: coreFile,
    from: "requiresCampaign: false, migration: \"v2-sans-clef-porte-ouverte\"",
    to: "requiresCampaign: true, migration: \"v2-sans-clef-porte-ouverte\"",
    suite: "main",
    expected: "Les anciennes sauvegardes v2 plates et enveloppées migrent sans relais"
  },
  {
    id: "fermeture-porte-monastere-autorisee",
    file: coreFile,
    from: "if (isPlainObject(data.world.doors) && data.world.doors.monasteryGate !== true) {",
    to: "if (false) {",
    suite: "main",
    expected: "Une sauvegarde v2 courante reste inchangée et les mutations invalides sont refusées"
  },
  {
    id: "clef-chapelle-reintroduite",
    file: contentFile,
    from: "    targets: Object.freeze([\n      m1Target(\"fresco\"",
    to: "    targets: Object.freeze([\n      m1Target(\"wax-key\", \"PRENDRE LA CLEF\", -190.5, -8, \"clue\", { flag: \"waxKey\" }),\n      m1Target(\"fresco\"",
    suite: "restoration",
    expected: "obsolete-target-absent-wax-key"
  },
  {
    id: "exit-path-reintroduit",
    file: contentFile,
    from: "      m1Target(\"well\", \"EXAMINER LE PUITS\"",
    to: "      m1Target(\"exit-path\", \"QUITTER VALMIRE\", 2.8, -22, \"exit\", { action: \"transition\", to: \"millPath\", spawn: { x: 40, z: 100, yaw: 0 } }),\n      m1Target(\"well\", \"EXAMINER LE PUITS\"",
    suite: "restoration",
    expected: "obsolete-target-absent-exit-path"
  },
  {
    id: "chandelier-chapelle-reintroduit",
    file: contentFile,
    from: "      Object.freeze({ x: -211.34, z: 7, r: 0.70, kind: \"crate\", yaw: Math.PI / 2 })",
    to: "      Object.freeze({ x: -211.34, z: 7, r: 0.70, kind: \"crate\", yaw: Math.PI / 2 }),\n      Object.freeze({ x: -191, z: 7, r: 0.49, kind: \"candles\" })",
    suite: "restoration",
    expected: "chapel-has-no-candle-obstacle"
  }
];

const checks = [];
function check(name, ok, details = null) {
  checks.push({ name, ok: Boolean(ok), details });
}
function portableText(value, temporary = "") {
  let text = String(value || "");
  if (temporary) text = text.split(temporary).join("<temporary>");
  return text.split(root).join("<root>").replace(/\/tmp\/gallia-m1-feedback-[A-Za-z0-9_-]+/g, "<temporary>");
}
function execute(cwd, suite, report) {
  const relative = suite === "main" ? mainTest : restorationTest;
  const args = suite === "main" ? [path.join(cwd, relative), report] : [path.join(cwd, relative)];
  const result = spawnSync(process.execPath, args, {
    cwd,
    env: Object.assign({}, process.env, suite === "restoration" ? { MISSION1_REPORT: report } : {}),
    encoding: "utf8",
    timeout: 120000
  });
  let data = null;
  try { data = JSON.parse(fs.readFileSync(report, "utf8")); } catch (error) {}
  return { result, data };
}
function detected(executed, mutant) {
  if (executed.result.status === 0 || !executed.data || executed.data.status !== "FAIL") return false;
  if (mutant.suite === "main") {
    return Array.isArray(executed.data.results) && executed.data.results.some((entry) => !entry.ok && entry.name === mutant.expected);
  }
  return Array.isArray(executed.data.checks) && executed.data.checks.some((entry) => !entry.ok && entry.name === mutant.expected);
}
function failureNames(executed, suite) {
  if (!executed.data) return [];
  const entries = suite === "main" ? executed.data.results : executed.data.checks;
  return Array.isArray(entries) ? entries.filter((entry) => !entry.ok).map((entry) => entry.name) : [];
}

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-m1-feedback-controls-"));
try {
  for (const suite of ["main", "restoration"]) {
    const report = path.join(temporaryRoot, `control-${suite}.json`);
    const control = execute(root, suite, report);
    check(`temoin-${suite}-passe`, control.result.status === 0 && control.data && control.data.status === "PASS_SOFTWARE_ONLY", {
      status: control.result.status,
      reportStatus: control.data && control.data.status,
      failures: failureNames(control, suite),
      stdout: portableText(control.result.stdout, temporaryRoot),
      stderr: portableText(control.result.stderr, temporaryRoot)
    });
  }
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}

const results = [];
for (const mutant of mutants) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-m1-feedback-mutant-"));
  try {
    fs.cpSync(root, temporary, { recursive: true });
    const filename = path.join(temporary, mutant.file);
    const source = fs.readFileSync(filename, "utf8");
    const unique = source.split(mutant.from).length === 2;
    check(`${mutant.id}-source-unique`, unique, { file: mutant.file });
    if (!unique) {
      check(`${mutant.id}-detecte`, false, "Mutation non appliquée");
      results.push({ id: mutant.id, detected: false });
      continue;
    }
    fs.writeFileSync(filename, source.replace(mutant.from, mutant.to));
    const report = path.join(temporary, "report.json");
    const executed = execute(temporary, mutant.suite, report);
    const found = detected(executed, mutant);
    check(`${mutant.id}-detecte`, found, {
      status: executed.result.status,
      expected: mutant.expected,
      failures: failureNames(executed, mutant.suite),
      stdout: portableText(executed.result.stdout, temporary),
      stderr: portableText(executed.result.stderr, temporary)
    });
    results.push({ id: mutant.id, detected: Boolean(found) });
  } catch (error) {
    check(`${mutant.id}-execution-sans-exception`, false, { message: error.message, stack: portableText(error.stack, temporary) });
    results.push({ id: mutant.id, detected: false });
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

const failed = checks.filter((entry) => !entry.ok);
const report = {
  schema: "gallia.m1-feedback-20261230-countertests.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: "PASS_SOFTWARE_ONLY",
  mutants: mutants.length,
  detected: results.filter((entry) => entry.detected).length,
  controls: 2,
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
  results,
  details: checks,
  countersAdditive: false,
  limits: ["Mutants jetables exécutés sous Node avec DOM et THREE simulés", "Aucun vrai navigateur, WebGL, écoute réelle ou playtest humain"]
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, detected: report.detected, mutants: report.mutants, checks: report.checks, passed: report.passed, failed: failed }, null, 2));
if (failed.length) process.exitCode = 1;
