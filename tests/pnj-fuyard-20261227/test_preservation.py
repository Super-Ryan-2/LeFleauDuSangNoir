import argparse
import hashlib
import json
import pathlib
import re

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True)
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True, help='Rapport obligatoirement hors du candidate.')
args = parser.parse_args()

baseline = pathlib.Path(args.baseline).resolve()
candidate = pathlib.Path(args.candidate).resolve()
report_path = pathlib.Path(args.report).resolve()
if report_path == candidate or candidate in report_path.parents:
    raise ValueError('--report doit être hors du candidate pour éviter une auto-référence SHA-256.')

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
    'mission-1-30min/js/arrival-system.js',
    'mission-1-30min/README.md',
    'docs/audit-synchronisation.md',
    'docs/DA-PIPELINE.md',
    'tests/r3/README.md',
    'tests/r3/test_runtime.js',
    'tests/r3/reports/runtime-tests.json',
    'tests/r4/README.md',
    'tests/r4/test_runtime.js',
    'tests/r4/reports/runtime-tests.json',
    'tests/r5/README.md',
    'tests/r5/test_runtime.js',
    'tests/r5/reports/runtime-tests.json',
    'SHA256SUMS.txt',
}
new_prefix = 'tests/pnj-fuyard-20261227/'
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

runtime_changed = [
    relative for relative in changed
    if relative == 'LeFleauDuSangNoir-Mission1-30min.html'
    or relative.startswith('mission-1-30min/js/')
    or relative.startswith('mission-1-30min/css/')
]
check('runtime-change-arrival-only', runtime_changed == ['mission-1-30min/js/arrival-system.js'], runtime_changed)

html_relative = 'LeFleauDuSangNoir-Mission1-30min.html'
baseline_html = baseline_files[html_relative].read_text()
candidate_html = candidate_files[html_relative].read_text()
script_pattern = re.compile(r'<script\s+id="([^"]+)"\s+src="([^"]+)"></script>')
baseline_scripts = script_pattern.findall(baseline_html)
candidate_scripts = script_pattern.findall(candidate_html)
check('html-exact', baseline_files[html_relative].read_bytes() == candidate_files[html_relative].read_bytes())
check('twelve-scripts-order-preserved', len(candidate_scripts) == 12 and candidate_scripts == baseline_scripts, candidate_scripts)

arrival_relative = 'mission-1-30min/js/arrival-system.js'
baseline_arrival = baseline_files[arrival_relative].read_text()
candidate_arrival = candidate_files[arrival_relative].read_text()
check('arrival-baseline-has-no-entry', 'function updateExteriorDoorEntry' not in baseline_arrival)
for token in (
    'const EXTERIOR_DOOR_ENTRY_DURATION = 0.65;',
    'const EXTERIOR_DOOR_ENTRY_INSIDE_DISTANCE = 0.45;',
    'enterAndHide: true',
    'function updateExteriorDoorEntry(actor, door, step, time, exteriorVisible)',
    'const [entryX, , entryZ] = actor.doorEntryPosition;',
    'actor.doorEntryStart = { x: actor.mesh.position.x, z: actor.mesh.position.z };',
    'actor.hidden = true;',
    'door.material.map = closedDoor;',
):
    check(f'arrival-token-{token[:42]}', token in candidate_arrival, token)
check('fourth-has-no-interior-zone', 'interiorZone: null, interiorEntryPosition: null, interiorPosition: null, enterAndHide: true' in candidate_arrival)
check('pnj-hp-constant-preserved', 'const PNJ_MAX_HP = 45;' in candidate_files['mission-1-30min/js/standalone-helpers.js'].read_text())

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

content = candidate_files['mission-1-30min/js/mission-1-content.js'].read_text()
check('door-man-dialogue-preserved', content.count('Nous attendions le chevalier du roi.') == 1 and 'Pas toi' not in content)
mission_source = candidate_files['mission-1-30min/js/mission-1-system.js'].read_text()
check('boss-450-preserved', 'hp: 450' in mission_source and 'maxHp: 450' in mission_source)
check('two-summons-preserved', mission_source.count('summoned: true') == 2, mission_source.count('summoned: true'))
check('rodeur-hp-45-preserved', 'const RODEUR_MAX_HP = 45;' in candidate_files['mission-1-30min/js/rodeur-system.js'].read_text())
check('mission-system-unchanged', baseline_files['mission-1-30min/js/mission-1-system.js'].read_bytes() == candidate_files['mission-1-30min/js/mission-1-system.js'].read_bytes())
check('dialogue-content-unchanged', baseline_files['mission-1-30min/js/mission-1-content.js'].read_bytes() == candidate_files['mission-1-30min/js/mission-1-content.js'].read_bytes())

for relative, tokens in {
    'mission-1-30min/README.md': ('quatrième fuyard', '0,65 s', '0,45 m derrière', 'sans intérieur jouable'),
    'docs/audit-synchronisation.md': ('### 18.', 'quatrième fuyard', '0,45 m derrière', 'aucun intérieur jouable'),
    'docs/DA-PIPELINE.md': ('Franchissement du seuil', '28/28', '7/7'),
    'tests/r3/README.md': ('341/341', 'fourth-stays-visible'),
    'tests/r4/README.md': ('341/341', 'quatrième fuyard'),
    'tests/r5/README.md': ('341/341', 'pnj-fuyard-20261227', '28/28'),
    'tests/pnj-fuyard-20261227/README.md': ('28/28', '7/7', 'PASS_SOFTWARE_ONLY', '341/341'),
}.items():
    text = candidate_files[relative].read_text()
    for token in tokens:
        check(f'documentation-{relative}-{token}', token in text, token)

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
