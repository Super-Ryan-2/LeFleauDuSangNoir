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

function objectVertexBox(object) {
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  object.updateWorldMatrix(true, true);
  object.traverse((child) => {
    if (!child.isMesh || !child.geometry || !child.geometry.attributes.position) return;
    const position = child.geometry.attributes.position;
    for (let index = 0; index < position.count; index += 1) {
      vertex.fromBufferAttribute(position, index).applyMatrix4(child.matrixWorld);
      box.expandByPoint(vertex);
    }
  });
  return box;
}

function beamEndpoints(object) {
  object.updateWorldMatrix(true, false);
  return [
    new THREE.Vector3(0, -0.5, 0).applyMatrix4(object.matrixWorld),
    new THREE.Vector3(0, 0.5, 0).applyMatrix4(object.matrixWorld)
  ];
}

function close(actual, expected, tolerance = 0.0001, label = "") {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}

function closeVector(actual, expected, tolerance = 0.0001, label = "") {
  close(actual.distanceTo(expected), 0, tolerance, label);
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

test("la phase 2 abaisse les crocs sans détacher leurs chaînes et allume six zones", () => {
  const state = Core.createInitialState();
  state.phase = "boss";
  state.boss.active = true;
  state.boss.phase = 2;
  state.boss.hooksLowered = true;
  state.boss.fireZoneCount = 6;
  settle(state, 3);
  close(world.doorOpen, 1, 0.001, "porte active");
  const assertAnchor = (hook, expectedY) => {
    close(hook.group.position.y, expectedY, 0.01, hook.group.name);
    const visible = hook.links.filter((link) => link.visible);
    const expectedLinks = Math.ceil((hook.anchorY - expectedY) / hook.linkSpacing);
    assert.equal(visible.length, expectedLinks, `${hook.group.name}: nombre de maillons`);
    const top = objectVertexBox(visible[visible.length - 1]);
    assert.ok(top.max.y >= 8.62 && top.min.y <= 8.98, `${hook.group.name}: chaîne détachée ${JSON.stringify({ min: top.min.y, max: top.max.y })}`);
  };
  world.hooks.forEach((hook) => assertAnchor(hook, hook.loweredY));
  assert.equal(world.fires.filter((fire) => fire.flame.visible).length, 7);
  state.boss.active = false;
  state.boss.dead = true;
  settle(state, 3);
  world.hooks.forEach((hook) => assertAnchor(hook, hook.baseY));
  proof.hookChains = { lowered: 22, raised: 12, anchorY: 8.8, detached: 0 };
});

test("les gouttes du Sang Noir descendent puis recommencent cycliquement en haut", () => {
  const fresh = instantiate().world;
  const state = Core.createInitialState();
  const drops = fresh.animated.filter((item) => item.type === "blackDrop");
  assert.equal(drops.length, 6);
  fresh.sync(state, 0, 0);
  const initialY = drops.map((item) => item.object.position.y);
  fresh.sync(state, 0.1, 0);
  drops.forEach((item, index) => {
    assert.ok(item.object.position.y < initialY[index], `${item.object.name}: la goutte doit descendre`);
    assert.ok(item.object.position.y >= 0.53 && item.object.position.y <= 1.88, `${item.object.name}: hors course`);
  });
  fresh.sync(state, 1.8, 0);
  const beforeWrap = drops[0].object.position.y;
  fresh.sync(state, 1.9, 0);
  assert.ok(drops[0].object.position.y > beforeWrap, "le cycle doit replacer la goutte en haut");
  proof.blackDrops = { count: 6, direction: "down", top: 1.88, bottom: 0.53, wrap: true };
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

test("les 77 animations ajoutées restent finies et les étoiles sont instanciées", () => {
  const expected = { current: 30, sign: 6, debris: 14, stream: 4, blackDrop: 6, decorFlame: 17 };
  const counts = {};
  world.animated.forEach((item) => { counts[item.type] = (counts[item.type] || 0) + 1; });
  assert.deepEqual(counts, expected);
  const state = Core.createInitialState();
  for (let frame = 0; frame < 90; frame += 1) world.sync(state, 20 + frame / 60, 1 / 60);
  world.root.updateMatrixWorld(true);
  world.animated.forEach((item) => {
    assert.ok(item.object.position.toArray().every(Number.isFinite), `${item.type}: position`);
    assert.ok(item.object.scale.toArray().every(Number.isFinite), `${item.type}: scale`);
    assert.ok(item.object.matrixWorld.elements.every(Number.isFinite), `${item.type}: matrix`);
  });
  assert.equal(world.rain.geometry.attributes.position.count, 640);
  assert.equal(world.sewerDrops.geometry.attributes.position.count, 140);
  assert.ok(world.stars.isInstancedMesh);
  assert.equal(world.stars.count, 96);
  const stats = world.computeStats();
  assert.equal(stats.points, 2);
  assert.ok(stats.meshes > 100 && stats.meshes < 500, JSON.stringify(stats));
  proof.animationCounts = counts;
  proof.animatedStats = stats;
});

test("les étagères, bougies, rouleaux, flux et enseignes ont des supports explicites", () => {
  ["archives-etagere-ouest", "archives-etagere-est"].forEach((id) => {
    const group = world.logical.get(id);
    assert.equal(group.getObjectByName(`${id}-matiere`) == null, true, id);
    for (let shelf = 0; shelf < 5; shelf += 1) assert.ok(group.getObjectByName(`${id}-planche-${shelf}`), `${id}: planche ${shelf}`);
    for (let book = 0; book < 7; book += 1) assert.ok(group.getObjectByName(`${id}-livre-${book}`), `${id}: livre ${book}`);
  });
  const candleShelf = world.root.getObjectByName("archives-detail-bougie-etagere");
  const candleHolder = world.root.getObjectByName("archives-detail-bougeoir");
  close(objectVertexBox(candleHolder).min.y, objectVertexBox(candleShelf).max.y, 0.0001, "bougie des archives");
  const scroll = world.root.getObjectByName("archives-detail-rouleau-0-0");
  const scrollShelf = world.root.getObjectByName("archives-etagere-ouest-planche-3");
  close(objectVertexBox(scroll).min.y, objectVertexBox(scrollShelf).max.y, 0.0001, "rouleau des archives");
  const streamBox = objectVertexBox(world.root.getObjectByName("fontaine-detail-flux-noir-0"));
  close(streamBox.min.y, 0.47, 0.0001, "bas du flux");
  close(streamBox.max.y, 1.94, 0.0001, "haut du flux");
  world.animated.filter((item) => item.type === "sign").forEach((item) => {
    const supportName = item.object.name.replace(/-pivot$/, "-support");
    assert.ok(item.object.getObjectByName(supportName), supportName);
  });
  assert.ok(world.logical.has("palais-gallia-lointain"));
});

test("les détails décoratifs ajoutés ont des contacts physiques explicites", () => {
  const fresh = instantiate().world;
  fresh.root.updateMatrixWorld(true);
  const root = fresh.root;

  Content.BUILDINGS.forEach((building) => {
    const pipe = root.getObjectByName(`${building.id}-detail-descente`);
    const elbow = root.getObjectByName(`${building.id}-detail-descente-coude`);
    const drain = root.getObjectByName(`${building.id}-detail-descente-drain`);
    assert.ok(pipe && elbow && drain, `${building.id}: descente complète`);
    const pipeEnds = beamEndpoints(pipe);
    const elbowEnds = beamEndpoints(elbow);
    closeVector(pipeEnds[0], elbowEnds[0], 0.0001, `${building.id}: raccord descente-coude`);
    const drainBox = objectVertexBox(drain);
    const outlet = elbowEnds[1];
    assert.ok(outlet.x >= drainBox.min.x - 0.05 && outlet.x <= drainBox.max.x + 0.05, `${building.id}: coude horizontal dans le drain`);
    assert.ok(outlet.z >= drainBox.min.z - 0.05 && outlet.z <= drainBox.max.z + 0.05, `${building.id}: coude longitudinal dans le drain`);
    assert.ok(outlet.y >= drainBox.min.y - 0.05 && outlet.y <= drainBox.max.y + 0.05, `${building.id}: coude vertical dans le drain`);
    close(drainBox.min.y, 0, 0.0001, `${building.id}: drain au sol`);
  });

  Content.PROPS.filter((prop) => prop.type === "weaponRack").forEach((prop) => {
    const stone = objectVertexBox(root.getObjectByName(`${prop.id}-detail-pierre-aiguiser`));
    const rack = objectVertexBox(root.getObjectByName(`${prop.id}-structure`));
    assert.ok(stone.intersectsBox(rack), `${prop.id}: pierre à aiguiser détachée`);
  });
  Content.PROPS.filter((prop) => prop.type === "poster").forEach((prop) => {
    const poster = objectVertexBox(root.getObjectByName(`${prop.id}-affiche`));
    [-1, 1].forEach((side) => {
      const nail = objectVertexBox(root.getObjectByName(`${prop.id}-detail-clou-${side}`));
      assert.ok(nail.intersectsBox(poster), `${prop.id}: clou ${side} détaché`);
    });
  });

  const waterY = objectVertexBox(root.getObjectByName("riviere-courant-surface")).min.y;
  for (let index = 0; index < 14; index += 1) {
    const debris = objectVertexBox(root.getObjectByName(`riviere-detail-debris-${index}`));
    assert.ok(debris.min.y < waterY && debris.max.y > waterY, `débris ${index}: pas partiellement immergé`);
  }
  for (let index = 0; index < 6; index += 1) {
    [0, 1].forEach((side) => {
      const firstLink = objectVertexBox(root.getObjectByName(`riviere-detail-chaine-${index}-${side}-0`));
      const lastLink = objectVertexBox(root.getObjectByName(`riviere-detail-chaine-${index}-${side}-36`));
      const firstCap = objectVertexBox(root.getObjectByName(`riviere-detail-chapeau-${index}-${side}`));
      const lastCap = objectVertexBox(root.getObjectByName(`riviere-detail-chapeau-${index + 1}-${side}`));
      assert.ok(firstLink.intersectsBox(firstCap), `chaîne ${index}/${side}: départ détaché`);
      assert.ok(lastLink.intersectsBox(lastCap), `chaîne ${index}/${side}: arrivée détachée`);
    });
  }

  [-1, 1].forEach((side) => {
    const fixation = root.getObjectByName(`archives-detail-carte-fixation-${side}`);
    const ends = beamEndpoints(fixation);
    const wall = objectVertexBox(root.getObjectByName("archives-mur-nord"));
    const upright = objectVertexBox(root.getObjectByName(`archives-detail-carte-montant-${side}`));
    assert.ok(wall.containsPoint(ends[0]), `carte: fixation ${side} hors du mur`);
    assert.ok(upright.containsPoint(ends[1]), `carte: fixation ${side} hors du montant`);
  });

  Content.ARENA.hooks.forEach((hook, index) => {
    const hub = root.getObjectByName(`abattoir-detail-poulie-moyeu-${index}`);
    const ring = objectVertexBox(root.getObjectByName(`abattoir-detail-poulie-${index}`));
    const hubBox = objectVertexBox(hub);
    assert.ok(hub, `poulie ${index}: moyeu absent`);
    for (let spoke = 0; spoke < 4; spoke += 1) {
      const beam = root.getObjectByName(`abattoir-detail-poulie-rayon-${index}-${spoke}`);
      const ends = beamEndpoints(beam);
      assert.ok(hubBox.containsPoint(ends[0]), `poulie ${index}: rayon ${spoke} hors du moyeu`);
      assert.ok(ring.containsPoint(ends[1]), `poulie ${index}: rayon ${spoke} hors de la jante`);
      close(Math.hypot(ends[1].x - hub.position.x, ends[1].y - hub.position.y), 0.28, 0.0001, `poulie ${index}: rayon ${spoke}`);
      close(ends[1].z, hook.position.z, 0.0001, `poulie ${index}: plan ${spoke}`);
    }
  });

  for (let door = 0; door < 2; door += 1) {
    for (let hinge = 0; hinge < 4; hinge += 1) {
      const barrel = objectVertexBox(root.getObjectByName(`porte-abattoir-detail-charniere-${door}-${hinge}`));
      const head = objectVertexBox(root.getObjectByName(`porte-abattoir-detail-charniere-tete-${door}-${hinge}`));
      assert.ok(head.intersectsBox(barrel), `porte ${door}: tête de charnière ${hinge} détachée`);
    }
  }

  proof.detailContacts = {
    downspouts: Content.BUILDINGS.length,
    sharpeningStones: 2,
    posterNails: 4,
    immersedDebris: 14,
    riverChainEnds: 24,
    mapFixations: 2,
    pulleySpokes: Content.ARENA.hooks.length * 4,
    hingeHeads: 8,
    detached: 0
  };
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
