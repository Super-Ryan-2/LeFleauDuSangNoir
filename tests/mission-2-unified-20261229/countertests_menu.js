"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const MUTANTS = require("./menu-mutants.js");

const ROOT = path.resolve(__dirname, "../..");
const TEST = path.join(__dirname, "test_menu_integration.js");
const REPORT = process.env.MISSION2_MENU_COUNTERTEST_REPORT || path.join(__dirname, "reports", "menu-countertests.json");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-menu-countertests-"));
const details = [];

function execute(filter, mutantName, reportPath) {
  const env = Object.assign({}, process.env, {
    MISSION2_MENU_FILTER: filter,
    MISSION2_MENU_MUTANT: mutantName || ""
  });
  const result = spawnSync(process.execPath, [TEST, reportPath], {
    cwd: ROOT,
    env,
    encoding: "utf8",
    timeout: 120000
  });
  let report = null;
  try { report = JSON.parse(fs.readFileSync(reportPath, "utf8")); } catch (error) {}
  return { result, report };
}

function failureNames(report) {
  return report && Array.isArray(report.results)
    ? report.results.filter((entry) => !entry.ok).map((entry) => entry.name)
    : [];
}

try {
  MUTANTS.forEach((mutant, index) => {
    const controlPath = path.join(temporary, `control-${index}.json`);
    const mutantPath = path.join(temporary, `mutant-${index}.json`);
    const control = execute(mutant.expectedTest, "", controlPath);
    const controlFailureNames = failureNames(control.report);
    const controlOk = control.result.status === 0
      && control.report
      && control.report.status === "PASS"
      && control.report.mutant === null
      && control.report.tests === 1
      && control.report.passed === 1
      && control.report.failed === 0
      && control.report.results[0].name.includes(mutant.expectedTest);
    details.push({
      name: `${mutant.name}: témoin non muté`,
      ok: Boolean(controlOk),
      exitCode: control.result.status,
      reportStatus: control.report && control.report.status,
      checks: control.report && control.report.checks,
      failures: controlFailureNames,
      error: control.result.error && control.result.error.message,
      stderr: control.result.stderr && control.result.stderr.trim()
    });

    const executed = execute(mutant.expectedTest, mutant.name, mutantPath);
    const failures = failureNames(executed.report);
    const expectedFailure = failures.some((name) => name.includes(mutant.expectedTest));
    const detected = executed.result.status !== 0
      && executed.report
      && executed.report.status === "FAIL"
      && executed.report.mutant === mutant.name
      && expectedFailure;
    details.push({
      name: `${mutant.name}: mutant détecté par le test attendu`,
      ok: Boolean(detected),
      expectedTest: mutant.expectedTest,
      exitCode: executed.result.status,
      reportStatus: executed.report && executed.report.status,
      checks: executed.report && executed.report.checks,
      failures,
      error: executed.result.error && executed.result.error.message,
      stderr: executed.result.stderr && executed.result.stderr.trim()
    });
  });
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const failed = details.filter((entry) => !entry.ok);
const detected = details.filter((entry) => entry.name.endsWith("mutant détecté par le test attendu") && entry.ok).length;
const report = {
  schema: "gallia.mission-2.menu-countertests.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: failed.length ? "FAIL_SOFTWARE_ONLY" : "PASS_SOFTWARE_ONLY",
  mutants: MUTANTS.length,
  detected,
  controls: MUTANTS.length,
  checks: details.length,
  passed: details.length - failed.length,
  failed: failed.length,
  results: MUTANTS.map((mutant, index) => ({
    name: mutant.name,
    expectedTest: mutant.expectedTest,
    controlPassed: details[index * 2].ok,
    detected: details[index * 2 + 1].ok
  })),
  details,
  limits: [
    "Chaque témoin non muté et chaque mutant sont exécutés sous Node avec les vrais scripts M1/M2 et THREE r128.",
    "DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio sont simulés; les mutants sont appliqués uniquement en mémoire.",
    "Aucun navigateur, GPU, rendu WebGL réel, écoute, mesure de performance ou playtest humain validé."
  ]
};
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n");
console.log(`${report.status}: ${detected}/${MUTANTS.length} mutants détectés, ${report.passed}/${report.checks} contrôles; rapport=${REPORT}`);
if (failed.length) {
  console.log(JSON.stringify(failed, null, 2));
  process.exitCode = 1;
}
