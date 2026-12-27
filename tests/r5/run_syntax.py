import argparse
import hashlib
import json
import pathlib
import re
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()
root = pathlib.Path(args.candidate).resolve()
html_path = root / 'LeFleauDuSangNoir-Mission1-30min.html'
html = html_path.read_text()
scripts = re.findall(r'<script\s+id="([^"]+)"\s+src="([^"]+)"></script>', html)
results = []
for script_id, src in scripts:
    path = root / src
    command = ['node', '--check', str(path)]
    completed = subprocess.run(command, capture_output=True, text=True, timeout=60)
    results.append({
        'id': script_id,
        'src': src,
        'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
        'returnCode': completed.returncode,
        'status': 'PASS' if completed.returncode == 0 else 'FAIL',
        'stdout': completed.stdout,
        'stderr': completed.stderr,
    })
passed = sum(row['status'] == 'PASS' for row in results)
report = {
    'status': 'PASS' if len(results) == 12 and passed == 12 else 'FAIL',
    'passed': passed,
    'total': len(results),
    'htmlSha256': hashlib.sha256(html_path.read_bytes()).hexdigest(),
    'results': results,
    'limits': 'Syntaxe Node seulement, pas exécution navigateur.',
}
report_path = pathlib.Path(args.report)
report_path.parent.mkdir(parents=True, exist_ok=True)
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: report[key] for key in ('status', 'passed', 'total')}, ensure_ascii=False))
for row in results:
    if row['status'] != 'PASS':
        print(row['src'], row['stderr'])
raise SystemExit(0 if report['status'] == 'PASS' else 1)
