"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const REPORT_PATH = process.env.MISSION2_PRESERVATION_REPORT || path.join(__dirname, "reports", "preservation.json");
const ALLOWED_CHANGED = new Set(["README.md", "SHA256SUMS.txt"]);
const ALLOWED_MISSION2_PREFIXES = ["mission-2-40min/", "tests/mission-2-20261229/", "tests/mission-2-full-20261229/"];
const ALLOWED_NEW_PREFIXES = ALLOWED_MISSION2_PREFIXES;
const EXCLUDED_NEW_PREFIXES = ["tests/mission-2-20261229/reports/", "tests/mission-2-full-20261229/reports/"];

function isAllowedMission2Change(relativePath) {
  return ALLOWED_CHANGED.has(relativePath) || ALLOWED_MISSION2_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
}

function parseArgs(argv) {
  const args = { before: process.env.LEFLEAU_BASELINE_DIR || "", after: ROOT };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--before") {
      args.before = argv[index + 1] || "";
      index += 1;
    } else if (argv[index] === "--after") {
      args.after = argv[index + 1] || ROOT;
      index += 1;
    } else if (argv[index] === "--report") {
      process.env.MISSION2_PRESERVATION_REPORT = argv[index + 1] || REPORT_PATH;
      index += 1;
    } else throw new Error(`Argument inconnu : ${argv[index]}`);
  }
  if (!args.before) throw new Error("--before ou LEFLEAU_BASELINE_DIR est requis.");
  args.before = path.resolve(args.before);
  args.after = path.resolve(args.after);
  return args;
}

function relativeName(root, filePath) {
  return path.relative(root, filePath).split(path.sep).join("/");
}

function walk(root) {
  const files = new Map();
  function visit(directory) {
    const entries = fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === ".git" || entry.name === "__pycache__" || entry.name.endsWith(".pyc")) continue;
      const absolutePath = path.join(directory, entry.name);
      const relativePath = relativeName(root, absolutePath);
      if (EXCLUDED_NEW_PREFIXES.some((prefix) => relativePath.startsWith(prefix))) continue;
      if (entry.isDirectory()) visit(absolutePath);
      else files.set(relativePath, absolutePath);
    }
  }
  visit(root);
  return files;
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function listedFilesMissingFromBoth(beforeRoot, afterRoot) {
  const sumsPath = path.join(beforeRoot, "SHA256SUMS.txt");
  if (!fs.existsSync(sumsPath)) return [];
  return fs.readFileSync(sumsPath, "utf8").split(/\r?\n/).reduce((missing, line) => {
    const match = line.match(/^[0-9a-f]{64}  \.\/(.+)$/);
    if (!match) return missing;
    const relativePath = match[1];
    if (!fs.existsSync(path.join(beforeRoot, relativePath)) && !fs.existsSync(path.join(afterRoot, relativePath))) {
      missing.push(relativePath);
    }
    return missing;
  }, []);
}

let report;
try {
  const args = parseArgs(process.argv.slice(2));
  const before = walk(args.before);
  const after = walk(args.after);
  const beforePaths = Array.from(before.keys()).sort();
  const afterPaths = Array.from(after.keys()).sort();
  const commonPaths = beforePaths.filter((filePath) => after.has(filePath));
  const changedCommonFiles = commonPaths.filter((filePath) => sha256(before.get(filePath)) !== sha256(after.get(filePath)));
  const newFiles = afterPaths.filter((filePath) => !before.has(filePath));
  const deletedFiles = beforePaths.filter((filePath) => !after.has(filePath));
  const unexpectedChanges = [];
  changedCommonFiles.forEach((filePath) => {
    if (!isAllowedMission2Change(filePath)) unexpectedChanges.push({ type: "modified", path: filePath });
  });
  newFiles.forEach((filePath) => {
    if (!ALLOWED_NEW_PREFIXES.some((prefix) => filePath.startsWith(prefix))) {
      unexpectedChanges.push({ type: "added", path: filePath });
    }
  });
  deletedFiles.forEach((filePath) => unexpectedChanges.push({ type: "deleted", path: filePath }));
  const protectedCommonFiles = commonPaths.filter((filePath) => !isAllowedMission2Change(filePath));
  const protectedChanges = changedCommonFiles.filter((filePath) => !isAllowedMission2Change(filePath));
  const missingFromBothCopies = listedFilesMissingFromBoth(args.before, args.after);
  const preserved = unexpectedChanges.length === 0 && protectedChanges.length === 0;
  report = {
    suite: "mission-2-preservation-20261229",
    mode: "SOFTWARE_ONLY",
    status: !preserved ? "FAIL" : (missingFromBothCopies.length ? "PASS_PARTIAL_SOFTWARE_ONLY" : "PASS"),
    roots: { before: "--before", after: "--after" },
    baselineFiles: beforePaths.length,
    candidateFiles: afterPaths.length,
    commonFiles: commonPaths.length,
    unchangedCommonFiles: commonPaths.length - changedCommonFiles.length,
    changedCommonFiles,
    allowedChangedFiles: Array.from(ALLOWED_CHANGED),
    allowedMission2Prefixes: ALLOWED_MISSION2_PREFIXES,
    newFiles,
    deletedFiles,
    protectedCommonFiles: protectedCommonFiles.length,
    protectedChanges,
    unexpectedChanges,
    generatedReportsExcludedFromComparison: EXCLUDED_NEW_PREFIXES,
    missingFromBothCopies,
    limits: [
      "Comparaison octet par octet des fichiers présents dans les deux copies, hors rapports générés de mission 2, .git et __pycache__.",
      "Les fichiers listés absents des deux copies ne sont pas comptés comme supprimés ni comme vérifiés ; leurs blobs distants doivent être contrôlés séparément.",
      "Aucun navigateur, WebGL, rendu, audio réel, performance ou playtest humain."
    ]
  };
} catch (error) {
  report = {
    suite: "mission-2-preservation-20261229",
    mode: "SOFTWARE_ONLY",
    status: "FAIL",
    error: error.stack || String(error)
  };
}

const outputPath = path.resolve(process.env.MISSION2_PRESERVATION_REPORT || REPORT_PATH);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  status: report.status,
  unchangedCommonFiles: report.unchangedCommonFiles,
  commonFiles: report.commonFiles,
  changedCommonFiles: report.changedCommonFiles,
  newFiles: report.newFiles && report.newFiles.length,
  deletedFiles: report.deletedFiles,
  unexpectedChanges: report.unexpectedChanges,
  missingFromBothCopies: report.missingFromBothCopies && report.missingFromBothCopies.length,
  reportPath: outputPath
}, null, 2));
if (report.status === "FAIL") process.exitCode = 1;
