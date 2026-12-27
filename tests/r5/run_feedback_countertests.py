import argparse
import json
import pathlib
import shutil
import subprocess
import sys

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
MISSION = 'mission-1-30min/js/mission-1-system.js'
ARRIVAL = 'mission-1-30min/js/arrival-system.js'
VILLAGE = 'mission-1-30min/js/village-interactions.js'
MENU = 'mission-1-30min/js/menu-prologue-init.js'
HELPERS = 'mission-1-30min/js/standalone-helpers.js'
BASELINE = None
CANDIDATE = None
WORK = None


def replace_exact(root, relative, old, new):
    path = root / relative
    text = path.read_text()
    count = text.count(old)
    if count != 1:
        raise AssertionError(f'{relative}: occurrence count {count}, expected 1 for {old[:100]!r}')
    path.write_text(text.replace(old, new, 1))


def replace_first(root, relative, old, new, expected_count):
    path = root / relative
    text = path.read_text()
    count = text.count(old)
    if count != expected_count:
        raise AssertionError(f'{relative}: occurrence count {count}, expected {expected_count}')
    path.write_text(text.replace(old, new, 1))


def append_mutation(root, relative):
    path = root / relative
    path.write_text(path.read_text() + '\n// Mutation jetable de contre-test.\n')


def mutate_purge_respawn(root):
    replace_exact(root, MISSION, '  function respawn() {\n    purgeHitFeedback();', '  function respawn() {')
    replace_exact(root, MISSION, '  function resetBoss() {\n    purgeHitFeedback();', '  function resetBoss() {')


def mutate_boss_dead_flash(root):
    replace_exact(
        root,
        MISSION,
        '    boss.flash = Math.max(0, boss.flash - step);\n    if (flag("bossDefeated") || boss.state === "dead") {',
        '    if (flag("bossDefeated") || boss.state === "dead") {'
    )
    replace_exact(
        root,
        MISSION,
        '    boss.cooldown = Math.max(0, boss.cooldown - step);',
        '    boss.flash = Math.max(0, boss.flash - step);\n    boss.cooldown = Math.max(0, boss.cooldown - step);'
    )


CASES = [
    {
        'name': 'particules-quatre',
        'mutation': lambda root: replace_exact(root, MISSION, 'const MISSION1_HIT_PARTICLES_PER_HIT = 5;', 'const MISSION1_HIT_PARTICLES_PER_HIT = 4;'),
        'expected': 'rodeur-five-particles',
    },
    {
        'name': 'particules-blanches',
        'mutation': lambda root: replace_exact(root, MISSION, 'const hitParticleMaterial = new THREE.MeshBasicMaterial({\n    color: "#000000",', 'const hitParticleMaterial = new THREE.MeshBasicMaterial({\n    color: "#ffffff",'),
        'expected': 'rodeur-black-particles',
    },
    {
        'name': 'pnj-eclats-noirs',
        'mutation': lambda root: replace_exact(root, ARRIVAL, '        color: "#d2d0d0",', '        color: "#000000",'),
        'expected': 'exterior-pnj-neutral-particles',
    },
    {
        'name': 'mael-eclats-noirs',
        'mutation': lambda root: replace_exact(root, VILLAGE, '        color: "#d2d0d0",', '        color: "#000000",'),
        'expected': 'mael-neutral-particles',
    },
    {
        'name': 'couleur-interdite-acceptee',
        'mutation': lambda root: replace_exact(root, MISSION, '    if (color !== "#000000" && color !== "#d2d0d0") return false;', '    if (false) return false;'),
        'expected': 'invalid-color-rejected',
    },
    {
        'name': 'materiau-neutre-partage',
        'mutation': lambda root: replace_exact(root, MISSION, '      particle.mesh.material = color === "#d2d0d0" ? hitParticleNeutralMaterial : hitParticleMaterial;', '      particle.mesh.material = hitParticleMaterial;'),
        'expected': 'mixed-particle-colors-preserved',
    },
    {
        'name': 'flash-trop-court',
        'mutation': lambda root: replace_exact(root, MISSION, 'const MISSION1_HIT_FLASH_SECONDS = 0.16;', 'const MISSION1_HIT_FLASH_SECONDS = 0.12;'),
        'expected': 'rodeur-hit-flash-recoil',
    },
    {
        'name': 'durees-particules-modifiees',
        'mutation': lambda root: replace_exact(root, MISSION, 'const MISSION1_HIT_PARTICLE_LIFETIMES = Object.freeze([0.16, 0.19, 0.22, 0.16, 0.19]);', 'const MISSION1_HIT_PARTICLE_LIFETIMES = Object.freeze([0.30, 0.30, 0.30, 0.30, 0.30]);'),
        'expected': 'rodeur-particle-lifetimes',
    },
    {
        'name': 'pool-trop-petit',
        'mutation': lambda root: replace_exact(root, MISSION, 'const MISSION1_HIT_PARTICLE_LIMIT = 40;', 'const MISSION1_HIT_PARTICLE_LIMIT = 10;'),
        'expected': 'pool-size-40',
    },
    {
        'name': 'recul-logique',
        'mutation': lambda root: replace_exact(root, MISSION, '      actor.recoil = MISSION1_HIT_FLASH_SECONDS;\n      spawnHitFeedback({', '      actor.recoil = MISSION1_HIT_FLASH_SECONDS;\n      actor.mesh.position.x += 0.25;\n      spawnHitFeedback({'),
        'expected': 'rodeur-logical-position-on-hit',
    },
    {
        'name': 'recul-boss',
        'mutation': lambda root: replace_exact(root, MISSION, 'mereMesh.rotation.set(0, mereYaw, 0);', 'mereMesh.rotation.set(-0.16, mereYaw, 0);'),
        'expected': 'boss-no-visual-recoil',
    },
    {
        'name': 'purge-reset-supprime',
        'mutation': lambda root: replace_exact(root, MISSION, '  function reset() {\n    purgeHitFeedback();', '  function reset() {'),
        'expected': 'purge-reset',
    },
    {
        'name': 'purge-respawn-supprime',
        'mutation': mutate_purge_respawn,
        'expected': 'purge-respawn',
    },
    {
        'name': 'purge-transition-supprime',
        'mutation': lambda root: replace_exact(root, MISSION, '  function transitionTo(zoneId, spawn, yaw = 0, options = {}) {\n    if (!MISSION1_ZONE_DEFINITIONS[zoneId]) return false;\n    purgeHitFeedback();', '  function transitionTo(zoneId, spawn, yaw = 0, options = {}) {\n    if (!MISSION1_ZONE_DEFINITIONS[zoneId]) return false;'),
        'expected': 'purge-transition',
    },
    {
        'name': 'miss-ignore-range',
        'mutation': lambda root: replace_first(root, MISSION, 'if (distance > PLAYER_SWORD_RANGE || distance < 0.001) return;', 'if (distance < 0.001) return;', 2),
        'expected': 'miss-no-hit',
    },
    {
        'name': 'pnj-mauvaise-mesh',
        'mutation': lambda root: replace_exact(root, ARRIVAL, 'const result = damageActor(actor, amount, mesh, zone);', 'const result = damageActor(actor, amount);'),
        'expected': 'interior-pnj-uses-hit-mesh',
    },
    {
        'name': 'mael-sans-recul',
        'mutation': lambda root: replace_exact(root, VILLAGE, 'mael.recoil = MAEL_HIT_FLASH_SECONDS;', 'mael.recoil = 0;'),
        'expected': 'mael-hit-state',
    },
    {
        'name': 'rodeur-flash-mort-fige',
        'mutation': lambda root: replace_exact(root, MISSION, 'actor.mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : "#afafb5");', 'actor.mesh.material.color.set("#d2d0d0");'),
        'expected': 'rodeur-dead-flash-recovers',
    },
    {
        'name': 'boss-flash-mort-fige',
        'mutation': mutate_boss_dead_flash,
        'expected': 'boss-death-flash-visible',
    },
    {
        'name': 'menu-modifie',
        'mutation': lambda root: append_mutation(root, MENU),
        'expected': 'preservation-menu',
    },
    {
        'name': 'helpers-modifies',
        'mutation': lambda root: append_mutation(root, HELPERS),
        'expected': 'helpers-r5-declared-hash',
    },
]


def run_case(case):
    root = WORK / case['name']
    shutil.copytree(CANDIDATE, root)
    case['mutation'](root)
    report = root / 'feedback-countertest-report.json'
    command = [
        'node',
        str(SCRIPT_DIR / 'test_hit_feedback.js'),
        str(root),
        str(report),
        str(BASELINE),
    ]
    completed = subprocess.run(command, cwd=SCRIPT_DIR, text=True, capture_output=True, timeout=180)
    output = completed.stdout + completed.stderr
    try:
        data = json.loads(report.read_text())
        error = data.get('error') or {}
        actual = error.get('message') or output
        status = data.get('status')
    except Exception:
        actual = output
        status = 'NO_REPORT'
    detected = completed.returncode != 0 and case['expected'] in actual
    return {
        'name': case['name'],
        'expectedFailure': case['expected'],
        'actualFailure': actual[-1600:],
        'mutantStatus': status,
        'returnCode': completed.returncode,
        'status': 'PASS' if detected else 'FAIL',
    }


def main():
    global BASELINE, CANDIDATE, WORK
    parser = argparse.ArgumentParser(description='Exécute les mutations du feedback dans des copies jetables hors du candidate.')
    parser.add_argument('--baseline', required=True, help='Snapshot R4 pour les fichiers préservés ; le helper R5 est contrôlé par son empreinte déclarée.')
    parser.add_argument('--candidate', required=True)
    parser.add_argument('--work', required=True, help='Dossier jetable, obligatoirement hors du candidate.')
    parser.add_argument('--report', required=True)
    args = parser.parse_args()
    BASELINE = pathlib.Path(args.baseline).resolve()
    CANDIDATE = pathlib.Path(args.candidate).resolve()
    WORK = pathlib.Path(args.work).resolve()
    if WORK == CANDIDATE or CANDIDATE in WORK.parents:
        raise ValueError('--work doit être hors du candidate pour éviter une copie récursive.')
    if WORK.exists():
        shutil.rmtree(WORK)
    WORK.mkdir(parents=True)
    results = []
    for case in CASES:
        result = run_case(case)
        results.append(result)
        print(json.dumps({'name': result['name'], 'status': result['status'], 'expected': result['expectedFailure']}, ensure_ascii=False), flush=True)
    report = {
        'status': 'PASS' if all(result['status'] == 'PASS' for result in results) else 'FAIL',
        'passed': sum(result['status'] == 'PASS' for result in results),
        'total': len(results),
        'method': 'Copies jetables du candidate. Chaque mutation doit faire échouer le contrôle précis attendu. Aucun fichier du candidate ou du baseline est modifié.',
        'results': results,
    }
    report_path = pathlib.Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'passed': report['passed'], 'total': report['total'], 'report': str(report_path)}, ensure_ascii=False))
    if report['status'] != 'PASS':
        raise SystemExit(1)


if __name__ == '__main__':
    main()
