"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../../mission-4-cite-noire/vendor/three.r128.min.js");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");
const Combat = require("../../mission-4-cite-noire/js/combat.js");
const DA = require("../../mission-4-cite-noire/js/da.js");
const Textures = require("../../mission-4-cite-noire/js/textures.js");
const WorldModule = require("../../mission-4-cite-noire/js/world.js");
const EntitiesModule = require("../../mission-4-cite-noire/js/entities.js");
const { createFakeDocument } = require("./helpers/fake-canvas.js");

const ROOT = path.join(__dirname, "../..");
let passed = 0;
const failures = [];
const evidence = {};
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

function instantiate(options = {}) {
  const pipeline = new DA.DAPipeline({ THREE, document: createFakeDocument() });
  const textures = Textures.createTextures(pipeline);
  const world = new WorldModule.World({ pipeline, textures });
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 180);
  world.scene.add(camera);
  const state = options.state || Core.createInitialState();
  const combat = new Combat.Mission4Combat(state);
  const player = new Core.PlayerCombat(state, options);
  const entities = new EntitiesModule.Entities({ world, camera, state, ...options });
  return { pipeline, textures, world, camera, state, combat, player, entities };
}

function objectBox(object, visibleOnly = false) {
  const box = new THREE.Box3();
  object.updateWorldMatrix(true, true);
  object.traverse((child) => {
    if (!child.isMesh || !child.geometry || (visibleOnly && !child.visible)) return;
    let parent = child.parent;
    while (visibleOnly && parent) {
      if (!parent.visible) return;
      parent = parent.parent;
    }
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    box.union(child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld));
  });
  return box;
}

function close(actual, expected, tolerance = 0.0001, label = "") {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}

function eyes(view) {
  const result = [];
  view.root.traverse((object) => {
    if (object.isMesh && object.name.startsWith("oeil-rouge-")) result.push(object);
  });
  return result;
}

function blockingSolids(position, radius, state) {
  return Content.getSolids(state).filter((solid) => {
    const minY = solid.minY === undefined ? -Infinity : solid.minY;
    const maxY = solid.maxY === undefined ? Infinity : solid.maxY;
    if (maxY <= position.y + 0.45 || minY >= position.y + 1.8) return false;
    return Content.circleIntersectsSolid(position.x, position.z, radius, solid);
  });
}

const first = instantiate();
const { world, camera, state, combat, player, entities } = first;
entities.sync(state, combat, player, 0, 1 / 60, [], { grounded: true });
world.scene.updateMatrixWorld(true);

test("les 36 acteurs Three.js s’instancient avec des géométries finies et les 24 textures", () => {
  assert.equal(Object.keys(first.textures).length, 24);
  assert.equal(entities.enemyViews.size, Content.ENEMY_SPAWNS.length);
  const stats = entities.computeStats();
  assert.equal(stats.actors, Content.ENEMY_SPAWNS.length + 11);
  assert.equal(stats.actors, 36);
  assert.ok(stats.meshes > 900 && stats.meshes < 1400, JSON.stringify(stats));
  assert.ok(stats.triangles > 25000 && stats.triangles < 100000);
  assert.equal(stats.points, 2);
  assert.equal(stats.telegraphs, 36);
  assert.equal(stats.protectedActors, 10);
  assert.ok(stats.firstPersonMeshes >= 20);
  world.scene.traverse((object) => {
    if (!object.geometry || !object.geometry.attributes.position) return;
    const array = object.geometry.attributes.position.array;
    for (let index = 0; index < array.length; index += 1) assert.ok(Number.isFinite(array[index]), `${object.name}: ${index}`);
    assert.ok(object.matrixWorld.elements.every(Number.isFinite), object.name);
  });
  evidence.stats = stats;
});

test("le Boucher reste masqué avant l’arène puis visible pendant le combat et après sa mort", () => {
  const local = instantiate();
  local.entities.boss.syncBoss(local.combat.boss, local.state, 0, 1 / 60, local.camera);
  assert.equal(local.entities.boss.root.visible, false);
  assert.equal(local.entities.boss.telegraph.root.visible, false);
  local.state.phase = "boss";
  local.state.boss.active = true;
  local.entities.boss.syncBoss(local.combat.boss, local.state, 0.1, 1 / 60, local.camera);
  assert.equal(local.entities.boss.root.visible, true);
  local.state.boss.active = false;
  local.state.boss.dead = true;
  local.entities.boss.syncBoss(local.combat.boss, local.state, 0.2, 1 / 60, local.camera);
  assert.equal(local.entities.boss.root.visible, true);
});

test("les cinq archétypes ont des silhouettes distinctes et exactement deux yeux rouges infectés", () => {
  const expected = { sentinel: 0, traqueur: 2, choriste: 2, veine: 2, colosse: 2 };
  const signatures = new Set();
  Object.entries(expected).forEach(([type, count]) => {
    const view = [...entities.enemyViews.values()].find((entry) => entry.type === type);
    assert.ok(view, type);
    assert.equal(eyes(view).length, count, type);
    eyes(view).forEach((eye) => assert.equal(eye.material.color.getHexString(), "b52a2d"));
    const parts = [];
    view.model.traverse((object) => { if (object.isMesh) parts.push(object.name.replace(/\d+/g, "#")); });
    signatures.add(parts.slice(0, 12).join("|"));
    assert.ok(objectBox(view.model).max.y > objectBox(view.model).min.y, type);
  });
  assert.equal(signatures.size, 5);
  assert.equal(eyes(entities.rovanView).length, 0);
  assert.equal(eyes(entities.boss).length, 2);
  entities.survivors.forEach(({ view }) => assert.equal(eyes(view).length, 0));
  entities.dummies.forEach((view) => assert.equal(eyes(view).length, 2));
});

test("les pieds, pantins et armes au repos respectent le contact au sol", () => {
  [...entities.enemyViews.values()].filter((view) => ["sentinel", "traqueur", "choriste", "colosse"].includes(view.type)).forEach((view) => {
    const box = objectBox(view.model);
    close(box.min.y, view.root.position.y, 0.025, `${view.id} contact`);
  });
  entities.dummies.forEach((view) => close(objectBox(view.model).min.y, view.root.position.y, 0.025, view.id));
  entities.survivors.forEach(({ view }) => close(objectBox(view.model).min.y, view.root.position.y, 0.025, view.id));
  close(objectBox(entities.rovanView.model).min.y, entities.rovanView.root.position.y, 0.025, "Rovan");
  state.phase = "boss";
  state.boss.active = true;
  entities.boss.syncBoss(combat.boss, state, 0, 1 / 60, camera);
  world.scene.updateMatrixWorld(true);
  assert.ok(objectBox(entities.boss.parts.cleaver).min.y >= -0.025, "hachoir au repos sous le sol");
  state.phase = "districts";
  state.boss.active = false;
});

test("les positions de Rovan et des survivants ne chevauchent aucun mur", () => {
  Object.values(Content.DISTRICTS).forEach((district) => {
    assert.deepEqual(blockingSolids(district.rovan, 0.32, state).map((solid) => solid.id), [], district.id);
  });
  Content.SURVIVORS.forEach((position, index) => {
    assert.deepEqual(blockingSolids(position, 0.28, state).map((solid) => solid.id), [], `survivant ${index}`);
  });
});

test("marche, annonce, canal, étourdissement et bond animent les pièces prévues", () => {
  const view = entities.enemyViews.get("caserne-traqueur-0");
  const enemy = combat.getEnemy(view.id);
  enemy.aggro = true;
  enemy.state = "chase";
  enemy.position.x += 0.2;
  view.sync(enemy, Combat.ENEMY_STATS[enemy.type], 0.2, 1 / 60, camera, state.player.position);
  assert.ok(view.walkPhase > 0);
  assert.notEqual(view.parts.leftLeg.rotation.x, 0);
  enemy.state = "windup";
  enemy.stateUntil = 1;
  enemy.attackType = "leap";
  enemy.targetPoint = Core.vec(enemy.position.x, 0, enemy.position.z - 2);
  view.sync(enemy, Combat.ENEMY_STATS[enemy.type], 0.4, 1 / 60, camera, state.player.position);
  assert.ok(view.parts.rightArm.rotation.x < -1);
  assert.equal(view.telegraph.mode, "ring");
  enemy.state = "stunned";
  view.sync(enemy, Combat.ENEMY_STATS[enemy.type], 0.423, 1 / 60, camera, state.player.position);
  assert.notEqual(view.model.rotation.z, 0);
  const choriste = combat.getEnemy("marche-choriste-0");
  choriste.state = "channel";
  choriste.stateUntil = 2;
  const choristeView = entities.enemyViews.get(choriste.id);
  choristeView.sync(choriste, Combat.ENEMY_STATS[choriste.type], 0.5, 1 / 60, camera, state.player.position);
  assert.equal(choristeView.telegraph.mode, "channel");
  assert.equal(choristeView.telegraph.channel.visible, true);
});

test("les pieds ne traversent pas le sol pendant un cycle de marche", () => {
  const local = instantiate();
  ["caserne-sentinel-0", "caserne-traqueur-0", "marche-choriste-0", "egout-colosse"].forEach((id) => {
    const enemy = local.combat.getEnemy(id);
    const view = local.entities.enemyViews.get(id);
    Object.assign(enemy, { dead: false, aggro: true, state: "chase", hp: enemy.maxHp });
    for (let frame = 0; frame < 90; frame += 1) {
      enemy.position.x += Math.sin(frame * 0.11) * 0.015;
      enemy.position.z += 0.01;
      view.sync(enemy, Combat.ENEMY_STATS[enemy.type], frame / 60, 1 / 60, local.camera, local.state.player.position);
      const bounds = objectBox(view.model);
      assert.ok(bounds.min.y >= view.root.position.y - 0.025, `${id} frame ${frame}: ${bounds.min.y - view.root.position.y}`);
    }
  });
});

test("les télégraphes associent forme, couleur et symbole au caractère contrable", () => {
  const sentinel = combat.getEnemy("caserne-sentinel-0");
  const sentinelView = entities.enemyViews.get(sentinel.id);
  Object.assign(sentinel, { dead: false, state: "windup", stateUntil: 2, attackShape: null, targetPoint: null, facing: 0 });
  sentinelView.updateTelegraph(sentinel, Combat.ENEMY_STATS.sentinel, 0.5, camera);
  assert.equal(sentinelView.telegraph.mode, "arc");
  assert.equal(sentinelView.telegraph.shield.visible, true);
  assert.equal(sentinelView.telegraph.broken.visible, false);
  assert.equal(sentinelView.telegraph.arc.material.color.getHexString(), "d2d0d0");
  const geometry = sentinelView.telegraph.arc.geometry;
  sentinelView.updateTelegraph(sentinel, Combat.ENEMY_STATS.sentinel, 0.6, camera);
  assert.equal(sentinelView.telegraph.arc.geometry, geometry, "géométrie d’arc recréée à chaque frame");

  const veine = combat.getEnemy("aqueduc-veine-0");
  const veineView = entities.enemyViews.get(veine.id);
  Object.assign(veine, { dead: false, state: "windup", stateUntil: 2, targetPoint: Core.vec(20, 0, -25), attackShape: { type: "ring", center: Core.vec(20, 0, -25), radius: 1.5 } });
  veineView.updateTelegraph(veine, Combat.ENEMY_STATS.veine, 0.5, camera);
  assert.equal(veineView.telegraph.mode, "ring");
  assert.equal(veineView.telegraph.broken.visible, true);
  assert.equal(veineView.telegraph.ring.material.color.getHexString(), "b52a2d");

  const colosse = combat.getEnemy("egout-colosse");
  const colosseView = entities.enemyViews.get(colosse.id);
  Object.assign(colosse, { dead: false, state: "windup", stateUntil: 2, attackShape: { type: "line", start: Core.vec(43, -3, 7), end: Core.vec(43, -3, -2), width: 1.8 } });
  colosseView.updateTelegraph(colosse, Combat.ENEMY_STATS.colosse, 0.5, camera);
  assert.equal(colosseView.telegraph.mode, "line");
  assert.equal(colosseView.telegraph.broken.visible, true);
});

test("le Boucher anime hachoir, chaînes et Nœud sans changer les règles de combat", () => {
  const bossState = Core.createInitialState();
  bossState.phase = "boss";
  bossState.boss.active = true;
  const bossCombat = new Combat.Mission4Combat(bossState);
  const controller = bossCombat.boss;
  controller.startAttack("cleaver", 0, Core.vec(0, 0, -45));
  entities.boss.syncBoss(controller, bossState, 0.2, 1 / 60, camera);
  assert.equal(entities.boss.telegraph.mode, "ring");
  assert.equal(entities.boss.telegraph.broken.visible, true);
  assert.notEqual(entities.boss.parts.cleaver.rotation.x, 1.05);
  controller.currentAttack = null;
  controller.startAttack("chain", 1, Core.vec(0, 0, -45));
  entities.boss.syncBoss(controller, bossState, 1.1, 1 / 60, camera);
  assert.equal(entities.boss.telegraph.mode, "arc");
  assert.equal(entities.boss.telegraph.shield.visible, true);
  assert.ok(entities.boss.parts.chains.some((chain) => Math.abs(chain.rotation.y) > 0.01));
  bossState.boss.nodeUntil = 8;
  entities.boss.syncBoss(controller, bossState, 2, 1 / 60, camera);
  assert.ok(entities.boss.parts.node.scale.x > 1);
  assert.equal(bossState.boss.hp, 1250, "la vue ne doit pas infliger de dégâts");
});

test("le hachoir ne traverse pas le sol pendant une charge du Boucher", () => {
  const local = instantiate();
  local.state.phase = "boss";
  local.state.boss.active = true;
  const controller = local.combat.boss;
  const playerPosition = Core.vec(0, 0, -36);
  controller.startAttack("charge", 0, playerPosition);
  for (let frame = 0; frame < 150; frame += 1) {
    const time = frame / 60;
    controller.update(time, 1 / 60, playerPosition, { jumpsUsed: 0, height: 0 });
    local.entities.boss.syncBoss(controller, local.state, time, 1 / 60, local.camera);
    const bounds = objectBox(local.entities.boss.parts.cleaver);
    assert.ok(bounds.min.y >= local.entities.boss.root.position.y - 0.025, `frame ${frame}: ${bounds.min.y}`);
  }
});

test("les cadavres restent horizontaux, au contact du sol, puis se réinitialisent avec le combat", () => {
  const enemy = combat.getEnemy("caserne-traqueur-0");
  const view = entities.enemyViews.get(enemy.id);
  enemy.dead = true;
  enemy.hp = 0;
  enemy.deathAt = 10;
  enemy.state = "dead";
  view.sync(enemy, Combat.ENEMY_STATS[enemy.type], 10.6, 1 / 60, camera, state.player.position);
  world.scene.updateMatrixWorld(true);
  close(view.model.rotation.z, -Math.PI / 2, 0.0001);
  close(objectBox(view.model).min.y, view.root.position.y + 0.025, 0.03, "cadavre");
  assert.equal(view.root.visible, true);
  assert.equal(view.deathStain.visible, true);
  combat.resetAfterDeath(false);
  const fresh = combat.getEnemy(enemy.id);
  view.sync(fresh, Combat.ENEMY_STATS[fresh.type], 11, 1 / 60, camera, state.player.position);
  assert.equal(fresh.dead, false);
  close(view.model.rotation.z, 0, 0.0001);
  assert.equal(view.deathStain.visible, false);
});

test("Rovan apparaît après deux objectifs, reste protégé et fuit par les rues sans collision", () => {
  const local = instantiate();
  local.state.completed.push("caserne", "aqueduc");
  local.state.rovanState = "available";
  local.state.rovanDistrict = "caserne";
  let result = local.entities.syncRovan(local.state, 0, 1 / 60, local.state.player.position);
  assert.equal(result.visible, true);
  assert.equal(result.protected, true);
  assert.equal(local.entities.rovanView.root.userData.protected, true);
  assert.equal(typeof local.entities.rovan.damage, "undefined");
  assert.equal(typeof local.entities.rovan.kill, "undefined");
  local.state.rovanState = "active";
  local.entities.syncRovan(local.state, 0.1, 1 / 60, local.state.player.position);
  local.state.rovanState = "done";
  result = local.entities.syncRovan(local.state, 0.2, 1 / 60, local.state.player.position);
  assert.equal(result.fleeing, true);
  for (let frame = 0; frame < 2400 && !local.entities.rovan.finished; frame += 1) {
    result = local.entities.syncRovan(local.state, 0.3 + frame / 60, 1 / 60, local.state.player.position);
  }
  assert.equal(local.entities.rovan.finished, true, JSON.stringify(local.entities.rovan.collisions.slice(0, 3)));
  assert.equal(result.visible, false);
  close(local.entities.rovan.position.x, 0, 0.35);
  close(local.entities.rovan.position.z, 48, 0.35);
  assert.deepEqual(local.entities.rovan.collisions, []);
});

test("les quatre routes de fuite de Rovan aboutissent sans traverser les solides", () => {
  Object.keys(Content.DISTRICTS).forEach((district) => {
    const localState = Core.createInitialState();
    localState.rovanState = "done";
    localState.rovanDistrict = district;
    const controller = new EntitiesModule.RovanController(localState);
    controller.begin(district);
    let frames = 0;
    while (!controller.finished && frames < 3000) {
      controller.update(frames / 60, 1 / 60);
      frames += 1;
    }
    assert.equal(controller.finished, true, `${district}: ${JSON.stringify(controller.collisions.slice(0, 2))}`);
    assert.deepEqual(controller.collisions, [], district);
    close(controller.position.x, 0, 0.35, district);
    close(controller.position.z, 48, 0.35, district);
  });
});

test("une sauvegarde avec Rovan déjà parti ne le fait pas réapparaître", () => {
  const localState = Core.createInitialState();
  localState.completed.push("caserne", "aqueduc");
  localState.rovanState = "done";
  localState.rovanDistrict = "caserne";
  localState.seen.push("rovan");
  const local = instantiate({ state: localState });
  const result = local.entities.syncRovan(localState, 0, 1 / 60, localState.player.position);
  assert.equal(result.visible, false);
  assert.equal(result.fleeing, false);
  assert.equal(result.finished, true);
});

test("les survivants cessent de trembler après le rite et les pantins réagissent sans risque", () => {
  const survivor = entities.survivors[0].view;
  const beforeHp = state.player.hp;
  survivor.animate({ position: Content.SURVIVORS[0], facing: 0, state: "idle", hp: 1, maxHp: 1, dead: false, deathAt: null, hitFlashUntil: 0 }, 0.37, 1 / 60, state.player.position);
  survivor.model.rotation.z = Math.sin(0.37 * 19) * 0.025;
  assert.notEqual(survivor.model.rotation.z, 0);
  const previousRite = state.riteCompleted;
  state.riteCompleted = true;
  entities.sync(state, combat, player, 0.4, 1 / 60, [], {});
  assert.equal(survivor.model.rotation.z, 0);
  close(survivor.parts.leftArm.rotation.x, -0.15);
  close(survivor.parts.rightArm.rotation.x, 0.15);
  state.riteCompleted = previousRite;
  const dummyEvent = { type: "dummy-hit", index: 0, position: Content.DUMMIES[0].position, damage: 18, safe: true };
  entities.handleEvents([dummyEvent], 1, {});
  entities.sync(state, combat, player, 1.05, 1 / 60, [], {});
  assert.ok(entities.dummyImpulses[0] > 1.05);
  assert.equal(state.player.hp, beforeHp);
  assert.equal(entities.dummies[0].root.userData.protected, true);
});

test("les particules sont noires ou neutres, déterministes et réduites par l’option violence", () => {
  const worldParticles = new EntitiesModule.ParticlePool(world);
  const otherParticles = new EntitiesModule.ParticlePool(world);
  const bloodEvent = { type: "enemy-hit", enemyType: "traqueur", feedback: "blood", position: Core.vec(1, 0, 2) };
  assert.deepEqual(worldParticles.spawn({ type: "attack-miss", position: Core.vec(0, 0, 0) }, 0), { spawned: 0 });
  assert.equal(worldParticles.spawn(bloodEvent, 0, {}).spawned, 8);
  otherParticles.spawn(bloodEvent, 0, {});
  assert.deepEqual(Array.from(worldParticles.pools.blood.positions), Array.from(otherParticles.pools.blood.positions));
  assert.equal(worldParticles.pools.blood.points.material.color.getHexString(), "000000");
  assert.equal(worldParticles.pools.neutral.points.material.color.getHexString(), "d2d0d0");
  assert.equal(worldParticles.spawn({ ...bloodEvent, enemyType: "sentinel", feedback: "neutral" }, 0, {}).family, "neutral");
  assert.equal(worldParticles.spawn(bloodEvent, 0, { reducedViolence: true }).spawned, 2);
  const active = worldParticles.update(0);
  assert.ok(active.blood > 0 && active.neutral > 0);
  for (let frame = 0; frame < 60; frame += 1) worldParticles.update(1 / 60);
  assert.deepEqual(worldParticles.update(0), { blood: 0, neutral: 0 });
});

test("la vue première personne limite le Porteur aux avant-bras, à l’épée et à la lanterne", () => {
  const view = entities.firstPerson;
  assert.equal(view.root.parent, camera);
  const names = [];
  view.root.traverse((object) => names.push(object.name));
  assert.ok(names.some((name) => name.includes("avant-bras-droit")));
  assert.ok(names.some((name) => name.includes("avant-bras-gauche")));
  assert.ok(names.some((name) => name.includes("porteur-epee")));
  assert.ok(names.some((name) => name.includes("porteur-lanterne")));
  assert.equal(names.some((name) => /porteur-(tete|visage|corps-entier)/.test(name)), false);
  view.sync(state, player, 0.2, 1 / 60, { lantern: false });
  assert.equal(view.parts.flame.visible, false);
  assert.equal(view.light.visible, false);
  view.sync(state, player, 0.3, 1 / 60, { lantern: true });
  assert.equal(view.parts.flame.visible, true);
  assert.equal(view.light.visible, true);
  assert.ok(view.parts.flame.scale.y > 0.9 && view.parts.flame.scale.y < 1.1, "flamme écrasée par un double facteur d’échelle");
  const rotations = [];
  [0, 1, 2].forEach((step, index) => {
    const time = 1 + index;
    view.handleEvents([{ type: "attack", comboStep: step }], time);
    view.sync(state, player, time + 0.1, 1 / 60, {});
    rotations.push([view.parts.sword.rotation.x, view.parts.sword.rotation.y, view.parts.sword.rotation.z]);
  });
  assert.equal(new Set(rotations.map((rotation) => rotation.join("/"))).size, 3);
  const hp = state.player.hp;
  state.player.hp = 0;
  const feedback = view.sync(state, player, 5, 1 / 60, {});
  assert.equal(feedback.bloodTraces, 7);
  view.bloodTraces.forEach((trace) => {
    assert.equal(trace.visible, true);
    const material = trace.material;
    const texture = material.map;
    assert.ok(texture && texture.image && texture.image.data, "trace sans texture de Sang Noir");
    const data = texture.image.data;
    const tint = material.color;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] === 0) continue;
      const effective = [0, 1, 2].map((channel) => Math.round(data[index + channel] * [tint.r, tint.g, tint.b][channel]));
      assert.deepEqual(effective, [0, 0, 0], `texel de Sang Noir non noir à ${index / 4}`);
    }
  });
  state.player.hp = hp;
});

test("le confort réduit le balancement sans changer les commandes ni les dégâts", () => {
  const view = entities.firstPerson;
  const hp = state.player.hp;
  view.sync(state, player, 0.25, 1 / 60, { moving: true, grounded: true, reduceMotion: false });
  const normal = Math.abs(view.root.position.y);
  view.sync(state, player, 0.25, 1 / 60, { moving: true, grounded: true, reduceMotion: true });
  const reduced = Math.abs(view.root.position.y);
  assert.ok(normal > 0 && reduced > 0 && reduced < normal);
  assert.equal(state.player.hp, hp);
  assert.equal(Core.PLAYER.comboDamage.join(","), "18,18,32");
});

test("un coup confirmé pilote le flash et les particules, un coup manqué ne produit aucun impact", () => {
  const local = instantiate();
  const enemy = local.combat.getEnemy("caserne-traqueur-0");
  local.state.player.position = Core.vec(enemy.position.x, enemy.position.y, enemy.position.z + 1.2);
  local.state.player.yaw = Core.yawTo(local.state.player.position, enemy.position);
  const attack = local.player.pressAttack(0).find((event) => event.type === "attack");
  assert.ok(attack);
  const result = local.combat.performPlayerAttack(attack, local.state.player.position, local.state.player.yaw, 0);
  assert.equal(result.confirmed, true);
  local.entities.sync(local.state, local.combat, local.player, 0, 0, result.events, {});
  assert.ok(local.entities.particles.pools.blood.positions.some((value, index) => index % 3 !== 1 && value !== 0));
  const view = local.entities.enemyViews.get(enemy.id);
  assert.ok(view.flashMaterials.some((material) => material.emissive && material.emissive.getHexString() === "d2d0d0"));
  const before = Array.from(local.entities.particles.pools.blood.positions);
  local.entities.handleEvents([{ type: "attack-miss" }], 0.1, {});
  assert.deepEqual(Array.from(local.entities.particles.pools.blood.positions), before);
});

test("les déclarations DA, palettes et absence de réseau sont vérifiables sur le source exact", () => {
  const source = fs.readFileSync(path.join(ROOT, "mission-4-cite-noire/js/entities.js"), "utf8");
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/Math\.random\s*\(/.test(source), false);
  assert.equal(EntitiesModule.GEOMETRY_ASSETS.length, 6);
  assert.equal(new Set(EntitiesModule.GEOMETRY_ASSETS.map((asset) => asset.key)).size, 6);
  EntitiesModule.GEOMETRY_ASSETS.forEach((asset) => {
    assert.equal(asset.sourceFile, "js/entities.js");
    assert.equal(asset.raster, null);
    assert.match(asset.status, /ATTENTE DE VALIDATION/);
    assert.ok(DA.MANIFEST.geometryAssets.some((entry) => entry.key === asset.key));
  });
  const allowed = new Set(Object.values(WorldModule.PALETTE).map((color) => color.slice(1)));
  const roots = [...entities.enemyViews.values(), entities.boss, entities.rovanView, ...entities.dummies, ...entities.survivors.map((entry) => entry.view)];
  roots.forEach((view) => {
    [view.root, view.telegraph.root].forEach((root) => root.traverse((object) => {
      if (!object.material || !object.material.color) return;
      assert.ok(allowed.has(object.material.color.getHexString()), `${object.name}: ${object.material.color.getHexString()}`);
    }));
  });
  assert.equal(state.rovanState === "done" && entities.rovanView.root.userData.protected !== true, false);
});

test("deux constructions et synchronisations produisent les mêmes transforms et particules", () => {
  const a = instantiate();
  const b = instantiate();
  const event = { type: "enemy-hit", enemyType: "traqueur", feedback: "blood", position: Core.vec(2, 0, 3) };
  [a, b].forEach((local) => {
    local.entities.handleEvents([event], 0, {});
    local.entities.sync(local.state, local.combat, local.player, 0.2, 1 / 60, [], { moving: true, grounded: true });
    local.world.scene.updateMatrixWorld(true);
  });
  a.entities.enemyViews.forEach((view, id) => {
    const other = b.entities.enemyViews.get(id);
    assert.deepEqual(view.root.position.toArray(), other.root.position.toArray(), id);
    assert.deepEqual(view.root.rotation.toArray(), other.root.rotation.toArray(), id);
    assert.deepEqual(view.model.position.toArray(), other.model.position.toArray(), id);
  });
  assert.deepEqual(Array.from(a.entities.particles.pools.blood.positions), Array.from(b.entities.particles.pools.blood.positions));
  const statsA = a.entities.computeStats();
  const statsB = b.entities.computeStats();
  assert.deepEqual(statsA, statsB);
  evidence.deterministicActors = statsA.actors;
});

const report = {
  suite: "mission-4-entities",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  threeRevision: THREE.REVISION,
  evidence,
  limits: [
    "Géométries, matrices, animation et collisions simulées sous Node avec Three.js r128",
    "Aucun renderer WebGL, GPU, vrai navigateur, capture ou mesure de performance",
    "Les silhouettes procédurales et leur lisibilité restent en attente de validation visuelle par Ryan",
    "Aucune écoute, aucun playtest humain et aucune validation sur appareil tactile"
  ],
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/entities.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode, stats: evidence.stats }, null, 2));
if (failures.length) process.exitCode = 1;
