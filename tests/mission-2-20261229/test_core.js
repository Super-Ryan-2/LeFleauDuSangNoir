"use strict";

// Point d'entrée historique conservé pour les commandes déjà documentées.
// La suite de référence couvre désormais le noyau, le monde et la simulation.
const fs = require("fs");
const path = require("path");
const suite = require("../mission-2-full-20261229/test_logic.js");

const report = suite.run();
const output = process.env.MISSION2_REPORT_PATH || path.join(__dirname, "reports", "core-tests.json");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
report.results.forEach((result) => console.log(`${result.ok ? "PASS" : "FAIL"} ${result.name}${result.error ? `\n${result.error}` : ""}`));
console.log(`${report.status}: ${report.passed}/${report.tests} tests, ${report.checks} checks`);
if (report.status !== "PASS") process.exitCode = 1;
