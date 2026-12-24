import argparse
import hashlib
import json
import math
import pathlib
import re

parser = argparse.ArgumentParser()
parser.add_argument('--baseline', required=True)
parser.add_argument('--candidate', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()
BASELINE = pathlib.Path(args.baseline)
CANDIDATE = pathlib.Path(args.candidate)
HELPER = 'mission-1-30min/js/standalone-helpers.js'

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
        if index < 0:
            rgba.extend((0, 0, 0, 0))
        else:
            rgba.extend((*rgb(palette[index]), 255))
    return sha256_bytes(rgba)


baseline_frames = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_FRAMES')
candidate_frames = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_FRAMES')
baseline_palette = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_PALETTE')
palette = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_PALETTE')
baseline_meta = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_META')
meta = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_META')

check('palette-id-x100', palette == baseline_palette and len(palette) == 100, len(palette))
preserved = [key for key in baseline_frames if key.startswith(('villager-', 'mael-', 'corpse'))]
check('preserved-count-33', len(preserved) == 33, len(preserved))
check('preserved-frames-exact', all(candidate_frames.get(key) == baseline_frames[key] for key in preserved))
check('frame-count-93', len(candidate_frames) == 93, len(candidate_frames))
check('rodeur-frame-count-60', len([key for key in candidate_frames if key.startswith('rodeur-')]) == 60)

for key, data in candidate_frames.items():
    decode(data, palette)
check('rle-decode-all-93', True, 93)

allowed = {
    'front': {(23, 8), (26, 8), (23, 9), (26, 9), (23, 10), (26, 10)},
    'side': {(30, 8), (30, 9), (29, 8), (29, 9)},
    'back': set(),
}
eye_changes = 0
base_pixels = {}
for view in ('front', 'side', 'back'):
    for frame in (0, 1, 2, 3, 'attack'):
        key = f'rodeur-{view}-{frame}'
        before = decode(baseline_frames[key], baseline_palette)
        after = decode(candidate_frames[key], palette)
        base_pixels[key] = after
        changed = {index for index, (a, b) in enumerate(zip(before, after)) if a != b}
        coords = {(index % 48, index // 48) for index in changed}
        check(f'eye-scope-{key}', coords <= allowed[view], sorted(coords - allowed[view]))
        eye_changes += len(changed)
        if view == 'back':
            check(f'eye-back-unchanged-{frame}', before == after)
check('eye-change-count-50', eye_changes == 50, eye_changes)

orbit = palette.index('#6f1518')
iris = palette.index('#b52a2d')
highlight = palette.index('#f05a44')
red_indices = {orbit, iris, highlight}
for frame in (0, 1, 2, 3, 'attack'):
    front = base_pixels[f'rodeur-front-{frame}']
    side = base_pixels[f'rodeur-side-{frame}']
    back = base_pixels[f'rodeur-back-{frame}']
    check(f'eye-front-iris-{frame}', [i for i, value in enumerate(front) if value == iris] == [10 * 48 + 23, 10 * 48 + 26])
    check(f'eye-front-orbit-{frame}', {i for i, value in enumerate(front) if value == orbit} == {9 * 48 + 23, 9 * 48 + 26})
    check(f'eye-side-iris-{frame}', [i for i, value in enumerate(side) if value == iris] == [9 * 48 + 29])
    check(f'eye-side-orbit-{frame}', [i for i, value in enumerate(side) if value == orbit] == [8 * 48 + 29])
    check(f'eye-back-none-{frame}', not any(value in red_indices for value in back))
check('eye-meta-r3', meta['rodeur']['eyeFinalPixels'] == {'front': [[23, 10], [26, 10]], 'side': [[29, 9]]})
check('eye-previous-meta', meta['rodeur']['previousEyeFinalPixels'] == baseline_meta['rodeur']['eyeFinalPixels'])

blood_keys = [key for key in candidate_frames if '-blood-' in key]
check('blood-variant-count-45', len(blood_keys) == 45, len(blood_keys))
black = palette.index('#000000')
check('blood-strict-black', palette[black] == '#000000')
ratios = (0.06, 0.14, 0.24)
blood_summary = {}
for view in ('front', 'side', 'back'):
    for frame in (0, 1, 2, 3, 'attack'):
        base_key = f'rodeur-{view}-{frame}'
        base = base_pixels[base_key]
        region_opaque = sum(1 for index, value in enumerate(base) if value >= 0 and 16 <= index // 48 <= 58)
        expected_counts = [math.ceil(region_opaque * ratio) for ratio in ratios]
        added_sets = []
        stage_counts = []
        for stage, expected in enumerate(expected_counts, start=1):
            key = f'{base_key}-blood-{stage}'
            check(f'blood-key-{key}', key in candidate_frames)
            pixels = decode(candidate_frames[key], palette)
            added = {index for index, (a, b) in enumerate(zip(base, pixels)) if a != b}
            added_sets.append(added)
            stage_counts.append(len(added))
            check(f'blood-count-{key}', len(added) == expected, {'actual': len(added), 'expected': expected})
            check(f'blood-only-black-{key}', all(base[index] >= 0 and base[index] != black and pixels[index] == black for index in added))
            check(f'blood-region-{key}', all(16 <= index // 48 <= 58 for index in added))
            check(f'blood-transparency-{key}', all((a < 0) == (b < 0) for a, b in zip(base, pixels)))
            check(f'blood-eyes-{key}', all(a == b for a, b in zip(base, pixels) if a in red_indices))
        check(f'blood-monotonic-{base_key}', added_sets[0] < added_sets[1] < added_sets[2], stage_counts)
        blood_summary[base_key] = stage_counts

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
for relative in runtime_files:
    baseline_colors.update(color_pattern.findall((BASELINE / relative).read_text()))
    candidate_colors.update(color_pattern.findall((CANDIDATE / relative).read_text()))
check('no-new-colors', not (candidate_colors - baseline_colors), sorted(candidate_colors - baseline_colors))
check('no-removed-colors', not (baseline_colors - candidate_colors), sorted(baseline_colors - candidate_colors))

allowed_modified = {
    pathlib.Path(HELPER),
    pathlib.Path('mission-1-30min/js/mission-1-system.js'),
    pathlib.Path('mission-1-30min/js/arrival-system.js'),
    pathlib.Path('mission-1-30min/js/village-interactions.js'),
    pathlib.Path('mission-1-30min/js/menu-prologue-init.js'),
}
unchanged = []
for relative in runtime_files:
    if relative in allowed_modified:
        continue
    same = hashlib.sha256((BASELINE / relative).read_bytes()).digest() == hashlib.sha256((CANDIDATE / relative).read_bytes()).digest()
    check(f'unchanged-{relative}', same)
    unchanged.append(str(relative))

script_pattern = re.compile(r'<script id="([^"]+)" src="([^"]+)"></script>')
baseline_scripts = script_pattern.findall((BASELINE / 'LeFleauDuSangNoir-Mission1-30min.html').read_text())
candidate_scripts = script_pattern.findall((CANDIDATE / 'LeFleauDuSangNoir-Mission1-30min.html').read_text())
check('twelve-scripts-order', len(candidate_scripts) == 12 and candidate_scripts == baseline_scripts, candidate_scripts)

manifest_path = CANDIDATE / 'docs/da-manifest.json'
manifest_summary = None
if manifest_path.exists():
    docs_manifest = json.loads(manifest_path.read_text())
    embedded_manifest = assigned(CANDIDATE / HELPER, 'DA_MANIFEST')
    expected_embedded = {key: value for key, value in docs_manifest.items() if key != 'mission1Candidate'}
    check('manifest-version-r3', docs_manifest.get('version') == '1.2.0' and docs_manifest.get('visualRevision') == '2026-12-24-R3')
    check('manifest-embedded-exact', embedded_manifest == expected_embedded)
    candidate_manifest = docs_manifest.get('mission1Candidate', {})
    sync = candidate_manifest.get('embeddedManifestSync', {})
    helper_sha = sha256_bytes((CANDIDATE / HELPER).read_bytes())
    check('manifest-helper-sha', sync.get('helpersSha256') == helper_sha, helper_sha)
    check('manifest-new-asset-declarations', all(key in sync.get('newEmbeddedAssets', []) for key in ('rodeur-eyes-r3', 'rodeur-blood-stages-r3')))
    check('manifest-rodeur-design-still-pending', docs_manifest.get('preservedAssets', {}).get('rodeurDesign') == 'EN ATTENTE DE VALIDATION PAR RYAN')
    check('manifest-r2-superseded', docs_manifest['assets']['rodeur-eyes-r2'].get('supersededBy') == 'rodeur-eyes-r3')

    base_keys = [f'rodeur-{view}-{frame}' for view in ('front', 'side', 'back') for frame in (0, 1, 2, 3, 'attack')]
    blood_keys = [f'{key}-blood-{stage}' for key in base_keys for stage in (1, 2, 3)]
    manifest_summary = {}
    for asset_name, keys in (('rodeur-eyes-r3', base_keys), ('rodeur-blood-stages-r3', blood_keys)):
        asset = docs_manifest['assets'][asset_name]
        declared_frames = asset.get('frames', {})
        check(f'manifest-key-set-{asset_name}', set(declared_frames) == set(keys), {'declared': len(declared_frames), 'expected': len(keys)})
        check(f'manifest-source-{asset_name}', asset.get('sourceSha256') == sha256_bytes((BASELINE / HELPER).read_bytes()))
        check(f'manifest-palette-{asset_name}', asset.get('palette', {}).get('size') == 100 and asset.get('palette', {}).get('sha256') == json_sha(palette) and asset.get('palette', {}).get('newColors') == [])
        actual_canonical = {}
        for key in keys:
            data = candidate_frames[key]
            pixels = decode(data, palette)
            digest = pixel_sha(pixels, palette)
            actual = {
                'key': key,
                'runs': len(data['rle']),
                'opaquePixels': sum(value >= 0 for value in pixels),
                'pixelSha256': digest,
            }
            if asset_name == 'rodeur-blood-stages-r3':
                base_key = key.rsplit('-blood-', 1)[0]
                base = base_pixels[base_key]
                added = {index for index, (before, after) in enumerate(zip(base, pixels)) if before != after}
                actual.update({
                    'baseKey': base_key,
                    'stage': int(key.rsplit('-', 1)[1]),
                    'addedBlackPixels': len(added),
                })
            check(f'manifest-frame-{key}', declared_frames.get(key) == actual)
            actual_canonical[key] = {
                'width': data['width'],
                'height': data['height'],
                'pixelSha256': digest,
            }
        aggregate = json_sha(actual_canonical)
        check(f'manifest-pixel-set-{asset_name}', asset.get('pixelSetSha256') == aggregate, aggregate)
        manifest_summary[asset_name] = {'frames': len(keys), 'pixelSetSha256': aggregate}

report = {
    'status': 'PASS_LOGICIEL_SEULEMENT',
    'checksPassed': len(checks),
    'checksTotal': len(checks),
    'paletteSize': len(palette),
    'preservedFramesExact': len(preserved),
    'framesTotal': len(candidate_frames),
    'eyeChanges': eye_changes,
    'bloodVariants': len(blood_keys),
    'bloodAddedPixels': blood_summary,
    'uniqueAddedColors': sorted(candidate_colors - baseline_colors),
    'uniqueRemovedColors': sorted(baseline_colors - candidate_colors),
    'unchangedRuntimeFiles': unchanged,
    'scripts': candidate_scripts,
    'manifest': manifest_summary,
    'limits': 'Tests statiques et décodage logiciel. Aucun navigateur, WebGL, GPU, appareil physique ou validation artistique.',
    'checks': checks,
}
pathlib.Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=2))
print(json.dumps({key: value for key, value in report.items() if key not in ('checks', 'bloodAddedPixels', 'unchangedRuntimeFiles', 'scripts')}, ensure_ascii=False, indent=2))
