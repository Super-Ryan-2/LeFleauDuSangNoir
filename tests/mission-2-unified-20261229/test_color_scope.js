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

function nonManifestLines(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const manifestLines = lines.filter((line) => /^const DA_MANIFEST = /.test(line));
  if (manifestLines.length !== 1) throw new Error(`DA_MANIFEST doit apparaître une fois dans ${filePath}`);
  return lines.filter((line) => !/^const DA_MANIFEST = /.test(line));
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
  const canonical = new Set();
  for (const relative of baselinePaths) {
    const filePath = path.join(args.before, relative);
    check(fs.existsSync(filePath), `Fichier de baseline canonical absent : ${relative}`);
    if (fs.existsSync(filePath)) for (const color of colorsIn(fs.readFileSync(filePath, "utf8"))) canonical.add(color);
  }
  const files = [];
  const afterUnion = new Set();
  for (const relative of allowed) {
    const beforePath = path.join(args.before, relative);
    const afterPath = path.join(args.after, relative);
    check(fs.existsSync(afterPath), `Fichier du périmètre absent après : ${relative}`);
    if (!fs.existsSync(afterPath)) continue;
    const afterColors = colorsIn(fs.readFileSync(afterPath, "utf8"));
    for (const color of afterColors) afterUnion.add(color);
    const existedBefore = fs.existsSync(beforePath);
    const beforeColors = existedBefore ? colorsIn(fs.readFileSync(beforePath, "utf8")) : new Set();
    const added = existedBefore ? difference(afterColors, beforeColors) : difference(afterColors, canonical);
    const removed = existedBefore ? difference(beforeColors, afterColors) : [];
    check(added.length === 0, `Couleurs ajoutées hors baseline dans ${relative}: ${added.join(", ")}`);
    check(removed.length === 0, `Couleurs retirées dans ${relative}: ${removed.join(", ")}`);
    files.push({ path: relative, existedBefore, beforeColors: beforeColors.size, afterColors: afterColors.size, added, removed });
  }
  check(difference(afterUnion, canonical).length === 0, "Le périmètre après contient une couleur hors canonical.");
  check(difference(canonical, afterUnion).length === 0, "Le périmètre après a perdu une couleur du canonical.");
  const frozen = FROZEN.map((relative) => {
    const beforePath = path.join(args.before, relative);
    const afterPath = path.join(args.after, relative);
    const identical = fs.existsSync(beforePath) && fs.existsSync(afterPath) && sha256(beforePath) === sha256(afterPath);
    check(identical, `Fichier gelé modifié : ${relative}`);
    return { path: relative, identical, sha256: fs.existsSync(afterPath) ? sha256(afterPath) : null };
  });
  const helperIdenticalOutsideManifest = JSON.stringify(nonManifestLines(path.join(args.before, HELPER))) === JSON.stringify(nonManifestLines(path.join(args.after, HELPER)));
  check(helperIdenticalOutsideManifest, "standalone-helpers.js diffère hors de la ligne DA_MANIFEST.");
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
    files,
    frozen,
    helperNonManifestLinesIdentical: helperIdenticalOutsideManifest,
    normalization: "Hex 3/4/6/8 chiffres et rgb()/rgba() statiques normalisés en minuscules ; alpha opaque omise.",
    limits: "Analyse statique des littéraux sur la liste explicite et comparaison SHA-256 des fichiers gelés. Cela ne valide ni les couleurs calculées dynamiquement, ni les matériaux sous lanterne, ni un rendu navigateur ou GPU."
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
