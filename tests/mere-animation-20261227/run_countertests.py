#!/usr/bin/env python3
"""Contre-tests R6 jetables : témoin candidate PASS, puis dix mutations détectées.

Aucune mutation n'est appliquée au candidate. Les copies temporaires sont
supprimées après lecture de leurs rapports. Bibliothèque standard + Node requis.
"""

import argparse
import base64
import copy
import hashlib
import importlib.util
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

TEST_DIR = pathlib.Path(__file__).resolve().parent
DEFAULT_CANDIDATE = TEST_DIR.parent.parent
HELPER = pathlib.Path('mission-1-30min/js/standalone-helpers.js')
SYSTEM = pathlib.Path('mission-1-30min/js/mission-1-system.js')
MANIFEST = pathlib.Path('docs/da-manifest.json')
NATIVE_SVG = pathlib.Path('assets/images/Jeu/mere-animation-native-r6.svg')
SOURCE_SVG = pathlib.Path('assets/images/References/mere-poses-ciblees-validees-20261227.svg')
SOURCE_SHA256 = '226e501fc52f5eed6be42cd9aa16d09a863f81b8e4cd8a8d087b97ae7d0be77e'

spec = importlib.util.spec_from_file_location('mere_assets', TEST_DIR / 'test_assets_and_render.py')
assets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assets)


def sha256_path(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def replace_once(path, old, new):
    path = pathlib.Path(path)
    text = path.read_text()
    count = text.count(old)
    if count != 1:
        raise AssertionError(f'{path}: {count} occurrences au lieu de une: {old[:100]}')
    path.write_text(text.replace(old, new, 1))


def mutate_first_opaque(path, constant, palette_size):
    value = assets.assigned(path, constant)
    changed = False
    for index, run in enumerate(value['rle']):
        color_index, count = run
        if color_index >= 0:
            new_index = (color_index + 1) % palette_size
            if new_index == color_index:
                new_index = (new_index + 1) % palette_size
            if count == 1:
                value['rle'][index][0] = new_index
            else:
                value['rle'][index:index + 1] = [[color_index, count - 1], [new_index, 1]]
            changed = True
            break
    if not changed:
        raise AssertionError(f'Aucun pixel opaque dans {constant}')
    assets.replace_assigned(path, constant, value)


def mutate_walk_without_displacement(root):
    replace_once(
        root / SYSTEM,
        'return boss.state === "chase" && boss.moving ? "walk" : "idle";',
        'return boss.state === "chase" ? "walk" : "idle";',
    )


def mutate_fixed_heart(root):
    replace_once(
        root / SYSTEM,
        'const heartPixel = MISSION1_MERE_HEART_PIXELS[variant];',
        'const heartPixel = MISSION1_MERE_HEART_PIXELS.idle;',
    )


def mutate_rain_mapping(root):
    replace_once(
        root / SYSTEM,
        'if (["rain", "sweep", "fireline"].includes(boss.attack.type)) return "ashRain";',
        'if (false) return "ashRain";',
    )


def mutate_ground_slam_impact(root):
    replace_once(
        root / SYSTEM,
        'if (boss.groundSlamPose > 0) return "groundSlam";',
        'if (false) return "groundSlam";',
    )


def mutate_hands_visible(root):
    path = root / SYSTEM
    text = path.read_text()
    start_marker = '  function updateBossHandVisuals() {'
    end_marker = '  function updateTelegraphVisuals() {'
    start = text.index(start_marker)
    end = text.index(end_marker, start + len(start_marker))
    section = text[start:end]
    if section.count('hideBossHands();') != 1:
        raise AssertionError('Section updateBossHandVisuals inattendue')
    section = section.replace('hideBossHands();', 'bossHands.forEach((hand) => { hand.visible = true; });', 1)
    path.write_text(text[:start] + section + text[end:])


def mutate_dead_only(root):
    path = root / HELPER
    frames = assets.assigned(path, 'MISSION1_MERE_FRAMES')
    dead = copy.deepcopy(frames['dead'])
    changed = False
    for index, run in enumerate(dead['rle']):
        color_index, count = run
        if color_index >= 0:
            new_index = (color_index + 1) % 43
            if count == 1:
                dead['rle'][index][0] = new_index
            else:
                dead['rle'][index:index + 1] = [[color_index, count - 1], [new_index, 1]]
            changed = True
            break
    if not changed:
        raise AssertionError('dead sans pixel opaque')
    frames['dead'] = dead
    assets.replace_assigned(path, 'MISSION1_MERE_FRAMES', frames)


def mutate_relic(root):
    mutate_first_opaque(root / HELPER, 'MISSION1_HEART_RELIC_FRAME', 43)


def mutate_manifest_desync(root):
    replace_once(root / HELPER, 'const DA_MANIFEST = {"version":"1.5.0"', 'const DA_MANIFEST = {"version":"1.4.0"')


def mutate_native_proof(root):
    path = root / NATIVE_SVG
    png = assets.embedded_png(path)
    width, height, rgba = assets.decode_png(png)
    mutable = bytearray(rgba)
    for index in range(0, len(mutable), 4):
        if mutable[index + 3]:
            mutable[index] = (mutable[index] + 1) % 256
            break
    else:
        raise AssertionError('Preuve native sans pixel opaque')
    encoded = base64.b64encode(assets.encode_png(width, height, bytes(mutable))).decode()
    text = path.read_text()
    pattern = r'data:image/png;base64,[A-Za-z0-9+/=]+'
    if len(re.findall(pattern, text)) != 1:
        raise AssertionError('PNG base64 natif inattendu')
    path.write_text(re.sub(pattern, 'data:image/png;base64,' + encoded, text, count=1))


def mutate_nearest(root):
    replace_once(root / HELPER, 'texture.magFilter = THREE.NearestFilter;', 'texture.magFilter = THREE.LinearFilter;')


MUTATIONS = [
    {'name': 'walk-sans-deplacement', 'kind': 'node', 'expected': 'mapping-idle', 'function': mutate_walk_without_displacement},
    {'name': 'ancre-coeur-fixe', 'kind': 'node', 'expected': 'heart-anchor-walk', 'function': mutate_fixed_heart},
    {'name': 'mapping-pluie-supprime', 'kind': 'node', 'expected': 'mapping-rain', 'function': mutate_rain_mapping},
    {'name': 'pose-impact-groundslam-supprimee', 'kind': 'node', 'expected': 'mapping-groundSlam-impact', 'function': mutate_ground_slam_impact},
    {'name': 'mains-3d-visibles', 'kind': 'node', 'expected': 'hands-hidden-rain', 'function': mutate_hands_visible},
    {'name': 'frame-dead-mutee', 'kind': 'assets', 'expected': 'frame-measures-dead', 'function': mutate_dead_only},
    {'name': 'relique-mutee', 'kind': 'assets', 'expected': 'preserved-MISSION1_HEART_RELIC_FRAME', 'function': mutate_relic},
    {'name': 'manifeste-desynchronise', 'kind': 'assets', 'expected': 'manifest-embedded-exact', 'function': mutate_manifest_desync},
    {'name': 'preuve-native-mutee', 'kind': 'assets', 'expected': 'native-proof-rle-exact', 'function': mutate_native_proof},
    {'name': 'nearest-desactive', 'kind': 'node', 'expected': 'mere-nearest-idle', 'function': mutate_nearest},
]


def run_command(command):
    return subprocess.run(command, capture_output=True, text=True, timeout=120)


def run_node_test(root, report, baseline=None):
    command = ['node', str(TEST_DIR / 'test_mere_animation.js'), str(root), str(report)]
    if baseline:
        command.append(str(baseline))
    completed = run_command(command)
    data = json.loads(pathlib.Path(report).read_text()) if pathlib.Path(report).exists() else None
    return completed, data


def run_asset_test(root, baseline, source_board, report, proof_dir):
    command = [
        sys.executable, str(TEST_DIR / 'test_assets_and_render.py'),
        '--candidate', str(root), '--baseline', str(baseline),
        '--source-board', str(source_board), '--report', str(report),
        '--proof-dir', str(proof_dir),
    ]
    completed = run_command(command)
    data = json.loads(pathlib.Path(report).read_text()) if pathlib.Path(report).exists() else None
    return completed, data


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--candidate', default=str(DEFAULT_CANDIDATE))
    parser.add_argument('--baseline', required=True)
    parser.add_argument('--source-board', help='PNG validé ; par défaut, extraction du SVG source du candidate')
    parser.add_argument('--report', default=str(TEST_DIR / 'reports/countertests.json'))
    args = parser.parse_args()
    candidate = pathlib.Path(args.candidate).resolve()
    baseline = pathlib.Path(args.baseline).resolve()
    report_path = pathlib.Path(args.report).resolve()
    protected = [HELPER, SYSTEM, MANIFEST, NATIVE_SVG, SOURCE_SVG]
    protected_before = {str(relative): sha256_path(candidate / relative) for relative in protected}

    with tempfile.TemporaryDirectory(prefix='mere-r6-countertests-') as temporary:
        temp = pathlib.Path(temporary)
        if args.source_board:
            source_board = pathlib.Path(args.source_board).resolve()
        else:
            source_board = temp / 'validated-source.png'
            source_board.write_bytes(assets.embedded_png(candidate / SOURCE_SVG))
        source_sha = sha256_path(source_board)
        if source_sha != SOURCE_SHA256:
            raise AssertionError(f'Planche source inattendue: {source_sha}')

        witness_node_process, witness_node = run_node_test(candidate, temp / 'witness-node.json', baseline)
        witness_asset_process, witness_asset = run_asset_test(candidate, baseline, source_board, temp / 'witness-assets.json', temp / 'witness-proof')
        witness_ok = (
            witness_node_process.returncode == 0 and witness_node and witness_node.get('status') == 'PASS_SOFTWARE_ONLY'
            and witness_node.get('checksPassed') == 69 and witness_node.get('checksTotal') == 69
            and witness_asset_process.returncode == 0 and witness_asset and witness_asset.get('status') == 'PASS_LOGICIEL_SEULEMENT'
        )
        results = []
        if witness_ok:
            for mutation in MUTATIONS:
                mutant = temp / mutation['name']
                shutil.copytree(candidate, mutant)
                mutation['function'](mutant)
                if mutation['kind'] == 'node':
                    process, data = run_node_test(mutant, temp / f"{mutation['name']}.json")
                    failed_names = [entry.get('name') for entry in (data or {}).get('failed', [])]
                    output = '\n'.join((process.stdout, process.stderr))
                    detected = process.returncode != 0 and mutation['expected'] in failed_names
                    detail = {
                        'checksPassed': (data or {}).get('checksPassed'),
                        'checksTotal': (data or {}).get('checksTotal'),
                        'failedNames': failed_names,
                    }
                else:
                    process, data = run_asset_test(mutant, baseline, source_board, temp / f"{mutation['name']}.json", temp / f"{mutation['name']}-proof")
                    output = '\n'.join((process.stdout, process.stderr))
                    detected = process.returncode != 0 and mutation['expected'] in output
                    detail = {'assertionDetected': mutation['expected'] in output}
                results.append({
                    'name': mutation['name'],
                    'kind': mutation['kind'],
                    'expectedFailure': mutation['expected'],
                    'status': 'DETECTED' if detected else 'NOT_DETECTED',
                    'returnCode': process.returncode,
                    'detail': detail,
                    'output': output[-4000:],
                })
                shutil.rmtree(mutant)

        protected_after = {str(relative): sha256_path(candidate / relative) for relative in protected}
        unchanged = protected_before == protected_after
        detected_count = sum(result['status'] == 'DETECTED' for result in results)
        status = 'PASS_SOFTWARE_ONLY' if witness_ok and unchanged and detected_count == len(MUTATIONS) else 'FAIL'
        report = {
            'status': status,
            'candidate': str(candidate),
            'baseline': str(baseline),
            'sourceBoardSha256': source_sha,
            'witness': {
                'status': 'PASS' if witness_ok else 'FAIL',
                'targeted': {
                    'returnCode': witness_node_process.returncode,
                    'checksPassed': (witness_node or {}).get('checksPassed'),
                    'checksTotal': (witness_node or {}).get('checksTotal'),
                    'status': (witness_node or {}).get('status'),
                },
                'assets': {
                    'returnCode': witness_asset_process.returncode,
                    'checksPassed': (witness_asset or {}).get('checksPassed'),
                    'checksTotal': (witness_asset or {}).get('checksTotal'),
                    'status': (witness_asset or {}).get('status'),
                },
            },
            'mutationsDetected': detected_count,
            'mutationsTotal': len(MUTATIONS),
            'candidateProtectedFilesUnchanged': unchanged,
            'countertests': results,
            'limits': 'Mutations dans des copies temporaires et simulations Node/Python seulement. Aucun vrai navigateur, WebGL, GPU, déploiement Pages ou playtest humain. Les témoins et mutations sont comptés séparément, sans addition des méta-contrôles.',
        }
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps({
            'status': status,
            'witness': report['witness'],
            'mutationsDetected': detected_count,
            'mutationsTotal': len(MUTATIONS),
            'candidateProtectedFilesUnchanged': unchanged,
            'reportPath': str(report_path),
        }, ensure_ascii=False, indent=2))
        raise SystemExit(0 if status == 'PASS_SOFTWARE_ONLY' else 1)


if __name__ == '__main__':
    main()
