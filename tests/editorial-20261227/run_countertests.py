import argparse
import json
import pathlib
import shutil
import subprocess
import sys

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True)
parser.add_argument('--candidate', required=True)
parser.add_argument('--work', required=True, help='Dossier jetable obligatoirement hors du candidate.')
parser.add_argument('--report', required=True)
args = parser.parse_args()
BASELINE = pathlib.Path(args.baseline).resolve()
CANDIDATE = pathlib.Path(args.candidate).resolve()
WORK = pathlib.Path(args.work).resolve()
REPORT = pathlib.Path(args.report).resolve()
TEST_SCRIPT = pathlib.Path(__file__).resolve().with_name('test_editorial.py')

if WORK == CANDIDATE or CANDIDATE in WORK.parents:
    raise SystemExit('Le dossier --work doit être hors du candidate.')
if WORK.exists():
    shutil.rmtree(WORK)
WORK.mkdir(parents=True)

OLD_DOOR_BLOCK = '''> Nous attendions le chevalier du roi. Pas toi.

Le joueur peut interpréter cette hostilité comme la peur, la colère ou la corruption du villageois. Dans la réalité, l’homme vient de distinguer le Porteur de Lucian.'''
NEW_DOOR_BLOCK = '''> Nous attendions le chevalier du roi.

Le joueur peut y voir de l’espoir, de la peur ou une simple inquiétude. La phrase ne confirme ni l’identité du chevalier attendu ni celle du joueur. Après le twist, elle peut évoquer rétrospectivement des villageois qui attendaient Lucian alors que le Porteur était déjà présent, sans lever l’ambiguïté pendant la mission 1.'''

MUTATIONS = [
    ('door-man-reintroduit', 'mission-1-30min/js/mission-1-content.js', 'Nous attendions le chevalier du roi.', 'Nous attendions le chevalier du roi. Pas toi.'),
    ('coquille-fiales', 'LeFleauDuSangNoir-Mission1-30min.html', 'R · FIOLES 2/2', 'R · FIALES 2/2'),
    ('cachette-modifiee', 'mission-1-30min/js/mission-1-system.js', 'Tu sors de sous le plancher. Les bruits du moulin reprennent.', 'Tu sors de sous le lit. Les bruits de Valmire reprennent.'),
    ('mael-modifie', 'mission-1-30min/js/village-interactions.js', 'Approche. Je t’entends respirer.', 'Approche. Je vous entends respirer.'),
    ('progression-modifiee', 'LeFleauDuSangNoir-Mission1-30min.html', 'PROGRESSION 0/11 · SECONDAIRES 0/7', 'PROGRESSION 0/9 · SECONDAIRES 0/7'),
    ('dialogue-non-arbitre', 'mission-1-30min/js/mission-1-content.js', 'Les cloches sonnent seules depuis trois nuits.', 'Les cloches sonnent seules depuis quatre nuits.'),
    ('canon-ancien', 'docs/bible-canonique.md', NEW_DOOR_BLOCK, OLD_DOOR_BLOCK),
    ('helper-modifie', 'mission-1-30min/js/standalone-helpers.js', 'function noise(seed) {', 'function noiseMutated(seed) {'),
]


def run_test(candidate, report_path):
    completed = subprocess.run(
        [sys.executable, str(TEST_SCRIPT), '--baseline', str(BASELINE), '--candidate', str(candidate), '--report', str(report_path)],
        capture_output=True,
        text=True,
        timeout=60,
    )
    report = json.loads(report_path.read_text())
    return completed, report


results = []
control_completed, control_report = run_test(CANDIDATE, WORK / 'control.json')
control_pass = control_completed.returncode == 0 and control_report.get('status') == 'PASS_SOFTWARE_ONLY'
results.append({'name': 'control-candidate', 'status': 'PASS' if control_pass else 'FAIL', 'returnCode': control_completed.returncode})

for name, relative, old, new in MUTATIONS:
    mutated = WORK / name
    shutil.copytree(CANDIDATE, mutated)
    path = mutated / relative
    content = path.read_text()
    count = content.count(old)
    if count != 1:
        results.append({'name': name, 'status': 'FAIL', 'error': f'Mutations source invalide: {count} occurrence(s)'})
        continue
    path.write_text(content.replace(old, new))
    report_path = WORK / f'{name}.json'
    completed, report = run_test(mutated, report_path)
    detected = completed.returncode != 0 and report.get('status') == 'FAIL'
    results.append({
        'name': name,
        'status': 'PASS' if detected else 'FAIL',
        'returnCode': completed.returncode,
        'detected': detected,
        'firstFailure': next((entry['name'] for entry in report.get('checks', []) if entry.get('status') == 'FAIL'), None),
    })

passed = sum(result['status'] == 'PASS' for result in results)
status = 'PASS_SOFTWARE_ONLY' if control_pass and passed == len(results) else 'FAIL'
report = {
    'status': status,
    'checksPassed': passed,
    'checksTotal': len(results),
    'mutationsDetected': sum(result.get('detected') is True for result in results),
    'mutationsTotal': len(MUTATIONS),
    'results': results,
    'limits': 'Mutations jetables hors du candidate. Cela valide la sensibilité du contrôle statique, pas le rendu navigateur.',
}
REPORT.parent.mkdir(parents=True, exist_ok=True)
REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(report, ensure_ascii=False, indent=2))
raise SystemExit(0 if status == 'PASS_SOFTWARE_ONLY' else 1)
