"use strict";

// Compatibilité avec l'ancien point d'entrée. Les mutants de référence sont
// exécutés par la suite complète dans des copies temporaires jetables.
const path = require("path");
const output = process.env.MISSION2_COUNTERTEST_REPORT || path.join(__dirname, "reports", "countertests.json");
process.env.MISSION2_COUNTERTEST_REPORT = output;
require("../mission-2-full-20261229/countertests.js");
