"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const REPORT_PATH = process.env.MISSION2_SYNTAX_REPORT || path.join(__dirname, "reports", "syntax.json");
const HTML_FILES = ["LeFleauDuSangNoir.html", "LeFleauDuSangNoir-Mission1-30min.html"];
const CLASSIC_SCRIPTS = [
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
const MISSION2_SCRIPTS = [
  "mission-2-content.js",
  "mission-2-core.js",
  "mission-2-world.js",
  "mission-2-simulation.js",
  "mission-2-assets.js",
  "mission-2-audio.js",
  "mission-2-runtime.js",
  "mission-2-campaign.js"
].map((name) => `mission-2-40min/js/${name}`);
const EXPECTED_ORDER = [...CLASSIC_SCRIPTS.slice(0, -1), ...MISSION2_SCRIPTS, CLASSIC_SCRIPTS[CLASSIC_SCRIPTS.length - 1]];

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function scriptsIn(relativePath) {
  const html = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
  return Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)).map((match) => match[1]);
}

function javascriptFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return javascriptFiles(absolutePath);
    return entry.isFile() && entry.name.endsWith(".js") ? [path.relative(ROOT, absolutePath).split(path.sep).join("/")] : [];
  });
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

const htmlScripts = Object.fromEntries(HTML_FILES.map((file) => [file, scriptsIn(file)]));
const actualOrder = htmlScripts[HTML_FILES[0]];
const aliasOrder = htmlScripts[HTML_FILES[1]];
const classicOrder = actualOrder.filter((file) => CLASSIC_SCRIPTS.includes(file));
const mission2Order = actualOrder.filter((file) => MISSION2_SCRIPTS.includes(file));
const menuIndex = actualOrder.indexOf(CLASSIC_SCRIPTS[CLASSIC_SCRIPTS.length - 1]);
const mission2Indices = MISSION2_SCRIPTS.map((file) => actualOrder.indexOf(file));
const checks = {
  exactScriptOrder: JSON.stringify(actualOrder) === JSON.stringify(EXPECTED_ORDER),
  aliasScriptOrder: JSON.stringify(aliasOrder) === JSON.stringify(EXPECTED_ORDER),
  twelveClassicScriptsInRelativeOrder: classicOrder.length === 12 && JSON.stringify(classicOrder) === JSON.stringify(CLASSIC_SCRIPTS),
  eightMission2ScriptsInOrder: mission2Order.length === 8 && JSON.stringify(mission2Order) === JSON.stringify(MISSION2_SCRIPTS),
  mission2InsertedBeforeMenu: menuIndex === CLASSIC_SCRIPTS.length - 1 + MISSION2_SCRIPTS.length && mission2Indices.every((index, offset) => index === CLASSIC_SCRIPTS.length - 1 + offset),
  noDuplicateScripts: new Set(actualOrder).size === actualOrder.length,
  identicalHtmlEntrypoints: fs.readFileSync(path.join(ROOT, HTML_FILES[0])).equals(fs.readFileSync(path.join(ROOT, HTML_FILES[1])))
};
const syntaxFiles = Array.from(new Set([...javascriptFiles(ROOT), ...actualOrder, ...aliasOrder])).sort();
const syntaxResults = syntaxFiles.map(checkFile);
const syntaxPassed = syntaxResults.filter((result) => result.status === "PASS").length;

const report = {
  suite: "mission-2-unified-syntax-and-script-order-20261229",
  mode: "SOFTWARE_ONLY",
  status: syntaxPassed === syntaxFiles.length && Object.values(checks).every(Boolean) ? "PASS" : "FAIL",
  syntax: { passed: syntaxPassed, total: syntaxFiles.length, results: syntaxResults },
  html: { checks, actualScriptOrder: actualOrder, expectedScriptOrder: EXPECTED_ORDER },
  countersAdditive: false,
  limits: "Validation syntaxique Node et contrôle statique des deux points d’entrée. Aucun navigateur, WebGL, rendu, audio réel, performance ou playtest humain."
};

fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, syntax: `${syntaxPassed}/${syntaxFiles.length}`, checks }, null, 2));
if (report.status !== "PASS") process.exitCode = 1;
