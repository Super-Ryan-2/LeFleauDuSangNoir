import argparse
import json
import os
import pathlib
import shutil
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--candidate', required=True)
parser.add_argument('--work', required=True)
parser.add_argument('--report', required=True)
parser.add_argument('--baseline', required=False)
args = parser.parse_args()

candidate = pathlib.Path(args.candidate).resolve()
work = pathlib.Path(args.work).resolve()
report_path = pathlib.Path(args.report).resolve()
baseline = pathlib.Path(args.baseline).resolve() if args.baseline else None
test_script = candidate / 'tests/boss-carcasse-20261227/test_dead_rotation.js'
relative_source = pathlib.Path('mission-1-30min/js/mission-1-system.js')

if candidate == work or candidate in work.parents or work in candidate.parents:
    raise SystemExit('Le dossier --work doit être strictement extérieur au candidate et à son parent.')
if baseline and (baseline == work or baseline in work.parents or work in baseline.parents):
    raise SystemExit('Le dossier --work doit aussi être strictement extérieur à la baseline.')

if work.exists():
    shutil.rmtree(work)
work.mkdir(parents=True)


def run_test(root, name):
    output = work / f'{name}.json'
    env = dict(os.environ, NODE_NO_WARNINGS='1')
    completed = subprocess.run(
        ['node', str(test_script), str(root), str(output)],
        capture_output=True,
        text=True,
        timeout=120,
        env=env,
    )
    data = json.loads(output.read_text()) if output.exists() else {}
    failures = [row['name'] for row in data.get('checks', []) if row.get('status') == 'FAIL']
    return {
        'returnCode': completed.returncode,
        'status': data.get('status', 'MISSING_REPORT'),
        'checksPassed': data.get('checksPassed'),
        'checksTotal': data.get('checksTotal'),
        'failures': failures,
        'stdout': completed.stdout,
        'stderr': completed.stderr,
    }


def detected(result, expected):
    return (
        result['returnCode'] != 0
        and result['status'] == 'FAIL'
        and all(any(token in name for name in result['failures']) for token in expected)
    )


witness = run_test(candidate, 'candidate-witness')
witness_ok = witness['returnCode'] == 0 and witness['status'] == 'PASS_SOFTWARE_ONLY'

baseline_result = None
baseline_detected = None
if baseline:
    baseline_result = run_test(baseline, 'legacy-baseline')
    baseline_detected = detected(baseline_result, ['order-yxz', 'normal-vertical', 'corners-at-ground'])

new_instruction = '        mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ");'
old_instruction = '        mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0);'
position_instruction = '        mereMesh.position.set(boss.x - offset.x, BOSS_HAND_BASE_Y, boss.z - offset.z);'
mutations = [
    {
        'name': 'legacy-xyz',
        'old': new_instruction,
        'new': old_instruction,
        'expected': ['order-yxz', 'normal-vertical', 'corners-at-ground'],
    },
    {
        'name': 'vertical-corpse',
        'old': new_instruction,
        'new': '        mereMesh.rotation.set(0, mereYaw, 0, "YXZ");',
        'expected': ['normal-vertical', 'corners-at-ground'],
    },
    {
        'name': 'raised-corpse',
        'old': position_instruction,
        'new': '        mereMesh.position.set(boss.x - offset.x, BOSS_HAND_BASE_Y + 0.25, boss.z - offset.z);',
        'expected': ['corners-at-ground', 'opaque-center'],
    },
    {
        'name': 'missing-opaque-offset',
        'old': position_instruction,
        'new': '        mereMesh.position.set(boss.x, BOSS_HAND_BASE_Y, boss.z);',
        'expected': ['opaque-center'],
    },
]

results = []
for mutation in mutations:
    root = work / mutation['name']
    shutil.copytree(candidate / 'mission-1-30min', root / 'mission-1-30min')
    source_path = root / relative_source
    source = source_path.read_text()
    occurrences = source.count(mutation['old'])
    if occurrences != 1:
        raise SystemExit(f"Mutation {mutation['name']}: {occurrences} occurrence(s) au lieu d’une.")
    source_path.write_text(source.replace(mutation['old'], mutation['new'], 1))
    result = run_test(root, mutation['name'])
    was_detected = detected(result, mutation['expected'])
    results.append({
        'name': mutation['name'],
        'expectedFailures': mutation['expected'],
        'detected': was_detected,
        'returnCode': result['returnCode'],
        'status': result['status'],
        'checksPassed': result['checksPassed'],
        'checksTotal': result['checksTotal'],
        'failures': result['failures'],
    })

passed = sum(row['detected'] for row in results)
status_ok = witness_ok and passed == len(mutations) and (baseline_detected is not False)
report = {
    'status': 'PASS' if status_ok else 'FAIL',
    'method': 'Témoin candidate, baseline XYZ optionnelle et mutations jetables hors du build. Aucun original n’est modifié.',
    'witness': {
        'detected': witness_ok,
        'returnCode': witness['returnCode'],
        'status': witness['status'],
        'checksPassed': witness['checksPassed'],
        'checksTotal': witness['checksTotal'],
    },
    'legacyBaseline': None if baseline_result is None else {
        'detected': baseline_detected,
        'returnCode': baseline_result['returnCode'],
        'status': baseline_result['status'],
        'checksPassed': baseline_result['checksPassed'],
        'checksTotal': baseline_result['checksTotal'],
        'failureCount': len(baseline_result['failures']),
        'failures': baseline_result['failures'],
    },
    'passed': passed,
    'total': len(mutations),
    'results': results,
    'limits': 'Les mutations prouvent que le test détecte les régressions ciblées. Elles ne constituent ni un rendu navigateur ni une validation artistique.',
}
report_path.parent.mkdir(parents=True, exist_ok=True)
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({
    'status': report['status'],
    'witness': report['witness'],
    'legacyBaseline': report['legacyBaseline'] and {
        'detected': baseline_detected,
        'failureCount': len(baseline_result['failures']),
    },
    'passed': passed,
    'total': len(mutations),
}, ensure_ascii=False, indent=2))
raise SystemExit(0 if status_ok else 1)
