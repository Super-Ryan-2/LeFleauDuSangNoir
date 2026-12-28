#!/usr/bin/env python3
"""Contre-tests jetables de la suite village/moulin, sans modifier le candidat."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

TEST_RELATIVE = Path("tests/village-moulin-20261228/test_village_moulin.js")
REPORT_RELATIVE = Path("tests/village-moulin-20261228/reports/village-moulin.json")

MUTANTS = [
    {
        "name": "distribution-village-restauree",
        "file": "mission-1-30min/js/mission-1-content.js",
        "old": "    enemies: Object.freeze([])\n  }),\n\n  house1:",
        "new": "    enemies: Object.freeze([m1Enemy(\"rodeur-street\", \"village\", -1.5, -8.5, { phase: 1 })])\n  }),\n\n  house1:",
        "expected": "aucun Rôdeur dans le village",
    },
    {
        "name": "murmure-modifie",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "murmur: \"Éteins ta lumière... il verrait...\"",
        "new": "murmur: \"Éteins ta lumière... il verrait !\"",
        "expected": "murmure exact et sans voix",
    },
    {
        "name": "claquement-timeline-supprime",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "        events.push({ type: \"witnessSlam\" });\n",
        "new": "",
        "expected": "un seul claquement après la fermeture",
    },
    {
        "name": "claquement-menu-deconnecte",
        "file": "mission-1-30min/js/menu-prologue-init.js",
        "old": "else if (event.type === \"witnessSlam\") playDoorSlam(1);",
        "new": "else if (event.type === \"witnessSlam\") showWitnessSubtitle(\"\");",
        "expected": "claquement relié à la timeline",
    },
    {
        "name": "marche-exterieure-par-le-temps",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "    return (Math.floor(actor.walkDistance / VILLAGER_WALK_CYCLE_METERS * frames.length) + actor.config.phase) % frames.length;",
        "new": "    return Math.floor(actor.animationTime * 10 + actor.config.phase) % frames.length;",
        "expected": "frame synchronisée avec la distance",
    },
    {
        "name": "distance-interieure-supprimee",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "      advanceInteriorWalk(actor, entry, previousX, previousZ, walking && step > 0);",
        "new": "      advanceInteriorWalk(actor, entry, entry.x, entry.z, walking && step > 0);",
        "expected": "marche intérieure synchronisée avec le déplacement réel",
    },
    {
        "name": "corps-non-reinitialise",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "    witness.corpse.visible = false;\n    witness.corpse.material.opacity = 0;",
        "new": "    witness.corpse.visible = true;\n    witness.corpse.material.opacity = 1;",
        "expected": "reset initial sans femme ni corps visible",
    },
    {
        "name": "tutoriel-sans-garde-fou",
        "file": "mission-1-30min/js/mission-1-system.js",
        "old": "        if (actor.zone === \"millPath\" && actor.id.startsWith(\"rodeur-path-\") && !flag(\"pathRodeurTutorialSeen\")) {",
        "new": "        if (actor.zone === \"millPath\" && actor.id.startsWith(\"rodeur-path-\")) {",
        "expected": "le message de tutoriel ne se répète pas lors d’un nouvel aggro dans la même partie",
    },
    {
        "name": "pause-de-la-témoin-ignoree",
        "file": "mission-1-30min/js/arrival-system.js",
        "old": "    const active = Boolean(enabled && exteriorVisible);",
        "new": "    const active = Boolean(exteriorVisible);",
        "expected": "pause pendant le murmure",
    },
]


def run_suite(root: Path):
    completed = subprocess.run(
        ["node", str(root / TEST_RELATIVE)],
        cwd=root,
        text=True,
        capture_output=True,
        timeout=90,
    )
    report_path = root / REPORT_RELATIVE
    report = json.loads(report_path.read_text(encoding="utf-8")) if report_path.exists() else None
    return completed, report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--report", type=Path, default=Path(__file__).resolve().parent / "reports/countertests.json")
    parser.add_argument("--keep", type=Path, help="Conserver les copies jetables dans ce dossier au lieu de les supprimer.")
    args = parser.parse_args()
    source = args.source.resolve()
    candidate, candidate_report = run_suite(source)
    candidate_pass = candidate.returncode == 0 and candidate_report and candidate_report.get("status") == "PASS_SOFTWARE_ONLY"
    results = []
    temporary = None
    if args.keep:
        args.keep.mkdir(parents=True, exist_ok=True)
        work_root = args.keep.resolve()
    else:
        temporary = tempfile.TemporaryDirectory(prefix="lefleau-village-moulin-mutants-")
        work_root = Path(temporary.name)

    try:
        for mutant in MUTANTS:
            root = work_root / mutant["name"]
            if root.exists():
                shutil.rmtree(root)
            shutil.copytree(source, root)
            target = root / mutant["file"]
            text = target.read_text(encoding="utf-8")
            occurrences = text.count(mutant["old"])
            if occurrences != 1:
                raise RuntimeError(f"{mutant['name']}: {occurrences} occurrences de la cible au lieu de 1")
            target.write_text(text.replace(mutant["old"], mutant["new"], 1), encoding="utf-8")
            completed, report = run_suite(root)
            failed_names = [item.get("name") for item in (report or {}).get("checks", []) if item.get("status") == "FAIL"]
            detected = (
                completed.returncode != 0
                and (report or {}).get("status") == "FAIL"
                and mutant["expected"] in failed_names
            )
            results.append({
                "name": mutant["name"],
                "status": "DETECTED" if detected else "NOT_DETECTED",
                "expectedFailure": mutant["expected"],
                "failedChecks": failed_names,
                "exitCode": completed.returncode,
                "reportStatus": (report or {}).get("status"),
            })
    finally:
        if temporary:
            temporary.cleanup()

    detected_count = sum(item["status"] == "DETECTED" for item in results)
    status = "PASS" if candidate_pass and detected_count == len(MUTANTS) else "FAIL"
    report = {
        "status": status,
        "candidate": {
            "status": "PASS" if candidate_pass else "FAIL",
            "exitCode": candidate.returncode,
            "checks": (candidate_report or {}).get("total"),
            "passed": (candidate_report or {}).get("passed"),
            "failed": (candidate_report or {}).get("failed"),
        },
        "mutantsDetected": detected_count,
        "mutantsTotal": len(MUTANTS),
        "mutants": results,
        "counter": "Le témoin candidat et les mutants sont comptés séparément ; ces résultats ne sont pas additionnés aux 45 contrôles fonctionnels.",
        "limits": [
            "Copies jetables modifiées une seule fois par mutant, candidat source jamais modifié par les injections.",
            "Un mutant est détecté seulement si le contrôle attendu échoue dans un rapport FAIL, pas sur une simple erreur d’exécution.",
            "Simulation Node seulement : ni navigateur réel, ni WebGL, ni rendu perçu, ni playtest humain.",
        ],
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": status,
        "candidate": report["candidate"],
        "mutantsDetected": detected_count,
        "mutantsTotal": len(MUTANTS),
        "report": str(args.report),
    }, ensure_ascii=False, indent=2))
    if status != "PASS":
        sys.exit(1)


if __name__ == "__main__":
    main()
