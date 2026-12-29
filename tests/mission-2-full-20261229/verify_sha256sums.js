"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const sumsPath = path.join(ROOT, "SHA256SUMS.txt");
const outputPath = process.env.MISSION2_SHA_REPORT || path.join(__dirname, "reports", "sha256sums.json");
const lines = fs.readFileSync(sumsPath, "utf8").split(/\r?\n/).filter(Boolean);
const entries = lines.map((line) => {
  const match = line.match(/^([0-9a-f]{64})  \.\/(.+)$/);
  if (!match) throw new Error("Ligne SHA-256 invalide : " + line);
  return { expected: match[1], path: match[2] };
});
const missingLocalEntries = [];
const mismatchedEntries = [];
let verifiedPresentEntries = 0;
entries.forEach((entry) => {
  const absolute = path.join(ROOT, entry.path);
  if (!fs.existsSync(absolute)) {
    missingLocalEntries.push(entry.path);
    return;
  }
  const actual = crypto.createHash("sha256").update(fs.readFileSync(absolute)).digest("hex");
  if (actual !== entry.expected) mismatchedEntries.push({ path: entry.path, expected: entry.expected, actual });
  else verifiedPresentEntries += 1;
});
const selfReferences = entries.filter((entry) => entry.path === "SHA256SUMS.txt").map((entry) => entry.path);
const generatedReportEntries = entries.filter((entry) => /^tests\/mission-2-(?:full-)?20261229\/reports\//.test(entry.path)).map((entry) => entry.path);
const mission2SourceEntries = entries.filter((entry) => /^(?:mission-2-40min\/|tests\/mission-2-(?:full-)?20261229\/)/.test(entry.path) && !/^tests\/mission-2-(?:full-)?20261229\/reports\//.test(entry.path)).length;
const valid = mismatchedEntries.length === 0 && selfReferences.length === 0 && generatedReportEntries.length === 0;
const report = {
  suite: "mission-2-full-sha256sums-20261229",
  mode: "SOFTWARE_ONLY",
  status: !valid ? "FAIL" : missingLocalEntries.length ? "PASS_PARTIAL_SOFTWARE_ONLY" : "PASS",
  entriesTotal: entries.length,
  verifiedPresentEntries,
  mission2SourceEntries,
  missingLocalEntries,
  mismatchedEntries,
  selfReferences,
  generatedReportEntries,
  generatedMission2ReportsExcluded: generatedReportEntries.length === 0,
  limits: "Les empreintes des fichiers présents sont recalculées. Les fichiers absents de la copie locale ne sont pas déclarés vérifiés ; leurs arbres et blobs distants doivent être contrôlés séparément. Aucun navigateur, WebGL, audio réel ou playtest humain."
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, entries: entries.length, verified: verifiedPresentEntries, missing: missingLocalEntries.length, mismatched: mismatchedEntries.length, mission2SourceEntries }, null, 2));
if (!valid) process.exitCode = 1;
