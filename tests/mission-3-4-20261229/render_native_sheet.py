#!/usr/bin/env python3
"""Assemble et vérifie les rasters natifs M3/M4 produits par native-sheet.js."""

import argparse
import base64
import hashlib
import json
import re
from collections import OrderedDict
from pathlib import Path
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageFont

FRAMES = ["idle", "walk", "announce", "attack", "stun", "dead"]
BASE_KEYS = {
    "m34-basalt", "m34-basalt-floor", "m34-moss", "m34-fresco", "m34-rust",
    "m34-rust-floor", "m34-wood", "m34-stone", "m34-water", "m34-black-blood",
    "m34-chain", "m34-fire", "m34-glow", "m34-poster-porteur",
}
FIRE_KEYS = {"m34-fire", "m34-glow"}
BG = "#11141b"
PANEL = "#23232a"
GRID_A = "#383d46"
GRID_B = "#565c60"
TEXT = "#d2d0d0"
MUTED = "#a49792"
ALERT = "#b52a2d"


def sha256_bytes(body):
    return hashlib.sha256(body).hexdigest()


def load_report(path):
    report = json.loads(Path(path).read_text(encoding="utf-8"))
    for entry in report["entries"]:
        raw = base64.b64decode(entry["rgbaBase64"])
        assert len(raw) == entry["width"] * entry["height"] * 4, entry["key"]
        assert sha256_bytes(raw) == entry["rgbaSha256"], entry["key"]
        image = Image.frombytes("RGBA", (entry["width"], entry["height"]), raw)
        actual_colors = set()
        opaque = 0
        for red, green, blue, alpha in image.getdata():
            if alpha:
                opaque += 1
                actual_colors.add(f"#{red:02x}{green:02x}{blue:02x}")
        assert opaque == entry["opaquePixels"], entry["key"]
        entry["_image"] = image
        entry["rasterColors"] = sorted(actual_colors)
        entry["family"] = "fire" if entry["key"] in FIRE_KEYS else "surface"
        match = re.match(r"^(.*)-(idle|walk|announce|attack|stun|dead)$", entry["key"])
        entry["character"] = match.group(1) if match and entry["key"] not in BASE_KEYS else None
        entry["frame"] = match.group(2) if match and entry["key"] not in BASE_KEYS else None
    return report


def font(size=14):
    return ImageFont.load_default(size=size)


def text(draw, xy, value, color=TEXT, size=14):
    draw.text(xy, value, fill=color, font=font(size))


def checker(draw, box, size=8):
    x0, y0, x1, y1 = box
    for y in range(y0, y1, size):
        for x in range(x0, x1, size):
            color = GRID_A if ((x // size) + (y // size)) % 2 else GRID_B
            draw.rectangle((x, y, min(x + size - 1, x1 - 1), min(y + size - 1, y1 - 1)), fill=color)


def paste_native(panel, entry, center_x, top_y, max_width, max_height):
    image = entry["_image"]
    scale = max(1, min(max_width // image.width, max_height // image.height, 4))
    resized = image.resize((image.width * scale, image.height * scale), Image.Resampling.NEAREST)
    x = center_x - resized.width // 2
    y = top_y + (max_height - resized.height) // 2
    panel.paste(resized, (x, y), resized)
    return scale


def surface_panel(report):
    entries = [entry for entry in report["entries"] if entry["key"] in BASE_KEYS]
    width = 1400
    cell_w, cell_h = 330, 250
    height = 90 + ((len(entries) + 3) // 4) * cell_h + 30
    panel = Image.new("RGB", (width, height), BG)
    draw = ImageDraw.Draw(panel)
    text(draw, (24, 18), "SURFACES, EFFETS ET DECORS - APPELS PX REELS", TEXT, 20)
    text(draw, (24, 48), "Rendu logiciel nearest-neighbor. Pas une capture WebGL.", MUTED, 14)
    for index, entry in enumerate(entries):
        col, row = index % 4, index // 4
        x = 24 + col * cell_w
        y = 90 + row * cell_h
        draw.rectangle((x, y, x + cell_w - 12, y + cell_h - 12), fill=PANEL, outline=GRID_B)
        checker(draw, (x + 8, y + 8, x + cell_w - 20, y + 174), 8)
        scale = paste_native(panel, entry, x + (cell_w - 12) // 2, y + 8, cell_w - 44, 166)
        text(draw, (x + 8, y + 182), entry["key"], TEXT, 13)
        text(draw, (x + 8, y + 204), f'{entry["width"]}x{entry["height"]} - x{scale} - {entry["opaquePixels"]} px opaques', MUTED, 12)
    return panel


def character_groups(report):
    groups = OrderedDict()
    for entry in report["entries"]:
        if entry["key"] in BASE_KEYS:
            continue
        groups.setdefault(entry["character"], {})[entry["frame"]] = entry
    for character, frames in groups.items():
        assert set(frames) == set(FRAMES), (character, sorted(frames))
    return groups


def character_panel(report, groups, title, subtitle):
    width = 1400
    label_w = 280
    cell_w = 180
    row_h = 190
    height = 92 + len(groups) * row_h + 24
    panel = Image.new("RGB", (width, height), BG)
    draw = ImageDraw.Draw(panel)
    text(draw, (24, 16), title, TEXT, 20)
    text(draw, (24, 46), subtitle, MUTED, 13)
    for column, frame in enumerate(FRAMES):
        text(draw, (label_w + column * cell_w + 8, 68), frame.upper(), MUTED, 12)
    for row, (character, frames) in enumerate(groups.items()):
        y = 92 + row * row_h
        if row % 2:
            draw.rectangle((12, y - 4, width - 12, y + row_h - 6), fill=PANEL)
        text(draw, (20, y + 8), character.replace("m34-", ""), TEXT, 13)
        first = frames["idle"]
        text(draw, (20, y + 30), f'{first["width"]}x{first["height"]}', MUTED, 12)
        text(draw, (20, y + 50), f'{len(first["rasterColors"])} couleurs', MUTED, 12)
        for column, frame in enumerate(FRAMES):
            entry = frames[frame]
            x = label_w + column * cell_w
            checker(draw, (x + 4, y + 4, x + cell_w - 8, y + 158), 8)
            scale = paste_native(panel, entry, x + cell_w // 2 - 2, y + 4, cell_w - 24, 154)
            text(draw, (x + 6, y + 162), f'x{scale} - {entry["opaquePixels"]} px', MUTED, 11)
    return panel


def embed_svg(panels, output):
    width = max(panel.width for panel in panels)
    height = sum(panel.height for panel in panels) + 70
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<title>LeFleauDuSangNoir - planche native procedurale M3/M4</title>',
        '<desc>Proposition de travail en attente de validation par Ryan. Rasters produits par les appels px reels. Rendu logiciel, pas une capture navigateur ou WebGL.</desc>',
        f'<rect width="{width}" height="{height}" fill="{BG}"/>',
    ]
    text_color = escape(TEXT)
    parts.append(f'<text x="24" y="30" fill="{text_color}" font-family="monospace" font-size="18">PROPOSITION DE TRAVAIL - RENDU LOGICIEL SEULEMENT - PAS UNE CAPTURE WEBGL</text>')
    offset = 70
    for index, panel in enumerate(panels):
        buffer = __import__("io").BytesIO()
        panel.save(buffer, format="PNG", optimize=True)
        encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
        parts.append(f'<image x="0" y="{offset}" width="{panel.width}" height="{panel.height}" href="data:image/png;base64,{encoded}"/>')
        offset += panel.height
    parts.append('</svg>')
    body = ("\n".join(parts) + "\n").encode("utf-8")
    output.write_bytes(body)
    return sha256_bytes(body), len(body)


def public_entry(entry):
    return {key: value for key, value in entry.items() if key not in {"_image", "rgbaBase64"}}


def recursive_hexes(value):
    found = set()
    if isinstance(value, dict):
        for child in value.values():
            found.update(recursive_hexes(child))
    elif isinstance(value, list):
        for child in value:
            found.update(recursive_hexes(child))
    elif isinstance(value, str):
        found.update(match.lower() for match in re.findall(r"#[0-9a-fA-F]{6}\b", value))
    return found


def git_blob_sha(body):
    return hashlib.sha1(b"blob " + str(len(body)).encode("ascii") + b"\0" + body).hexdigest()


def active_source_colors(path):
    source = path.read_text(encoding="utf-8")
    if path.name == "da.js":
        source = re.sub(r"const GALLIA_EXISTING_COLORS = \[.*?\];", "", source, flags=re.DOTALL)
    return {color.lower() for color in re.findall(r"#[0-9a-fA-F]{6}\b", source)}


def make_addendum(reports, manifest_path, da_path, baseline_helper_path, sheet_name, sheet_sha, sheet_bytes, output):
    manifest_body = Path(manifest_path).read_bytes()
    manifest = json.loads(manifest_body)
    da_path = Path(da_path)
    da_source = da_path.read_text(encoding="utf-8")
    helper_json = da_source.split("const GALLIA_EXISTING_COLORS = ", 1)[1].split(";", 1)[0]
    helper_colors = {color.lower() for color in json.loads(helper_json)}
    manifest_colors = recursive_hexes(manifest)
    family_colors = set()
    for family in manifest.get("families", {}).values():
        family_colors.update(color.lower() for color in family.get("palette", []))
    used_colors = set()
    for report in reports.values():
        for entry in report["entries"]:
            used_colors.update(entry["rasterColors"])

    da_block = da_source.split("const DA = Object.freeze({", 1)[1].split("});", 1)[0]
    da_colors = {color.lower() for color in re.findall(r"#[0-9a-fA-F]{6}\b", da_block)}
    da_declaration_count = len(re.findall(r"[A-Za-z_$][\w$]*\s*:\s*\"#[0-9a-fA-F]{6}\"", da_block))
    staging_root = da_path.resolve().parents[2]
    source_paths = []
    for folder in ("mission-3-45min", "mission-4-50min"):
        source_paths.extend(path for path in sorted((staging_root / folder / "js").glob("*.js")) if path.name != "three.r128.min.js")
        source_paths.append(staging_root / folder / "css" / "mission.css")
    source_paths.extend((staging_root / "LeFleauDuSangNoir-Mission3.html", staging_root / "LeFleauDuSangNoir-Mission4.html"))
    active_colors = set()
    source_files = []
    for path in source_paths:
        colors = active_source_colors(path)
        active_colors.update(colors)
        if colors:
            source_files.append({
                "path": str(path.relative_to(staging_root)),
                "colorCount": len(colors),
                "colors": sorted(colors),
                "absentFromManifest": sorted(colors - manifest_colors),
            })

    baseline_body = Path(baseline_helper_path).read_bytes()
    helper_baseline_colors = recursive_hexes(baseline_body.decode("utf-8"))
    baseline_root = Path(baseline_helper_path).resolve().parent.parent
    baseline_paths = sorted(path for path in baseline_root.rglob("*") if path.is_file() and path.suffix in {".js", ".css", ".html"})
    baseline_colors = set()
    baseline_files = []
    for path in baseline_paths:
        body = path.read_bytes()
        colors = recursive_hexes(body.decode("utf-8"))
        baseline_colors.update(colors)
        baseline_files.append({"path": str(path.relative_to(baseline_root.parent)), "sha256": sha256_bytes(body), "colorCount": len(colors)})
    documented_baseline_count = manifest.get("mission1Candidate", {}).get("colorAudit", {}).get("uniqueBaseline")
    documented_files_audited = manifest.get("mission1Candidate", {}).get("colorAudit", {}).get("filesAudited")
    new_active_colors = active_colors - baseline_colors
    new_used_colors = used_colors - baseline_colors
    new_da_colors = da_colors - baseline_colors
    active_absent = active_colors - manifest_colors
    used_absent = used_colors - manifest_colors
    da_absent = da_colors - manifest_colors
    failed = bool(new_active_colors or new_used_colors or new_da_colors or active_absent or used_absent or da_absent)

    sources = {name: report["sources"] for name, report in reports.items()}
    assets = OrderedDict()
    for mission, report in reports.items():
        groups = OrderedDict()
        for entry in report["entries"]:
            if entry["key"] in BASE_KEYS:
                group = "fire" if entry["family"] == "fire" else "surfaces"
            else:
                group = "personnages"
            groups.setdefault(group, []).append(entry)
        for group, entries in groups.items():
            family = "fire" if group == "fire" else "surface"
            key = f"{mission}-{group}-procedural"
            palette = sorted({color for entry in entries for color in entry["rasterColors"]})
            content_name = mission + "-content.js"
            assets[key] = {
                "source": f"Dessin procedural original dans {report['folder']}/js/da.js et {report['folder']}/js/{content_name}",
                "sourceSha256": report["sources"]["da.js"]["sha256"],
                "contentSourceSha256": report["sources"][content_name]["sha256"],
                "sourceRefs": [f"{report['folder']}/js/da.js", f"{report['folder']}/js/{content_name}", "tests/mission-3-4-20261229/native-sheet.js"],
                "raster": sorted({(entry["width"], entry["height"]) for entry in entries}),
                "rasters": [public_entry(entry) for entry in entries],
                "family": family,
                "palette": palette,
                "status": "proposition de travail en attente de validation par Ryan",
                "mechanicsChanged": False,
            }
    addendum = {
        "schema": "m34-da-addendum-v2",
        "status": "proposition de travail en attente de validation par Ryan",
        "mechanicsChanged": False,
        "rootManifestModified": False,
        "rootManifest": {
            "path": "docs/da-manifest.json",
            "sourceSha256": sha256_bytes(manifest_body),
            "integrationStatus": "BLOQUE_SANS_ARBITRAGE",
            "reason": "mission1Candidate.embeddedManifestSync compare les cles hors mission1Candidate avec le DA_MANIFEST du helper M1. Un addendum separe est fourni au lieu d'une modification naive du manifeste racine.",
        },
        "nativeSheet": {
            "path": f"tests/mission-3-4-20261229/reports/{sheet_name}",
            "sha256": sheet_sha,
            "bytes": sheet_bytes,
            "softwareRenderOnly": True,
            "browserWebglValidated": False,
        },
        "sources": sources,
        "paletteAudit": {
            "status": "ECHEC_NON_ARBITRE" if failed else "PASS_DECLARATIF_SEULEMENT",
            "helperColorCount": len(helper_colors),
            "m1Baseline": {
                "path": "mission-1-30min",
                "localFilesAudited": len(baseline_files),
                "documentedFilesAudited": documented_files_audited,
                "colorCount": len(baseline_colors),
                "documentedUniqueBaseline": documented_baseline_count,
                "documentedCountMatches": len(baseline_colors) == documented_baseline_count,
                "helperPath": "mission-1-30min/js/standalone-helpers.js",
                "helperGitBlobSha": git_blob_sha(baseline_body),
                "helperSourceSha256": sha256_bytes(baseline_body),
                "helperColorCount": len(helper_baseline_colors),
                "helperSetIdentical": helper_colors == helper_baseline_colors,
                "files": baseline_files,
            },
            "newActiveColorsVersusM1Baseline": sorted(new_active_colors),
            "newUsedRasterColorsVersusM1Baseline": sorted(new_used_colors),
            "newDaColorsVersusM1Baseline": sorted(new_da_colors),
            "manifestRecursiveColorCount": len(manifest_colors),
            "manifestFamilyPaletteColorCount": len(family_colors),
            "daDeclarationCount": da_declaration_count,
            "daDeclaredColorCount": len(da_colors),
            "activeSourceColorCount": len(active_colors),
            "usedRasterColorCount": len(used_colors),
            "helperColorsAbsentFromManifest": sorted(helper_colors - manifest_colors),
            "manifestColorsAbsentFromHelper": sorted(manifest_colors - helper_colors),
            "activeSourceColorsAbsentFromManifest": sorted(active_absent),
            "daDeclaredColorsAbsentFromManifest": sorted(da_absent),
            "usedColorsAbsentFromManifest": sorted(used_absent),
            "usedColorsAbsentFromFamilyPalettes": sorted(used_colors - family_colors),
            "sourceFiles": source_files,
            "note": "La baseline M1 élargie aux sources JS/CSS/HTML locales contient 444 couleurs, comme mission1Candidate.colorAudit.uniqueBaseline. Les 376 couleurs du tableau helper M3/M4 sont identiques à celles du helper M1 relu sur main. Aucune couleur inactive du tableau helper n'est comptée comme usage. Les divergences avec le manifeste racine sont des divergences de déclaration à arbitrer, pas des couleurs inédites si les ensembles new* sont vides. Les nouveaux assets procéduraux restent non arbitrés et non intégrés au manifeste racine.",
        },
        "assets": assets,
    }
    output.write_text(json.dumps(addendum, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return addendum


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--m3", required=True)
    parser.add_argument("--m4", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--da", required=True)
    parser.add_argument("--baseline-helper", required=True)
    parser.add_argument("--inspected", action="store_true", help="Consigne que les cinq PNG ont réellement été ouverts et inspectés")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    panels_dir = output / "panels"
    panels_dir.mkdir(exist_ok=True)
    reports = OrderedDict((name, load_report(path)) for name, path in (("mission-3", args.m3), ("mission-4", args.m4)))

    base3 = {entry["key"]: entry["rgbaSha256"] for entry in reports["mission-3"]["entries"] if entry["key"] in BASE_KEYS}
    base4 = {entry["key"]: entry["rgbaSha256"] for entry in reports["mission-4"]["entries"] if entry["key"] in BASE_KEYS}
    assert base3 == base4, "Les textures de base M3/M4 different alors que da.js est partage"

    panels = [surface_panel(reports["mission-3"])]
    groups3 = character_groups(reports["mission-3"])
    panels.append(character_panel(reports["mission-3"], groups3, "MISSION 3 - PERSONNAGES ET BOSS", "Six frames natives par personnage. Echelle nearest-neighbor."))
    groups4 = list(character_groups(reports["mission-4"]).items())
    for index in range(0, len(groups4), 8):
        subset = OrderedDict(groups4[index:index + 8])
        panels.append(character_panel(reports["mission-4"], subset, f"MISSION 4 - PERSONNAGES {index + 1}-{index + len(subset)}", "Six frames natives par personnage. Echelle nearest-neighbor."))
    panel_names = ["01-surfaces.png", "02-mission-3.png", "03-mission-4-a.png", "04-mission-4-b.png", "05-mission-4-c.png"]
    assert len(panels) == len(panel_names)
    panel_hashes = {}
    for name, panel in zip(panel_names, panels):
        path = panels_dir / name
        panel.save(path, format="PNG", optimize=True)
        panel_hashes[name] = {"sha256": sha256_bytes(path.read_bytes()), "bytes": path.stat().st_size, "width": panel.width, "height": panel.height}

    sheet_name = "m34-native-sheet.svg"
    sheet_sha, sheet_bytes = embed_svg(panels, output / sheet_name)
    addendum = make_addendum(reports, args.manifest, args.da, args.baseline_helper, sheet_name, sheet_sha, sheet_bytes, output / "mission-3-4-da-addendum.json")

    entries = []
    for mission, report in reports.items():
        for entry in report["entries"]:
            item = public_entry(entry)
            item["mission"] = mission
            entries.append(item)
    visual_inspection = {
        "status": "A_COMPLETER_APRES_LECTURE_DES_PANNEAUX",
        "inspectedPanels": [],
        "notes": [],
    }
    if args.inspected:
        visual_inspection = {
            "status": "INSPECTE_LOGICIEL_AVEC_RESERVES",
            "inspectedPanels": panel_names,
            "notes": [
                "Les sept lettres de PORTEUR sont visibles dans le rendu logiciel 48 × 60 ; le rognage du dernier R est corrigé sur ce raster.",
                "Les cous et les continuités torse/jambes/chaussures sont visibles sur les frames inspectées ; les contre-tests natifs vérifient les pixels correspondants.",
                "Les boss restent schématiques, avec de grands torses rectangulaires, des jambes courtes et une lisibilité d'animation limitée. Le carré clair du Boucher reste peu lisible comme arme à cette échelle.",
                "La fresque reste abstraite et peu narrative. Les surfaces et silhouettes n'ont pas été validées artistiquement par Ryan.",
                "Inspection de rendus logiciels uniquement : pas de validation navigateur, WebGL, filtrage GPU, échelle en jeu, animation temps réel, audio, performance ou playtest humain.",
            ],
        }
    report = {
        "schema": "m34-native-sheet-report-v1",
        "status": visual_inspection["status"],
        "mode": "PASS_LOGICIEL_SEULEMENT",
        "browserWebglValidated": False,
        "humanVisualValidation": False,
        "artisticValidation": False,
        "sheet": {"path": f"tests/mission-3-4-20261229/reports/{sheet_name}", "sha256": sheet_sha, "bytes": sheet_bytes},
        "panels": panel_hashes,
        "panelHashScope": "Empreintes des cinq PNG locaux, tous intégrés en base64 dans le SVG texte ; les PNG séparés ne sont pas nécessaires pour lire la planche publiée et ne sont pas des captures navigateur.",
        "entryCount": len(entries),
        "uniqueRasterCount": len({entry["rgbaSha256"] for entry in entries}),
        "operationCount": sum(entry["operations"] for entry in entries),
        "nativeRegressionCheckCount": sum(report["regressionCheckCount"] for report in reports.values()),
        "nativeByMission": {name: {"entryCount": report["entryCount"], "operationCount": report["operationCount"], "regressionCheckCount": report["regressionCheckCount"]} for name, report in reports.items()},
        "sharedBaseTexturesIdentical": True,
        "blackBloodStrict": all(entry["rasterColors"] == ["#000000"] for entry in entries if entry["key"] == "m34-black-blood"),
        "paletteAuditStatus": addendum["paletteAudit"]["status"],
        "visualInspection": visual_inspection,
        "entries": entries,
    }
    (output / "m34-native-sheet.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"entries": len(entries), "uniqueRasters": report["uniqueRasterCount"], "operations": report["operationCount"], "nativeRegressionChecks": report["nativeRegressionCheckCount"], "sheetSha256": sheet_sha, "sheetBytes": sheet_bytes, "visualInspection": report["status"], "paletteAudit": addendum["paletteAudit"]["status"], "m1BaselineColors": addendum["paletteAudit"]["m1Baseline"]["colorCount"], "daDeclarations": addendum["paletteAudit"]["daDeclarationCount"], "daColors": addendum["paletteAudit"]["daDeclaredColorCount"], "activeSourceColors": addendum["paletteAudit"]["activeSourceColorCount"], "newActiveColors": addendum["paletteAudit"]["newActiveColorsVersusM1Baseline"], "activeColorsAbsentFromManifest": addendum["paletteAudit"]["activeSourceColorsAbsentFromManifest"], "usedColorsAbsentFromManifest": addendum["paletteAudit"]["usedColorsAbsentFromManifest"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
