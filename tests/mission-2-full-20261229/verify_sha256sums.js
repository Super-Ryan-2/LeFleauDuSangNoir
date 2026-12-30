"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const sumsPath = path.join(ROOT, "SHA256SUMS.txt");
const outputPath = process.env.MISSION2_SHA_REPORT || path.join(__dirname, "reports", "sha256sums.json");
const allowlistPath = path.join(ROOT, "tests/mission-2-unified-20261229/candidate-paths.txt");
const GENERATED_REPORT = /^tests\/mission-2-[^/]+\/reports\//;
const ALLOWED_MISSING = [
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Boss.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Combat.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Exploration.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_M01_Valmire_Rite.wav",
  "assets/audio/Gallia_Valmire_Music/GAL_Prologue_Sous_Titres.wav"
];

const lines = fs.readFileSync(sumsPath, "utf8").split(/\r?\n/).filter(Boolean);
const entries = lines.map((line) => {
  const match = line.match(/^([0-9a-f]{64})  \.\/(.+)$/);
  if (!match) throw new Error("Ligne SHA-256 invalide : " + line);
  return { expected: match[1], path: match[2] };
});
const allowlist = fs.readFileSync(allowlistPath, "utf8").split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
const requiredEntries = allowlist.filter((relative) => relative !== "SHA256SUMS.txt" && !GENERATED_REPORT.test(relative));
const entryPaths = entries.map((entry) => entry.path);
const entryPathSet = new Set(entryPaths);
const duplicateEntries = [...new Set(entryPaths.filter((relative, index) => entryPaths.indexOf(relative) !== index))].sort();
const requiredMissingEntries = requiredEntries.filter((relative) => !entryPathSet.has(relative)).sort();
const missingLocalEntries = [];
const mismatchedEntries = [];
let verifiedPresentEntries = 0;
for (const entry of entries) {
  const absolute = path.join(ROOT, entry.path);
  if (!fs.existsSync(absolute)) {
    missingLocalEntries.push(entry.path);
    continue;
  }
  const actual = crypto.createHash("sha256").update(fs.readFileSync(absolute)).digest("hex");
  if (actual !== entry.expected) mismatchedEntries.push({ path: entry.path, expected: entry.expected, actual });
  else verifiedPresentEntries += 1;
}
const selfReferences = entries.filter((entry) => entry.path === "SHA256SUMS.txt").map((entry) => entry.path);
const generatedReportEntries = entries.filter((entry) => GENERATED_REPORT.test(entry.path)).map((entry) => entry.path);
const unexpectedMissingLocalEntries = missingLocalEntries.filter((relative) => !ALLOWED_MISSING.includes(relative)).sort();
const mission2SourceEntries = entries.filter((entry) => /^(?:mission-2-40min\/|tests\/mission-2-[^/]+\/)/.test(entry.path) && !GENERATED_REPORT.test(entry.path)).length;
const valid = mismatchedEntries.length === 0 && selfReferences.length === 0 && generatedReportEntries.length === 0
  && duplicateEntries.length === 0 && requiredMissingEntries.length === 0 && unexpectedMissingLocalEntries.length === 0;
const report = {
  suite: "mission-2-full-sha256sums-20261229",
  mode: "SOFTWARE_ONLY",
  status: !valid ? "FAIL" : missingLocalEntries.length ? "PASS_PARTIAL_SOFTWARE_ONLY" : "PASS",
  entriesTotal: entries.length,
  verifiedPresentEntries,
  mission2SourceEntries,
  requiredCandidateEntries: requiredEntries.length,
  requiredMissingEntries,
  missingLocalEntries,
  allowedMissingLocalEntries: missingLocalEntries.filter((relative) => ALLOWED_MISSING.includes(relative)).sort(),
  unexpectedMissingLocalEntries,
  mismatchedEntries,
  duplicateEntries,
  selfReferences,
  generatedReportEntries,
  generatedMission2ReportsExcluded: generatedReportEntries.length === 0,
  limits: "Les empreintes des fichiers présents sont recalculées et les chemins sources de la liste candidate doivent être présents. Seuls les cinq gros WAV documentés peuvent être absents ; leurs blobs distants doivent être contrôlés séparément. Aucun navigateur, WebGL, audio réel ou playtest humain."
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, entries: entries.length, verified: verifiedPresentEntries, missing: missingLocalEntries.length, unexpectedMissing: unexpectedMissingLocalEntries, mismatched: mismatchedEntries.length, duplicates: duplicateEntries, requiredMissingEntries, mission2SourceEntries }, null, 2));
if (!valid) process.exitCode = 1;
