"use strict";

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const RELATIVE_FILES = [
  "mission-2-40min/js/mission-2-content.js",
  "mission-2-40min/js/mission-2-core.js",
  "mission-2-40min/js/mission-2-world.js",
  "mission-2-40min/js/mission-2-simulation.js",
  "tests/mission-2-full-20261229/test_logic.js"
];
const TEST_RELATIVE = "tests/mission-2-full-20261229/test_logic.js";
const ORIGINAL = Object.fromEntries(RELATIVE_FILES.map((relative) => [relative, fs.readFileSync(path.join(ROOT, relative), "utf8")]));

const MUTANTS = [
  {
    name: "double-saut-non-canonique",
    file: "mission-2-40min/js/mission-2-content.js",
    from: "doubleImpulse: 5.8",
    to: "doubleImpulse: 6.4",
    expected: "constantes de travail"
  },
  {
    name: "gap-final-modifie",
    file: "mission-2-40min/js/mission-2-content.js",
    from: "finalGap: 4.5",
    to: "finalGap: 5.5",
    expected: "constantes de travail"
  },
  {
    name: "plateforme-secrete-modifiee",
    file: "mission-2-40min/js/mission-2-content.js",
    from: "secretPlatformHeight: 1.8",
    to: "secretPlatformHeight: 2.2",
    expected: "constantes de travail"
  },
  {
    name: "horloge-traqueur-assouplie",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "clock.time - clock.lastStalkerLeapEndedAt >= CONTENT.rules.stalkerJumpSpacing - EPSILON",
    to: "clock.time - clock.lastStalkerLeapEndedAt >= CONTENT.rules.stalkerJumpSpacing + 1",
    expected: "horloge collective"
  },
  {
    name: "bond-traqueur-sans-hauteur",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "enemy.y = enemy.groundY + Math.sin(t * Math.PI) * 0.45;",
    to: "enemy.y = enemy.groundY;",
    expected: "horloge collective"
  },
  {
    name: "interruption-choriste-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "enemy.interruptRemaining = CONTENT.rules.choristerInterruptSeconds;",
    to: "enemy.interruptRemaining = 0;",
    expected: "Choriste ne peut pas soigner"
  },
  {
    name: "resonateurs-reprennent-pendant-exposition",
    file: "mission-2-40min/js/mission-2-simulation.js",
    replacements: [
      {
        from: "resonator.active = false;\n        resonator.respawnRemaining = null;",
        to: "resonator.active = false;\n        resonator.respawnRemaining = CONTENT.boss.resonatorRespawnSeconds;"
      },
      {
        from: "if (resonator.active || state.exposureRemaining > 0 || !finite(resonator.respawnRemaining)) return;",
        to: "if (resonator.active || !finite(resonator.respawnRemaining)) return;"
      }
    ],
    expected: "résonateurs restent brisés"
  },
  {
    name: "exposition-deux-fois-plus-courte",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "state.exposureRemaining = Math.max(0, state.exposureRemaining - delta);",
    to: "state.exposureRemaining = Math.max(0, state.exposureRemaining - delta * 2);",
    expected: "résonateurs restent brisés"
  },
  {
    name: "respiration-resonateurs-trop-courte",
    file: "mission-2-40min/js/mission-2-content.js",
    from: "resonatorRespawnSeconds: 2.5",
    to: "resonatorRespawnSeconds: 2.4",
    expected: "résonateurs restent brisés"
  },
  {
    name: "borne-inspiration-boss-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "state.stateRemaining -= delta;\n      if (state.stateRemaining <= EPSILON) {\n        const attack = executeBossAttack",
    to: "state.stateRemaining -= delta;\n      if (state.stateRemaining < 0) {\n        const attack = executeBossAttack",
    expected: "minuteurs franchissent"
  },
  {
    name: "borne-recuperation-boss-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "if (state.state === \"recovery\") {\n      state.stateRemaining -= delta;\n      if (state.stateRemaining <= EPSILON) {",
    to: "if (state.state === \"recovery\") {\n      state.stateRemaining -= delta;\n      if (state.stateRemaining < 0) {",
    expected: "minuteurs franchissent"
  },
  {
    name: "borne-respiration-resonateur-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "if (resonator.respawnRemaining <= EPSILON) {",
    to: "if (resonator.respawnRemaining < 0) {",
    expected: "minuteurs franchissent"
  },
  {
    name: "borne-attaque-ennemie-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "if (enemy.state === \"telegraph\") {\n        enemy.stateRemaining -= delta;\n        if (enemy.stateRemaining > EPSILON) return;",
    to: "if (enemy.state === \"telegraph\") {\n        enemy.stateRemaining -= delta;\n        if (enemy.stateRemaining >= 0) return;",
    expected: "minuteurs franchissent"
  },
  {
    name: "borne-reprise-soin-supprimee",
    file: "mission-2-40min/js/mission-2-simulation.js",
    from: "if (enemy.healCooldown <= 0 && enemy.interruptRemaining <= 0) {",
    to: "if (enemy.healCooldown <= 0 && enemy.interruptRemaining < 0) {",
    expected: "minuteurs franchissent"
  }
];

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function copyCandidate(directory) {
  RELATIVE_FILES.forEach((relative) => {
    const destination = path.join(directory, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, ORIGINAL[relative]);
  });
}

function execute(directory) {
  const reportPath = path.join(directory, "result.json");
  const result = spawnSync(process.execPath, [path.join(directory, TEST_RELATIVE), reportPath], { encoding: "utf8" });
  let report = null;
  try { report = JSON.parse(fs.readFileSync(reportPath, "utf8")); } catch (error) { report = null; }
  return { result, report };
}

const candidateDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-m2-full-candidate-"));
let candidate;
try {
  copyCandidate(candidateDirectory);
  candidate = execute(candidateDirectory);
} finally {
  fs.rmSync(candidateDirectory, { recursive: true, force: true });
}

const mutantResults = [];
let allDetected = candidate.result.status === 0 && candidate.report && candidate.report.status === "PASS";
for (const mutant of MUTANTS) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "gallia-m2-full-mutant-"));
  try {
    copyCandidate(directory);
    const filePath = path.join(directory, mutant.file);
    let source = ORIGINAL[mutant.file];
    const replacements = mutant.replacements || [{ from: mutant.from, to: mutant.to }];
    replacements.forEach((replacement) => {
      const occurrences = source.split(replacement.from).length - 1;
      if (occurrences !== 1) throw new Error(`Mutation ${mutant.name}: ${occurrences} occurrence(s) au lieu de une.`);
      source = source.replace(replacement.from, replacement.to);
    });
    fs.writeFileSync(filePath, source);
    const execution = execute(directory);
    const failureNames = execution.report && Array.isArray(execution.report.results)
      ? execution.report.results.filter((result) => !result.ok).map((result) => result.name)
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
  suite: "mission-2-full-countertests-20261229",
  mode: "PASS_SOFTWARE_ONLY",
  status: allDetected && detectedCount === MUTANTS.length ? "PASS" : "FAIL",
  candidate: {
    status: candidate.result.status,
    reportStatus: candidate.report && candidate.report.status,
    tests: candidate.report && `${candidate.report.passed}/${candidate.report.tests}`,
    checks: candidate.report && candidate.report.checks,
    stderr: candidate.result.stderr.trim()
  },
  mutantsTotal: MUTANTS.length,
  mutantsDetected: detectedCount,
  mutants: mutantResults,
  sources: Object.fromEntries(RELATIVE_FILES.concat(__filename).map((file) => {
    const absolute = path.isAbsolute(file) ? file : path.join(ROOT, file);
    const relative = path.isAbsolute(file) ? path.relative(ROOT, file) : file;
    return [relative.split(path.sep).join("/"), { sha256: sha256(absolute) }];
  })),
  limits: "Mutants jetables exécutés sous Node dans des copies temporaires. Aucun mutant n'est écrit dans le candidat. Ces contrôles ne valent ni navigateur, ni WebGL, ni playtest humain."
};

const reportPath = process.env.MISSION2_COUNTERTEST_REPORT || path.join(__dirname, "reports", "countertests.json");
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, candidate: report.candidate, mutants: `${detectedCount}/${MUTANTS.length}` }, null, 2));
if (!allDetected || detectedCount !== MUTANTS.length) {
  mutantResults.filter((mutant) => !mutant.detected).forEach((mutant) => console.error(JSON.stringify(mutant)));
  process.exitCode = 1;
}
