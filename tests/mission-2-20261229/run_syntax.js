"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const REPORT_PATH = process.env.MISSION2_SYNTAX_REPORT || path.join(__dirname, "reports", "syntax.json");
const MISSION2_FILES = [
  "mission-2-40min/js/mission-2-content.js",
  "mission-2-40min/js/mission-2-core.js",
  "mission-2-40min/js/mission-2-world.js",
  "mission-2-40min/js/mission-2-simulation.js",
  "mission-2-40min/js/mission-2-assets.js",
  "mission-2-40min/js/mission-2-audio.js",
  "mission-2-40min/js/mission-2-runtime.js",
  "mission-2-40min/js/mission-2-campaign.js",
  "tests/mission-2-20261229/test_core.js",
  "tests/mission-2-20261229/countertests.js",
  "tests/mission-2-20261229/preservation.js",
  "tests/mission-2-20261229/compare_nonreg.js",
  "tests/mission-2-20261229/run_syntax.js"
];
const EXPECTED_MISSION1_SCRIPTS = [
  "three.r128.min.js",
  "standalone-helpers.js",
  "prologue-frames.js",
  "standalone-app-prefix.js",
  "audio-system.js",
  "rodeur-system.js",
  "arrival-system.js",
  "village-interactions.js",
  "prologue-draw.js",
  "mission-1-content.js",
  "mission-1-system.js",
  "menu-prologue-init.js"
].map((name) => `mission-1-30min/js/${name}`);

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function checkFile(relativePath) {
  const absolutePath = path.join(ROOT, relativePath);
  const result = spawnSync(process.execPath, ["--check", absolutePath], { encoding: "utf8" });
  return {
    path: relativePath,
    status: result.status === 0 ? "PASS" : "FAIL",
    exitCode: result.status,
    sha256: sha256(absolutePath),
    stderr: result.stderr.trim(),
    error: result.error ? result.error.message : null
  };
}

const MISSION2_SCRIPTS = MISSION2_FILES.filter((file) => file.startsWith("mission-2-40min/js/"));
const HTML_FILES = ["LeFleauDuSangNoir.html", "LeFleauDuSangNoir-Mission1-30min.html"];
function scriptsIn(relativePath) {
  const html = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
  return Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)).map((match) => match[1]);
}
const unifiedScriptOrder = scriptsIn(HTML_FILES[0]);
const aliasScriptOrder = scriptsIn(HTML_FILES[1]);
const mission1Scripts = unifiedScriptOrder.filter((file) => EXPECTED_MISSION1_SCRIPTS.includes(file));
const mission2Scripts = unifiedScriptOrder.filter((file) => MISSION2_SCRIPTS.includes(file));
const classicOrderPreserved = JSON.stringify(mission1Scripts) === JSON.stringify(EXPECTED_MISSION1_SCRIPTS);
const mission2OrderPreserved = JSON.stringify(mission2Scripts) === JSON.stringify(MISSION2_SCRIPTS);
const identicalHtmlEntrypoints = fs.readFileSync(path.join(ROOT, HTML_FILES[0])).equals(fs.readFileSync(path.join(ROOT, HTML_FILES[1])));
const scriptOrderPreserved = classicOrderPreserved && mission2OrderPreserved && identicalHtmlEntrypoints
  && unifiedScriptOrder.length === EXPECTED_MISSION1_SCRIPTS.length + MISSION2_SCRIPTS.length
  && JSON.stringify(aliasScriptOrder) === JSON.stringify(unifiedScriptOrder);
const mission2Results = MISSION2_FILES.map(checkFile);
const mission1Results = mission1Scripts.map(checkFile);
const mission2Passed = mission2Results.filter((result) => result.status === "PASS").length;
const mission1Passed = mission1Results.filter((result) => result.status === "PASS").length;
const passed = mission2Passed === MISSION2_FILES.length
  && mission1Passed === EXPECTED_MISSION1_SCRIPTS.length
  && scriptOrderPreserved;

const report = {
  suite: "mission-2-syntax-and-mission-1-order-20261229",
  mode: "SOFTWARE_ONLY",
  status: passed ? "PASS" : "FAIL",
  mission2: {
    passed: mission2Passed,
    total: MISSION2_FILES.length,
    results: mission2Results
  },
  mission1: {
    passed: mission1Passed,
    total: EXPECTED_MISSION1_SCRIPTS.length,
    scriptOrderPreserved,
    classicOrderPreserved,
    mission2OrderPreserved,
    identicalHtmlEntrypoints,
    actualScriptOrder: mission1Scripts,
    expectedScriptOrder: EXPECTED_MISSION1_SCRIPTS,
    actualMission2ScriptOrder: mission2Scripts,
    expectedMission2ScriptOrder: MISSION2_SCRIPTS,
    unifiedScriptOrder,
    aliasScriptOrder,
    results: mission1Results
  },
  countersAdditive: false,
  limits: "Validation syntaxique Node et ordre statique des scripts. Aucun navigateur, WebGL, rendu, audio réel, performance ou playtest humain."
};

fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  status: report.status,
  mission2: `${mission2Passed}/${MISSION2_FILES.length}`,
  mission1: `${mission1Passed}/${EXPECTED_MISSION1_SCRIPTS.length}`,
  scriptOrderPreserved,
  reportPath: REPORT_PATH
}, null, 2));
if (!passed) process.exitCode = 1;
