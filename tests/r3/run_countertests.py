import argparse
import copy
import json
import pathlib
import shutil
import subprocess
import sys

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
BASELINE = None
CANDIDATE = None
WORK = None
HELPER = pathlib.Path('mission-1-30min/js/standalone-helpers.js')


def replace_exact(root, relative, old, new):
    path = root / relative
    text = path.read_text()
    count = text.count(old)
    if count != 1:
        raise AssertionError(f'{relative}: occurrence count {count}, expected 1')
    path.write_text(text.replace(old, new, 1))


def read_assignment(root, name):
    prefix = f'const {name} = '
    lines = (root / HELPER).read_text().splitlines()
    for index, line in enumerate(lines):
        if line.startswith(prefix):
            return index, json.loads(line[len(prefix):].rstrip(';'))
    raise KeyError(name)


def write_assignment(root, name, line_index, lines, value):
    lines[line_index] = f'const {name} = ' + json.dumps(value, separators=(',', ':')) + ';'
    (root / HELPER).write_text('\n'.join(lines) + '\n')


def decode(data):
    pixels = []
    for color, count in data['rle']:
        pixels.extend([color] * count)
    assert len(pixels) == data['width'] * data['height']
    return pixels


def encode(data, pixels):
    runs = []
    for value in pixels:
        if runs and runs[-1][0] == value:
            runs[-1][1] += 1
        else:
            runs.append([value, 1])
    return {'width': data['width'], 'height': data['height'], 'rle': runs}


def mutate_frames(root, mutation):
    lines = (root / HELPER).read_text().splitlines()
    line_index, frames = read_assignment(root, 'GENERATED_CHARACTER_FRAMES')
    mutation(frames)
    write_assignment(root, 'GENERATED_CHARACTER_FRAMES', line_index, lines, frames)


def alter_frozen(frames):
    key = 'villager-0-front-0'
    pixels = decode(frames[key])
    index = next(i for i, value in enumerate(pixels) if value >= 0)
    pixels[index] = (pixels[index] + 1) % 100
    frames[key] = encode(frames[key], pixels)


def delete_blood(frames):
    del frames['rodeur-front-0-blood-1']


def flatten_blood(frames):
    frames['rodeur-front-0-blood-2'] = copy.deepcopy(frames['rodeur-front-0-blood-1'])


def move_eye(frames):
    key = 'rodeur-front-0'
    pixels = decode(frames[key])
    source = 10 * 48 + 23
    destination = 10 * 48 + 24
    pixels[source], pixels[destination] = pixels[destination], pixels[source]
    frames[key] = encode(frames[key], pixels)


CASES = [
    {'name': 'frame-gelee-altere', 'kind': 'asset', 'mutation': lambda root: mutate_frames(root, alter_frozen), 'expected': 'preserved-frames-exact'},
    {'name': 'variante-sang-supprimee', 'kind': 'asset', 'mutation': lambda root: mutate_frames(root, delete_blood), 'expected': 'frame-count-93'},
    {'name': 'sang-non-progressif', 'kind': 'asset', 'mutation': lambda root: mutate_frames(root, flatten_blood), 'expected': 'blood-count-rodeur-front-0-blood-2'},
    {'name': 'yeux-deplaces', 'kind': 'asset', 'mutation': lambda root: mutate_frames(root, move_eye), 'expected': 'eye-scope-rodeur-front-0'},
    {'name': 'stage-fige', 'kind': 'runtime', 'mutation': lambda root: replace_exact(root, 'mission-1-30min/js/mission-1-system.js', 'actor.bloodStage = getRodeurBloodStage(actor.hp, actor.maxHp);', 'actor.bloodStage = 0;'), 'expected': 'main-hit-0'},
    {'name': 'cibles-pnj-desactivees', 'kind': 'runtime', 'mutation': lambda root: replace_exact(root, 'mission-1-30min/js/mission-1-system.js', 'const additionalTargets = options.getAdditionalAttackTargets ? options.getAdditionalAttackTargets() : [];', 'const additionalTargets = [];'), 'expected': 'mael-hit-0'},
    {'name': 'fuite-interieure-figee', 'kind': 'runtime', 'mutation': lambda root: replace_exact(root, 'mission-1-30min/js/arrival-system.js', 'const INTERIOR_FLEE_SPEED = 2.35;', 'const INTERIOR_FLEE_SPEED = 0;'), 'expected': 'flee-moves-away'},
    {'name': 'aveugle-interaction-reactivee', 'kind': 'runtime', 'mutation': lambda root: replace_exact(root, 'mission-1-30min/js/village-interactions.js', 'if (target.id === "mael" && !living()) return;', 'if (target.id === "mael" && false) return;'), 'expected': 'mael-interaction-disabled'},
    {'name': 'manifeste-desynchronise', 'kind': 'asset', 'mutation': lambda root: replace_exact(root, HELPER, 'const DA_MANIFEST = {"version":"1.2.0"', 'const DA_MANIFEST = {"version":"1.1.0"'), 'expected': 'manifest-embedded-exact'},
]


def run_case(case):
    root = WORK / case['name']
    shutil.copytree(CANDIDATE, root)
    case['mutation'](root)
    report = root / 'countertest-report.json'
    if case['kind'] == 'asset':
        command = [sys.executable, str(SCRIPT_DIR / 'test_assets.py'), '--baseline', str(BASELINE), '--candidate', str(root), '--report', str(report)]
    else:
        command = ['node', str(SCRIPT_DIR / 'test_runtime.js'), str(root), str(report)]
    completed = subprocess.run(command, cwd=SCRIPT_DIR, text=True, capture_output=True, timeout=120)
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
        'kind': case['kind'],
        'expectedFailure': case['expected'],
        'actualFailure': actual[-1600:],
        'mutantStatus': status,
        'returnCode': completed.returncode,
        'status': 'PASS' if detected else 'FAIL',
    }


def main():
    global BASELINE, CANDIDATE, WORK
    parser = argparse.ArgumentParser(description='Exécute les mutations R3 dans des copies jetables hors du candidate.')
    parser.add_argument('--baseline', required=True)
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
        print(json.dumps({'name': result['name'], 'status': result['status'], 'expected': result['expectedFailure']}, ensure_ascii=False))
    report = {
        'status': 'PASS' if all(result['status'] == 'PASS' for result in results) else 'FAIL',
        'passed': sum(result['status'] == 'PASS' for result in results),
        'total': len(results),
        'method': 'Copies jetables du candidate. Chaque mutation doit faire échouer le contrôle précis attendu. Aucun fichier du candidate ou du baseline est modifié.',
        'results': results,
    }
    report_path = pathlib.Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(json.dumps({'status': report['status'], 'passed': report['passed'], 'total': report['total'], 'report': str(report_path)}, ensure_ascii=False))
    if report['status'] != 'PASS':
        raise SystemExit(1)


if __name__ == '__main__':
    main()
