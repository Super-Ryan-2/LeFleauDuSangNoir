"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../../mission-4-cite-noire/vendor/three.r128.min.js");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");
const DA = require("../../mission-4-cite-noire/js/da.js");
const Textures = require("../../mission-4-cite-noire/js/textures.js");
const WorldModule = require("../../mission-4-cite-noire/js/world.js");
const { createFakeDocument } = require("./helpers/fake-canvas.js");

const ROOT = path.join(__dirname, "../..");
const MODULE = path.join(ROOT, "mission-4-cite-noire");
let passed = 0;
const failures = [];
const proof = {};
function test(name, callback) {
  try {
    callback();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

function instantiate() {
  const document = createFakeDocument();
  const pipeline = new DA.DAPipeline({ THREE, document });
  const textures = Textures.createTextures(pipeline);
  const world = new WorldModule.World({ pipeline, textures });
  return { world, pipeline, textures };
}

const first = instantiate();
const { world } = first;
world.root.updateMatrixWorld(true);

function settle(state, seconds = 2) {
  for (let frame = 0; frame < Math.ceil(seconds * 60); frame += 1) world.sync(state, frame / 60, 1 / 60);
  world.root.updateMatrixWorld(true);
}

function objectBox(object) {
  const box = new THREE.Box3();
  object.updateWorldMatrix(true, true);
  object.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    const childBox = child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld);
    box.union(childBox);
  });
  return box;
}

function close(actual, expected, tolerance = 0.0001, label = "") {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}

test("la scène réelle Three.js s’instancie avec les 24 textures et des géométries finies", () => {
  assert.equal(THREE.REVISION, "128");
  assert.equal(Object.keys(first.textures).length, 24);
  assert.ok(world.stats.meshes > 100 && world.stats.meshes < 500, JSON.stringify(world.stats));
  assert.ok(world.stats.triangles > 10000);
  assert.ok(world.stats.batches >= 10);
  assert.ok(world.stats.hiddenBatchSources > 500);
  assert.equal(world.stats.points, 2);
  let vertices = 0;
  world.scene.traverse((object) => {
    if (!object.geometry || !object.geometry.attributes.position) return;
    const array = object.geometry.attributes.position.array;
    vertices += array.length / 3;
    for (let index = 0; index < array.length; index += 1) assert.ok(Number.isFinite(array[index]), `${object.name}: indice ${index}`);
    object.updateWorldMatrix(true, false);
    assert.ok(object.matrixWorld.elements.every(Number.isFinite), object.name);
  });
  proof.stats = world.stats;
  proof.vertices = vertices;
});

test("tous les identifiants spatiaux critiques ont une représentation logique", () => {
  const ids = [
    "sol", "fontaine", "riviere-ouverte", "porte-abattoir", "barricade",
    ...Content.BUILDINGS.map((item) => item.id),
    ...Content.ROOMS.map((item) => item.id),
    ...Content.PLATFORMS.map((item) => item.id),
    ...Content.RAMPS.map((item) => item.id),
    ...Content.SEWER_RECTS.map((item) => item.id),
    ...Content.PROPS.map((item) => item.id),
    ...Content.ARENA.tables.map((item) => item.id),
    ...Content.ARENA.hooks.map((item) => item.id)
  ];
  ids.forEach((id) => assert.ok(world.logical.has(id), id));
  assert.equal(new Set(ids).size, ids.length);
  proof.logicalIdCount = world.logical.size;
});

test("chaque plateforme visible est à la hauteur de sa surface logique", () => {
  Content.PLATFORMS.forEach((platform) => {
    const group = world.logical.get(platform.id);
    const surface = group.getObjectByName(`${platform.id}-surface`);
    assert.ok(surface, platform.id);
    const position = surface.geometry.attributes.position;
    assert.ok(position.count >= 4, platform.id);
    for (let index = 0; index < position.count; index += 1) close(position.getY(index), platform.y + 0.002, 0.00001, platform.id);
  });
});

test("chaque rampe visible épouse la fonction de hauteur logique", () => {
  Content.RAMPS.forEach((ramp) => {
    const surface = world.logical.get(ramp.id).getObjectByName(`${ramp.id}-surface`);
    assert.ok(surface, ramp.id);
    const position = surface.geometry.attributes.position;
    for (let index = 0; index < position.count; index += 1) {
      const expected = Content.rampHeight(ramp, position.getX(index), position.getZ(index)) + 0.015;
      close(position.getY(index), expected, 0.00001, `${ramp.id}:${index}`);
    }
  });
});

test("les toits accessibles n’ont pas de pignon traversant et les autres ont deux pans", () => {
  Content.BUILDINGS.forEach((building) => {
    const group = world.logical.get(building.id);
    const accessible = Boolean(world.accessibleRoof(building));
    const west = group.getObjectByName(`${building.id}-pan-ouest`);
    const east = group.getObjectByName(`${building.id}-pan-est`);
    if (accessible || building.roof !== "gable") {
      assert.equal(west == null, true, building.id);
      assert.equal(east == null, true, building.id);
    } else {
      assert.ok(west && east, building.id);
      const westPosition = west.geometry.attributes.position;
      const eastPosition = east.geometry.attributes.position;
      const westRidge = [1, 2].map((index) => westPosition.getY(index));
      const eastRidge = [0, 3].map((index) => eastPosition.getY(index));
      assert.deepEqual(westRidge, eastRidge, building.id);
    }
    if (accessible) assert.ok(group.getObjectByName(`${building.id}-toit-acces-repere`), building.id);
  });
});

test("le batching statique préserve les bounds world-space de chaque matériau", () => {
  world.root.updateMatrixWorld(true);
  const batches = [];
  world.root.traverse((object) => {
    if (object.name.startsWith("batch-statique-")) batches.push(object);
  });
  assert.ok(batches.length >= 10);
  let compared = 0;
  batches.forEach((batch) => {
    const sources = [];
    world.root.traverse((object) => {
      if (object.userData.batchedInto === batch.name) sources.push(object);
    });
    assert.equal(sources.length, batch.userData.batchSourceCount, batch.name);
    const expected = new THREE.Box3();
    sources.forEach((source) => {
      if (!source.geometry.boundingBox) source.geometry.computeBoundingBox();
      expected.union(source.geometry.boundingBox.clone().applyMatrix4(source.matrixWorld));
    });
    if (!batch.geometry.boundingBox) batch.geometry.computeBoundingBox();
    const actual = batch.geometry.boundingBox.clone().applyMatrix4(batch.matrixWorld);
    ["min", "max"].forEach((edge) => {
      ["x", "y", "z"].forEach((axis) => close(actual[edge][axis], expected[edge][axis], 0.001, `${batch.name}:${edge}.${axis}`));
    });
    compared += sources.length;
  });
  assert.equal(compared, world.batchStats.hiddenSources);
  proof.batchSourcesCompared = compared;
});

test("aucun objet dynamique n’a été figé dans un batch statique", () => {
  world.dynamic.forEach((object, id) => {
    object.traverse((child) => assert.equal(Boolean(child.userData.batchedInto), false, `${id}:${child.name}`));
  });
  [...world.hooks.map((item) => item.group), ...world.bells.map((item) => item.pivot), world.leftDoor, world.rightDoor, world.valveWheel].forEach((object) => {
    object.traverse((child) => assert.equal(Boolean(child.userData.batchedInto), false, child.name));
  });
});

test("l’état initial masque les récompenses et ferme les passages", () => {
  const state = Core.createInitialState();
  settle(state, 0.1);
  assert.equal(world.dynamic.get("clef-abattoir-objet").visible, true);
  assert.equal(world.dynamic.get("noeud-de-chair-objet").visible, false);
  assert.equal(world.dynamic.get("noeud-de-chair-socle").visible, false);
  assert.equal(world.dynamic.get("page-colosse-objet").visible, false);
  assert.equal(world.dynamic.get("fioles-colosse-objets").visible, false);
  assert.equal(world.dynamic.get("sortie-palais-verrou").visible, true);
  assert.equal(world.dynamic.get("raccourci-caserne").visible, true);
  assert.equal(world.dynamic.get("barricade").visible, true);
  close(world.waterLevel, 0.08, 0.001, "rivière initiale");
  assert.equal(world.fires.filter((fire) => fire.flame.visible).length, 1);
});

test("les objectifs ouvrent exactement les états visibles et physiques associés", () => {
  const state = Core.createInitialState();
  state.bells = [true, true, true];
  state.valveOpen = true;
  state.riverCrossed = true;
  state.hasKey = true;
  state.barricadeBroken = true;
  state.barricadeHp = 0;
  state.shortcuts = ["caserne-fontaine", "egout-aqueduc-marche", "toits-cathedrale-citerne"];
  state.boss.dead = true;
  state.boss.active = false;
  state.boss.hp = 0;
  state.colosseDefeated = true;
  settle(state, 3);
  assert.equal(world.dynamic.get("clef-abattoir-objet").visible, false);
  assert.equal(world.dynamic.get("noeud-de-chair-objet").visible, true);
  assert.equal(world.dynamic.get("noeud-de-chair-socle").visible, true);
  assert.equal(world.dynamic.get("page-colosse-objet").visible, true);
  assert.equal(world.dynamic.get("fioles-colosse-objets").visible, true);
  assert.equal(world.dynamic.get("sortie-palais-verrou").visible, true);
  assert.equal(world.dynamic.get("raccourci-caserne").visible, false);
  assert.equal(world.dynamic.get("raccourci-egout-aqueduc").visible, false);
  assert.equal(world.dynamic.get("raccourci-egout-marche").visible, false);
  assert.equal(world.dynamic.get("raccourci-toits-cathedrale").visible, false);
  assert.equal(world.dynamic.get("barricade").visible, false);
  close(world.waterLevel, -1.05, 0.01, "rivière ouverte");
  close(world.doorOpen, 1, 0.001, "porte après boss");
});

test("la phase 2 du Boucher abaisse les crocs et allume six zones", () => {
  const state = Core.createInitialState();
  state.phase = "boss";
  state.boss.active = true;
  state.boss.phase = 2;
  state.boss.hooksLowered = true;
  state.boss.fireZoneCount = 6;
  settle(state, 3);
  close(world.doorOpen, 1, 0.001, "porte active");
  world.hooks.forEach((hook) => close(hook.group.position.y, 2.8, 0.01, hook.group.name));
  assert.equal(world.fires.filter((fire) => fire.flame.visible).length, 7);
});

test("le rite retire toutes les flaques et ouvre la sortie sans éteindre le feu du marché", () => {
  const state = Core.createInitialState();
  state.relicRecovered = true;
  state.riteCompleted = true;
  state.blackBloodRetreated = true;
  state.comboUnlocked = true;
  state.exitUnlocked = true;
  state.phase = "exit";
  settle(state, 0.2);
  world.puddles.forEach((puddle) => assert.equal(puddle.visible, false, puddle.name));
  assert.equal(world.dynamic.get("sortie-palais-verrou").visible, false);
  assert.equal(world.fires[world.fires.length - 1].flame.visible, true);
});

test("les grilles sont ajourées et ne contiennent pas leur ancien bloc plein", () => {
  ["raccourci-egout-aqueduc", "raccourci-egout-marche", "raccourci-toits-cathedrale", "sortie-palais-verrou"].forEach((id) => {
    const group = world.logical.get(id);
    assert.ok(group, id);
    assert.equal(group.getObjectByName(`${id}-matiere`) == null, true, id);
    assert.ok(group.children.some((child) => child.name.includes("-grille-")), id);
    assert.ok(group.children.some((child) => child.name.includes("-montant-")), id);
  });
});

test("les affiches, la clef, la page, les fioles et la relique ont des contacts cohérents", () => {
  Content.PROPS.filter((prop) => prop.type === "poster").forEach((prop) => {
    const group = world.logical.get(prop.id);
    assert.ok(group.getObjectByName(`${prop.id}-affiche`), prop.id);
    assert.equal(group.getObjectByName(`${prop.id}-matiere`) == null, true, prop.id);
  });
  const keyBox = objectBox(world.dynamic.get("clef-abattoir-objet"));
  assert.ok(keyBox.min.y >= 1.1 - 0.0001, `clef: ${keyBox.min.y}`);
  const relicBox = objectBox(world.dynamic.get("noeud-de-chair-objet"));
  assert.ok(relicBox.min.y >= 0.99, `relique: ${relicBox.min.y}`);
  const pageBox = objectBox(world.dynamic.get("page-colosse-objet"));
  assert.ok(pageBox.min.y >= -1.8 - 0.0001, `page: ${pageBox.min.y}`);
  const flaskBox = objectBox(world.dynamic.get("fioles-colosse-objets"));
  assert.ok(flaskBox.min.y >= -2.0 - 0.0001, `fioles: ${flaskBox.min.y}`);
});

test("le Sang Noir utilise uniquement la texture stricte et la couleur noire du canonical", () => {
  assert.equal(WorldModule.PALETTE.black, "#000000");
  ["blackPuddle", "bloodParticle"].forEach((key) => {
    const material = world.materials.get(key);
    assert.equal(material.map, first.textures[WorldModule.TEXTURED[key]]);
    assert.equal(material.color.getHexString(), "d2d0d0");
  });
  const allowed = new Set();
  Object.values(DA.MANIFEST.families).forEach((family) => family.palette.forEach((color) => allowed.add(color)));
  Object.values(WorldModule.PALETTE).forEach((color) => assert.ok(allowed.has(color), color));
});

test("deux constructions et synchronisations produisent le même état logique", () => {
  const freshA = instantiate().world;
  const freshB = instantiate().world;
  const a = Core.createInitialState();
  const b = Core.createInitialState();
  a.valveOpen = true;
  b.valveOpen = true;
  for (let frame = 0; frame < 30; frame += 1) {
    freshA.sync(a, frame / 60, 1 / 60);
    freshB.sync(b, frame / 60, 1 / 60);
  }
  assert.deepEqual(freshB.stats, freshA.stats);
  close(freshB.waterLevel, freshA.waterLevel, 0.0000001, "niveau déterministe");
  close(freshB.doorOpen, freshA.doorOpen, 0.0000001, "porte déterministe");
  assert.deepEqual(freshB.rain.geometry.attributes.position.array, freshA.rain.geometry.attributes.position.array);
});

test("le monde ne charge aucun réseau et n’utilise aucun hasard non déterministe", () => {
  const source = fs.readFileSync(path.join(MODULE, "js/world.js"), "utf8");
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/\bMath\.random\s*\(/.test(source), false);
  assert.equal(/\b(?:XMLHttpRequest|WebSocket|importScripts)\b/.test(source), false);
});

const report = {
  suite: "mission-4-world",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  threeRevision: THREE.REVISION,
  proof,
  limits: [
    "Géométries et matrices instanciées sous Node avec Three.js r128",
    "Aucun renderer WebGL, aucun GPU, aucune capture et aucune mesure de FPS",
    "Les bounds et contacts logiciels ne remplacent pas l’inspection visuelle dans la scène complète"
  ],
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/world.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, stats: world.stats, mode: report.mode }, null, 2));
if (failures.length) process.exitCode = 1;
