#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createMenuHarness } = require('./menu-harness.js');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'reports');
const REPORT = path.join(OUT, 'visual-feedback-20261230.json');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/da-manifest.json'), 'utf8'));
const FEEDBACK_KEYS = ['ground-mud', 'road-cobbles', 'mission1-chapel-drawing-v11', 'mission1-chapel-fresco-a', 'm2-stone-floor', 'm2-wood-floor'];
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

const EXPECTED = {
  'ground-mud': { sha256: '7f8122d113b145db868a38a29111a277d4d2fcedab37662a9e4fa5fce88a2a9d', operations: 4096, width: 64, height: 64, walkable: true },
  'road-cobbles': { sha256: '528cccbb603988b10118aed31cfdc5435b545a03e35bfc755cd01ef7baae93ae', operations: 2064, width: 64, height: 128, walkable: true },
  'mission1-chapel-drawing-v11': { sha256: '23a85b6ad2e5257b31b5a69655e069a9c6e6b489adfeec68eb63f438d6b5ec1c', operations: 7639, width: 128, height: 96, walkable: false },
  'mission1-chapel-fresco-a': { sha256: '4bfb29fa255347889413ecb9dd08f1a5d1419227bb218b5da1046910bdd5d6ea', operations: 10425, width: 128, height: 112, walkable: false },
  'm2-stone-floor': { sha256: '7f8122d113b145db868a38a29111a277d4d2fcedab37662a9e4fa5fce88a2a9d', operations: 4096, width: 64, height: 64, walkable: true },
  'm2-wood-floor': { sha256: 'e36f1eeab36f3b1804a0581612a194e3ce4875b7b3a57641f1c9f134ddb11de9', operations: 4100, width: 64, height: 64, walkable: true },
  'm2-stone': { sha256: '7e19f41f5ca32c2506ce8f6020839ed3aeab9a589d3e3ed6d153f5ca49646890', operations: 73, width: 64, height: 64, walkable: false },
  'm2-wood': { sha256: '5ea88fe3d6d1065cfbc53c73a8c85d24821935996ece2ad48763fd412c54386f', operations: 73, width: 64, height: 64, walkable: false }
};

const FRAMES = {
  drawing: { asset: 'drawing', width: 128, height: 96, runs: 7636 },
  fresco: { asset: 'fresco', width: 128, height: 112, runs: 10390 }
};

const SOURCES = {
  'dessin-propre-source-retouchee-v11.svg': { sha256: '0e62b2364f3c7f99391ddb68456aa8d2f839b534079a6807bc50be42ca25970c', width: 1024, height: 768 },
  'dessin-v11-native-128x96.svg': { sha256: '0f91c0b151c39b4ec9735732a09dc50a45b91bf9f4dc16ef52d0f9f766f07c36', width: 128, height: 96 },
  'fresque-a-native-128x112.svg': { sha256: '9f14a99ddfe17eb8ab39ea25e67d9d3d08e1004987dae217f27c41f126286783', width: 128, height: 112 },
  'sol-proposalB-64x64.svg': { sha256: 'a76211239ba9f5ce8476ee128a76fe9dbc00ffde04b31b54df2c2dbe56a2dae6', width: 64, height: 64 },
  'road-cobbles-native-64x128.svg': { sha256: '873397f349d97012b059b96ecbd7934bd161fe187d74af79aa0153afab5cd3ef', width: 64, height: 128 },
  'm2-stone-floor-native-64x64.svg': { sha256: '4ee2930bddb6a1538533a29f01098c71c3900b5e0a3534ed252fcd8bf84d5bed', width: 64, height: 64 },
  'm2-wood-floor-native-64x64.svg': { sha256: '560a5ed6384d0074d8675383520a2d0ebbff0d1d8fa9d37419778af9c6551ec7', width: 64, height: 64 }
};

function createChecks() {
  const results = [];
  function check(ok, label, details) {
    if (!ok) throw new Error(`${label}${details === undefined ? '' : `: ${JSON.stringify(details)}`}`);
    results.push({ label, ok: true });
  }
  function equal(actual, expected, label) {
    check(Object.is(actual, expected), label, { actual, expected });
  }
  function deepEqual(actual, expected, label) {
    check(JSON.stringify(actual) === JSON.stringify(expected), label, { actual, expected });
  }
  function near(actual, expected, label, epsilon = 1e-6) {
    check(Math.abs(actual - expected) <= epsilon, label, { actual, expected, epsilon });
  }
  return { results, check, equal, deepEqual, near };
}

function rgba(color) {
  const value = String(color).trim().toLowerCase();
  if (value[0] === '#') {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = hex.split('').map(part => part + part).join('');
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
      hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) : 255
    ];
  }
  const match = value.match(/^rgba?\(([^)]+)\)$/);
  if (!match) throw new Error(`Couleur non gérée: ${color}`);
  const parts = match[1].split(',').map(part => parseFloat(part));
  return [parts[0], parts[1], parts[2], parts.length > 3 ? Math.round(parts[3] * 255) : 255];
}

function inspectTexture(texture) {
  const width = texture.image.width;
  const height = texture.image.height;
  const pixels = Buffer.alloc(width * height * 4);
  let blackOperations = 0;
  for (const operation of texture.image.operations) {
    if (operation.type !== 'fillRect') throw new Error(`Opération inattendue: ${operation.type}`);
    const [x, y, w, h] = operation.args;
    if (![x, y, w, h].every(Number.isInteger)) throw new Error(`Rectangle non entier: ${JSON.stringify(operation)}`);
    const colour = rgba(operation.color);
    if (colour[0] === 0 && colour[1] === 0 && colour[2] === 0 && colour[3] !== 0) blackOperations += 1;
    for (let yy = Math.max(0, y); yy < Math.min(height, y + h); yy += 1) {
      for (let xx = Math.max(0, x); xx < Math.min(width, x + w); xx += 1) {
        const offset = (yy * width + xx) * 4;
        pixels[offset] = colour[0];
        pixels[offset + 1] = colour[1];
        pixels[offset + 2] = colour[2];
        pixels[offset + 3] = colour[3];
      }
    }
  }
  let blackPixels = 0;
  let transparent = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (pixels[offset + 3] === 0) transparent += 1;
    else if (pixels[offset] === 0 && pixels[offset + 1] === 0 && pixels[offset + 2] === 0) blackPixels += 1;
  }
  return {
    sha256: sha256(pixels),
    operations: texture.image.operations.length,
    width,
    height,
    blackOperations,
    blackPixels,
    transparent,
    covered: width * height - transparent,
    nearest: texture.magFilter === 1003 && texture.minFilter === 1003,
    mipmaps: texture.generateMipmaps === false,
    srgb: texture.encoding === 3001
  };
}

function validateRaster(c, actual, expected, label) {
  c.equal(actual.sha256, expected.sha256, `${label}: empreinte RGBA`);
  c.equal(actual.operations, expected.operations, `${label}: nombre d'opérations`);
  c.equal(actual.width, expected.width, `${label}: largeur`);
  c.equal(actual.height, expected.height, `${label}: hauteur`);
  c.check(actual.nearest, `${label}: filtre nearest`);
  c.check(actual.mipmaps, `${label}: mipmaps désactivés`);
  c.check(actual.srgb, `${label}: encodage sRGB`);
  if (expected.walkable) {
    c.equal(actual.blackOperations, 0, `${label}: aucun remplissage noir`);
    c.equal(actual.blackPixels, 0, `${label}: aucun pixel noir`);
    c.equal(actual.transparent, 0, `${label}: aucun pixel transparent`);
    c.equal(actual.covered, actual.width * actual.height, `${label}: couverture intégrale`);
  }
}

function validateFrame(c, frame, expected, label) {
  c.equal(frame.asset, expected.asset, `${label}: identifiant de proposition`);
  c.equal(frame.width, expected.width, `${label}: largeur native`);
  c.equal(frame.height, expected.height, `${label}: hauteur native`);
  c.equal(frame.rle.length, expected.runs, `${label}: nombre de runs`);
  const total = frame.width * frame.height;
  let offset = 0;
  let valid = true;
  for (const run of frame.rle) {
    if (!Array.isArray(run) || run.length !== 2) { valid = false; break; }
    const [colorIndex, count] = run;
    if (!Number.isInteger(colorIndex) || colorIndex < -1 || colorIndex >= 32 ||
        !Number.isInteger(count) || count <= 0 || offset + count > total) {
      valid = false;
      break;
    }
    offset += count;
  }
  c.check(valid, `${label}: runs RLE valides`);
  c.equal(offset, total, `${label}: couverture RLE intégrale`);
}

const PLAIN_TEXTURE = `function plainFeedbackTexture(texture) {
  return {
    image: {
      width: texture.image.width,
      height: texture.image.height,
      operations: texture.image.operations
    },
    magFilter: texture.magFilter,
    minFilter: texture.minFilter,
    generateMipmaps: texture.generateMipmaps,
    encoding: texture.encoding
  };
}`;

function testRealTextures() {
  const c = createChecks();
  const h = createMenuHarness();
  const payload = h.evaluate(`(() => {
    ${PLAIN_TEXTURE}
    TEXTURE_CACHE.clear();
    const textures = {};
    for (const [key, factory] of [
      ['ground-mud', getGroundTexture],
      ['road-cobbles', getRoadTexture],
      ['mission1-chapel-drawing-v11', mission1DrawingPixelTexture],
      ['mission1-chapel-fresco-a', mission1FrescoPixelTexture]
    ]) textures[key] = plainFeedbackTexture(factory());
    const assets = GalliaMission2Assets.createMission2Assets(__menu.scene, __menu.camera);
    for (const key of ['m2-stone-floor', 'm2-wood-floor', 'm2-stone', 'm2-wood']) {
      textures[key] = plainFeedbackTexture(TEXTURE_CACHE.get(key));
    }
    return {
      textures,
      drawingFrame: MISSION1_DRAWING_FRAME,
      frescoFrame: MISSION1_FRESCO_FRAME,
      paletteSize: MISSION1_CHAPEL_PALETTE.length,
      mode: assets.mode
    };
  })()`);
  for (const [key, expected] of Object.entries(EXPECTED)) {
    const inspected = inspectTexture(payload.textures[key]);
    validateRaster(c, inspected, expected, key);
    if (FEEDBACK_KEYS.includes(key)) {
      const entry = MANIFEST.assets[key];
      c.check(entry, `${key}: entrée de manifeste présente`);
      c.equal(entry.rgbaSha256, inspected.sha256, `${key}: RGBA synchronisé avec le manifeste`);
      c.equal(entry.operations, inspected.operations, `${key}: opérations synchronisées avec le manifeste`);
      c.deepEqual(entry.raster, [inspected.width, inspected.height], `${key}: raster synchronisé avec le manifeste`);
      c.equal(entry.blackPixels, inspected.blackPixels, `${key}: pixels noirs synchronisés avec le manifeste`);
      c.equal(entry.transparentPixels, inspected.transparent, `${key}: transparence synchronisée avec le manifeste`);
    }
  }
  validateFrame(c, payload.drawingFrame, FRAMES.drawing, 'dessin v11');
  validateFrame(c, payload.frescoFrame, FRAMES.fresco, 'fresque A');
  for (const [key, frame] of [['mission1-chapel-drawing-v11', payload.drawingFrame], ['mission1-chapel-fresco-a', payload.frescoFrame]]) {
    c.equal(MANIFEST.assets[key].runs, frame.rle.length, `${key}: runs synchronisés avec le manifeste`);
    c.equal(MANIFEST.assets[key].rleSha256, sha256(JSON.stringify(frame.rle)), `${key}: RLE synchronisé avec le manifeste`);
  }
  c.equal(payload.paletteSize, 32, 'palette chapel limitée aux 32 couleurs déclarées');
  c.equal(payload.mode, 'three-procedural-provisional', 'M2: mode procédural provisoire explicite');
  c.deepEqual(h.errors, [], 'aucune erreur JavaScript pendant la génération des textures');
  return {
    name: 'textures réelles et rasters RGBA',
    checks: c.results.length,
    payload: {
      textures: Object.fromEntries(Object.entries(payload.textures).map(([key, value]) => [key, inspectTexture(value)])),
      drawingRuns: payload.drawingFrame.rle.length,
      frescoRuns: payload.frescoFrame.rle.length
    }
  };
}

function testMission1Scene() {
  const c = createChecks();
  const h = createMenuHarness();
  const payload = h.evaluate(`(() => {
    ${PLAIN_TEXTURE}
    TEXTURE_CACHE.clear();
    globalThis.__visualFeedbackM1 = createMission1System(__menu.scene, __menu.camera, { villageObjects: [] });
    const api = __visualFeedbackM1;
    function meshInfo(mesh) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
      return {
        name: mesh.name,
        geometry: mesh.geometry.type,
        parameters: mesh.geometry.parameters || null,
        position: mesh.position.toArray(),
        rotation: [mesh.rotation.x, mesh.rotation.y, mesh.rotation.z],
        order: mesh.rotation.order,
        size: size.toArray(),
        color: mesh.material.color ? mesh.material.color.getHexString() : null,
        map: Boolean(mesh.material.map),
        digitizedSurface: Boolean(mesh.userData.digitizedSurface),
        baseColor: mesh.userData.baseColor || null
      };
    }
    const targets = {};
    for (const id of ['drawing', 'fresco']) {
      const view = api.getTargetViews().get(id);
      const meshes = [];
      view.mesh.traverse(object => { if (object.isMesh) meshes.push(meshInfo(object)); });
      targets[id] = { target: view.target, meshes };
    }
    const surfaces = [];
    const textures = new Map();
    const imageIds = new Map();
    let nextImageId = 0;
    function add(object, zone, kind) {
      if (!object || !object.isMesh) return;
      const map = object.material.map;
      if (map && !imageIds.has(map.image)) imageIds.set(map.image, ++nextImageId);
      const id = map ? imageIds.get(map.image) : null;
      if (map && !textures.has(id)) textures.set(id, plainFeedbackTexture(map));
      surfaces.push({
        name: object.name,
        zone,
        kind,
        color: object.material.color ? object.material.color.getHexString() : null,
        map: Boolean(map),
        mapId: id,
        width: object.geometry.parameters && object.geometry.parameters.width,
        height: object.geometry.parameters && object.geometry.parameters.height,
        logicalLength: object.userData.logicalLength || null,
        endOverlap: Number.isFinite(object.userData.endOverlap) ? object.userData.endOverlap : null
      });
    }
    add(__menu.environment.ground, 'village', 'ground');
    add(__menu.environment.road, 'village', 'road');
    add(__menu.environment.villageSquare, 'village', 'road');
    for (const [zone, group] of Object.entries(api.getZoneGroups())) {
      group.traverse(object => {
        if (!object.isMesh) return;
        if (/-floor$|-outer-ground$|-mill-road$|^village-mill-path/.test(object.name)) add(object, zone, 'zone');
      });
    }
    const names = [];
    __menu.scene.traverse(object => { if (object.name) names.push(object.name); });
    return {
      targets,
      surfaces,
      textures: Array.from(textures.entries()).map(([id, texture]) => ({ id, texture })),
      approachShade: __menu.environment.approachShade === null ? null : String(__menu.environment.approachShade),
      oldNames: names.filter(name => /approach-shade|candle-stand|candle-tray|stand-candle|stand-flame|drawing-body|drawing-head|drawing-bell|fresco-eye|fresco-pupil|fresco-figure/.test(name)),
      altarCandles: names.filter(name => name.includes('altar-candle')).length,
      altarFlames: names.filter(name => name.includes('altar-flame')).length,
      wallCandles: names.filter(name => name.includes('interior-wall-candle')).length,
      wallFlames: names.filter(name => name.includes('interior-wall-flame')).length,
      linear: proceduralLinearColor('#d2d0d0').getHexString()
    };
  })()`);
  function vector(actual, expected, label) {
    c.check(Array.isArray(actual), `${label}: vecteur présent`);
    c.equal(actual.length, expected.length, `${label}: dimension`);
    for (let index = 0; index < expected.length; index += 1) c.near(actual[index], expected[index], `${label}[${index}]`);
  }
  function targetMesh(id, suffix) {
    const mesh = payload.targets[id].meshes.find(item => item.name.endsWith(suffix));
    c.check(mesh, `${id}: mesh ${suffix} présent`);
    return mesh;
  }
  c.equal(payload.targets.drawing.target.y, 0.4, 'dessin: hauteur de cible préservée');
  c.equal(payload.targets.fresco.target.y, 0.85, 'fresque: hauteur de cible préservée');
  for (const [id, suffix, position, rotation, size, order] of [
    ['drawing', '-drawing-image', [0, 0.054, 0], [-Math.PI / 2, 0.08, 0], [1.12, 0.84, 0], 'YXZ'],
    ['fresco', '-fresco-image', [0, 1.10, 0.111], [0, 0, 0], [1.70, 1.4875, 0], 'XYZ']
  ]) {
    const mesh = targetMesh(id, suffix);
    c.equal(mesh.color, 'ffffff', `${id}: multiplicateur neutre`);
    c.equal(mesh.baseColor, '#ffffff', `${id}: couleur de base neutre`);
    c.check(mesh.map, `${id}: texture réelle attachée`);
    c.check(mesh.digitizedSurface, `${id}: marqueur de surface numérisée`);
    vector(mesh.position, position, `${id}: position`);
    vector(mesh.rotation, rotation, `${id}: rotation`);
    vector(mesh.size, size, `${id}: dimensions`);
    c.equal(mesh.order, order, `${id}: ordre de rotation`);
  }
  vector(targetMesh('drawing', '-drawing-paper').size, [1.20, 0.035, 0.85], 'dessin: support papier');
  vector(targetMesh('fresco', '-fresco-slab').size, [1.85, 1.65, 0.22], 'fresque: dalle');
  const left = targetMesh('fresco', '-fresco-foot-left');
  const right = targetMesh('fresco', '-fresco-foot-right');
  vector(left.size, [0.30, 0.42, 0.65], 'fresque: pied gauche');
  vector(right.size, [0.30, 0.42, 0.65], 'fresque: pied droit');
  vector(left.position, [-0.65, 0.21, 0], 'fresque: position pied gauche');
  vector(right.position, [0.65, 0.21, 0], 'fresque: position pied droit');
  c.equal(payload.approachShade, null, 'approachShade explicitement null');
  c.deepEqual(payload.oldNames, [], 'anciens meshes, chandelier central et calque sombre absents');
  c.check(payload.altarCandles > 0 && payload.altarFlames > 0, 'bougies de l’autel préservées');
  c.check(payload.wallCandles > 0 && payload.wallFlames > 0, 'bougies murales préservées');
  c.equal(payload.surfaces.length, 15, '15 surfaces marchables M1 après suppression du plancher redondant');
  c.check(!payload.surfaces.some((surface) => surface.name === 'mission1-millPath-floor'), 'ancien plancher du chemin absent');
  c.equal(payload.surfaces.filter((surface) => surface.name === 'mission1-mill-outer-ground').length, 1, 'un seul sol extérieur continu');
  c.equal(payload.surfaces.filter((surface) => surface.name === 'mission1-mill-road').length, 1, 'une seule route du moulin');
  const road = payload.surfaces.find((surface) => surface.name === 'mission1-mill-road');
  c.check(Boolean(road) && Math.abs(road.height - 260.02) < 1e-9, 'route étendue de deux centimètres');
  c.check(Boolean(road) && road.logicalLength === 260 && road.endOverlap === 0.02, 'longueur logique et overlap de route préservés');
  const rasters = new Map();
  for (const entry of payload.textures) {
    const keys = Object.keys(EXPECTED).filter(key => ['ground-mud', 'road-cobbles'].includes(key));
    let matched = null;
    for (const key of keys) {
      const inspected = inspectTexture(entry.texture);
      if (inspected.sha256 === EXPECTED[key].sha256) { matched = { key, inspected }; break; }
    }
    c.check(matched, 'M1: raster de surface inconnu', entry.id);
    validateRaster(c, matched.inspected, EXPECTED[matched.key], `M1 ${matched.key}`);
    rasters.set(entry.id, matched);
  }
  c.equal(new Set(Array.from(rasters.values()).map(entry => entry.inspected.sha256)).size, 2, 'M1: deux empreintes de raster de sol uniques');
  for (const surface of payload.surfaces) {
    const interior = ['house1', 'house2', 'house3', 'chapel'].includes(surface.zone);
    c.equal(surface.color, interior ? payload.linear : 'd2d0d0', `M1 ${surface.name || surface.kind}: teint de surface`);
    c.check(surface.color !== '000000', `M1 ${surface.name || surface.kind}: pas de sol noir`);
    c.check(surface.map && rasters.has(surface.mapId), `M1 ${surface.name || surface.kind}: raster marchable connu`);
  }
  c.deepEqual(h.errors, [], 'aucune erreur JavaScript dans la scène M1');
  return {
    name: 'scène M1, supports et sols',
    checks: c.results.length,
    payload: {
      surfaces: payload.surfaces,
      targets: payload.targets,
      oldNames: payload.oldNames,
      approachShade: payload.approachShade,
      preservedCandles: {
        altarCandles: payload.altarCandles,
        altarFlames: payload.altarFlames,
        wallCandles: payload.wallCandles,
        wallFlames: payload.wallFlames
      }
    }
  };
}

function testMission2Scene() {
  const c = createChecks();
  const h = createMenuHarness();
  const payload = h.evaluate(`(() => {
    ${PLAIN_TEXTURE}
    const assets = GalliaMission2Assets.createMission2Assets(__menu.scene, __menu.camera);
    const keys = new Map();
    for (const [key, texture] of TEXTURE_CACHE.entries()) {
      if (!keys.has(texture.image)) keys.set(texture.image, key);
    }
    const floors = [];
    const textured = [];
    assets.getRoot().traverse(object => {
      if (!object.isMesh || !object.material) return;
      const floor = Boolean(object.userData.floorId);
      const wall = Boolean(object.userData.wallId);
      const entry = {
        id: object.userData.floorId || object.userData.wallId || object.name,
        name: object.name,
        floor,
        wall,
        walkable: Boolean(object.userData.walkableSurface),
        floorMaterial: object.userData.floorMaterial || null,
        color: object.material.color ? object.material.color.getHexString() : null,
        map: Boolean(object.material.map),
        mapKey: object.material.map ? keys.get(object.material.map.image) || null : null
      };
      if (floor) floors.push(entry);
      if (object.material.map) textured.push(entry);
    });
    const textures = {};
    for (const key of ['m2-stone-floor', 'm2-wood-floor', 'm2-stone', 'm2-wood']) {
      textures[key] = plainFeedbackTexture(TEXTURE_CACHE.get(key));
    }
    return {
      floors,
      textured,
      textures,
      colours: GalliaMission2Assets.COLOURS,
      declarations: assets.getDeclarations().length,
      mode: assets.mode,
      zoneSurfaces: GalliaMission2World.ZONE_ORDER.map(id => ({ id, surface: GalliaMission2World.getZone(id).surface }))
    };
  })()`);
  c.equal(payload.colours.white, '#ffffff', 'M2: blanc global restauré');
  c.equal(payload.colours.walkable, '#d2d0d0', 'M2: teint walkable séparé');
  c.equal(payload.mode, 'three-procedural-provisional', 'M2: mode provisoire explicite');
  c.equal(payload.floors.length, 32, 'M2: 32 planchers inspectés');
  c.equal(new Set(payload.floors.map(mesh => mesh.id)).size, 32, 'M2: identifiants de planchers uniques');
  for (const floor of payload.floors) {
    c.equal(floor.color, 'd2d0d0', `M2 ${floor.id}: teint walkable`);
    c.equal(floor.floorMaterial, '#d2d0d0', `M2 ${floor.id}: métadonnée walkable`);
    c.check(floor.walkable, `M2 ${floor.id}: surface marchable`);
    c.check(floor.map, `M2 ${floor.id}: texture attachée`);
    c.check(['m2-stone-floor', 'm2-wood-floor'].includes(floor.mapKey), `M2 ${floor.id}: raster marchable`, floor.mapKey);
  }
  c.equal(payload.textured.length, 101, 'M2: 101 meshes texturés inspectés');
  const nonFloor = payload.textured.filter(mesh => !mesh.floor);
  c.equal(nonFloor.length, 69, 'M2: 69 meshes texturés non-planchers');
  for (const mesh of nonFloor) c.equal(mesh.color, 'ffffff', `M2 ${mesh.id}: multiplicateur neutre hors planchers`);
  c.check(nonFloor.some(mesh => mesh.wall), 'M2: murs texturés inspectés');
  c.check(nonFloor.some(mesh => !mesh.wall), 'M2: props texturés inspectés');
  c.equal(payload.zoneSurfaces.length, 10, 'M2: dix zones inspectées');
  for (const zone of payload.zoneSurfaces) c.check(['stone', 'wood'].includes(zone.surface), `M2 ${zone.id}: surface autorisée`, zone.surface);
  for (const [key, expected] of Object.entries(EXPECTED)) {
    if (key.startsWith('m2-')) validateRaster(c, inspectTexture(payload.textures[key]), expected, key);
  }
  c.check(payload.declarations > 0, 'M2: déclarations d’acteurs préservées');
  c.deepEqual(h.errors, [], 'aucune erreur JavaScript dans la scène M2');
  return {
    name: 'scène M2 et planchers',
    checks: c.results.length,
    payload: {
      floorCount: payload.floors.length,
      texturedCount: payload.textured.length,
      nonFloorCount: nonFloor.length,
      wallCount: nonFloor.filter(mesh => mesh.wall).length,
      propCount: nonFloor.filter(mesh => !mesh.wall).length,
      declarations: payload.declarations,
      floors: payload.floors,
      zoneSurfaces: payload.zoneSurfaces,
      textures: Object.fromEntries(Object.entries(payload.textures).map(([key, value]) => [key, inspectTexture(value)]))
    }
  };
}

function testSourcesAndHeadless() {
  const c = createChecks();
  const helper = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/standalone-helpers.js'), 'utf8');
  const assetsSource = fs.readFileSync(path.join(ROOT, 'mission-2-40min/js/mission-2-assets.js'), 'utf8');
  const beginMarker = '// BEGIN MISSION1 CHAPEL FEEDBACK DIGITIZED';
  const endMarker = '// END MISSION1 CHAPEL FEEDBACK DIGITIZED';
  const begin = helper.indexOf(beginMarker);
  const end = helper.indexOf(endMarker);
  c.check(begin >= 0 && end > begin, 'bloc visuel borné présent');
  const block = helper.slice(begin, end);
  c.check(!/approuv/i.test(block), 'aucune approbation artistique affirmée dans le bloc dessin/fresque');
  const groundStart = helper.indexOf('function getGroundTexture()');
  const groundEnd = helper.indexOf('\n}', groundStart);
  const ground = helper.slice(groundStart, groundEnd);
  c.check(!/approuv/i.test(ground), 'aucune approbation artistique affirmée pour le sol');
  c.check(!/#000000/i.test(ground), 'aucun noir explicite dans le générateur de sol B');
  const decoderStart = block.indexOf('function mission1ChapelDigitizedTexture');
  const decoderEnd = block.indexOf('function mission1DrawingPixelTexture', decoderStart);
  const decoder = block.slice(decoderStart, decoderEnd);
  c.check(decoderStart >= 0 && decoderEnd > decoderStart, 'décodeur RLE délimité');
  c.check(!/\bpx\s*\(/.test(decoder) && /daRawFill\s*\(/.test(decoder), 'décodeur RLE exclusif daRawFill, sans px');
  c.check(/root\.noise/.test(assetsSource), 'UMD M2 transmet root.noise');
  c.check(/options\.noise\s*\|\|\s*noise/.test(assetsSource), 'fabrique M2 utilise le bruit injecté');
  for (const [name, expected] of Object.entries(SOURCES)) {
    const file = path.join(ROOT, 'docs/da-sources/mission-1-feedback-20261230', name);
    c.check(fs.existsSync(file), `source SVG présente: ${name}`);
    const match = fs.readFileSync(file, 'utf8').match(/xlink:href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
    const decoded = match ? Buffer.from(match[1], 'base64') : Buffer.alloc(0);
    c.check(decoded.toString('hex', 0, 8) === '89504e470d0a1a0a' && decoded.readUInt32BE(16) === expected.width && decoded.readUInt32BE(20) === expected.height, `signature et dimensions PNG décodées: ${name}`);
    c.equal(sha256(decoded), expected.sha256, `source PNG décodée: ${name}`);
  }
  const htmlA = fs.readFileSync(path.join(ROOT, 'LeFleauDuSangNoir.html'));
  const aliasAbsent = !fs.existsSync(path.join(ROOT, 'LeFleauDuSangNoir-Mission1-30min.html'));
  c.check(htmlA.length > 0 && aliasAbsent, 'HTML principal présent et ancien alias absent');
  const assets = require(path.join(ROOT, 'mission-2-40min/js/mission-2-assets.js'));
  const headless = assets.createMission2Assets(null, null);
  c.equal(headless.mode, 'headless', 'M2: mode headless Node explicite');
  c.check(Array.isArray(headless.getDeclarations()) && headless.getDeclarations().length > 0, 'M2 headless: déclarations disponibles');
  const surfaceDeclaration = assets.ASSET_DECLARATIONS.find(entry => entry.key === 'mission-2-surfaces');
  c.check(surfaceDeclaration && !surfaceDeclaration.palette.includes('#ffffff') && !surfaceDeclaration.palette.includes('#d2d0d0'), 'M2: multiplicateurs white/walkable exclus de la palette de pixels');
  headless.setActive(true);
  headless.sync({ flags: {} }, 0);
  headless.handleEvent({ type: 'software-only' });
  c.check(true, 'M2 headless: appels sans DOM ni WebGL');
  return {
    name: 'sources, décodeur et mode headless',
    checks: c.results.length,
    payload: { sources: SOURCES, headless: true, declarations: headless.getDeclarations().length, singleHtmlEntrypoint: true, aliasAbsent: true }
  };
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const tests = [testRealTextures, testMission1Scene, testMission2Scene, testSourcesAndHeadless];
  const results = [];
  let failure = null;
  for (const test of tests) {
    try {
      results.push(test());
      process.stdout.write(`PASS ${test.name}\n`);
    } catch (error) {
      failure = { test: test.name, message: error.message, stack: error.stack };
      results.push({ name: test.name, ok: false, error: error.message });
      process.stdout.write(`FAIL ${test.name}: ${error.message}\n`);
      break;
    }
  }
  const report = {
    schema: 'visual-feedback-20261230-v1',
    mode: failure ? 'FAIL_SOFTWARE_ONLY' : 'PASS_SOFTWARE_ONLY',
    root: '.',
    generatedAt: new Date().toISOString(),
    ok: !failure,
    tests: results,
    checks: results.reduce((sum, result) => sum + (result.checks || 0), 0),
    failure,
    limits: [
      'Rasters RGBA reconstruits depuis les opérations fillRect réelles, pas un rendu WebGL.',
      'Aucun navigateur, GPU, screenshot, écoute ou playtest humain.',
      'Validation artistique par Ryan requise pour le dessin, la fresque et les sols.'
    ]
  };
  fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${report.mode} ${results.length}/${tests.length} tests, ${report.checks} contrôles\n`);
  if (failure) process.exitCode = 1;
}

main();
