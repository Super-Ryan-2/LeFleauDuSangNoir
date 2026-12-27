#!/usr/bin/env python3
"""Preuves DA R6 de la Mère des Cendres, bibliothèque standard uniquement.

Le mode --render-only écrit les deux SVG de preuve et des PNG externes pour
inspection. Le mode normal vérifie le candidate sans modifier ses assets.
"""

import argparse
import base64
import binascii
import hashlib
import json
import pathlib
import re
import struct
import sys
import xml.etree.ElementTree as ET
import zlib
from xml.sax.saxutils import escape

FRAME_NAMES = ['idle', 'walk', 'ashRain', 'groundSlam', 'dead']
LIVING_NAMES = FRAME_NAMES[:-1]
EXPECTED = {
    'idle': {'runs': 1257, 'opaquePixels': 1130, 'pixelSha256': '0f9349c78216290c404c40cfe1261523ad6f48047f42c3d9e230d76b9f3e594a'},
    'walk': {'runs': 1125, 'opaquePixels': 1048, 'pixelSha256': 'a9321d2056d2bc337d2b8ece3cfddce39a753ab93a9eb9e3bf6aa0ac796af70b'},
    'ashRain': {'runs': 1125, 'opaquePixels': 1029, 'pixelSha256': '9916b58e1c55f3256d49ae62a5c30828a14b300491d4595e346af4b38c96025c'},
    'groundSlam': {'runs': 1010, 'opaquePixels': 946, 'pixelSha256': '27909061ec88012bc793aa47e011151ba714e25b74075e182a829d8a2cc77bad'},
    'dead': {'runs': 863, 'opaquePixels': 895, 'pixelSha256': 'a31a85431f3c9a94a9a7cac2ebb352a987237871ab9e7bd141d80d052d5f8ab8'},
}
HEART_PIXELS = {'idle': [31, 23], 'walk': [33, 24], 'ashRain': [31, 35], 'groundSlam': [31, 47]}
SOURCE_SHA256 = '226e501fc52f5eed6be42cd9aa16d09a863f81b8e4cd8a8d087b97ae7d0be77e'
ORIGINAL_DESIGN_SHA256 = '6d29142660a84be86906c296d9e9e06817ca1503befb330e748298db1687f6cf'
RELIC_SHA256 = 'd9433702e52704a2431fd8e9ae4d083b6fb46e5b9fb69e8b2284ff1f3d6826af'
HELPER = pathlib.Path('mission-1-30min/js/standalone-helpers.js')
SYSTEM = pathlib.Path('mission-1-30min/js/mission-1-system.js')
SOURCE_SVG = pathlib.Path('assets/images/References/mere-poses-ciblees-validees-20261227.svg')
NATIVE_SVG = pathlib.Path('assets/images/Jeu/mere-animation-native-r6.svg')
PNG_SIGNATURE = b'\x89PNG\r\n\x1a\n'


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha256_path(path):
    return sha256_bytes(pathlib.Path(path).read_bytes())


def assigned(path, name):
    prefix = f'const {name} = '
    for line in pathlib.Path(path).read_text().splitlines():
        if line.startswith(prefix):
            return json.loads(line[len(prefix):].rstrip(';'))
    raise KeyError(f'{name} absent de {path}')


def replace_assigned(path, name, value):
    path = pathlib.Path(path)
    lines = path.read_text().splitlines(keepends=True)
    prefix = f'const {name} = '
    indexes = [index for index, line in enumerate(lines) if line.startswith(prefix)]
    if len(indexes) != 1:
        raise AssertionError(f'{name}: occurrence(s) {len(indexes)}')
    index = indexes[0]
    ending = '\n' if lines[index].endswith('\n') else ''
    lines[index] = prefix + json.dumps(value, ensure_ascii=False, separators=(',', ':')) + ';' + ending
    path.write_text(''.join(lines))


def rgb(hex_color):
    value = hex_color.lstrip('#')
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def decode_rle(data, palette):
    width, height = data['width'], data['height']
    if type(width) is not int or type(height) is not int or width <= 0 or height <= 0:
        raise AssertionError(f'dimensions invalides: {width}x{height}')
    rgba = bytearray(width * height * 4)
    offset = 0
    for run in data['rle']:
        if not isinstance(run, list) or len(run) != 2:
            raise AssertionError(f'run invalide: {run}')
        color_index, count = run
        if type(color_index) is not int or type(count) is not int or count <= 0:
            raise AssertionError(f'run invalide: {run}')
        if color_index < -1 or color_index >= len(palette):
            raise AssertionError(f'index de palette invalide: {color_index}')
        end = offset + count
        if end > width * height:
            raise AssertionError('RLE trop long')
        if color_index >= 0:
            color = (*rgb(palette[color_index]), 255)
            for pixel in range(offset, end):
                rgba[pixel * 4:pixel * 4 + 4] = bytes(color)
        offset = end
    if offset != width * height:
        raise AssertionError(f'RLE incomplet: {offset} != {width * height}')
    return bytes(rgba)


def frame_metrics(data, palette):
    rgba = decode_rle(data, palette)
    return {
        'key': f"mission1-mere-{data.get('name', '')}".rstrip('-'),
        'runs': len(data['rle']),
        'opaquePixels': sum(rgba[index + 3] != 0 for index in range(0, len(rgba), 4)),
        'pixelSha256': sha256_bytes(rgba),
    }, rgba


def png_chunk(kind, payload):
    return struct.pack('>I', len(payload)) + kind + payload + struct.pack('>I', binascii.crc32(kind + payload) & 0xffffffff)


def encode_png(width, height, rgba):
    if len(rgba) != width * height * 4:
        raise AssertionError('taille RGBA incompatible avec le PNG')
    raw = b''.join(b'\x00' + bytes(rgba[y * width * 4:(y + 1) * width * 4]) for y in range(height))
    return b''.join((
        PNG_SIGNATURE,
        png_chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)),
        png_chunk(b'IDAT', zlib.compress(raw, 9)),
        png_chunk(b'IEND', b''),
    ))


def paeth(a, b, c):
    estimate = a + b - c
    da, db, dc = abs(estimate - a), abs(estimate - b), abs(estimate - c)
    if da <= db and da <= dc:
        return a
    return b if db <= dc else c


def decode_png(content):
    content = bytes(content)
    if not content.startswith(PNG_SIGNATURE):
        raise AssertionError('signature PNG absente')
    offset = len(PNG_SIGNATURE)
    header = None
    compressed = bytearray()
    ended = False
    while offset < len(content):
        if offset + 12 > len(content):
            raise AssertionError('chunk PNG tronqué')
        length = struct.unpack('>I', content[offset:offset + 4])[0]
        kind = content[offset + 4:offset + 8]
        end = offset + 12 + length
        if end > len(content):
            raise AssertionError('charge PNG tronquée')
        payload = content[offset + 8:offset + 8 + length]
        expected_crc = struct.unpack('>I', content[offset + 8 + length:end])[0]
        if binascii.crc32(kind + payload) & 0xffffffff != expected_crc:
            raise AssertionError(f'CRC PNG invalide: {kind!r}')
        if kind == b'IHDR':
            header = struct.unpack('>IIBBBBB', payload)
        elif kind == b'IDAT':
            compressed.extend(payload)
        elif kind == b'IEND':
            ended = True
            break
        offset = end
    if not header or not ended:
        raise AssertionError('PNG incomplet')
    width, height, depth, color_type, compression, filtering, interlace = header
    if (depth, color_type, compression, filtering, interlace) != (8, 6, 0, 0, 0):
        raise AssertionError(f'PNG non RGBA 8 bits non entrelacé: {header}')
    raw = zlib.decompress(bytes(compressed))
    stride = width * 4
    if len(raw) != height * (stride + 1):
        raise AssertionError('taille des données PNG inattendue')
    rgba = bytearray(height * stride)
    cursor = 0
    for y in range(height):
        filter_type = raw[cursor]
        cursor += 1
        row = bytearray(raw[cursor:cursor + stride])
        cursor += stride
        prior = rgba[(y - 1) * stride:y * stride] if y else bytes(stride)
        for x in range(stride):
            left = row[x - 4] if x >= 4 else 0
            up = prior[x]
            upper_left = prior[x - 4] if x >= 4 else 0
            if filter_type == 1:
                row[x] = (row[x] + left) & 255
            elif filter_type == 2:
                row[x] = (row[x] + up) & 255
            elif filter_type == 3:
                row[x] = (row[x] + ((left + up) // 2)) & 255
            elif filter_type == 4:
                row[x] = (row[x] + paeth(left, up, upper_left)) & 255
            elif filter_type != 0:
                raise AssertionError(f'filtre PNG inconnu: {filter_type}')
        rgba[y * stride:(y + 1) * stride] = row
    return width, height, bytes(rgba)


def embedded_png(svg_path):
    root = ET.parse(svg_path).getroot()
    images = [node for node in root.iter() if node.tag.endswith('image')]
    if len(images) != 1:
        raise AssertionError(f'{svg_path}: nombre d’images {len(images)}')
    href = next((value for key, value in images[0].attrib.items() if key.endswith('href')), '')
    match = re.fullmatch(r'data:image/png;base64,([A-Za-z0-9+/=]+)', href)
    if not match:
        raise AssertionError(f'{svg_path}: PNG base64 absent')
    return base64.b64decode(match.group(1), validate=True)


def native_strip(frames, palette):
    decoded = {name: decode_rle(frames[name], palette) for name in FRAME_NAMES}
    width, height = 64 * len(FRAME_NAMES), 80
    strip = bytearray(width * height * 4)
    for column, name in enumerate(FRAME_NAMES):
        rgba = decoded[name]
        for y in range(height):
            destination = (y * width + column * 64) * 4
            strip[destination:destination + 64 * 4] = rgba[y * 64 * 4:(y + 1) * 64 * 4]
    return bytes(strip), decoded


def scaled_preview(strip, scale=4):
    source_width, height = 320, 80
    width = source_width * scale
    output_width = width
    output_height = height * scale
    background = (*rgb('#050811'), 255)
    preview = bytearray(bytes(background) * (output_width * output_height))
    for y in range(output_height):
        for x in range(output_width):
            source = (y // scale * source_width + x // scale) * 4
            alpha = strip[source + 3]
            if alpha:
                destination = (y * output_width + x) * 4
                preview[destination:destination + 4] = strip[source:source + 4]
    return output_width, output_height, bytes(preview)


def svg_document(title, description, image_width, image_height, png_bytes, labels=None, display_scale=1):
    labels = labels or []
    width = image_width * display_scale
    image_height_display = image_height * display_scale
    height = image_height_display + (86 if labels else 34)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        f'<title>{escape(title)}</title>',
        f'<desc>{escape(description)}</desc>',
        '<rect width="100%" height="100%" fill="#050811"/>',
        f'<image x="0" y="0" width="{width}" height="{image_height_display}" image-rendering="pixelated" xlink:href="data:image/png;base64,{base64.b64encode(png_bytes).decode()}"/>',
    ]
    if labels:
        cell = width / len(labels)
        for index, label in enumerate(labels):
            parts.append(f'<text x="{index * cell + cell / 2:.2f}" y="{image_height_display + 28}" fill="#d2d0d0" font-family="monospace" font-size="18" text-anchor="middle">{escape(label)}</text>')
        parts.append(f'<text x="12" y="{image_height_display + 58}" fill="#afafb5" font-family="monospace" font-size="14">64 × 80 par frame · palette 43 · RLE du helper · nearest-neighbor · pas une capture navigateur</text>')
    parts.append('</svg>')
    return ('\n'.join(parts) + '\n').encode()


def render_assets(candidate, source_board, proof_dir):
    candidate = pathlib.Path(candidate)
    source_board = pathlib.Path(source_board)
    proof_dir = pathlib.Path(proof_dir)
    proof_dir.mkdir(parents=True, exist_ok=True)
    source_bytes = source_board.read_bytes()
    if sha256_bytes(source_bytes) != SOURCE_SHA256:
        raise AssertionError('planche source différente de celle validée')
    helper_path = candidate / HELPER
    palette = assigned(helper_path, 'MISSION1_MERE_PALETTE')
    frames = assigned(helper_path, 'MISSION1_MERE_FRAMES')
    if list(frames) != FRAME_NAMES:
        raise AssertionError(f'frames inattendues: {list(frames)}')
    strip, decoded = native_strip(frames, palette)
    strip_png = encode_png(320, 80, strip)
    source_svg = svg_document(
        'Mère des Cendres — planche 2D validée par Ryan',
        f'PNG source exact, SHA-256 {SOURCE_SHA256}. Sources gen-image://ed2f9800 et gen-image://629e859f ; design original gen-image://76fb23ff, SHA-256 {ORIGINAL_DESIGN_SHA256}.',
        928, 864, source_bytes,
    )
    native_svg = svg_document(
        'Mère des Cendres — frames natives R6',
        'Cinq frames 64 × 80 décodées directement depuis MISSION1_MERE_FRAMES du helper. La planche validée et le rendu logiciel ne constituent pas une capture WebGL.',
        320, 80, strip_png, FRAME_NAMES, display_scale=4,
    )
    source_path = candidate / SOURCE_SVG
    native_path = candidate / NATIVE_SVG
    source_path.parent.mkdir(parents=True, exist_ok=True)
    native_path.parent.mkdir(parents=True, exist_ok=True)
    source_path.write_bytes(source_svg)
    native_path.write_bytes(native_svg)
    (proof_dir / 'mere-animation-native-r6-strip.png').write_bytes(strip_png)
    preview_width, preview_height, preview = scaled_preview(strip)
    (proof_dir / 'mere-animation-native-r6-preview.png').write_bytes(encode_png(preview_width, preview_height, preview))
    for name in FRAME_NAMES:
        (proof_dir / f'mere-{name}-from-helper.png').write_bytes(encode_png(64, 80, decoded[name]))
    ET.parse(source_path)
    ET.parse(native_path)
    report = {
        'status': 'RENDERED_SOFTWARE_ONLY',
        'sourceBoardSha256': SOURCE_SHA256,
        'sourceSvg': str(SOURCE_SVG),
        'sourceSvgSha256': sha256_bytes(source_svg),
        'nativeSvg': str(NATIVE_SVG),
        'nativeSvgSha256': sha256_bytes(native_svg),
        'nativeStripPngSha256': sha256_bytes(strip_png),
        'frames': FRAME_NAMES,
        'limits': 'Rendu logiciel à partir du RLE réel du helper ; aucun navigateur ou WebGL.',
    }
    (proof_dir / 'render-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    return report


def function_section(text, start_marker, end_marker):
    start = text.index(start_marker)
    end = text.index(end_marker, start + len(start_marker))
    return text[start:end]


def run_checks(args):
    candidate = pathlib.Path(args.candidate).resolve()
    baseline = pathlib.Path(args.baseline).resolve()
    source_board = pathlib.Path(args.source_board).resolve()
    checks = []

    def check(name, condition, detail=None):
        if not condition:
            raise AssertionError(f'{name}: {detail}')
        checks.append({'name': name, 'status': 'PASS', 'detail': detail})

    helper_path = candidate / HELPER
    baseline_helper_path = baseline / HELPER
    palette = assigned(helper_path, 'MISSION1_MERE_PALETTE')
    baseline_palette = assigned(baseline_helper_path, 'MISSION1_MERE_PALETTE')
    frames = assigned(helper_path, 'MISSION1_MERE_FRAMES')
    baseline_frames = assigned(baseline_helper_path, 'MISSION1_MERE_FRAMES')
    check('palette-43-preserved', len(palette) == 43 and palette == baseline_palette, len(palette))
    check('frame-keys-r6', list(frames) == FRAME_NAMES, list(frames))
    check('heart-anchors-r6', assigned(helper_path, 'MISSION1_MERE_HEART_PIXELS') == HEART_PIXELS)
    decoded = {}
    metrics = {}
    for name in FRAME_NAMES:
        data = frames[name]
        check(f'raster-{name}', data['width'] == 64 and data['height'] == 80, [data['width'], data['height']])
        metrics[name], decoded[name] = frame_metrics(data, palette)
        actual = {key: metrics[name][key] for key in ('runs', 'opaquePixels', 'pixelSha256')}
        check(f'frame-measures-{name}', actual == EXPECTED[name], {'actual': actual, 'expected': EXPECTED[name]})
    check('dead-rle-exact-preserved', frames['dead'] == baseline_frames['dead'])
    check('old-living-frames-replaced', all(name not in frames for name in ('windup',)))

    for name in ('GENERATED_CHARACTER_PALETTE', 'GENERATED_CHARACTER_FRAMES', 'GENERATED_CHARACTER_META', 'MISSION1_HEART_RELIC_FRAME'):
        check(f'preserved-{name}', assigned(helper_path, name) == assigned(baseline_helper_path, name))
    relic_rgba = decode_rle(assigned(helper_path, 'MISSION1_HEART_RELIC_FRAME'), palette)
    check('relic-17x27-222-pixels', len(relic_rgba) == 17 * 27 * 4 and sum(relic_rgba[index + 3] != 0 for index in range(0, len(relic_rgba), 4)) == 222)
    check('relic-sha-preserved', sha256_bytes(relic_rgba) == RELIC_SHA256, sha256_bytes(relic_rgba))

    source_bytes = source_board.read_bytes()
    check('validated-source-sha', sha256_bytes(source_bytes) == SOURCE_SHA256, sha256_bytes(source_bytes))
    check('source-proof-exact-png', embedded_png(candidate / SOURCE_SVG) == source_bytes)
    strip, expected_decoded = native_strip(frames, palette)
    check('native-proof-source-frames', all(expected_decoded[name] == decoded[name] for name in FRAME_NAMES))
    native_png = embedded_png(candidate / NATIVE_SVG)
    width, height, native_rgba = decode_png(native_png)
    check('native-proof-dimensions', (width, height) == (320, 80), [width, height])
    check('native-proof-rle-exact', native_rgba == strip, {'actualSha': sha256_bytes(native_rgba), 'expectedSha': sha256_bytes(strip)})
    for index, name in enumerate(FRAME_NAMES):
        segment = bytearray()
        for y in range(80):
            start = (y * width + index * 64) * 4
            segment.extend(native_rgba[start:start + 64 * 4])
        check(f'native-proof-frame-{name}', bytes(segment) == decoded[name])

    manifest = json.loads((candidate / 'docs/da-manifest.json').read_text())
    embedded = assigned(helper_path, 'DA_MANIFEST')
    expected_embedded = {key: value for key, value in manifest.items() if key != 'mission1Candidate'}
    check('manifest-version-r6', manifest['version'] == '1.5.0' and manifest['visualRevision'] == '2026-12-27-R6-MERE', [manifest['version'], manifest['visualRevision']])
    check('manifest-embedded-exact', embedded == expected_embedded)
    check('manifest-candidate-excluded', 'mission1Candidate' not in embedded)
    baseline_manifest = json.loads((baseline / 'docs/da-manifest.json').read_text())
    mere = manifest['assets']['mission1-mere-des-cendres']
    check('manifest-mere-source', mere['sourceSha256'] == SOURCE_SHA256 and mere['originalDesign']['sourceSha256'] == ORIGINAL_DESIGN_SHA256)
    check('manifest-mere-palette', mere['palette'] == palette and mere['paletteSize'] == 43)
    check('manifest-mere-heart-pixels', mere['heartPixels'] == HEART_PIXELS)
    for name in FRAME_NAMES:
        declared = mere['frames'][name]
        actual = {key: metrics[name][key] for key in ('runs', 'opaquePixels', 'pixelSha256')}
        check(f'manifest-frame-{name}', all(declared.get(key) == value for key, value in actual.items()), {'declared': declared, 'actual': actual})
    candidate_block = manifest['mission1Candidate']['mereAnimation']
    check('manifest-r5-entry-preserved', candidate_block['supersededR5Entry'] == baseline_manifest['assets']['mission1-mere-des-cendres'])
    check('manifest-r5-history-preserved', manifest['mission1Candidate']['r5'] == baseline_manifest['mission1Candidate']['r5'])
    file_hashes = candidate_block['files']
    for key, relative in (
        ('helperSha256', HELPER),
        ('systemSha256', SYSTEM),
        ('sourceSvgSha256', SOURCE_SVG),
        ('nativeSvgSha256', NATIVE_SVG),
    ):
        check(f'manifest-file-hash-{key}', file_hashes[key] == sha256_path(candidate / relative), {'declared': file_hashes[key], 'actual': sha256_path(candidate / relative)})
    check('manifest-browser-limit', candidate_block['validation']['realBrowser']['status'] == 'BLOQUÉ')
    check('manifest-source-limits', len(candidate_block['sourceEdgeLimitations']) >= 3)

    before_system = (baseline / SYSTEM).read_text()
    after_system = (candidate / SYSTEM).read_text()
    for name, start, end in (
        ('groundSlamHandTargets', '  function groundSlamHandTargets() {', '  function chooseBossAttack() {'),
        ('chooseBossAttack', '  function chooseBossAttack() {', '  function executeBossAttack() {'),
        ('executeBossAttack', '  function executeBossAttack() {', '  function updateBoss(step) {'),
    ):
        check(f'mechanics-source-preserved-{name}', function_section(before_system, start, end) == function_section(after_system, start, end))
    check('mapping-source-r6', 'if (["rain", "sweep", "fireline"].includes(boss.attack.type)) return "ashRain";' in after_system and 'return boss.state === "chase" && boss.moving ? "walk" : "idle";' in after_system)
    check('hands-logically-preserved-visually-hidden', 'hideBossHands();' in function_section(after_system, '  function updateBossHandVisuals() {', '  function updateTelegraphVisuals() {'))
    check('html-exact-preserved', (baseline / 'LeFleauDuSangNoir-Mission1-30min.html').read_bytes() == (candidate / 'LeFleauDuSangNoir-Mission1-30min.html').read_bytes())
    scripts = re.findall(r'<script\s+id="([^"]+)"\s+src="([^"]+)"></script>', (candidate / 'LeFleauDuSangNoir-Mission1-30min.html').read_text())
    check('twelve-scripts-order', len(scripts) == 12, len(scripts))

    runtime_files = [pathlib.Path('LeFleauDuSangNoir-Mission1-30min.html')]
    runtime_files += list(pathlib.Path('mission-1-30min/js').glob('*.js'))
    runtime_files += list(pathlib.Path('mission-1-30min/css').glob('*.css'))
    color_pattern = re.compile(r'#[0-9a-fA-F]{6}\b')
    before_colors, after_colors = set(), set()
    for relative in runtime_files:
        after_colors.update(color_pattern.findall((candidate / relative).read_text()))
        if (baseline / relative).exists():
            before_colors.update(color_pattern.findall((baseline / relative).read_text()))
    check('runtime-color-set-preserved', before_colors == after_colors, {'added': sorted(after_colors - before_colors), 'removed': sorted(before_colors - after_colors)})

    documentation_tokens = {
        'docs/DA-PIPELINE.md': ['2026-12-27-R6-MERE', 'ashRain', 'bras intégrés'],
        'docs/bible-canonique.md': ['cinq frames 64 × 80', 'ashRain', 'bras intégrés'],
        'docs/audit-synchronisation.md': ['R6-MERE', '69/69', 'contre-tests'],
        'docs/index-references-DA.md': ['mere-animation-native-r6.svg', 'mere-poses-ciblees-validees-20261227.svg'],
        'mission-1-30min/README.md': ['ashRain', 'bras intégrés', 'walk'],
    }
    for relative, tokens in documentation_tokens.items():
        text = (candidate / relative).read_text()
        for token in tokens:
            check(f'documentation-{relative}-{token}', token in text, token)

    report = {
        'status': 'PASS_LOGICIEL_SEULEMENT',
        'checksPassed': len(checks),
        'checksTotal': len(checks),
        'candidate': str(candidate),
        'baseline': str(baseline),
        'sourceBoardSha256': SOURCE_SHA256,
        'nativeStripPngSha256': sha256_bytes(encode_png(320, 80, strip)),
        'frames': {name: {key: metrics[name][key] for key in ('runs', 'opaquePixels', 'pixelSha256')} for name in FRAME_NAMES},
        'limits': 'Décodage Python et comparaisons statiques seulement. Aucun vrai navigateur, WebGL, GPU, déploiement Pages ou playtest humain. Les limites de bords sources restent divulgées dans le manifeste.',
        'checks': checks,
    }
    report_path = pathlib.Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({key: report[key] for key in ('status', 'checksPassed', 'checksTotal', 'nativeStripPngSha256')}, ensure_ascii=False, indent=2))
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--candidate', required=True)
    parser.add_argument('--baseline')
    parser.add_argument('--source-board', required=True)
    parser.add_argument('--report')
    parser.add_argument('--proof-dir', required=True)
    parser.add_argument('--render-only', action='store_true')
    args = parser.parse_args()
    if args.render_only:
        report = render_assets(args.candidate, args.source_board, args.proof_dir)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0
    if not args.baseline or not args.report:
        parser.error('--baseline et --report sont requis hors --render-only')
    run_checks(args)
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (AssertionError, KeyError, ValueError, ET.ParseError, zlib.error) as error:
        print(f'ASSERTION: {error}', file=sys.stderr)
        raise SystemExit(1)
