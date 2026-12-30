"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const REPORT = process.env.MISSION2_COLOR_REPORT || path.join(__dirname, "reports", "color-scope.json");
const CODE = /\.(?:html|css|js)$/;
const FROZEN = [
  "mission-1-30min/js/prologue-frames.js",
  "mission-1-30min/js/rodeur-system.js",
  "mission-1-30min/js/three.r128.min.js"
];
const HELPER = "mission-1-30min/js/standalone-helpers.js";
const PREFIX = "mission-1-30min/js/standalone-app-prefix.js";
const M2_ASSETS = "mission-2-40min/js/mission-2-assets.js";
const SCOPE_FILE = "tests/mission-2-unified-20261229/color-feedback-scope.json";
const NEUTRAL_WHITE = `#${"ffffff"}`;

function parseArgs(argv) {
  const args = { before: "", after: ROOT, allowlist: path.join(ROOT, "tests/mission-2-unified-20261229/candidate-paths.txt"), baselinePaths: path.join(__dirname, "color-baseline-paths.json"), report: REPORT };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--before") args.before = argv[++index] || "";
    else if (argument === "--after") args.after = argv[++index] || ROOT;
    else if (argument === "--allowlist") args.allowlist = argv[++index] || "";
    else if (argument === "--baseline-paths") args.baselinePaths = argv[++index] || "";
    else if (argument === "--report") args.report = argv[++index] || REPORT;
    else throw new Error(`Argument inconnu : ${argument}`);
  }
  if (!args.before) throw new Error("--before est requis.");
  for (const key of ["before", "after", "allowlist", "baselinePaths", "report"]) args[key] = path.resolve(args[key]);
  if (args.before === args.after) throw new Error("Les copies avant et après doivent être distinctes.");
  return args;
}

function readLines(filePath) {
  return fs.readFileSync(filePath, "utf8").split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
}

function hexByte(value) {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
}

function channel(value) {
  const text = String(value).trim();
  if (text.endsWith("%")) return Number(text.slice(0, -1)) * 2.55;
  return Number(text);
}

function alphaChannel(value) {
  const text = String(value).trim();
  return text.endsWith("%") ? Number(text.slice(0, -1)) / 100 : Number(text);
}

function normalizeColor(hex) {
  let value = hex.slice(1).toLowerCase();
  if (value.length === 3 || value.length === 4) value = value.split("").map((digit) => digit + digit).join("");
  if (value.length === 8 && value.endsWith("ff")) value = value.slice(0, 6);
  return `#${value}`;
}

function colorsIn(source) {
  const colors = new Set();
  const hexPattern = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g;
  for (const match of source.matchAll(hexPattern)) colors.add(normalizeColor(match[0]));
  const functional = /\b(rgba?)\(\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)%?)\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)%?)\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)%?)(?:\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)%?))?\s*\)/g;
  for (const match of source.matchAll(functional)) {
    const red = channel(match[2]);
    const green = channel(match[3]);
    const blue = channel(match[4]);
    if (![red, green, blue].every(Number.isFinite)) continue;
    let value = `#${hexByte(red)}${hexByte(green)}${hexByte(blue)}`;
    if (match[1].toLowerCase() === "rgba" || match[5] !== undefined) {
      const alpha = alphaChannel(match[5] === undefined ? "1" : match[5]);
      if (!Number.isFinite(alpha)) continue;
      const alphaByte = Math.max(0, Math.min(255, Math.round(alpha * 255)));
      if (alphaByte !== 255) value += hexByte(alphaByte);
    }
    colors.add(value);
  }
  return colors;
}

function sorted(set) {
  return [...set].sort();
}

function difference(left, right) {
  return sorted(new Set([...left].filter((value) => !right.has(value))));
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function withoutManifest(source, filePath) {
  const lines = source.split(/\r?\n/);
  const manifestLines = lines.filter((line) => /^const DA_MANIFEST = /.test(line));
  if (manifestLines.length !== 1) throw new Error(`DA_MANIFEST doit apparaître une fois dans ${filePath}`);
  return lines.filter((line) => !/^const DA_MANIFEST = /.test(line));
}

function colorSource(relative, source, filePath) {
  return relative === HELPER ? withoutManifest(source, filePath).join("\n") : source;
}

function normalizedLines(source) {
  return source.split(/\r?\n/).filter((line) => !/^const DA_MANIFEST = /.test(line)).map((line) => line.trim());
}

function addedLines(beforeSource, afterSource) {
  const remaining = new Map();
  for (const line of normalizedLines(beforeSource)) remaining.set(line, (remaining.get(line) || 0) + 1);
  const added = [];
  for (const line of normalizedLines(afterSource)) {
    const count = remaining.get(line) || 0;
    if (count > 0) remaining.set(line, count - 1);
    else added.push(line);
  }
  return added;
}

function sameMultiset(left, right) {
  const a = [...left].sort();
  const b = [...right].sort();
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function sameSet(left, right) {
  return left.length === right.length && [...left].sort().every((value, index) => value === [...right].sort()[index]);
}

function normalizeHelperFunction(lines, name, expectedNext) {
  const start = lines.findIndex((line) => line.startsWith(`function ${name}(`));
  if (start < 0) throw new Error(`Fonction helper absente: ${name}`);
  let end = -1;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^function\s+/.test(lines[index])) { end = index; break; }
  }
  if (end < 0) throw new Error(`Fin de fonction helper absente: ${name}`);
  const match = lines[end].match(/^function\s+([A-Za-z0-9_]+)/);
  if (!match || match[1] !== expectedNext) throw new Error(`Bloc helper inattendu entre ${name} et ${expectedNext}`);
  return [...lines.slice(0, start), `/* BLOC FEEDBACK RETIRÉ: ${name} */`, ...lines.slice(end)];
}

function comparableHelper(source, filePath) {
  let lines = withoutManifest(source, filePath);
  lines = normalizeHelperFunction(lines, "getGroundTexture", "getRoadTexture");
  lines = normalizeHelperFunction(lines, "getRoadTexture", "drawWindow");
  const heart = lines.findIndex((line) => line === "// END MISSION1 HEART RELIC DIGITIZED");
  const door = lines.findIndex((line) => line.startsWith("function getDoorTexture("));
  if (heart < 0 || door <= heart) throw new Error("Bornes du bloc de chapelle introuvables");
  const middle = lines.slice(heart + 1, door);
  const nonEmpty = middle.filter((line) => line.trim());
  const begin = middle.findIndex((line) => line === "// BEGIN MISSION1 CHAPEL FEEDBACK DIGITIZED");
  const end = middle.findIndex((line) => line === "// END MISSION1 CHAPEL FEEDBACK DIGITIZED");
  const exactFeedbackBlock = begin >= 0 && end > begin &&
    middle.filter((line) => line === "// BEGIN MISSION1 CHAPEL FEEDBACK DIGITIZED").length === 1 &&
    middle.filter((line) => line === "// END MISSION1 CHAPEL FEEDBACK DIGITIZED").length === 1 &&
    [...middle.slice(0, begin), ...middle.slice(end + 1)].every((line) => !line.trim());
  const normalizedMiddle = nonEmpty.length === 0 || exactFeedbackBlock ? ["// BLOC FEEDBACK CHAPELLE RETIRÉ"] : middle;
  return [...lines.slice(0, heart + 1), ...normalizedMiddle, ...lines.slice(door)];
}

const failures = [];
let checks = 0;
function check(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

let report;
let outputPath = REPORT;
try {
  const args = parseArgs(process.argv.slice(2));
  outputPath = args.report;
  const allowed = readLines(args.allowlist).filter((relative) => CODE.test(relative));
  const baselinePaths = JSON.parse(fs.readFileSync(args.baselinePaths, "utf8"));
  const scopePath = path.join(args.after, SCOPE_FILE);
  const scope = JSON.parse(fs.readFileSync(scopePath, "utf8"));
  const allowedGlobalRemovals = scope.allowedGlobalRemovals;
  const canonical = new Set();
  for (const relative of baselinePaths) {
    const filePath = path.join(args.before, relative);
    check(fs.existsSync(filePath), `Fichier de baseline canonical absent : ${relative}`);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      for (const color of colorsIn(colorSource(relative, raw, filePath))) canonical.add(color);
    }
  }
  const files = [];
  const afterUnion = new Set();
  for (const relative of allowed) {
    const beforePath = path.join(args.before, relative);
    const afterPath = path.join(args.after, relative);
    check(fs.existsSync(afterPath), `Fichier du périmètre absent après : ${relative}`);
    if (!fs.existsSync(afterPath)) continue;
    const existedBefore = fs.existsSync(beforePath);
    const beforeRaw = existedBefore ? fs.readFileSync(beforePath, "utf8") : "";
    const afterRaw = fs.readFileSync(afterPath, "utf8");
    const beforeColors = existedBefore ? colorsIn(colorSource(relative, beforeRaw, beforePath)) : new Set();
    const afterColors = colorsIn(colorSource(relative, afterRaw, afterPath));
    for (const color of afterColors) afterUnion.add(color);
    const added = existedBefore ? difference(afterColors, beforeColors) : difference(afterColors, canonical);
    const removed = existedBefore ? difference(beforeColors, afterColors) : [];
    const expectedAdded = existedBefore ? (scope.allowedAdditions[relative] || []) : [];
    const expectedRemoved = existedBefore ? (scope.allowedRemovals[relative] || []) : [];
    check(sameSet(added, expectedAdded), `Couleurs ajoutées non autorisées ou manquantes dans ${relative}: actual=${added.join(", ")}; expected=${expectedAdded.join(", ")}`);
    check(sameSet(removed, expectedRemoved), `Couleurs retirées non autorisées ou manquantes dans ${relative}: actual=${removed.join(", ")}; expected=${expectedRemoved.join(", ")}`);
    let controlledAddedLines = [];
    if (!relative.startsWith("tests/")) {
      const controlledColors = new Set([...(existedBefore ? difference(afterColors, beforeColors) : []), NEUTRAL_WHITE]);
      controlledAddedLines = addedLines(beforeRaw, afterRaw).filter((line) => [...colorsIn(line)].some((color) => controlledColors.has(color)));
      const expectedLines = scope.allowedNewColorLines[relative] || [];
      check(sameMultiset(controlledAddedLines, expectedLines), `Lignes de couleur ajoutées non autorisées dans ${relative}: actual=${JSON.stringify(controlledAddedLines)}; expected=${JSON.stringify(expectedLines)}`);
    }
    files.push({ path: relative, existedBefore, beforeColors: beforeColors.size, afterColors: afterColors.size, added, removed, expectedAdded, expectedRemoved, controlledAddedLines });
  }
  const globalAdded = difference(afterUnion, canonical);
  const globalRemoved = difference(canonical, afterUnion);
  check(globalAdded.length === 0, `Le périmètre après contient des couleurs hors canonical: ${globalAdded.join(", ")}`);
  check(sameSet(globalRemoved, allowedGlobalRemovals), `Couleurs canonical perdues hors lot autorisé: actual=${globalRemoved.join(", ")}; expected=${allowedGlobalRemovals.join(", ")}`);
  const frozen = FROZEN.map((relative) => {
    const beforePath = path.join(args.before, relative);
    const afterPath = path.join(args.after, relative);
    const identical = fs.existsSync(beforePath) && fs.existsSync(afterPath) && sha256(beforePath) === sha256(afterPath);
    check(identical, `Fichier gelé modifié : ${relative}`);
    return { path: relative, identical, sha256: fs.existsSync(afterPath) ? sha256(afterPath) : null };
  });
  const helperBeforePath = path.join(args.before, HELPER);
  const helperAfterPath = path.join(args.after, HELPER);
  const helperIdenticalOutsideFeedbackBlocks = JSON.stringify(comparableHelper(fs.readFileSync(helperBeforePath, "utf8"), helperBeforePath)) === JSON.stringify(comparableHelper(fs.readFileSync(helperAfterPath, "utf8"), helperAfterPath));
  check(helperIdenticalOutsideFeedbackBlocks, "standalone-helpers.js diffère hors de DA_MANIFEST, getGroundTexture, getRoadTexture et du bloc borné MISSION1 CHAPEL FEEDBACK DIGITIZED.");
  report = {
    suite: "mission-2-unified-color-scope-20261229",
    mode: "SOFTWARE_ONLY",
    status: failures.length ? "FAIL" : "PASS_SOFTWARE_ONLY",
    complete: failures.length === 0,
    checks,
    failures,
    canonicalBaselinePaths: baselinePaths,
    canonicalColors: canonical.size,
    scopedCodeFiles: files.length,
    afterUnionColors: afterUnion.size,
    globalAdded,
    globalRemoved,
    allowedGlobalRemovals,
    scopeFile: SCOPE_FILE,
    files,
    frozen,
    helperNonManifestLinesIdentical: helperIdenticalOutsideFeedbackBlocks,
    helperOutsideFeedbackBlocksIdentical: helperIdenticalOutsideFeedbackBlocks,
    neutralWhiteLines: scope.allowedNewColorLines,
    normalization: "Hex 3/4/6/8 chiffres et rgb()/rgba() statiques normalisés en minuscules ; alpha opaque omise. DA_MANIFEST est exclu du scan helper et validé séparément par test_da_manifest.js.",
    limits: "Analyse statique des littéraux sur la liste explicite, diff de lignes pour les couleurs contrôlées et comparaison SHA-256 des fichiers gelés. Cela ne valide ni les couleurs calculées dynamiquement, ni les matériaux sous lanterne, ni un rendu navigateur ou GPU."
  };
} catch (error) {
  report = {
    suite: "mission-2-unified-color-scope-20261229",
    mode: "SOFTWARE_ONLY",
    status: "FAIL",
    complete: false,
    checks,
    failures: [...failures, error.stack || String(error)]
  };
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, checks: report.checks, canonicalColors: report.canonicalColors, scopedCodeFiles: report.scopedCodeFiles, failures: report.failures, reportPath: outputPath }, null, 2));
if (report.status === "FAIL") process.exitCode = 1;
