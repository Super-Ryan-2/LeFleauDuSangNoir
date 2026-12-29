"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const DEFAULT_REPORT = path.join(__dirname, "reports", "non-regression.json");
const TESTED_ROOTS = [
  "LeFleauDuSangNoir-Mission1-30min.html",
  "mission-1-30min",
  "tests/r5/runtime-harness.js",
  "tests/village-moulin-20261228/test_village_moulin.js",
  "tests/sound-design-20261228/test_sound_design.js",
  "tests/pnj-fuyard-20261227/test_door_entry.js"
];

function parseArgs(argv) {
  const args = { candidate: ROOT, executionCopy: "", report: process.env.MISSION2_NONREG_REPORT || DEFAULT_REPORT };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--candidate") {
      args.candidate = argv[index + 1] || ROOT;
      index += 1;
    } else if (argv[index] === "--execution-copy") {
      args.executionCopy = argv[index + 1] || "";
      index += 1;
    } else if (argv[index] === "--report") {
      args.report = argv[index + 1] || DEFAULT_REPORT;
      index += 1;
    } else throw new Error(`Argument inconnu : ${argv[index]}`);
  }
  if (!args.executionCopy) throw new Error("--execution-copy est requis.");
  args.candidate = path.resolve(args.candidate);
  args.executionCopy = path.resolve(args.executionCopy);
  args.report = path.resolve(args.report);
  return args;
}

function walk(root, relative) {
  const absolute = path.join(root, relative);
  if (fs.statSync(absolute).isFile()) return [relative.split(path.sep).join("/")];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(relative, entry.name);
    return entry.isDirectory() ? walk(root, child) : [child.split(path.sep).join("/")];
  }).sort();
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function readReport(candidate, name) {
  return JSON.parse(fs.readFileSync(path.join(candidate, "tests/mission-2-20261229/reports", name), "utf8"));
}

let report;
let outputPath = process.env.MISSION2_NONREG_REPORT || DEFAULT_REPORT;
try {
  const args = parseArgs(process.argv.slice(2));
  outputPath = args.report;
  const files = TESTED_ROOTS.flatMap((entry) => walk(args.candidate, entry));
  const comparisons = files.map((relative) => {
    const candidateHash = sha256(path.join(args.candidate, relative));
    const copyHash = sha256(path.join(args.executionCopy, relative));
    return { path: relative, sha256: candidateHash, identical: candidateHash === copyHash };
  });
  const village = readReport(args.candidate, "village-moulin.json");
  const sound = readReport(args.candidate, "sound-design.json");
  const door = readReport(args.candidate, "door-entry.json");
  const identical = comparisons.every((entry) => entry.identical);
  const reportsPass = village.status === "PASS_SOFTWARE_ONLY" && village.failed === 0
    && sound.failed === 0 && sound.passed === sound.total
    && door.status === "PASS_SOFTWARE_ONLY" && door.error === null && door.checksPassed === door.checksTotal;
  report = {
    suite: "mission-1-non-regression-for-mission-2-20261229",
    mode: "SOFTWARE_ONLY",
    status: identical && reportsPass ? "PASS_SOFTWARE_ONLY" : "FAIL",
    executionCopy: "Copie jetable du candidat, sans écrasement des rapports historiques de mission 1.",
    roots: { candidate: "--candidate", executionCopy: "--execution-copy" },
    testedFilesIdenticalToCandidate: identical,
    comparedFiles: comparisons.length,
    comparisons,
    results: {
      villageMoulin: { status: village.status, passed: village.passed, total: village.total, failed: village.failed },
      soundDesign: { status: sound.failed ? "FAIL" : "PASS_SOFTWARE_ONLY", passed: sound.passed, total: sound.total, failed: sound.failed, realListening: sound.realListening },
      doorEntry: { status: door.status, passed: door.checksPassed, total: door.checksTotal, error: door.error }
    },
    countersAdditive: false,
    notRun: "Les harnais R3, R4 et R5 ne sont pas exécutés dans cette passe. Leur échec historique bloodViews n'est ni corrigé ni présenté comme un PASS.",
    limits: "Simulations Node sur les fichiers de mission 1 identiques au candidat. Aucun vrai navigateur, WebGL, écoute réelle, mesure de performance ou playtest humain."
  };
} catch (error) {
  report = {
    suite: "mission-1-non-regression-for-mission-2-20261229",
    mode: "SOFTWARE_ONLY",
    status: "FAIL",
    error: error.stack || String(error)
  };
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  status: report.status,
  comparedFiles: report.comparedFiles,
  identical: report.testedFilesIdenticalToCandidate,
  results: report.results,
  reportPath: outputPath
}, null, 2));
if (report.status === "FAIL") process.exitCode = 1;
