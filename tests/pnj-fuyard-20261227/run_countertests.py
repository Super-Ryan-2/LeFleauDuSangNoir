import argparse
import json
import pathlib
import shutil
import subprocess
import sys

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
TEST_SCRIPT = SCRIPT_DIR / 'test_door_entry.js'
ARRIVAL = pathlib.Path('mission-1-30min/js/arrival-system.js')


def replace_exact(root, old, new):
    path = root / ARRIVAL
    text = path.read_text()
    count = text.count(old)
    if count != 1:
        raise AssertionError(f'{ARRIVAL}: occurrence count {count}, expected 1 for {old[:120]!r}')
    path.write_text(text.replace(old, new, 1))


def mutate_enter_and_hide(root):
    replace_exact(root, 'interiorPosition: null, enterAndHide: true', 'interiorPosition: null, enterAndHide: false')


def mutate_zero_movement(root):
    replace_exact(root, 'const doorEased = progress * progress * (3 - 2 * progress);', 'const doorEased = 0;')


def mutate_no_hiding(root):
    replace_exact(
        root,
        '    actor.hidden = true;\n    actor.mesh.visible = false;\n    actor.doorEntryStart = null;\n    door.material.map = closedDoor;',
        '    actor.hidden = false;\n    actor.mesh.visible = exteriorVisible;\n    actor.doorEntryStart = null;\n    door.material.map = closedDoor;'
    )


def mutate_door_left_open(root):
    replace_exact(
        root,
        '    actor.doorEntryStart = null;\n    door.material.map = closedDoor;\n    door.material.needsUpdate = true;\n    return 1;',
        '    actor.doorEntryStart = null;\n    door.material.map = openDoor;\n    door.material.needsUpdate = true;\n    return 1;'
    )


def mutate_pause_advances(root):
    replace_exact(
        root,
        'actor.doorEntryElapsed += Math.max(0, step);',
        'actor.doorEntryElapsed += step === 0 ? 0.45 : Math.max(0, step);'
    )


def mutate_mask_outside_facade(root):
    replace_exact(
        root,
        'const [entryX, , entryZ] = actor.doorEntryPosition;',
        'const [entryX, , entryZ] = actor.doorPosition;'
    )


def mutate_late_death_inside_wall(root):
    replace_exact(
        root,
        '          actor.doorEntryStart = null;\n          constrainActorPosition(actor);\n          actor.item.x = actor.mesh.position.x;',
        '          actor.doorEntryStart = null;\n          actor.item.x = actor.mesh.position.x;'
    )


CASES = [
    {'name': 'temoin-candidate', 'kind': 'witness', 'expectedStatus': 'PASS_SOFTWARE_ONLY'},
    {'name': 'baseline-sans-entree', 'kind': 'baseline', 'expectedFailure': 'fourth-entry-starts-at-arrival'},
    {'name': 'enter-and-hide-desactive', 'kind': 'mutation', 'mutation': mutate_enter_and_hide, 'expectedFailure': 'fourth-entry-starts-at-arrival'},
    {'name': 'traversee-sans-deplacement', 'kind': 'mutation', 'mutation': mutate_zero_movement, 'expectedFailure': 'entry-advances-monotonically'},
    {'name': 'masquage-supprime', 'kind': 'mutation', 'mutation': mutate_no_hiding, 'expectedFailure': 'fourth-hides-at-threshold'},
    {'name': 'porte-laissee-ouverte', 'kind': 'mutation', 'mutation': mutate_door_left_open, 'expectedFailure': 'door-closes-once'},
    {'name': 'avance-pendant-pause', 'kind': 'mutation', 'mutation': mutate_pause_advances, 'expectedFailure': 'pause-freezes-position-and-time'},
    {'name': 'masquage-devant-facade', 'kind': 'mutation', 'mutation': mutate_mask_outside_facade, 'expectedFailure': 'entry-crosses-facade-before-hiding'},
    {'name': 'mort-tardive-dans-mur', 'kind': 'mutation', 'mutation': mutate_late_death_inside_wall, 'expectedFailure': 'late-death-body-stays-outside'},
]


def run_test(root, report_path):
    completed = subprocess.run(
        ['node', str(TEST_SCRIPT), str(root), str(report_path)],
        cwd=SCRIPT_DIR,
        text=True,
        capture_output=True,
        timeout=180,
    )
    output = completed.stdout + completed.stderr
    try:
        data = json.loads(report_path.read_text())
        error = data.get('error') or {}
        actual = error.get('message') or output
        status = data.get('status')
        passed = data.get('checksPassed')
        total = data.get('checksTotal')
    except Exception:
        actual = output
        status = 'NO_REPORT'
        passed = None
        total = None
    return {
        'returnCode': completed.returncode,
        'mutantStatus': status,
        'checksPassed': passed,
        'checksTotal': total,
        'actualFailure': actual[-2000:],
        'outputTail': output[-2000:],
    }


def main():
    parser = argparse.ArgumentParser(description='Contre-tests jetables de la traversée du quatrième fuyard.')
    parser.add_argument('--baseline', required=True)
    parser.add_argument('--candidate', required=True)
    parser.add_argument('--work', required=True, help='Dossier jetable obligatoirement hors du candidate.')
    parser.add_argument('--report', required=True)
    args = parser.parse_args()
    baseline = pathlib.Path(args.baseline).resolve()
    candidate = pathlib.Path(args.candidate).resolve()
    work = pathlib.Path(args.work).resolve()
    report_path = pathlib.Path(args.report).resolve()
    if work == candidate or candidate in work.parents:
        raise ValueError('--work doit être hors du candidate pour éviter une copie récursive.')
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    report_path.parent.mkdir(parents=True, exist_ok=True)

    results = []
    for case in CASES:
        name = case['name']
        kind = case['kind']
        if kind == 'witness':
            root = candidate
        elif kind == 'baseline':
            root = baseline
        else:
            root = work / name
            shutil.copytree(candidate, root)
            case['mutation'](root)
        case_report = work / f'{name}.json'
        outcome = run_test(root, case_report)
        if kind == 'witness':
            detected = outcome['returnCode'] == 0 and outcome['mutantStatus'] == 'PASS_SOFTWARE_ONLY'
            expected = 'PASS_SOFTWARE_ONLY'
        else:
            detected = outcome['returnCode'] != 0 and case['expectedFailure'] in outcome['actualFailure']
            expected = case['expectedFailure']
        result = {
            'name': name,
            'kind': kind,
            'expected': expected,
            'status': 'PASS' if detected else 'FAIL',
            **outcome,
        }
        results.append(result)
        print(json.dumps({'name': name, 'kind': kind, 'status': result['status'], 'expected': expected, 'actual': outcome['mutantStatus']}, ensure_ascii=False))

    mutations = [result for result in results if result['kind'] == 'mutation']
    report = {
        'status': 'PASS' if all(result['status'] == 'PASS' for result in results) else 'FAIL',
        'passed': sum(result['status'] == 'PASS' for result in results),
        'total': len(results),
        'mutationsPassed': sum(result['status'] == 'PASS' for result in mutations),
        'mutationsTotal': len(mutations),
        'method': 'Témoin candidate PASS, baseline sans correctif détectée, puis sept mutations injectées dans des copies jetables hors du candidate. Chaque mutation doit déclencher le contrôle précis attendu.',
        'limits': 'Contre-tests Node avec THREE r128 et canvas factices. Ils ne prouvent ni WebGL, ni rendu GPU, ni performances, ni déploiement Pages.',
        'results': results,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'passed': report['passed'], 'total': report['total'], 'mutationsPassed': report['mutationsPassed'], 'mutationsTotal': report['mutationsTotal'], 'report': str(report_path)}, ensure_ascii=False))
    if report['status'] != 'PASS':
        raise SystemExit(1)


if __name__ == '__main__':
    main()
