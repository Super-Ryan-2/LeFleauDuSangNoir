import argparse
import hashlib
import json
import pathlib
import re

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True, help='Snapshot exact du parent, commit d83cf3f.')
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()
BASELINE = pathlib.Path(args.baseline).resolve()
CANDIDATE = pathlib.Path(args.candidate).resolve()
REPORT = pathlib.Path(args.report).resolve()

checks = []


def check(name, condition, detail=None):
    entry = {'name': name, 'status': 'PASS' if condition else 'FAIL', 'detail': detail}
    checks.append(entry)
    if not condition:
        raise AssertionError(f'{name}: {detail}')


def text(root, relative):
    return (root / relative).read_text()


def bytes_at(root, relative):
    return (root / relative).read_bytes()


def sha256(data):
    return hashlib.sha256(data).hexdigest()


RUNTIME_REPLACEMENTS = {
    'LeFleauDuSangNoir-Mission1-30min.html': [
        ('R · FIALES 2/2', 'R · FIOLES 2/2'),
    ],
    'mission-1-30min/js/menu-prologue-init.js': [
        ('FIALES RECHARGÉES', 'FIOLES RECHARGÉES'),
        ('VERTICAL SLICE TERMINÉE · CONSULTES LES STATISTIQUES EN PAUSE', 'VERTICAL SLICE TERMINÉE · CONSULTE LES STATISTIQUES EN PAUSE'),
        ('! · BALAYAGE · SAUTE OU SORS DU CONE', '! · BALAYAGE · SAUTE OU SORS DU CÔNE'),
        (' · FIALES ${state.fioles}/2', ' · FIOLES ${state.fioles}/2'),
    ],
    'mission-1-30min/js/mission-1-content.js': [
        ('Nous attendions le chevalier du roi. Pas toi.', 'Nous attendions le chevalier du roi.'),
        ('une trainée noire monte', 'une traînée noire monte'),
        ('un petit chevalier sans visage git sous la table', 'un petit chevalier sans visage gît sous la table'),
    ],
}

OLD_DOOR_BLOCK = '''> Nous attendions le chevalier du roi. Pas toi.

Le joueur peut interpréter cette hostilité comme la peur, la colère ou la corruption du villageois. Dans la réalité, l’homme vient de distinguer le Porteur de Lucian.'''
NEW_DOOR_BLOCK = '''> Nous attendions le chevalier du roi.

Le joueur peut y voir de l’espoir, de la peur ou une simple inquiétude. La phrase ne confirme ni l’identité du chevalier attendu ni celle du joueur. Après le twist, elle peut évoquer rétrospectivement des villageois qui attendaient Lucian alors que le Porteur était déjà présent, sans lever l’ambiguïté pendant la mission 1.'''
OLD_DA_LINE = '- Aucun dialogue n’est modifié dans ce chantier visuel. L’inventaire des textes implémentés et l’arbitrage de « Nous attendions le chevalier du roi. Pas toi. » sont traités séparément.'
NEW_DA_LINE = '- Aucun dialogue n’est modifié dans ce chantier visuel R5. L’arbitrage éditorial du 27 décembre 2026 est appliqué séparément dans `door-man`, avec synchronisation de la bible et de l’audit ; l’indice `house2-table` reste inchangé.'
AUDIT_HEADING = '### 16. P1 : arbitrage éditorial de `door-man` et coquilles de la candidate'
STRUCTURAL_HEADING = '## Vérifications structurelles et chiffrées'
TEST_PREFIX = 'tests/editorial-20261227/'
ALLOWED_EXISTING = set(RUNTIME_REPLACEMENTS) | {
    'docs/bible-canonique.md',
    'docs/DA-PIPELINE.md',
    'docs/audit-synchronisation.md',
}

status = 'PASS_SOFTWARE_ONLY'
error = None
changed_existing = []
try:
    # Chaque fichier runtime doit être exactement réversible aux remplacements arbitrés.
    for relative, replacements in RUNTIME_REPLACEMENTS.items():
        baseline_text = text(BASELINE, relative)
        candidate_text = text(CANDIDATE, relative)
        restored = candidate_text
        for index, (old, new) in enumerate(replacements, 1):
            check(f'{relative}-new-{index}', candidate_text.count(new) == 1, candidate_text.count(new))
            check(f'{relative}-old-absent-{index}', old not in candidate_text)
            restored = restored.replace(new, old)
        check(f'{relative}-exact-editorial-scope', restored == baseline_text)

    bible_baseline = text(BASELINE, 'docs/bible-canonique.md')
    bible_candidate = text(CANDIDATE, 'docs/bible-canonique.md')
    check('canon-door-man-exact', bible_candidate.count(NEW_DOOR_BLOCK) == 1)
    check('canon-old-rejection-absent', OLD_DOOR_BLOCK not in bible_candidate)
    check('canon-exact-editorial-scope', bible_candidate.replace(NEW_DOOR_BLOCK, OLD_DOOR_BLOCK) == bible_baseline)
    check('canon-ambiguity-preserved', 'ne confirme ni l’identité du chevalier attendu ni celle du joueur' in bible_candidate)
    check('canon-porteur-lucian-distincts', 'le Porteur était déjà présent' in bible_candidate and 'vous êtes Sir Lucian' in bible_candidate)

    da_baseline = text(BASELINE, 'docs/DA-PIPELINE.md')
    da_candidate = text(CANDIDATE, 'docs/DA-PIPELINE.md')
    check('da-editorial-reference-exact', da_candidate.count(NEW_DA_LINE) == 1)
    check('da-exact-editorial-scope', da_candidate.replace(NEW_DA_LINE, OLD_DA_LINE) == da_baseline)

    audit_baseline = text(BASELINE, 'docs/audit-synchronisation.md')
    audit_candidate = text(CANDIDATE, 'docs/audit-synchronisation.md')
    check('audit-heading-once', audit_candidate.count(AUDIT_HEADING) == 1)
    start = audit_candidate.find('\n' + AUDIT_HEADING)
    end = audit_candidate.find('\n' + STRUCTURAL_HEADING, start + 1)
    check('audit-section-bounded', start >= 0 and end > start)
    restored_audit = audit_candidate[:start] + audit_candidate[end:]
    check('audit-insertion-only', restored_audit == audit_baseline)
    check('audit-rationale-present', 'révélait trop tôt' in audit_candidate and 'Pas toi' in audit_candidate)
    check('audit-conservation-present', 'cachette' in audit_candidate[start:end] and 'Mael' in audit_candidate[start:end])

    # Les textes explicitement conservés et les fichiers hors périmètre restent identiques.
    for name, relative in {
        'cachette-conservee': 'mission-1-30min/js/mission-1-system.js',
        'mael-prototype-conserve': 'mission-1-30min/js/village-interactions.js',
        'prologue-conserve': 'mission-1-30min/js/prologue-draw.js',
        'helper-r5-conserve': 'mission-1-30min/js/standalone-helpers.js',
        'rodeurs-logique-conservee': 'mission-1-30min/js/rodeur-system.js',
        'arrivee-conservee': 'mission-1-30min/js/arrival-system.js',
        'audio-conserve': 'mission-1-30min/js/audio-system.js',
    }.items():
        check(name, bytes_at(BASELINE, relative) == bytes_at(CANDIDATE, relative), relative)

    content = text(CANDIDATE, 'mission-1-30min/js/mission-1-content.js')
    check('house2-table-conserve', '[ sous la table, une phrase a été effacée avec soin. Il reste seulement : « nous attendions » ]' in content)
    html = text(CANDIDATE, 'LeFleauDuSangNoir-Mission1-30min.html')
    check('progression-initiale-non-modifiee', 'PROGRESSION 0/11 · SECONDAIRES 0/7' in html)

    baseline_files = {p.relative_to(BASELINE).as_posix() for p in BASELINE.rglob('*') if p.is_file()}
    candidate_files = {p.relative_to(CANDIDATE).as_posix() for p in CANDIDATE.rglob('*') if p.is_file()}
    compared = (baseline_files | candidate_files) - {'SHA256SUMS.txt'}
    compared = {relative for relative in compared if not relative.startswith(TEST_PREFIX)}
    changed_existing = sorted(
        relative for relative in compared
        if relative in baseline_files and relative in candidate_files
        and bytes_at(BASELINE, relative) != bytes_at(CANDIDATE, relative)
    )
    added = sorted(relative for relative in candidate_files - baseline_files if not relative.startswith(TEST_PREFIX))
    removed = sorted(relative for relative in baseline_files - candidate_files if not relative.startswith(TEST_PREFIX))
    check('changed-files-exact', set(changed_existing) == ALLOWED_EXISTING, changed_existing)
    check('no-unexpected-addition', not added, added)
    check('no-unexpected-removal', not removed, removed)

    script_pattern = re.compile(r'<script id="([^"]+)" src="([^"]+)"></script>')
    baseline_scripts = script_pattern.findall(text(BASELINE, 'LeFleauDuSangNoir-Mission1-30min.html'))
    candidate_scripts = script_pattern.findall(html)
    check('twelve-scripts-order', len(candidate_scripts) == 12 and candidate_scripts == baseline_scripts)

    color_pattern = re.compile(r'#[0-9a-fA-F]{6}\b')
    runtime_files = [relative for relative in compared if relative.endswith(('.js', '.css', '.html'))]
    baseline_colors = set()
    candidate_colors = set()
    for relative in runtime_files:
        if relative in baseline_files:
            baseline_colors.update(color_pattern.findall(text(BASELINE, relative)))
        if relative in candidate_files:
            candidate_colors.update(color_pattern.findall(text(CANDIDATE, relative)))
    check('no-new-colors', not (candidate_colors - baseline_colors), sorted(candidate_colors - baseline_colors))
    check('no-removed-colors', not (baseline_colors - candidate_colors), sorted(baseline_colors - candidate_colors))

    manifest = json.loads(text(CANDIDATE, 'docs/da-manifest.json'))
    helper_sha = sha256(bytes_at(CANDIDATE, 'mission-1-30min/js/standalone-helpers.js'))
    sync = manifest['mission1Candidate']['embeddedManifestSync']
    check('manifest-helper-sha', sync['helpersSha256'] == helper_sha, helper_sha)
except Exception as caught:
    status = 'FAIL'
    error = {'message': str(caught), 'type': type(caught).__name__}

report = {
    'status': status,
    'baseline': str(BASELINE),
    'candidate': str(CANDIDATE),
    'checksPassed': sum(entry['status'] == 'PASS' for entry in checks),
    'checksTotal': len(checks),
    'changedExistingFiles': changed_existing,
    'error': error,
    'limits': 'Comparaison statique et réversibilité exacte des textes. Cela ne prouve ni le rendu navigateur, ni la lisibilité humaine, ni le déploiement Pages.',
    'checks': checks,
}
REPORT.parent.mkdir(parents=True, exist_ok=True)
REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: report[key] for key in ('status', 'checksPassed', 'checksTotal', 'changedExistingFiles', 'error')}, ensure_ascii=False, indent=2))
raise SystemExit(0 if status == 'PASS_SOFTWARE_ONLY' else 1)
