"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../../mission-4-cite-noire/vendor/three.r128.min.js");
const DA = require("../../mission-4-cite-noire/js/da.js");
const Textures = require("../../mission-4-cite-noire/js/textures.js");
const World = require("../../mission-4-cite-noire/js/world.js");
const Entities = require("../../mission-4-cite-noire/js/entities.js");
const { FakeCanvas, createFakeDocument, encodePNG, hexPixel, parseColor } = require("./helpers/fake-canvas.js");

const GEOMETRY_ASSETS = [...World.GEOMETRY_ASSETS, ...Entities.GEOMETRY_ASSETS];

const ROOT = path.join(__dirname, "../..");
const MODULE = path.join(ROOT, "mission-4-cite-noire");
const REPORTS = path.join(__dirname, "reports");
fs.mkdirSync(REPORTS, { recursive: true });
fs.mkdirSync(path.join(MODULE, "docs"), { recursive: true });
fs.mkdirSync(path.join(MODULE, "assets"), { recursive: true });

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function fileSHA(relative) {
  return sha256(fs.readFileSync(path.join(MODULE, relative)));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function collectHex(value, output = new Set()) {
  if (typeof value === "string") {
    const matches = value.match(/#[0-9a-fA-F]{6}\b/g) || [];
    matches.forEach((hex) => output.add(hex.toLowerCase()));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((child) => collectHex(child, output));
  }
  return output;
}

function instantiate() {
  const pipeline = new DA.DAPipeline({ THREE, document: createFakeDocument() });
  const textures = Textures.createTextures(pipeline);
  return { pipeline, textures };
}

const first = instantiate();
const { pipeline, textures } = first;
const definitionByKey = new Map(Textures.DEFINITIONS.map((definition) => [definition.key, definition]));
const statsByKey = new Map(pipeline.getStats().textures.map((entry) => [entry.key, entry]));
const rasterHashes = {};
const textureProofs = [];

for (const definition of Textures.DEFINITIONS) {
  const texture = textures[definition.key];
  const data = texture.image.data;
  const hash = sha256(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  rasterHashes[definition.key] = hash;
  const colors = new Set();
  let opaquePixels = 0;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] === 0) continue;
    opaquePixels += 1;
    colors.add(hexPixel(data, index));
  }
  textureProofs.push({
    key: definition.key,
    raster: [definition.width, definition.height],
    family: DA.familyForKey(definition.key),
    operations: statsByKey.get(definition.key).operations,
    opaquePixels,
    colors: [...colors].sort(),
    sha256: hash
  });
}

function makePlanche() {
  const columns = 4;
  const cellWidth = 240;
  const cellHeight = 230;
  const rows = Math.ceil(Textures.DEFINITIONS.length / columns);
  const width = 40 + columns * cellWidth;
  const height = 60 + rows * cellHeight;
  const contact = new FakeCanvas(width, height);
  const background = parseColor("#100f0d");
  const contrastA = parseColor("#58483a");
  const contrastB = parseColor("#a49792");
  for (let index = 0; index < contact.data.length; index += 4) {
    contact.data[index] = background[0];
    contact.data[index + 1] = background[1];
    contact.data[index + 2] = background[2];
    contact.data[index + 3] = 255;
  }
  const items = [];
  Textures.DEFINITIONS.forEach((definition, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = 20 + column * cellWidth;
    const y = 50 + row * cellHeight;
    const scale = 3;
    const texture = textures[definition.key];
    const png = encodePNG(texture.image).toString("base64");
    const family = DA.familyForKey(definition.key) || "noir-strict";
    const scaledWidth = definition.width * scale;
    const scaledHeight = definition.height * scale;
    for (let py = 0; py < scaledHeight; py += 1) {
      for (let px = 0; px < scaledWidth; px += 1) {
        const target = ((y + py) * width + x + px) * 4;
        const color = (Math.floor(px / 12) + Math.floor(py / 12)) % 2 ? contrastA : contrastB;
        contact.data[target] = color[0];
        contact.data[target + 1] = color[1];
        contact.data[target + 2] = color[2];
        contact.data[target + 3] = 255;
      }
    }
    items.push(`  <g id="${definition.key}">\n    <text x="${x}" y="${y - 10}" class="label">${definition.key} · ${definition.width}×${definition.height} · ${family}</text>\n    <rect x="${x}" y="${y}" width="${scaledWidth}" height="${scaledHeight}" fill="url(#inspection-contrast)"/>\n    <rect x="${x - 4}" y="${y - 4}" width="${scaledWidth + 8}" height="${scaledHeight + 8}" class="frame"/>\n    <image x="${x}" y="${y}" width="${scaledWidth}" height="${scaledHeight}" href="data:image/png;base64,${png}" image-rendering="pixelated"/>\n    <text x="${x}" y="${y + scaledHeight + 16}" class="meta">${statsByKey.get(definition.key).operations} opérations · ${textureProofs[index].opaquePixels} pixels opaques</text>\n  </g>`);
    for (let py = 0; py < definition.height; py += 1) {
      for (let px = 0; px < definition.width; px += 1) {
        const source = (py * definition.width + px) * 4;
        if (texture.image.data[source + 3] === 0) continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const targetX = x + px * scale + sx;
            const targetY = y + py * scale + sy;
            const target = (targetY * width + targetX) * 4;
            for (let channel = 0; channel < 4; channel += 1) contact.data[target + channel] = texture.image.data[source + channel];
          }
        }
      }
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n  <title>Mission 4 — textures natives extraites du build</title>\n  <desc>Planche logicielle générée depuis les CanvasTexture de js/textures.js. Ce n’est pas une capture WebGL. Le damier est uniquement un fond de contrôle des zones sombres et transparentes.</desc>\n  <style>rect.background{fill:#100f0d}text{font-family:monospace;fill:#d2d0d0}.title{font-size:18px}.label{font-size:11px}.meta{font-size:9px;fill:#a49792}.frame{fill:none;stroke:#58483a;stroke-width:1}image{image-rendering:pixelated}</style>\n  <defs><pattern id="inspection-contrast" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#a49792"/><rect width="12" height="12" fill="#58483a"/><rect x="12" y="12" width="12" height="12" fill="#58483a"/></pattern></defs>\n  <rect width="100%" height="100%" class="background"/>\n  <text x="20" y="28" class="title">LEFLÉAU DU SANG NOIR · MISSION 4 · ${DA.MANIFEST.visualRevision} · PREUVE LOGICIELLE</text>\n${items.join("\n")}\n</svg>\n`;
  return { svg, contactPNG: encodePNG(contact), width, height };
}

let planche = null;
test("la planche et le manifeste sont générés depuis les textures instanciées", () => {
  planche = makePlanche();
  const planchePath = path.join(MODULE, "assets/mission-4-textures.svg");
  fs.writeFileSync(planchePath, planche.svg);
  fs.writeFileSync(path.join(REPORTS, "mission-4-textures-contact.png"), planche.contactPNG);
  const manifest = clone(DA.MANIFEST);
  manifest.sourceFiles = {
    "js/da.js": fileSHA("js/da.js"),
    "js/textures.js": fileSHA("js/textures.js"),
    "js/world.js": fileSHA("js/world.js"),
    "js/entities.js": fileSHA("js/entities.js"),
    "vendor/three.r128.min.js": fileSHA("vendor/three.r128.min.js"),
    "vendor/THREE-LICENSE.txt": fileSHA("vendor/THREE-LICENSE.txt")
  };
  manifest.assets = manifest.assets.map((asset) => ({ ...asset, sourceSha256: manifest.sourceFiles["js/textures.js"] }));
  manifest.geometryAssets = clone(DA.MANIFEST.geometryAssets).map((asset) => ({
    ...asset,
    sourceSha256: manifest.sourceFiles[asset.sourceFile]
  }));
  manifest.proof = {
    file: "assets/mission-4-textures.svg",
    sha256: sha256(planche.svg),
    mode: "PLANCHE LOGICIELLE EXTRAITE DU BUILD, PAS UNE CAPTURE WEBGL",
    contactSheetLocalSha256: sha256(planche.contactPNG),
    contactSheetBackground: "Damier de contrôle #58483a/#a49792 uniquement dans la planche, absent des rasters sources"
  };
  fs.writeFileSync(path.join(MODULE, "docs/da-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  assert.ok(fs.statSync(planchePath).size > 1000);
  assert.equal((planche.svg.match(/<image /g) || []).length, Textures.DEFINITIONS.length);
});

test("les 24 familles de textures sont déclarées et instanciées", () => {
  assert.ok(Textures.DEFINITIONS.length >= 20);
  assert.equal(pipeline.getStats().textureCount, Textures.DEFINITIONS.length);
  assert.equal(DA.MANIFEST.assets.length, Textures.DEFINITIONS.length);
  assert.equal(new Set(Textures.DEFINITIONS.map((definition) => definition.key)).size, Textures.DEFINITIONS.length);
  Textures.DEFINITIONS.forEach((definition) => {
    const declaration = DA.MANIFEST.assets.find((asset) => asset.key === definition.key);
    assert.ok(declaration, definition.key);
    assert.deepEqual(declaration.raster, [definition.width, definition.height]);
    assert.equal(declaration.family, DA.familyForKey(definition.key));
    assert.match(declaration.status, /ATTENTE DE VALIDATION/);
  });
});

test("les géométries sont déclarées séparément des 24 textures avec leurs sources", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(MODULE, "docs/da-manifest.json"), "utf8"));
  assert.equal(manifest.assets.length, 24);
  assert.equal(Textures.DEFINITIONS.length, 24);
  assert.equal(World.GEOMETRY_ASSETS.length, 4);
  assert.equal(Entities.GEOMETRY_ASSETS.length, 6);
  assert.equal(GEOMETRY_ASSETS.length, 10);
  assert.equal(manifest.geometryAssets.length, GEOMETRY_ASSETS.length);
  const keys = new Set();
  GEOMETRY_ASSETS.forEach((asset) => {
    assert.equal(keys.has(asset.key), false, asset.key);
    keys.add(asset.key);
    assert.equal(asset.raster, null);
    assert.ok(["js/world.js", "js/entities.js"].includes(asset.sourceFile));
    assert.ok(asset.source.length > 20);
    assert.ok(asset.nativeResolution.length > 20);
    assert.match(asset.status, /ATTENTE DE VALIDATION/);
    assert.ok(DA.MANIFEST.families[asset.family], asset.family);
    const declaration = manifest.geometryAssets.find((entry) => entry.key === asset.key);
    assert.equal(declaration.sourceSha256, manifest.sourceFiles[asset.sourceFile], asset.key);
    assert.equal(declaration.sourceSha256, fileSHA(asset.sourceFile), asset.key);
  });
});

test("chaque texture utilise NearestFilter, aucun mipmap et son raster natif", () => {
  Textures.DEFINITIONS.forEach((definition) => {
    const texture = textures[definition.key];
    assert.equal(texture.magFilter, THREE.NearestFilter, definition.key);
    assert.equal(texture.minFilter, THREE.NearestFilter, definition.key);
    assert.equal(texture.generateMipmaps, false, definition.key);
    assert.equal(texture.encoding, THREE.sRGBEncoding, definition.key);
    assert.equal(texture.image.width, definition.width, definition.key);
    assert.equal(texture.image.height, definition.height, definition.key);
    assert.equal(texture.image.context.imageSmoothingEnabled, false, definition.key);
  });
});

test("chaque pixel opaque appartient à la palette de sa famille", () => {
  textureProofs.forEach((proof) => {
    assert.ok(proof.opaquePixels > 0, `${proof.key}: texture vide`);
    const allowed = proof.family ? DA.MANIFEST.families[proof.family].palette : ["#000000"];
    proof.colors.forEach((color) => assert.ok(allowed.includes(color), `${proof.key}: ${color} hors ${proof.family || "noir strict"}`));
  });
});

test("le Sang Noir des flaques et particules est strictement #000000", () => {
  textureProofs.filter((proof) => /blood|puddle/.test(proof.key)).forEach((proof) => {
    assert.ok(proof.colors.length > 0);
    assert.deepEqual(proof.colors, ["#000000"], proof.key);
  });
});

test("aucune couleur de palette mission 4 n’est nouvelle par rapport au manifeste commun", () => {
  const common = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/da-manifest.json"), "utf8"));
  const commonColors = collectHex(common);
  const helperSource = fs.readFileSync(path.join(ROOT, "mission-1-30min/js/standalone-helpers.js"), "utf8");
  const manifestLine = helperSource.split("\n").find((line) => line.startsWith("const DA_MANIFEST = "));
  assert.ok(manifestLine, "manifeste DA embarqué introuvable");
  const embeddedCommon = JSON.parse(manifestLine.replace("const DA_MANIFEST = ", "").replace(/;$/, ""));
  collectHex(embeddedCommon, commonColors);
  const characterPaletteLine = helperSource.split("\n").find((line) => line.startsWith("const GENERATED_CHARACTER_PALETTE = "));
  assert.ok(characterPaletteLine, "palette de personnages existante introuvable");
  const characterPalette = JSON.parse(characterPaletteLine.replace("const GENERATED_CHARACTER_PALETTE = ", "").replace(/;$/, ""));
  assert.equal(characterPalette.length, 100);
  characterPalette.forEach((color) => commonColors.add(color.toLowerCase()));
  Object.values(DA.MANIFEST.families).forEach((family) => {
    family.palette.forEach((color) => assert.ok(commonColors.has(color), `Nouvelle couleur: ${color}`));
  });
  assert.deepEqual(DA.MANIFEST.families.surface.palette, common.families.surface.palette);
  assert.deepEqual(DA.MANIFEST.families.fire.palette, common.families.fire.palette);
  assert.deepEqual(DA.MANIFEST.bayer4x4, common.bayer4x4);
  assert.equal(DA.MANIFEST.ditherStrength, common.ditherStrength);
});

test("Bayer 4×4 produit un motif ordonné périodique et non aléatoire", () => {
  const bayerPipeline = new DA.DAPipeline({ THREE, document: createFakeDocument() });
  const texture = bayerPipeline.pixelTexture("m4-bayer-test", 8, 8, (context, width, height, p) => {
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) p.px(context, "rgb(127, 127, 127)", x, y, 1, 1);
  });
  const data = texture.image.data;
  const colors = new Set();
  for (let index = 0; index < data.length; index += 4) colors.add(hexPixel(data, index));
  assert.ok(colors.size >= 2, "le trameur ne doit pas aplatir tout le motif");
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      const a = (y * 8 + x) * 4;
      const b = ((y + 4) * 8 + x + 4) * 4;
      assert.equal(hexPixel(data, a), hexPixel(data, b), `période Bayer en ${x},${y}`);
    }
  }
});

test("deux builds indépendants produisent des pixels strictement identiques", () => {
  const second = instantiate();
  Textures.DEFINITIONS.forEach((definition) => {
    const a = textures[definition.key].image.data;
    const b = second.textures[definition.key].image.data;
    assert.equal(sha256(Buffer.from(b.buffer, b.byteOffset, b.byteLength)), rasterHashes[definition.key], definition.key);
    assert.deepEqual(Buffer.from(a), Buffer.from(b), definition.key);
  });
  assert.equal(second.pipeline.getStats().operations, pipeline.getStats().operations);
});

test("le cache mutualise les textures sans redessiner", () => {
  const definition = Textures.DEFINITIONS[0];
  const before = pipeline.getStats().operations;
  const cached = pipeline.pixelTexture(definition.key, definition.width, definition.height, definition.draw);
  assert.equal(cached, textures[definition.key]);
  assert.equal(pipeline.getStats().operations, before);
});

test("les fabriques ne contournent ni px ni le déterminisme", () => {
  const source = fs.readFileSync(path.join(MODULE, "js/textures.js"), "utf8");
  assert.equal(source.includes(".fillRect("), false);
  assert.equal(source.includes("rawFill("), false);
  assert.equal(/\bMath\.random\s*\(/.test(source), false);
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  const literals = new Set((source.match(/#[0-9a-fA-F]{6}\b/g) || []).map((color) => color.toLowerCase()));
  const allowed = collectHex(DA.MANIFEST.families);
  literals.forEach((color) => assert.ok(allowed.has(color), `Littéral hors palette: ${color}`));
});

test("le manifeste publié porte les empreintes des sources exactes", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(MODULE, "docs/da-manifest.json"), "utf8"));
  Object.entries(manifest.sourceFiles).forEach(([file, hash]) => assert.equal(fileSHA(file), hash, file));
  manifest.assets.forEach((asset) => assert.equal(asset.sourceSha256, manifest.sourceFiles["js/textures.js"], asset.key));
  const planchePath = path.join(MODULE, manifest.proof.file);
  assert.equal(sha256(fs.readFileSync(planchePath)), manifest.proof.sha256);
  assert.equal(sha256(fs.readFileSync(path.join(REPORTS, "mission-4-textures-contact.png"))), manifest.proof.contactSheetLocalSha256);
  assert.match(manifest.proof.contactSheetBackground, /absent des rasters sources/);
  assert.equal(manifest.assets.length, Textures.DEFINITIONS.length);
});

test("Three.js r128 et sa licence MIT sont présents localement", () => {
  assert.equal(THREE.REVISION, "128");
  const license = fs.readFileSync(path.join(MODULE, "vendor/THREE-LICENSE.txt"), "utf8");
  assert.match(license, /MIT License/);
  assert.match(license, /three\.js authors/i);
  assert.ok(fs.statSync(path.join(MODULE, "vendor/three.r128.min.js")).size > 600000);
});

const report = {
  suite: "mission-4-da",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  manifestVersion: DA.MANIFEST.version,
  textureCount: Textures.DEFINITIONS.length,
  geometryAssetCount: GEOMETRY_ASSETS.length,
  operations: pipeline.getStats().operations,
  textures: textureProofs,
  planche: {
    file: "mission-4-cite-noire/assets/mission-4-textures.svg",
    sha256: sha256(planche ? planche.svg : ""),
    width: planche ? planche.width : 0,
    height: planche ? planche.height : 0,
    note: "Planche logicielle extraite des textures du build ; inspection humaine et rendu WebGL toujours requis."
  },
  limits: ["Canvas 2D factice et THREE r128 sous Node", "Aucun rendu WebGL ou navigateur réel", "Aucune validation artistique humaine", "La planche ne valide pas l’éclairage ni les performances"],
  failures
};
fs.writeFileSync(path.join(REPORTS, "da.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, textures: report.textureCount, geometryAssets: report.geometryAssetCount, operations: report.operations, mode: report.mode }, null, 2));
if (failures.length) process.exitCode = 1;
