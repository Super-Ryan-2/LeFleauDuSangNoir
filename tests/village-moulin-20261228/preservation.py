#!/usr/bin/env python3
"""Compare le candidat à sa baseline et vérifie les invariants textuels et binaires."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import sys

DEFAULT_ALLOWED = {
    "LeFleauDuSangNoir-Mission1-30min.html",
    "mission-1-30min/css/menu-prologue-style.css",
    "mission-1-30min/js/arrival-system.js",
    "mission-1-30min/js/menu-prologue-init.js",
    "mission-1-30min/js/mission-1-content.js",
    "mission-1-30min/js/mission-1-system.js",
    "tests/sound-design-20261228/test_sound_design.js",
    "README.md",
    "AGENTS.md",
    "mission-1-30min/README.md",
    "docs/bible-canonique.md",
    "docs/audit-synchronisation.md",
    "SHA256SUMS.txt",
}
NEW_TEST_PREFIX = "tests/village-moulin-20261228/"
ALLOWED_TARGET_CHANGES = {"house1-lamp", "house1-hide", "house1-exit"}
EXPECTED_SCRIPTS = [
    "three.r128.min.js", "standalone-helpers.js", "prologue-frames.js", "standalone-app-prefix.js",
    "audio-system.js", "rodeur-system.js", "arrival-system.js", "village-interactions.js",
    "prologue-draw.js", "mission-1-content.js", "mission-1-system.js", "menu-prologue-init.js",
]
OLD_CACHETTE = 'm1Page("Cachette", "[ sous le lit, le Rôdeur perd ta trace. Ressors avec E lorsque tu es prêt ]")'
NEW_CACHETTE = 'm1Page("Cachette", "[ sous le lit, ta respiration se calme. Ressors avec E lorsque tu es prêt ]")'


def files_under(root: Path):
    return {path.relative_to(root).as_posix(): path for path in root.rglob("*") if path.is_file()}


def sha256(path: Path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def allowed(path: str, extras: set):
    return path in DEFAULT_ALLOWED or path in extras or any(path.startswith(item) for item in extras if item.endswith("/"))


def extract_block(text: str, start: str, end: str):
    start_index = text.index(start)
    end_index = text.index(end, start_index + len(start))
    return text[start_index:end_index]


def target_blocks(text: str):
    matches = list(re.finditer(r'^      m1Target\("([^"]+)"', text, re.MULTILINE))
    blocks = {}
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        block = text[match.start():end]
        zone_end = block.find("\n    ]),")
        if zone_end >= 0:
            block = block[:zone_end]
        blocks[match.group(1)] = block
    return blocks


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--before", type=Path, required=True)
    parser.add_argument("--after", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--allow-extra", action="append", default=[], help="Fichier ou préfixe terminant par / autorisé en plus.")
    args = parser.parse_args()
    before_root = args.before.resolve()
    after_root = args.after.resolve()
    extras = set(args.allow_extra)
    before = files_under(before_root)
    after = files_under(after_root)
    common = sorted(before.keys() & after.keys())
    changed = [path for path in common if before[path].read_bytes() != after[path].read_bytes()]
    unexpected_changed = [path for path in changed if not allowed(path, extras)]
    added = sorted(after.keys() - before.keys())
    unexpected_added = [path for path in added if not path.startswith(NEW_TEST_PREFIX) and not allowed(path, extras)]
    deleted = sorted(before.keys() - after.keys())
    identical = [path for path in common if path not in changed]

    before_menu = (before_root / "mission-1-30min/js/menu-prologue-init.js").read_text(encoding="utf-8")
    after_menu = (after_root / "mission-1-30min/js/menu-prologue-init.js").read_text(encoding="utf-8")
    mouse_blocks = {
        "dialogue-sans-quitter-le-pointeur": ("  function setDialogue(value) {", "  function startRiteFade() {"),
        "clavier-et-interaction-E": ("  function onKeyDown(event) {", "  function onKeyUp(event) {"),
        "souris-et-capture": ("  function onMouseDown(event) {", "  function onTouchMoveStart(event) {"),
        "changement-de-pointer-lock": ("  function onPointerLockChange() {", "  function resize() {"),
    }
    mouse_results = {
        name: extract_block(before_menu, start, end) == extract_block(after_menu, start, end)
        for name, (start, end) in mouse_blocks.items()
    }

    before_content = (before_root / "mission-1-30min/js/mission-1-content.js").read_text(encoding="utf-8")
    after_content = (after_root / "mission-1-30min/js/mission-1-content.js").read_text(encoding="utf-8")
    before_targets = target_blocks(before_content)
    after_targets = target_blocks(after_content)
    target_ids = sorted(before_targets.keys() | after_targets.keys())
    changed_targets = [target for target in target_ids if before_targets.get(target) != after_targets.get(target)]
    unexpected_targets = [target for target in changed_targets if target not in ALLOWED_TARGET_CHANGES]

    before_system = (before_root / "mission-1-30min/js/mission-1-system.js").read_text(encoding="utf-8")
    after_system = (after_root / "mission-1-30min/js/mission-1-system.js").read_text(encoding="utf-8")
    page_pattern = re.compile(r"m1Page\([^\n]*\)")
    before_pages = Counter(page_pattern.findall(before_system))
    after_pages = Counter(page_pattern.findall(after_system))
    removed_pages = list((before_pages - after_pages).elements())
    added_pages = list((after_pages - before_pages).elements())
    dynamic_pages_ok = removed_pages == [OLD_CACHETTE] and added_pages == [NEW_CACHETTE]

    runtime_relative = ["LeFleauDuSangNoir-Mission1-30min.html", "mission-1-30min/css/menu-prologue-style.css"]
    runtime_relative += [path for path in common if path.startswith("mission-1-30min/js/") and path.endswith(".js")]
    color_pattern = re.compile(r"#[0-9a-fA-F]{3,8}\b")
    def colors(root: Path):
        found = set()
        for relative in runtime_relative:
            path = root / relative
            if path.exists():
                found.update(match.group(0).lower() for match in color_pattern.finditer(path.read_text(encoding="utf-8")))
        return found
    before_colors = colors(before_root)
    after_colors = colors(after_root)
    added_colors = sorted(after_colors - before_colors)
    removed_colors = sorted(before_colors - after_colors)

    html = (after_root / "LeFleauDuSangNoir-Mission1-30min.html").read_text(encoding="utf-8")
    scripts = [f"mission-1-30min/js/{name}" for name in re.findall(r'<script\b[^>]*\bsrc="mission-1-30min/js/([^"]+)"[^>]*><\/script>', html)]
    scripts_ok = scripts == [f"mission-1-30min/js/{name}" for name in EXPECTED_SCRIPTS]

    frozen_critical = [
        "mission-1-30min/js/standalone-helpers.js",
        "mission-1-30min/js/standalone-app-prefix.js",
        "mission-1-30min/js/prologue-frames.js",
        "mission-1-30min/js/audio-system.js",
        "mission-1-30min/js/rodeur-system.js",
        "mission-1-30min/js/village-interactions.js",
        "mission-1-30min/js/prologue-draw.js",
        "Mission 1/dialogue-villageois-aveugle.md",
    ]
    frozen_results = {path: path in identical for path in frozen_critical}
    assets = [path for path in identical if path.startswith("assets/")]
    asset_count = sum(1 for path in common if path.startswith("assets/"))
    assets_ok = len(assets) == asset_count

    checks = {
        "aucun_fichier_supprime": not deleted,
        "aucun_changement_inattendu": not unexpected_changed,
        "aucun_ajout_inattendu": not unexpected_added,
        "correctif_souris_et_dialogues_preserve": all(mouse_results.values()),
        "52_cibles_comparees": len(target_ids) == 52,
        "seules_les_trois_fiches_autorisees_changent": not unexpected_targets and set(changed_targets) == ALLOWED_TARGET_CHANGES,
        "seule_la_page_cachette_autorisee_change": dynamic_pages_ok,
        "aucune_couleur_unique_ajoutee_ou_retiree": not added_colors and not removed_colors,
        "ordre_des_12_scripts_preserve": scripts_ok,
        "noyaux_frames_audio_et_dialogue_geles_identiques": all(frozen_results.values()),
        "tous_les_assets_communs_identiques": assets_ok,
    }
    status = "PASS" if all(checks.values()) else "FAIL"
    report = {
        "status": status,
        "checks": checks,
        "counts": {
            "commonFiles": len(common),
            "identicalFiles": len(identical),
            "changedFiles": len(changed),
            "addedFiles": len(added),
            "deletedFiles": len(deleted),
            "commonAssetsIdentical": f"{len(assets)}/{asset_count}",
            "targetBlocks": len(target_ids),
            "unchangedTargetBlocks": len(target_ids) - len(changed_targets),
        },
        "changedFiles": changed,
        "addedFiles": added,
        "deletedFiles": deleted,
        "unexpectedChanged": unexpected_changed,
        "unexpectedAdded": unexpected_added,
        "mouseBlocks": mouse_results,
        "changedTargets": changed_targets,
        "unexpectedTargets": unexpected_targets,
        "dynamicPages": {"removed": removed_pages, "added": added_pages},
        "colors": {"before": len(before_colors), "after": len(after_colors), "added": added_colors, "removed": removed_colors},
        "frozenCritical": frozen_results,
        "sha256": {path: sha256(after[path]) for path in changed if path in after},
        "limits": [
            "La comparaison porte sur les fichiers présents dans les deux copies et sur les ajouts autorisés explicitement.",
            "L’identité des fichiers et des blocs de code ne prouve ni le rendu navigateur, ni le ressenti, ni un playtest humain.",
        ],
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": status, "checks": checks, "counts": report["counts"], "report": str(args.report)}, ensure_ascii=False, indent=2))
    if status != "PASS":
        sys.exit(1)


if __name__ == "__main__":
    main()
