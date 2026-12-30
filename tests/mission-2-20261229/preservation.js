"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const DEFAULT_REPORT = path.join(__dirname, "reports", "preservation.json");
const GENERATED_REPORT = /^tests\/mission-2-[^/]+\/reports\//;
const ALLOWED_MISSING_FROM_BOTH = [
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Boss.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Combat.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Exploration.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Rite.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_Prologue_Sous_Titres.wav"
];

function parseArgs(argv) {
  const args = { before: "", after: ROOT, allowlist: "", deletions: "", report: process.env.MISSION2_PRESERVATION_REPORT || DEFAULT_REPORT };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--before") args.before = argv[++index] || "";
    else if (argument === "--after") args.after = argv[++index] || ROOT;
    else if (argument === "--allowlist") args.allowlist = argv[++index] || "";
    else if (argument === "--deletions") args.deletions = argv[++index] || "";
    else if (argument === "--report") args.report = argv[++index] || DEFAULT_REPORT;
    else throw new Error(`Argument inconnu : ${argument}`);
  }
  if (!args.before) throw new Error("--before est requis.");
  args.before = path.resolve(args.before);
  args.after = path.resolve(args.after);
  args.report = path.resolve(args.report);
  args.allowlist = path.resolve(args.allowlist || path.join(args.after, "tests/mission-2-unified-20261229/candidate-paths.txt"));
  args.deletions = path.resolve(args.deletions || path.join(args.after, "tests/mission-2-unified-20261229/deleted-paths.txt"));
  if (args.before === args.after) throw new Error("Les copies avant et après doivent être distinctes.");
  return args;
}

function walk(root) {
  const files = [];
  function visit(relative) {
    const absolute = path.join(root, relative);
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      const child = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile() && !GENERATED_REPORT.test(child)) files.push(child);
    }
  }
  visit("");
  return files.sort();
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function readAllowlist(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
  for (const relative of lines) {
    if (path.isAbsolute(relative) || relative.split("/").includes("..") || relative.includes("\\")) {
      throw new Error(`Chemin d’allowlist invalide : ${relative}`);
    }
  }
  if (new Set(lines).size !== lines.length) throw new Error("L’allowlist contient des doublons.");
  return lines.sort();
}

function readSumPaths(root) {
  const filePath = path.join(root, "SHA256SUMS.txt");
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, "utf8").split(/\r?\n/).filter(Boolean).map((line) => {
    const match = line.match(/^[0-9a-f]{64}  \.\/(.+)$/);
    if (!match) throw new Error(`Ligne SHA-256 invalide dans ${filePath}`);
    return match[1];
  });
}

let report;
let outputPath = process.env.MISSION2_PRESERVATION_REPORT || DEFAULT_REPORT;
try {
  const args = parseArgs(process.argv.slice(2));
  outputPath = args.report;
  const allowedList = readAllowlist(args.allowlist);
  const allowedDeletionList = fs.existsSync(args.deletions) ? readAllowlist(args.deletions) : [];
  const allowed = new Set(allowedList);
  const allowedDeletions = new Set(allowedDeletionList);
  const overlappingPaths = allowedList.filter((relative) => allowedDeletions.has(relative));
  if (overlappingPaths.length > 0) throw new Error(`Chemins ambigus dans les allowlists: ${overlappingPaths.join(", ")}`);
  const beforeFiles = walk(args.before);
  const afterFiles = walk(args.after);
  const beforeSet = new Set(beforeFiles);
  const afterSet = new Set(afterFiles);
  const common = beforeFiles.filter((relative) => afterSet.has(relative));
  const changedCommonFiles = common.filter((relative) => sha256(path.join(args.before, relative)) !== sha256(path.join(args.after, relative)));
  const newFiles = afterFiles.filter((relative) => !beforeSet.has(relative));
  const deletedFiles = beforeFiles.filter((relative) => !afterSet.has(relative));
  const expected = new Set([...readSumPaths(args.after), ...beforeFiles, ...afterFiles]);
  const missingFromBoth = [...expected].filter((relative) => !beforeSet.has(relative) && !afterSet.has(relative) && !GENERATED_REPORT.test(relative)).sort();
  const unexpectedMissingFromBoth = missingFromBoth.filter((relative) => !ALLOWED_MISSING_FROM_BOTH.includes(relative));
  const unexpectedChangedFiles = changedCommonFiles.filter((relative) => !allowed.has(relative));
  const unexpectedNewFiles = newFiles.filter((relative) => !allowed.has(relative));
  const allowedDeletedFiles = deletedFiles.filter((relative) => allowedDeletions.has(relative));
  const unexpectedDeletedFiles = deletedFiles.filter((relative) => !allowedDeletions.has(relative));
  const unusedAllowedDeletions = allowedDeletionList.filter((relative) => !deletedFiles.includes(relative));
  const unchangedProtectedFiles = common.filter((relative) => !allowed.has(relative) && !changedCommonFiles.includes(relative));
  const failed = unexpectedChangedFiles.length > 0 || unexpectedNewFiles.length > 0 || unexpectedDeletedFiles.length > 0 || unusedAllowedDeletions.length > 0 || unexpectedMissingFromBoth.length > 0;
  const partial = missingFromBoth.length > 0;
  report = {
    suite: "mission-2-unified-preservation-20261229",
    mode: "SOFTWARE_ONLY",
    status: failed ? "FAIL" : partial ? "PASS_PARTIAL_SOFTWARE_ONLY" : "PASS_SOFTWARE_ONLY",
    complete: !partial && !failed,
    before: "--before",
    after: "--after",
    allowlist: "--allowlist",
    deletionsAllowlist: fs.existsSync(args.deletions) ? "--deletions" : null,
    allowedPaths: allowedList.length,
    allowedDeletionPaths: allowedDeletionList.length,
    comparedCommonFiles: common.length,
    unchangedProtectedFiles: unchangedProtectedFiles.length,
    allowedChangedFiles: changedCommonFiles.filter((relative) => allowed.has(relative)),
    unexpectedChangedFiles,
    allowedNewFiles: newFiles.filter((relative) => allowed.has(relative)),
    unexpectedNewFiles,
    deletedFiles,
    allowedDeletedFiles,
    unexpectedDeletedFiles,
    unusedAllowedDeletions,
    missingFromBoth,
    allowedMissingFromBoth: missingFromBoth.filter((relative) => ALLOWED_MISSING_FROM_BOTH.includes(relative)),
    unexpectedMissingFromBoth,
    generatedMission2ReportsExcluded: true,
    deletionPolicy: "Seules les suppressions explicitement listées dans deleted-paths.txt et réellement effectuées sont autorisées ; toute autre suppression ou allowance inutilisée est refusée.",
    limits: "Comparaison SHA-256 de deux copies locales contre une allowlist explicite. Les cinq gros WAV absents des deux copies restent à vérifier par leurs blobs distants. Aucun navigateur, WebGL, audio réel ou playtest humain."
  };
} catch (error) {
  report = {
    suite: "mission-2-unified-preservation-20261229",
    mode: "SOFTWARE_ONLY",
    status: "FAIL",
    complete: false,
    error: error.stack || String(error)
  };
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  status: report.status,
  comparedCommonFiles: report.comparedCommonFiles,
  unchangedProtectedFiles: report.unchangedProtectedFiles,
  allowedChanged: report.allowedChangedFiles && report.allowedChangedFiles.length,
  unexpectedChanged: report.unexpectedChangedFiles,
  allowedNew: report.allowedNewFiles && report.allowedNewFiles.length,
  unexpectedNew: report.unexpectedNewFiles,
  deleted: report.deletedFiles,
  allowedDeleted: report.allowedDeletedFiles,
  unexpectedDeleted: report.unexpectedDeletedFiles,
  unusedAllowedDeletions: report.unusedAllowedDeletions,
  missingFromBoth: report.missingFromBoth,
  unexpectedMissingFromBoth: report.unexpectedMissingFromBoth,
  error: report.error,
  reportPath: outputPath
}, null, 2));
if (report.status === "FAIL") process.exitCode = 1;
