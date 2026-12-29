"use strict";

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const TEST_PATH = path.join(__dirname, "test_core.js");
const CONTENT_PATH = path.join(ROOT, "mission-2-40min/js/mission-2-content.js");
const CORE_PATH = path.join(ROOT, "mission-2-40min/js/mission-2-core.js");
const ORIGINAL = {
  content: fs.readFileSync(CONTENT_PATH, "utf8"),
  core: fs.readFileSync(CORE_PATH, "utf8")
};

const MUTANTS = [
  {
    name: "course-revenue-a-la-marche",
    file: "content",
    from: "runSpeed: 4.6",
    to: "runSpeed: 2.4",
    expected: "course automatique après la récompense"
  },
  {
    name: "double-saut-a-4-4",
    file: "content",
    from: "doubleImpulse: 5.8",
    to: "doubleImpulse: 4.4",
    expected: "double saut canonique après la récompense"
  },
  {
    name: "memoire-entree-supprimee",
    file: "content",
    from: "inputBuffer: 0.15",
    to: "inputBuffer: 0",
    expected: "saut simple annoncé sans impulsion inventée"
  },
  {
    name: "dash-six-metres",
    file: "content",
    from: "distance: 7,",
    to: "distance: 6,",
    expected: "distance de dash plafonnée à sept mètres"
  },
  {
    name: "cooldown-dash-supprime",
    file: "content",
    from: "totalCooldown: 0.97",
    to: "totalCooldown: 0.22",
    expected: "récupération du dash avant réutilisation"
  },
  {
    name: "triple-saut-autorise",
    file: "core",
    from: "state.airJumpsUsed < CONTENT.jump.maxAirJumps",
    to: "state.airJumpsUsed < CONTENT.jump.maxAirJumps + 1",
    expected: "aucun triple saut"
  },
  {
    name: "mur-recharge-le-double-saut",
    file: "core",
    from: "    state.wallContact = Boolean(contact && contact.wallContact);",
    to: "    state.wallContact = Boolean(contact && contact.wallContact);\n    if (state.wallContact) state.airJumpsUsed = 0;",
    expected: "un mur ne recharge pas le double saut"
  },
  {
    name: "sol-ne-recharge-plus",
    file: "core",
    from: "      state.grounded = true;\n      state.airJumpsUsed = 0;\n      state.coyoteRemaining = CONTENT.jump.coyoteTime;",
    to: "      state.grounded = true;\n      state.coyoteRemaining = CONTENT.jump.coyoteTime;",
    expected: "le sol recharge le double saut"
  },
  {
    name: "direction-dash-analogique-non-normalisee",
    file: "core",
    from: "const directionLength = Math.hypot(direction.x, direction.z);",
    to: "const directionLength = 1;",
    expected: "dash analogique conserve la distance canonique"
  },
  {
    name: "direction-dash-perdue",
    file: "core",
    from: "    const dx = state.direction.x * distance;",
    to: "    const dx = 0;",
    expected: "direction du dash verrouillée pendant la ruée"
  },
  {
    name: "rite-sans-reliquaire",
    file: "core",
    from: "    if (!state.flags.chapelReliquaryActivated) return { ok: false, reason: \"reliquary-required\" };",
    to: "    if (false) return { ok: false, reason: \"reliquary-required\" };",
    expected: "rite refusé sans activation du reliquaire"
  },
  {
    name: "recompense-sans-rite",
    file: "core",
    from: "    if (state.ritualStep !== CONTENT.reward.ritualStep || !state.completedRites.includes(CONTENT.reward.riteId)) {",
    to: "    if (false) {",
    expected: "récompense refusée avant le rite"
  },
  {
    name: "validation-ordre-recompense-supprimee",
    file: "core",
    from: "      if (data.capabilities.run === true && data.ritualStep !== CONTENT.reward.ritualStep) errors.push(\"capabilities.rewardOrder\");",
    to: "      if (false) errors.push(\"capabilities.rewardOrder\");",
    expected: "récompense sauvegardée avant le rite refusée"
  },
  {
    name: "normalisation-diagonale-supprimee",
    file: "core",
    from: "    const scale = length / rawLength;",
    to: "    const scale = 1;",
    expected: "entrée directionnelle normalisée"
  }
];

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function relativeToRoot(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join("/");
}

function run(contentPath, corePath) {
  const env = { ...process.env, MISSION2_CONTENT_PATH: contentPath, MISSION2_CORE_PATH: corePath };
  delete env.MISSION2_REPORT_PATH;
  const result = spawnSync(process.execPath, [TEST_PATH], { env, encoding: "utf8" });
  let report = null;
  try { report = JSON.parse(result.stdout); } catch (error) { report = null; }
  return { result, report };
}

const candidate = run(CONTENT_PATH, CORE_PATH);
const mutantResults = [];
let allDetected = candidate.result.status === 0 && candidate.report && candidate.report.status === "PASS";

for (const mutant of MUTANTS) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-m2-mutant-"));
  try {
    const contentPath = path.join(directory, "mission-2-content.js");
    const corePath = path.join(directory, "mission-2-core.js");
    const source = ORIGINAL[mutant.file];
    const occurrences = source.split(mutant.from).length - 1;
    if (occurrences !== 1) throw new Error(`Mutation ${mutant.name}: ${occurrences} occurrence(s) au lieu de une.`);
    const mutated = source.replace(mutant.from, mutant.to);
    fs.writeFileSync(contentPath, mutant.file === "content" ? mutated : ORIGINAL.content);
    fs.writeFileSync(corePath, mutant.file === "core" ? mutated : ORIGINAL.core);
    const execution = run(contentPath, corePath);
    const failureNames = execution.report && Array.isArray(execution.report.failures)
      ? execution.report.failures.map((failure) => failure.name)
      : [];
    const matched = failureNames.some((name) => name.includes(mutant.expected));
    const detected = execution.result.status !== 0 && matched;
    if (!detected) allDetected = false;
    mutantResults.push({
      name: mutant.name,
      expected: mutant.expected,
      detected,
      exitCode: execution.result.status,
      failureNames,
      stderr: execution.result.stderr.trim()
    });
  } catch (error) {
    allDetected = false;
    mutantResults.push({ name: mutant.name, expected: mutant.expected, detected: false, error: error.message });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

const detectedCount = mutantResults.filter((mutant) => mutant.detected).length;
const report = {
  suite: "mission-2-countertests-20261229",
  mode: "PASS_SOFTWARE_ONLY",
  status: allDetected && detectedCount === MUTANTS.length ? "PASS" : "FAIL",
  candidate: {
    status: candidate.result.status,
    reportStatus: candidate.report && candidate.report.status,
    tests: candidate.report && (candidate.report.tests || `${candidate.report.testsPassed}/${candidate.report.testsTotal}`),
    checks: candidate.report && (candidate.report.checks || `${candidate.report.checksPassed}/${candidate.report.checksTotal}`),
    stderr: candidate.result.stderr.trim()
  },
  mutantsTotal: MUTANTS.length,
  mutantsDetected: detectedCount,
  mutants: mutantResults,
  sources: {
    content: { path: relativeToRoot(CONTENT_PATH), sha256: sha256(CONTENT_PATH) },
    core: { path: relativeToRoot(CORE_PATH), sha256: sha256(CORE_PATH) },
    tests: { path: relativeToRoot(TEST_PATH), sha256: sha256(TEST_PATH) },
    countertests: { path: relativeToRoot(__filename), sha256: sha256(__filename) }
  },
  limits: "Mutants jetables exécutés sous Node. Aucun mutant n'est écrit dans le candidat. Ces contrôles ne valent pas navigateur ou playtest."
};

const reportPath = process.env.MISSION2_COUNTERTEST_REPORT || path.join(__dirname, "reports", "countertests.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, candidate: report.candidate, mutants: `${detectedCount}/${MUTANTS.length}` }, null, 2));
if (report.status !== "PASS") process.exitCode = 1;
