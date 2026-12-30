"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "../..");
const sourceTest = path.join(__dirname, "test_handoff_envelope.js");
const reportPath = path.join(__dirname, "reports", "handoff-countertests.json");

const mutants = [
  {
    id: "runtime-validation-bypassed",
    file: "mission-2-40min/js/mission-2-core.js",
    from: 'if (runtimeErrors.length) throw new Error("Runtime de relais invalide : " + runtimeErrors.join(", "));',
    to: 'if (false) throw new Error("Runtime de relais invalide : " + runtimeErrors.join(", "));',
    expected: "Les relais enveloppé et runtime invalides sont tous refusés"
  },
  {
    id: "carried-runtime-ignored",
    file: "mission-2-40min/js/mission-2-runtime.js",
    from: "return initialize(next, next.position, handoff.runtime);",
    to: "return initialize(next, next.position);",
    expected: "Le runtime initialise les PV et fioles autoritaires des deux formes de relais"
  },
  {
    id: "current-mission1-runtime-not-forwarded",
    file: "mission-2-40min/js/mission-2-campaign.js",
    from: "const handoff = cloneHandoff(mission1.getCampaignHandoff(runtimeSave || currentMission1Runtime()));",
    to: "const handoff = cloneHandoff(mission1.getCampaignHandoff());",
    expected: "La campagne transmet explicitement les PV et fioles courants de la mission 1"
  },
  {
    id: "restart-does-not-refill",
    file: "mission-2-40min/js/mission-2-campaign.js",
    from: "runtime: { version: 1, hp: maxHp, maxHp, flasks: CONTENT.entry.flasks }",
    to: "runtime: { version: 1, hp: 1, maxHp, flasks: CONTENT.entry.flasks }",
    expected: "Redémarrer la mission 2 réinitialise la progression et recharge les ressources"
  }
];

function runTest(cwd, report) {
  const result = spawnSync(process.execPath, [path.join(cwd, "tests/mission-2-unified-20261229/test_handoff_envelope.js"), report], {
    cwd,
    encoding: "utf8",
    timeout: 120000
  });
  let data = null;
  try { data = JSON.parse(fs.readFileSync(report, "utf8")); } catch (error) {}
  return { result, data };
}

const checks = [];
function check(name, ok, details = null) {
  checks.push({ name, ok: Boolean(ok), details });
}

function portableText(value, temporary = "") {
  let text = String(value || "");
  if (temporary) text = text.split(temporary).join("<temporary>");
  return text.split(root).join("<root>").replace(/\/tmp\/gallia-[A-Za-z0-9_-]+/g, "<temporary>");
}

const originalReport = path.join(os.tmpdir(), `gallia-handoff-original-${process.pid}.json`);
const original = runTest(root, originalReport);
check("original-passe", original.result.status === 0 && original.data && original.data.status === "PASS", {
  status: original.result.status,
  stdout: portableText(original.result.stdout),
  stderr: portableText(original.result.stderr)
});

const results = [];
mutants.forEach((mutant) => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-handoff-mutant-"));
  try {
    fs.mkdirSync(path.join(temporary, "tests/mission-2-unified-20261229"), { recursive: true });
    fs.cpSync(path.join(root, "mission-2-40min"), path.join(temporary, "mission-2-40min"), { recursive: true });
    fs.copyFileSync(sourceTest, path.join(temporary, "tests/mission-2-unified-20261229/test_handoff_envelope.js"));
    const filename = path.join(temporary, mutant.file);
    const source = fs.readFileSync(filename, "utf8");
    check(`${mutant.id}-source-unique`, source.split(mutant.from).length === 2, { file: mutant.file });
    fs.writeFileSync(filename, source.replace(mutant.from, mutant.to));
    const report = path.join(temporary, "report.json");
    const executed = runTest(temporary, report);
    const expectedFailure = executed.data && executed.data.results.some((entry) => !entry.ok && entry.name === mutant.expected);
    const detected = executed.result.status !== 0 && executed.data && executed.data.status === "FAIL" && expectedFailure;
    check(`${mutant.id}-detecte`, detected, {
      status: executed.result.status,
      expected: mutant.expected,
      failures: executed.data ? executed.data.results.filter((entry) => !entry.ok).map((entry) => entry.name) : [],
      stdout: portableText(executed.result.stdout, temporary),
      stderr: portableText(executed.result.stderr, temporary)
    });
    results.push({ id: mutant.id, detected: Boolean(detected) });
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
  try { fs.rmSync(originalReport, { force: true }); } catch (error) {}
});

const failed = checks.filter((entry) => !entry.ok);
const report = {
  schema: "gallia.mission-2.handoff-countertests.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: "PASS_SOFTWARE_ONLY",
  mutants: mutants.length,
  detected: results.filter((entry) => entry.detected).length,
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
  results,
  details: checks,
  limits: ["Mutants jetables exécutés sous Node", "Aucun navigateur ou playtest humain"]
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, detected: report.detected, mutants: report.mutants, failed: failed }, null, 2));
if (failed.length) process.exitCode = 1;
