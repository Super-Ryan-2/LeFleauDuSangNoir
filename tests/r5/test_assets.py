import argparse
import hashlib
import json
import pathlib
import re

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True, help='Snapshot R4 exact avant le décalage des yeux R5.')
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()
BASELINE = pathlib.Path(args.baseline)
CANDIDATE = pathlib.Path(args.candidate)
HELPER = pathlib.Path('mission-1-30min/js/standalone-helpers.js')
checks = []


def check(name, condition, detail=None):
    if not condition:
        raise AssertionError(f'{name}: {detail}')
    checks.append({'name': name, 'status': 'PASS', 'detail': detail})


def assigned(path, name):
    prefix = f'const {name} = '
    for line in path.read_text().splitlines():
        if line.startswith(prefix):
            return json.loads(line[len(prefix):].rstrip(';'))
    raise KeyError(name)


def decode(data, palette):
    pixels = []
    for color_index, count in data['rle']:
        assert isinstance(color_index, int) and isinstance(count, int) and count > 0
        assert color_index == -1 or 0 <= color_index < len(palette)
        pixels.extend([color_index] * count)
    assert len(pixels) == data['width'] * data['height']
    return pixels


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def json_sha(value):
    return sha256_bytes(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode())


def rgb(hex_color):
    value = hex_color.lstrip('#')
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def pixel_sha(pixels, palette):
    rgba = bytearray()
    for index in pixels:
        rgba.extend((0, 0, 0, 0) if index < 0 else (*rgb(palette[index]), 255))
    return sha256_bytes(rgba)


def frame_record(key, data, pixels, palette):
    return {
        'key': key,
        'runs': len(data['rle']),
        'opaquePixels': sum(value >= 0 for value in pixels),
        'pixelSha256': pixel_sha(pixels, palette),
    }


def pixel_set_sha(keys):
    canonical = {
        key: {
            'width': frames[key]['width'],
            'height': frames[key]['height'],
            'pixelSha256': pixel_sha(decode(frames[key], palette), palette),
        }
        for key in sorted(keys)
    }
    return json_sha(canonical)


def targets(spec, view):
    return {y * W + x for kind in ('orbit', 'iris') for x, y in spec[view][kind]}


baseline_frames = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_FRAMES')
frames = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_FRAMES')
baseline_palette = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_PALETTE')
palette = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_PALETTE')
baseline_meta = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_META')
meta = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_META')

check('palette-id-x100', palette == baseline_palette and len(palette) == 100, len(palette))
preserved = [key for key in baseline_frames if key.startswith(('villager-', 'mael-', 'corpse'))]
check('preserved-count-33', len(preserved) == 33, len(preserved))
check('preserved-frames-exact', all(frames.get(key) == baseline_frames[key] for key in preserved))
check('frame-count-93', len(frames) == 93, len(frames))
check('rodeur-frame-count-60', len([key for key in frames if key.startswith('rodeur-')]) == 60)
for key, data in frames.items():
    decode(data, palette)
check('rle-decode-all-93', True, 93)

W = 48
SKIN = set(range(85, 91))
SKIN_MAP = {85: 73, 86: 75, 87: 77, 88: 78, 89: 56, 90: 64}
NEW_SKIN = set(SKIN_MAP.values())
ORBIT = palette.index('#6f1518')
IRIS = palette.index('#b52a2d')
HIGHLIGHT = palette.index('#f05a44')
RED = {ORBIT, IRIS, HIGHLIGHT}
BLACK = palette.index('#000000')
CLOTHES = set(range(91, 95))
FACE_BROWN = palette.index('#493833')
R4_EYES = {
    'front': {'orbit': [(22, 9), (27, 9)], 'iris': [(23, 9), (26, 9)]},
    'side': {'orbit': [(29, 8)], 'iris': [(30, 8)]},
    'back': {'orbit': [], 'iris': []},
}
R5_EYES = {
    'front': {'orbit': [(21, 8), (26, 8)], 'iris': [(22, 8), (25, 8)]},
    'side': {'orbit': [(28, 7)], 'iris': [(29, 7)]},
    'back': {'orbit': [], 'iris': []},
}
SUPPORT_EXCEPTIONS = {
    ('rodeur-front-0', 22, 8),
    ('rodeur-front-2', 22, 8),
    ('rodeur-front-attack', 22, 8),
}
BASE_KEYS = [f'rodeur-{view}-{frame}' for view in ('front', 'side', 'back') for frame in (0, 1, 2, 3, 'attack')]
BLOOD_KEYS = [f'{key}-blood-{stage}' for key in BASE_KEYS for stage in (1, 2, 3)]
base_pixels = {}
base_changes = {}
support_warnings = []
total_change_count = 0

for key in BASE_KEYS:
    view = key.split('-')[1]
    before = decode(baseline_frames[key], baseline_palette)
    after = decode(frames[key], palette)
    base_pixels[key] = after
    old_targets = targets(R4_EYES, view)
    new_targets = targets(R5_EYES, view)
    allowed = old_targets | new_targets
    for index in sorted(new_targets):
        x, y = index % W, index // W
        support = before[index]
        exception = (key, x, y) in SUPPORT_EXCEPTIONS
        valid_support = support in NEW_SKIN or (exception and support == FACE_BROWN and (x, y) == (22, 8))
        check(f'eye-support-{key}-{x}-{y}', valid_support, {'index': support, 'color': palette[support] if support >= 0 else None})
        if support not in NEW_SKIN:
            support_warnings.append({
                'key': key,
                'pixel': [x, y],
                'index': support,
                'color': palette[support],
                'decision': 'Brun de visage R4 déjà présent, autorisé explicitement sous le nouvel iris gauche ; aucune couleur ajoutée.',
            })
    check(f'base-transparency-{key}', all((a < 0) == (b < 0) for a, b in zip(before, after)), key)
    check(f'base-no-old-green-{key}', not any(value in SKIN for value in after), key)
    preserved_errors = [
        {'pixel': [index % W, index // W], 'before': a, 'after': b}
        for index, (a, b) in enumerate(zip(before, after))
        if index not in allowed and a != b
    ]
    check(f'non-eye-preserved-{key}', not preserved_errors, preserved_errors[:5])
    changed = {index for index, (a, b) in enumerate(zip(before, after)) if a != b}
    base_changes[key] = changed
    total_change_count += len(changed)
    check(f'r5-shift-exact-{key}', changed == allowed, {
        'actual': [[index % W, index // W] for index in sorted(changed)],
        'expected': [[index % W, index // W] for index in sorted(allowed)],
    })
    expected_red = {y * W + x: ORBIT for x, y in R5_EYES[view]['orbit']}
    expected_red.update({y * W + x: IRIS for x, y in R5_EYES[view]['iris']})
    actual_red = {index: value for index, value in enumerate(after) if value in RED}
    check(f'eye-exact-{key}', actual_red == expected_red, {'actual': actual_red, 'expected': expected_red})
    check(f'old-r4-position-rejected-{key}', all(after[index] not in RED for index in old_targets - new_targets), key)
    check(f'eye-no-highlight-{key}', HIGHLIGHT not in after, key)
    for index in expected_red:
        x, y = index % W, index // W
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            xx, yy = x + dx, y + dy
            value = after[yy * W + xx] if 0 <= xx < W and 0 <= yy < 80 else -1
            check(f'eye-neighbor-{key}-{x}-{y}-{dx}-{dy}', value >= 0 and value != BLACK and value not in CLOTHES, value)
    if view == 'back':
        check(f'back-exact-{key}', before == after and not actual_red, key)

check('support-warning-count-3', len(support_warnings) == 3, support_warnings)
check('support-warning-set-exact', {(row['key'], *row['pixel']) for row in support_warnings} == SUPPORT_EXCEPTIONS, support_warnings)
check('support-warning-color-exact', all(row['index'] == FACE_BROWN and row['color'] == '#493833' for row in support_warnings), support_warnings)
check('base-change-count-60', total_change_count == 60, total_change_count)

check('eye-meta-r5', meta['rodeur']['eyeFinalPixels'] == {'front': [[22, 8], [25, 8]], 'side': [[29, 7]]})
check('orbit-meta-r5', meta['rodeur']['eyeOrbitFinalPixels'] == {'front': [[21, 8], [26, 8]], 'side': [[28, 7]]})
check('eye-previous-meta-r4', meta['rodeur']['previousEyeFinalPixels'] == baseline_meta['rodeur']['eyeFinalPixels'])
check('orbit-previous-meta-r4', meta['rodeur']['previousEyeOrbitFinalPixels'] == baseline_meta['rodeur']['eyeOrbitFinalPixels'])
check('eye-r4-history-preserved', meta['rodeur']['r4EyeFinalPixels'] == baseline_meta['rodeur']['eyeFinalPixels'] and meta['rodeur']['r4EyeOrbitFinalPixels'] == baseline_meta['rodeur']['eyeOrbitFinalPixels'])
check('skin-meta-r4-preserved', meta['rodeur']['skinColors'] == baseline_meta['rodeur']['skinColors'] == [palette[index] for index in (73, 75, 77, 78, 56, 64)])
check('design-still-pending', meta['rodeur']['designStatus'] == 'EN ATTENTE DE VALIDATION PAR RYAN POUR LE DESIGN GLOBAL')
check('meta-support-warnings-exact', meta['rodeur']['r5EyeSupportWarnings'] == support_warnings, meta['rodeur'].get('r5EyeSupportWarnings'))

blood_masks = {}
blood_summary = {}
blood_change_count = 0
for base_key in BASE_KEYS:
    baseline_base = decode(baseline_frames[base_key], baseline_palette)
    candidate_base = base_pixels[base_key]
    delta = base_changes[base_key]
    previous_added = set()
    stage_counts = []
    for stage in (1, 2, 3):
        key = f'{base_key}-blood-{stage}'
        baseline_variant = decode(baseline_frames[key], baseline_palette)
        pixels = decode(frames[key], palette)
        variant_changes = {index for index, (a, b) in enumerate(zip(baseline_variant, pixels)) if a != b}
        blood_change_count += len(variant_changes)
        check(f'blood-delta-exact-{key}', variant_changes == delta, {'actual': len(variant_changes), 'expected': len(delta)})
        check(f'blood-delta-values-{key}', all(pixels[index] == candidate_base[index] for index in delta), key)
        expected_added = {index for index, (a, b) in enumerate(zip(baseline_base, baseline_variant)) if a != b}
        added = {index for index, (a, b) in enumerate(zip(candidate_base, pixels)) if a != b}
        check(f'blood-mask-exact-{key}', added == expected_added, {'actual': len(added), 'expected': len(expected_added)})
        check(f'blood-only-black-{key}', all(candidate_base[index] >= 0 and candidate_base[index] != BLACK and pixels[index] == BLACK for index in added), key)
        check(f'blood-region-{key}', all(16 <= index // W <= 58 for index in added), key)
        check(f'blood-transparency-{key}', all((a < 0) == (b < 0) for a, b in zip(baseline_variant, pixels)) and all((a < 0) == (b < 0) for a, b in zip(candidate_base, pixels)), key)
        check(f'blood-eyes-{key}', all(a == b for a, b in zip(candidate_base, pixels) if a in RED or b in RED), key)
        check(f'blood-regression-{key}', added and previous_added < added, {'previous': len(previous_added), 'actual': len(added)})
        previous_added = added
        stage_counts.append(len(added))
        blood_masks[key] = sorted(added)
    blood_summary[base_key] = stage_counts

check('blood-variant-count-45', len(blood_masks) == 45, len(blood_masks))
check('blood-change-count-180', blood_change_count == 180, blood_change_count)
check('base-pixel-set-regression', pixel_set_sha(BASE_KEYS) == '2152e1e80a8ab272ca66ae28a8b1b66f585c5239e2840de27aed18d6dce44d19', pixel_set_sha(BASE_KEYS))
check('blood-pixel-set-regression', pixel_set_sha(BLOOD_KEYS) == '6798cb51eb2a95b00b4ccf3a080a00ce5c81ebfd95e8d337bd7ac41652dba3c0', pixel_set_sha(BLOOD_KEYS))
check('blood-mask-set-regression', json_sha(blood_masks) == '88d2c0ef6c46428e02df77b552079f278b5a77a830e5ebdc45a6d614bdc9d64a', json_sha(blood_masks))

helper_text = (CANDIDATE / HELPER).read_text()
check('rodeur-raw-decoder', 'function generatedRawPixelTexture(key) {\n  return generatedCharacterTexture(key, daRawFill);\n}' in helper_text)
check('rodeur-stage-api', 'function getRodeurTextures(view = "front", attack = false, bloodStage = 0)' in helper_text)
check('shared-pnj-constants', 'const PNJ_MAX_HP = 45;\nconst PNJ_DEATH_SECONDS = 0.9;' in helper_text)

runtime_files = [pathlib.Path('LeFleauDuSangNoir-Mission1-30min.html')]
runtime_files += [pathlib.Path('mission-1-30min/css') / name for name in ('menu-prologue-style.css', 'pixel-font.css')]
runtime_files += [pathlib.Path('mission-1-30min/js') / name for name in (
    'standalone-helpers.js', 'prologue-frames.js', 'standalone-app-prefix.js', 'audio-system.js',
    'rodeur-system.js', 'arrival-system.js', 'village-interactions.js', 'prologue-draw.js',
    'mission-1-content.js', 'mission-1-system.js', 'menu-prologue-init.js', 'three.r128.min.js'
)]
color_pattern = re.compile(r'#[0-9a-fA-F]{6}\b')
baseline_colors = set()
candidate_colors = set()
modified_runtime = []
for relative in runtime_files:
    baseline_bytes = (BASELINE / relative).read_bytes()
    candidate_bytes = (CANDIDATE / relative).read_bytes()
    if baseline_bytes != candidate_bytes:
        modified_runtime.append(str(relative))
    baseline_colors.update(color_pattern.findall(baseline_bytes.decode()))
    candidate_colors.update(color_pattern.findall(candidate_bytes.decode()))
check('no-new-colors', not (candidate_colors - baseline_colors), sorted(candidate_colors - baseline_colors))
check('no-removed-colors', not (baseline_colors - candidate_colors), sorted(baseline_colors - candidate_colors))
for relative in runtime_files:
    if relative != HELPER:
        check(f'unchanged-{relative}', (BASELINE / relative).read_bytes() == (CANDIDATE / relative).read_bytes(), str(relative))
check('modified-scope-helper-only', modified_runtime == [str(HELPER)], modified_runtime)
check('menu-prologue-init-unchanged', (BASELINE / 'mission-1-30min/js/menu-prologue-init.js').read_bytes() == (CANDIDATE / 'mission-1-30min/js/menu-prologue-init.js').read_bytes())
check('dialogues-unchanged', all((BASELINE / relative).read_bytes() == (CANDIDATE / relative).read_bytes() for relative in (
    'mission-1-30min/js/mission-1-content.js',
    'mission-1-30min/js/village-interactions.js',
    'mission-1-30min/js/prologue-draw.js',
    'mission-1-30min/js/mission-1-system.js',
    'mission-1-30min/js/menu-prologue-init.js',
)))

script_pattern = re.compile(r'<script id="([^"]+)" src="([^"]+)"></script>')
baseline_scripts = script_pattern.findall((BASELINE / 'LeFleauDuSangNoir-Mission1-30min.html').read_text())
candidate_scripts = script_pattern.findall((CANDIDATE / 'LeFleauDuSangNoir-Mission1-30min.html').read_text())
check('twelve-scripts-order', len(candidate_scripts) == 12 and candidate_scripts == baseline_scripts, candidate_scripts)

manifest_path = CANDIDATE / 'docs/da-manifest.json'
docs_manifest = json.loads(manifest_path.read_text())
embedded_manifest = assigned(CANDIDATE / HELPER, 'DA_MANIFEST')
expected_embedded = {key: value for key, value in docs_manifest.items() if key != 'mission1Candidate'}
check('manifest-version-r5', docs_manifest.get('version') == '1.4.0' and docs_manifest.get('visualRevision') == '2026-12-27-R5')
check('manifest-embedded-exact', embedded_manifest == expected_embedded)
candidate_manifest = docs_manifest.get('mission1Candidate', {})
sync = candidate_manifest.get('embeddedManifestSync', {})
helper_sha = sha256_bytes((CANDIDATE / HELPER).read_bytes())
check('manifest-helper-sha', sync.get('helpersSha256') == helper_sha, helper_sha)
check('manifest-candidate-block-excluded', sync.get('candidateBlockExcluded') is True and 'mission1Candidate' not in embedded_manifest)
check('manifest-new-asset-declarations', all(key in sync.get('newEmbeddedAssets', []) for key in ('rodeur-eyes-r5', 'rodeur-blood-stages-r5')))
check('manifest-rodeur-design-still-pending', docs_manifest.get('preservedAssets', {}).get('rodeurDesign') == 'EN ATTENTE DE VALIDATION PAR RYAN')
check('manifest-r4-superseded', all(docs_manifest['assets'][key].get('supersededBy') == replacement for key, replacement in (
    ('rodeur-skin-eyes-r4', 'rodeur-eyes-r5'), ('rodeur-blood-stages-r4', 'rodeur-blood-stages-r5'))))
check('manifest-r3-history-preserved', all(docs_manifest['assets'][key].get('supersededBy') == replacement for key, replacement in (
    ('rodeur-eyes-r3', 'rodeur-skin-eyes-r4'), ('rodeur-blood-stages-r3', 'rodeur-blood-stages-r4'))))

manifest_summary = {}
for asset_name, keys in (('rodeur-eyes-r5', BASE_KEYS), ('rodeur-blood-stages-r5', BLOOD_KEYS)):
    asset = docs_manifest['assets'][asset_name]
    declared_frames = asset.get('frames', {})
    check(f'manifest-key-set-{asset_name}', set(declared_frames) == set(keys), {'declared': len(declared_frames), 'expected': len(keys)})
    check(f'manifest-source-{asset_name}', asset.get('sourceSha256') == sha256_bytes((BASELINE / HELPER).read_bytes()))
    check(f'manifest-palette-{asset_name}', asset.get('palette', {}).get('size') == 100 and asset.get('palette', {}).get('sha256') == json_sha(palette) and asset.get('palette', {}).get('newColors') == [] and asset.get('palette', {}).get('removedColors') == [])
    for key in keys:
        data = frames[key]
        pixels = decode(data, palette)
        actual = frame_record(key, data, pixels, palette)
        if asset_name == 'rodeur-blood-stages-r5':
            base_key = key.rsplit('-blood-', 1)[0]
            actual.update({
                'baseKey': base_key,
                'stage': int(key.rsplit('-', 1)[1]),
                'addedBlackPixels': len(blood_masks[key]),
                'maskSha256': json_sha(blood_masks[key]),
            })
        check(f'manifest-frame-{key}', declared_frames.get(key) == actual, {'declared': declared_frames.get(key), 'actual': actual})
    aggregate = pixel_set_sha(keys)
    check(f'manifest-pixel-set-{asset_name}', asset.get('pixelSetSha256') == aggregate, aggregate)
    manifest_summary[asset_name] = {'frames': len(keys), 'pixelSetSha256': aggregate}

base_asset = docs_manifest['assets']['rodeur-eyes-r5']
check('manifest-change-counts', base_asset.get('changedPixels') == 60 and base_asset.get('skinPixelsChanged') == 0 and base_asset.get('eyePixelsChanged') == 60, {
    'total': base_asset.get('changedPixels'), 'skin': base_asset.get('skinPixelsChanged'), 'eye': base_asset.get('eyePixelsChanged')})
check('manifest-shift-exact', base_asset.get('shift') == {'x': -1, 'y': -1, 'views': ['front', 'side'], 'backUnchanged': True}, base_asset.get('shift'))
check('manifest-support-warnings', base_asset.get('supportWarningCount') == 3 and base_asset.get('supportWarnings') == support_warnings, base_asset.get('supportWarnings'))
check('manifest-no-highlight-or-back-eyes', base_asset.get('brightHighlightsUsed') is False and base_asset.get('backHasEyes') is False)
check('manifest-mechanics-unchanged', base_asset.get('mechanicsChanged') is False and docs_manifest['assets']['rodeur-blood-stages-r5'].get('mechanicsChanged') is False)
check('manifest-blood-masks-exact', docs_manifest['assets']['rodeur-blood-stages-r5'].get('masksExact') is True and docs_manifest['assets']['rodeur-blood-stages-r5'].get('originalMasksFrom') == 'rodeur-blood-stages-r3')
candidate_r5 = candidate_manifest.get('r5', {})
check('manifest-candidate-r5-helper', candidate_r5.get('helperSha256') == helper_sha)
check('manifest-candidate-r5-counts', candidate_r5.get('baseChangedPixels') == 60 and candidate_r5.get('bloodChangedPixels') == 180 and candidate_r5.get('bloodMasksExact') is True)
check('manifest-candidate-r5-warnings', candidate_r5.get('supportWarnings') == support_warnings)
check('manifest-browser-not-validated', candidate_r5.get('browserValidation') == 'NON EFFECTUÉE' and candidate_r5.get('humanPlaytest') == 'NON EFFECTUÉ')

report = {
    'status': 'PASS_LOGICIEL_SEULEMENT_AVEC_3_AVERTISSEMENTS' if len(support_warnings) == 3 else 'PASS_LOGICIEL_SEULEMENT',
    'checksPassed': len(checks),
    'checksTotal': len(checks),
    'paletteSize': len(palette),
    'preservedFramesExact': len(preserved),
    'framesTotal': len(frames),
    'rodeurFrames': 60,
    'totalBaseChangedPixels': total_change_count,
    'totalBloodChangedPixels': blood_change_count,
    'skinChangedPixels': 0,
    'eyeChangedPixels': total_change_count,
    'supportWarnings': support_warnings,
    'bloodVariants': len(blood_masks),
    'bloodAddedPixels': blood_summary,
    'basePixelSetSha256': pixel_set_sha(BASE_KEYS),
    'bloodPixelSetSha256': pixel_set_sha(BLOOD_KEYS),
    'bloodMaskSetSha256': json_sha(blood_masks),
    'uniqueAddedColors': sorted(candidate_colors - baseline_colors),
    'uniqueRemovedColors': sorted(baseline_colors - candidate_colors),
    'modifiedRuntimeFiles': modified_runtime,
    'scripts': candidate_scripts,
    'manifest': manifest_summary,
    'limits': 'Tests statiques et décodage logiciel. Les trois supports #493833 sont un avertissement documenté, pas une validation artistique. Aucun navigateur, WebGL, GPU, appareil physique ou validation artistique.',
    'checks': checks,
}
report_path = pathlib.Path(args.report)
report_path.parent.mkdir(parents=True, exist_ok=True)
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in report.items() if key not in ('checks', 'bloodAddedPixels', 'scripts', 'supportWarnings')}, ensure_ascii=False, indent=2))
