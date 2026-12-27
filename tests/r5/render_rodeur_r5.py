import argparse
import base64
import hashlib
import html
import json
import pathlib
import struct
import xml.etree.ElementTree as ET
import zlib

HELPER = pathlib.Path('mission-1-30min/js/standalone-helpers.js')
parser = argparse.ArgumentParser(description='Génère les planches R5 depuis les frames RLE réelles du build.')
parser.add_argument('--baseline', required=True)
parser.add_argument('--candidate', required=True)
parser.add_argument('--output-dir', required=True)
parser.add_argument('--svg', required=True)
parser.add_argument('--report', required=True)
args = parser.parse_args()
BASELINE = pathlib.Path(args.baseline)
CANDIDATE = pathlib.Path(args.candidate)
OUT = pathlib.Path(args.output_dir)
OUT.mkdir(parents=True, exist_ok=True)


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


def rgb(hex_color):
    value = hex_color.lstrip('#')
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def json_sha(value):
    return sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode())


def pixel_sha(pixels, palette):
    rgba = bytearray()
    for index in pixels:
        rgba.extend((0, 0, 0, 0) if index < 0 else (*rgb(palette[index]), 255))
    return sha256(rgba)


baseline_frames = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_FRAMES')
baseline_palette = assigned(BASELINE / HELPER, 'GENERATED_CHARACTER_PALETTE')
frames = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_FRAMES')
palette = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_PALETTE')
meta = assigned(CANDIDATE / HELPER, 'GENERATED_CHARACTER_META')
assert palette == baseline_palette and len(palette) == 100


class Canvas:
    def __init__(self, width, height, color='#10161b'):
        self.width, self.height = width, height
        self.data = bytearray(rgb(color) * (width * height))

    def set(self, x, y, color):
        if 0 <= x < self.width and 0 <= y < self.height:
            offset = (y * self.width + x) * 3
            self.data[offset:offset + 3] = bytes(rgb(color) if isinstance(color, str) else color)

    def rect(self, x, y, width, height, color):
        for yy in range(y, y + height):
            for xx in range(x, x + width):
                self.set(xx, yy, color)

    def outline(self, x, y, width, height, color):
        self.rect(x, y, width, 1, color)
        self.rect(x, y + height - 1, width, 1, color)
        self.rect(x, y, 1, height, color)
        self.rect(x + width - 1, y, 1, height, color)

    def checker(self, x, y, width, height, cell=8):
        for yy in range(height):
            for xx in range(width):
                color = '#23232a' if (xx // cell + yy // cell) % 2 else '#171922'
                self.set(x + xx, y + yy, color)

    def sprite(self, pixels, x, y, scale=1, crop=None):
        x0, y0, x1, y1 = crop or (0, 0, 48, 80)
        self.checker(x, y, (x1 - x0) * scale, (y1 - y0) * scale, cell=max(2, scale * 2))
        for yy in range(y0, y1):
            for xx in range(x0, x1):
                index = pixels[yy * 48 + xx]
                if index < 0:
                    continue
                color = palette[index]
                for dy in range(scale):
                    for dx in range(scale):
                        self.set(x + (xx - x0) * scale + dx, y + (yy - y0) * scale + dy, color)

    def png(self):
        raw = b''.join(b'\x00' + bytes(self.data[y * self.width * 3:(y + 1) * self.width * 3]) for y in range(self.height))
        def chunk(kind, data):
            return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)
        data = b'\x89PNG\r\n\x1a\n'
        data += chunk(b'IHDR', struct.pack('>IIBBBBB', self.width, self.height, 8, 2, 0, 0, 0))
        data += chunk(b'IDAT', zlib.compress(raw, 9))
        data += chunk(b'IEND', b'')
        return data


def save_sheet(canvas, name):
    data = canvas.png()
    path = OUT / name
    path.write_bytes(data)
    return {'file': path.name, 'width': canvas.width, 'height': canvas.height, 'bytes': len(data), 'sha256': sha256(data), 'data': data}


# Yeux avant/après, cinq frames par orientation.
eye_scale = 8
crop = (18, 4, 35, 16)
cell_w = (crop[2] - crop[0]) * eye_scale + 12
cell_h = (crop[3] - crop[1]) * eye_scale + 12
eye_sheet = Canvas(cell_w * 4 + 8, cell_h * 5 + 8)
for row, frame in enumerate((0, 1, 2, 3, 'attack')):
    for col, (view, revised) in enumerate((('front', False), ('front', True), ('side', False), ('side', True))):
        key = f'rodeur-{view}-{frame}'
        source_frames = frames if revised else baseline_frames
        source_palette = palette if revised else baseline_palette
        pixels = decode(source_frames[key], source_palette)
        x = 4 + col * cell_w
        y = 4 + row * cell_h
        eye_sheet.outline(x - 2, y - 2, cell_w - 8, cell_h - 8, '#465150')
        eye_sheet.sprite(pixels, x, y, eye_scale, crop)
eye_png = save_sheet(eye_sheet, 'rodeur-r5-eyes-before-after.png')

# Toutes les frames et tous les stages, une planche par orientation.
blood_pngs = {}
for view in ('front', 'side', 'back'):
    scale = 3
    cell_w, cell_h = 48 * scale + 10, 80 * scale + 10
    sheet = Canvas(cell_w * 4 + 8, cell_h * 5 + 8)
    for row, frame in enumerate((0, 1, 2, 3, 'attack')):
        base_key = f'rodeur-{view}-{frame}'
        for col, stage in enumerate((0, 1, 2, 3)):
            key = base_key if stage == 0 else f'{base_key}-blood-{stage}'
            pixels = decode(frames[key], palette)
            x = 4 + col * cell_w
            y = 4 + row * cell_h
            sheet.outline(x - 2, y - 2, cell_w - 8, cell_h - 8, '#465150')
            sheet.sprite(pixels, x, y, scale)
    blood_pngs[view] = save_sheet(sheet, f'rodeur-r5-blood-{view}.png')


def image_tag(png, x, y):
    encoded = base64.b64encode(png['data']).decode('ascii')
    return f'<image x="{x}" y="{y}" width="{png["width"]}" height="{png["height"]}" href="data:image/png;base64,{encoded}"/>'


def text(x, y, value, size=18, color='#d2d0d0', weight='normal'):
    return f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}">{html.escape(value)}</text>'


svg_parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1880" height="2080" viewBox="0 0 1880 2080" shape-rendering="crispEdges">',
    '<rect width="1880" height="2080" fill="#10161b"/>',
    '<g font-family="monospace" image-rendering="pixelated">',
    text(20, 38, 'LeFléauDuSangNoir, R5, yeux et Sang Noir des Rôdeurs', 26, weight='bold'),
    text(20, 66, 'Planche logicielle décodée depuis GENERATED_CHARACTER_FRAMES du build. Pas une capture navigateur.', 17),
    text(20, 94, 'Yeux : colonnes R4 front / R5 front / R4 side / R5 side. Lignes 0, 1, 2, 3, attack.', 17),
    image_tag(eye_png, 20, 112),
    text(680, 132, 'Périmètre R5 : yeux décalés d’un pixel natif x-1, y-1.', 18, weight='bold'),
    text(680, 164, 'Design global des Rôdeurs et rendu WebGL toujours en attente.', 18),
    text(680, 202, 'Iris front : [22,8] et [25,8], orbites : [21,8] et [26,8].', 17),
    text(680, 232, 'Iris side : [29,7], orbite : [28,7]. Aucun œil de dos.', 17),
    text(680, 270, 'Peau R4 gris-brun préservée. 60 rasters, 15 bases et 45 sangs.', 17),
    text(680, 300, 'Palette : 100 couleurs, aucune couleur ajoutée ou retirée.', 17),
    text(680, 330, 'Sang Noir strictement #000000. PV et dégâts inchangés.', 17),
    text(680, 368, 'Stages principaux : 45 PV = 0, 25 PV = 1, 5 PV = 2, 0 PV = 3.', 17),
    text(680, 398, 'Invocations : 25 PV = 0, 5 PV = 2, 0 PV = 3.', 17),
    text(680, 436, 'Empreinte palette SHA-256 :', 15, color='#afafb5'),
    text(680, 460, json_sha(palette), 14, color='#afafb5'),
    text(680, 500, 'Les gros aplats noirs du stage 3 sont un choix provisoire.', 17),
    text(680, 530, 'Ils servent de jauge visuelle et ne valident pas le rendu artistique.', 17),
    text(680, 570, 'Avertissement : trois iris gauches reposent sur le brun #493833.', 17),
    text(680, 600, 'Ce support de visage R4 existant est documenté, sans nouvelle couleur.', 17),
    text(20, 736, 'Sang : colonnes stage 0 / 1 / 2 / 3. Lignes 0, 1, 2, 3, attack.', 18, weight='bold'),
    text(20, 764, 'front', 17),
    text(626, 764, 'side', 17),
    text(1232, 764, 'back, aucun œil rouge', 17),
    image_tag(blood_pngs['front'], 20, 782),
    image_tag(blood_pngs['side'], 626, 782),
    image_tag(blood_pngs['back'], 1232, 782),
    text(20, 2060, 'Preuve logicielle seulement : aucun navigateur, WebGL, GPU, appareil physique ou playtest humain.', 16, color='#afafb5'),
    '</g></svg>',
]
svg_path = pathlib.Path(args.svg)
svg_path.parent.mkdir(parents=True, exist_ok=True)
svg_bytes = ('\n'.join(svg_parts) + '\n').encode()
svg_path.write_bytes(svg_bytes)
svg_root = ET.fromstring(svg_bytes)
svg_width = float(svg_root.attrib['width'])
svg_height = float(svg_root.attrib['height'])
svg_images = [element for element in svg_root.iter() if element.tag.endswith('image')]
assert len(svg_images) == 4
assert all(float(image.attrib['x']) >= 0 and float(image.attrib['y']) >= 0
           and float(image.attrib['x']) + float(image.attrib['width']) <= svg_width
           and float(image.attrib['y']) + float(image.attrib['height']) <= svg_height
           for image in svg_images)

base_keys = [f'rodeur-{view}-{frame}' for view in ('front', 'side', 'back') for frame in (0, 1, 2, 3, 'attack')]
blood_keys = [f'{key}-blood-{stage}' for key in base_keys for stage in (1, 2, 3)]
frame_report = {}
for key in base_keys + blood_keys:
    data = frames[key]
    pixels = decode(data, palette)
    frame_report[key] = {
        'width': data['width'],
        'height': data['height'],
        'runs': len(data['rle']),
        'opaquePixels': sum(value >= 0 for value in pixels),
        'pixelSha256': pixel_sha(pixels, palette),
    }
report = {
    'status': 'PASS_LOGICIEL_SEULEMENT',
    'source': 'Decodage direct de GENERATED_CHARACTER_FRAMES du candidate, pas une reconstruction séparée.',
    'baselineHelperSha256': sha256((BASELINE / HELPER).read_bytes()),
    'candidateHelperSha256': sha256((CANDIDATE / HELPER).read_bytes()),
    'paletteSha256': json_sha(palette),
    'frameCount': len(frame_report),
    'frames': frame_report,
    'png': {'eyes': {key: value for key, value in eye_png.items() if key != 'data'}, 'blood': {view: {key: value for key, value in png.items() if key != 'data'} for view, png in blood_pngs.items()}},
    'svg': {'path': str(svg_path), 'bytes': len(svg_bytes), 'sha256': sha256(svg_bytes), 'xmlParsed': True, 'imagesWithinBounds': len(svg_images)},
    'inspection': 'Génération logicielle réussie. Inspection visuelle consignée séparément après revue des PNG.',
    'limits': 'Aucun navigateur, WebGL interactif, GPU, appareil physique, mesure de performance ou playtest humain.',
}
report_path = pathlib.Path(args.report)
report_path.parent.mkdir(parents=True, exist_ok=True)
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in report.items() if key not in ('frames', 'png')}, ensure_ascii=False, indent=2))
