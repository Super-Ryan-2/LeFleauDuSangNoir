import argparse
import hashlib
import json
import pathlib
import re

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True)
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()

baseline = pathlib.Path(args.baseline).resolve()
candidate = pathlib.Path(args.candidate).resolve()
report_path = pathlib.Path(args.report).resolve()
checks = []


def check(name, condition, detail=None):
    checks.append({'name': name, 'status': 'PASS' if condition else 'FAIL', 'detail': detail})


def files_under(root):
    return {path.relative_to(root).as_posix(): path for path in root.rglob('*') if path.is_file()}


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def parse_sums(path):
    entries = {}
    duplicates = []
    malformed = []
    if not path.exists():
        return entries, duplicates, malformed
    for line in path.read_text().splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})  \./(.+)', line)
        if not match:
            malformed.append(line)
            continue
        digest, relative = match.groups()
        if relative in entries:
            duplicates.append(relative)
        entries[relative] = digest
    return entries, duplicates, malformed


baseline_files = files_under(baseline)
candidate_files = files_under(candidate)
allowed_changed = {
    'mission-1-30min/js/mission-1-system.js',
    'mission-1-30min/README.md',
    'docs/DA-PIPELINE.md',
    'docs/audit-synchronisation.md',
    'docs/bible-canonique.md',
    'SHA256SUMS.txt',
}
new_prefix = 'tests/boss-carcasse-20261227/'
missing = sorted(set(baseline_files) - set(candidate_files))
unexpected_new = sorted(
    relative for relative in set(candidate_files) - set(baseline_files)
    if not relative.startswith(new_prefix)
)
changed = sorted(
    relative for relative in set(baseline_files) & set(candidate_files)
    if baseline_files[relative].read_bytes() != candidate_files[relative].read_bytes()
)
unexpected_changed = [relative for relative in changed if relative not in allowed_changed]
check('no-baseline-file-missing', not missing, missing)
check('no-unexpected-new-file', not unexpected_new, unexpected_new)
check('no-unexpected-changed-file', not unexpected_changed, unexpected_changed)
check('changed-file-scope', set(changed) <= allowed_changed, changed)

source_relative = 'mission-1-30min/js/mission-1-system.js'
old_instruction = '        mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0);'
new_instruction = '        mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ");'
baseline_source = baseline_files[source_relative].read_text()
candidate_source = candidate_files[source_relative].read_text()
expected_source = baseline_source.replace(old_instruction, new_instruction, 1)
check('single-runtime-line-only', baseline_source.count(old_instruction) == 1 and candidate_source == expected_source, {
    'baselineOccurrences': baseline_source.count(old_instruction),
    'candidateHasYXZ': candidate_source.count(new_instruction),
})

html_relative = 'LeFleauDuSangNoir-Mission1-30min.html'
baseline_html = baseline_files[html_relative].read_text()
candidate_html = candidate_files[html_relative].read_text()
script_pattern = re.compile(r'<script\s+id="([^"]+)"\s+src="([^"]+)"></script>')
baseline_scripts = script_pattern.findall(baseline_html)
candidate_scripts = script_pattern.findall(candidate_html)
check('html-exact', baseline_files[html_relative].read_bytes() == candidate_files[html_relative].read_bytes())
check('twelve-scripts-order-preserved', len(candidate_scripts) == 12 and candidate_scripts == baseline_scripts, candidate_scripts)

runtime_relatives = [html_relative] + sorted(
    relative for relative in candidate_files
    if relative.startswith('mission-1-30min/js/') or relative.startswith('mission-1-30min/css/')
)
color_pattern = re.compile(r'#[0-9a-fA-F]{6}\b')
baseline_colors = set()
candidate_colors = set()
for relative in runtime_relatives:
    if relative in baseline_files:
        baseline_colors.update(color_pattern.findall(baseline_files[relative].read_text()))
    candidate_colors.update(color_pattern.findall(candidate_files[relative].read_text()))
check('runtime-color-set-preserved', baseline_colors == candidate_colors, {
    'baselineUnique': len(baseline_colors),
    'candidateUnique': len(candidate_colors),
    'added': sorted(candidate_colors - baseline_colors),
    'removed': sorted(baseline_colors - candidate_colors),
})

manifest_relative = 'docs/da-manifest.json'
manifest = json.loads(candidate_files[manifest_relative].read_text())
check('manifest-exact', baseline_files[manifest_relative].read_bytes() == candidate_files[manifest_relative].read_bytes())
check('manifest-33-frames', manifest['preservedAssets']['validatedFrames'] == 33, manifest['preservedAssets']['validatedFrames'])
check('manifest-black-blood', manifest['preservedAssets']['blackBlood'] == '#000000', manifest['preservedAssets']['blackBlood'])
check('manifest-rodeur-60', manifest['preservedAssets']['rodeurFrames']['total'] == 60, manifest['preservedAssets']['rodeurFrames']['total'])
check('manifest-palette-100', manifest['assets']['rodeur-eyes-r5']['palette']['size'] == 100, manifest['assets']['rodeur-eyes-r5']['palette']['size'])

helper = candidate_files['mission-1-30min/js/standalone-helpers.js'].read_text()
marker = 'const DA_MANIFEST = '
start = helper.index(marker) + len(marker)
embedded_manifest, _ = json.JSONDecoder().raw_decode(helper[start:])
documented_manifest = {key: value for key, value in manifest.items() if key != 'mission1Candidate'}
check('embedded-manifest-sync-preserved', embedded_manifest == documented_manifest)

for relative, token in {
    'mission-1-30min/README.md': 'YXZ',
    'docs/DA-PIPELINE.md': 'YXZ',
    'docs/audit-synchronisation.md': 'rotation world-space du cadavre',
    'docs/bible-canonique.md': 'YXZ',
}.items():
    check(f'documentation-{relative}', token in candidate_files[relative].read_text(), token)

baseline_sums, baseline_duplicates, baseline_malformed = parse_sums(baseline / 'SHA256SUMS.txt')
candidate_sums, candidate_duplicates, candidate_malformed = parse_sums(candidate / 'SHA256SUMS.txt')
check('sha-no-duplicates', not candidate_duplicates, candidate_duplicates)
check('sha-no-malformed-lines', not candidate_malformed, candidate_malformed)
check('sha-no-self-reference', 'SHA256SUMS.txt' not in candidate_sums)
check('sha-no-removed-entry', not (set(baseline_sums) - set(candidate_sums)), sorted(set(baseline_sums) - set(candidate_sums)))

unexpected_entry_changes = sorted(
    relative for relative in set(baseline_sums) & set(candidate_sums)
    if baseline_sums[relative] != candidate_sums[relative] and relative not in allowed_changed
)
check('sha-no-unexpected-entry-change', not unexpected_entry_changes, unexpected_entry_changes)

unlisted = sorted(
    relative for relative in candidate_files
    if relative != 'SHA256SUMS.txt' and relative not in candidate_sums
)
check('sha-no-unlisted-local-file', not unlisted, unlisted)

exact = []
preserved_absent = []
mismatches = []
invalid_absent = []
for relative, expected_digest in sorted(candidate_sums.items()):
    path = candidate / relative
    if path.is_file():
        actual_digest = sha256(path)
        if actual_digest == expected_digest:
            exact.append(relative)
        else:
            mismatches.append({'path': relative, 'expected': expected_digest, 'actual': actual_digest})
    elif relative in baseline_sums and baseline_sums[relative] == expected_digest and not (baseline / relative).exists():
        preserved_absent.append(relative)
    else:
        invalid_absent.append(relative)
check('sha-no-mismatch', not mismatches, mismatches)
check('sha-no-invalid-absent-entry', not invalid_absent, invalid_absent)

failed = [row for row in checks if row['status'] == 'FAIL']
report = {
    'status': 'PASS_SOFTWARE_ONLY' if not failed else 'FAIL',
    'baseline': str(baseline),
    'candidate': str(candidate),
    'changedFiles': changed,
    'newFiles': sorted(set(candidate_files) - set(baseline_files)),
    'runtimeColorUniqueBefore': len(baseline_colors),
    'runtimeColorUniqueAfter': len(candidate_colors),
    'sha256': {
        'entries': len(candidate_sums),
        'exactLocalFiles': len(exact),
        'preservedAbsentFromPartialExport': len(preserved_absent),
        'preservedAbsentPaths': preserved_absent,
        'mismatches': mismatches,
        'invalidAbsent': invalid_absent,
        'duplicates': candidate_duplicates,
        'malformed': candidate_malformed,
        'unlisted': unlisted,
        'unexpectedEntryChanges': unexpected_entry_changes,
    },
    'checksPassed': len(checks) - len(failed),
    'checksTotal': len(checks),
    'limits': 'Comparaison locale à la baseline et recalcul SHA-256 des fichiers présents. Les entrées absentes de l’export partiel sont seulement préservées, pas revérifiées ici. Aucun rendu navigateur.',
    'checks': checks,
}
report_path.parent.mkdir(parents=True, exist_ok=True)
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({
    'status': report['status'],
    'checksPassed': report['checksPassed'],
    'checksTotal': report['checksTotal'],
    'changedFiles': changed,
    'newFileCount': len(report['newFiles']),
    'sha256': {key: value for key, value in report['sha256'].items() if key != 'preservedAbsentPaths'},
    'failures': failed,
}, ensure_ascii=False, indent=2))
raise SystemExit(0 if not failed else 1)
