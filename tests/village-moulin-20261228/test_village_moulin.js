'use strict';

const fs = require('fs');
const path = require('path');
const { createHarness } = require('../r5/runtime-harness.js');

const ROOT = path.resolve(__dirname, '../..');
const REPORT_DIR = path.join(__dirname, 'reports');
const REPORT_PATH = path.join(REPORT_DIR, 'village-moulin.json');
const checks = [];
let currentGroup = 'general';

function group(name) { currentGroup = name; }
function check(name, condition, details = null) {
  checks.push({ group: currentGroup, name, status: condition ? 'PASS' : 'FAIL', details });
  return Boolean(condition);
}
function near(actual, expected, tolerance = 1e-6) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}
function flat(position) { return { x: position.x, z: position.z }; }

function main() {
  const harness = createHarness(ROOT);
  harness.loadCore();
  const { scene, camera } = harness.createScene();
  harness.sandbox.testScene = scene;
  harness.sandbox.testCamera = camera;
  const environment = harness.evaluate('buildEnvironment(testScene)');
  harness.sandbox.testEnvironment = environment;
  const arrival = harness.evaluate('createArrivalSystem(testScene, testCamera, testEnvironment)');
  const villageObjects = scene.children.slice();
  harness.sandbox.testVillageObjects = villageObjects;
  const mission = harness.evaluate('createMission1System(testScene, testCamera, { villageObjects: testVillageObjects })');
  arrival.attachInteriors(mission.getZoneGroups(), mission);
  scene.updateMatrixWorld(true);
  const zones = harness.evaluate('MISSION1_ZONE_DEFINITIONS');
  const html = fs.readFileSync(path.join(ROOT, 'LeFleauDuSangNoir-Mission1-30min.html'), 'utf8');
  const menu = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/menu-prologue-init.js'), 'utf8');
  const arrivalSource = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/arrival-system.js'), 'utf8');
  const contentSource = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/mission-1-content.js'), 'utf8');
  const missionSource = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/mission-1-system.js'), 'utf8');

  group('distribution des Rôdeurs');
  check('aucun Rôdeur dans le village', zones.village.enemies.length === 0);
  check('aucun Rôdeur dans les maisons', ['house1', 'house2', 'house3'].every((zone) => zones[zone].enemies.length === 0));
  check('trois Rôdeurs sur le chemin', zones.millPath.enemies.length === 3
    && zones.millPath.enemies.every((enemy) => enemy.zone === 'millPath' && enemy.id.startsWith('rodeur-path-')));
  check('positions du chemin preservées', JSON.stringify(zones.millPath.enemies.map((enemy) => [enemy.id, enemy.x, enemy.z, enemy.phase]))
    === JSON.stringify([['rodeur-path-1', 38, 64, 1], ['rodeur-path-2', 38, -2, 2], ['rodeur-path-3', 38, -120, 0]]));
  check('deux Rôdeurs exterior preserved', zones.millExterior.enemies.length === 2
    && zones.millExterior.enemies.every((enemy) => enemy.zone === 'millExterior' && enemy.id.startsWith('rodeur-mill-')));
  check('cinq rencontres principales et deux invocations', mission.getEnemyViews().size === 7
    && [...mission.getEnemyViews().values()].filter((actor) => !actor.definition.summoned).length === 5
    && [...mission.getEnemyViews().values()].filter((actor) => !actor.definition.summoned).every((actor) => actor.maxHp === 45)
    && [...mission.getEnemyViews().values()].filter((actor) => actor.definition.summoned).length === 2
    && mission.getState().boss.maxHp === 450);
  check('anciens identifiants retires du runtime', !contentSource.includes('rodeur-house')
    && !contentSource.includes('rodeur-street') && !contentSource.includes('rodeur-place')
    && !missionSource.includes('house1Hit'));

  group('collisions et tutoriel du chemin');
  const pathActors = zones.millPath.enemies.map((definition) => {
    mission.reset();
    mission.getState().zone = 'millPath';
    camera.position.set(definition.x, 1.6, definition.z + 7);
    const actor = mission.getEnemyViews().get(definition.id);
    const before = flat(actor.mesh.position);
    const events = mission.update(1 / 60, 1, { active: true, mode: 'playing', timerActive: true, lanternOn: true, animationEnabled: true });
    const after = flat(actor.mesh.position);
    return {
      id: definition.id,
      radius: actor.radius,
      state: actor.state,
      before,
      after,
      tutorial: events.some((event) => event.type === 'pathRodeurTutorial' && event.id === definition.id),
      tutorialCount: events.filter((event) => event.type === 'pathRodeurTutorial' && event.id === definition.id).length,
      finite: Number.isFinite(after.x) && Number.isFinite(after.z)
    };
  });
  pathActors.forEach((actor) => {
    check(`${actor.id} aggro à 7 m sans collision initiale`, actor.radius === 0.38 && actor.state === 'chase'
      && actor.finite && near(actor.after.x, actor.before.x, 1e-9)
      && actor.after.z >= actor.before.z && actor.after.z - actor.before.z < 0.03, actor);
  });
  check('chaque premier aggro après reset émet une fois le tutoriel', pathActors.every((actor) => actor.tutorial && actor.tutorialCount === 1)
    && mission.getState().flags.pathRodeurTutorialSeen === true, pathActors.map((actor) => ({ id: actor.id, tutorialCount: actor.tutorialCount })));
  check('aucun kill ou tutoriel dans les flags requis', !harness.evaluate('MISSION1_REQUIRED_FLAGS').includes('pathRodeurTutorialSeen')
    && !harness.evaluate('MISSION1_REQUIRED_FLAGS').includes('lanternTutorial'));
  mission.reset();
  mission.getState().zone = 'millPath';
  camera.position.set(38, 1.6, 71);
  const firstTutorialEvents = mission.update(1 / 60, 2, { active: true, mode: 'playing', timerActive: true, lanternOn: true, animationEnabled: true });
  const repeatedActor = mission.getEnemyViews().get('rodeur-path-1');
  repeatedActor.state = 'idle';
  const secondEvents = mission.update(1 / 60, 2.1, { active: true, mode: 'playing', timerActive: true, lanternOn: true, animationEnabled: true });
  check('le message de tutoriel ne se répète pas lors d’un nouvel aggro dans la même partie', firstTutorialEvents.some((event) => event.type === 'pathRodeurTutorial')
    && !secondEvents.some((event) => event.type === 'pathRodeurTutorial') && mission.getState().flags.pathRodeurTutorialSeen === true);

  group('scène canonique de la témoin');
  const initialWitness = arrival.getWitnessState();
  check('vraie façade existante et accès mesuré', initialWitness.available && initialWitness.houseIndex === 10
    && near(initialWitness.doorPosition.x, -15.829, 0.0001) && near(initialWitness.doorPosition.z, -7.5, 0.0001)
    && near(initialWitness.accessPosition.x, -13.704, 0.0001) && near(initialWitness.accessPosition.z, -7.5, 0.0001), initialWitness);
  check('reset initial sans femme ni corps visible', initialWitness.state === 'dormant' && initialWitness.doorAngle === 0
    && !initialWitness.womanVisible && !initialWitness.corpseVisible && initialWitness.corpseOpacity === 0);
  const witnessDoor = initialWitness.doorPosition;
  const outward = arrival.witness.outward;
  camera.position.set(witnessDoor.x - outward.x * 0.5, 1.6, witnessDoor.z - outward.z * 0.5);
  const behindEvents = arrival.updateWitness(0.1, 0.1, true, true, true);
  check('pas de déclencheur à travers le mur', arrival.getWitnessState().state === 'dormant' && behindEvents.length === 0);
  camera.position.set(initialWitness.accessPosition.x, 1.6, initialWitness.accessPosition.z);
  const triggerEvents = arrival.updateWitness(0, 0, true, true, true);
  check('déclenchement devant la façade', arrival.getWitnessState().state === 'opening'
    && triggerEvents.some((event) => event.type === 'witnessSubtitle' && event.text === 'Une porte s’ouvre légèrement. Une femme observe le joueur, puis murmure :'));
  const timelineEvents = [...triggerEvents];
  const transitions = [{ state: 'opening', time: 0 }];
  let previousState = 'opening';
  let time = 0;
  for (let frame = 0; frame < 200; frame += 1) {
    const step = 0.05;
    time += step;
    const events = arrival.updateWitness(step, time, true, true, true);
    timelineEvents.push(...events);
    const state = arrival.getWitnessState().state;
    if (state !== previousState) {
      transitions.push({ state, time });
      previousState = state;
    }
  }
  const subtitleTexts = timelineEvents.filter((event) => event.type === 'witnessSubtitle').map((event) => event.text);
  check('murmure exact et sans voix', subtitleTexts.includes('Éteins ta lumière... il verrait...'));
  check('fermeture brutale puis corps au seuil', subtitleTexts.includes('Elle referme brutalement la porte.')
    && subtitleTexts.includes('Sur le seuil git un corps dont les veines sont noires. Le joueur suppose naturellement qu’il s’agit d’une victime du fléau.'));
  check('un seul claquement après la fermeture', timelineEvents.filter((event) => event.type === 'witnessSlam').length === 1
    && timelineEvents.findIndex((event) => event.type === 'witnessSlam') < timelineEvents.findIndex((event) => event.type === 'witnessSubtitle' && event.text.startsWith('Sur le seuil')));
  check('timeline complète dans les durées prévues', JSON.stringify(transitions.map((item) => item.state))
    === JSON.stringify(['opening', 'observe', 'murmur', 'closing', 'reveal', 'done'])
    && transitions.every((item, index) => index === 0 || item.time > transitions[index - 1].time), transitions);
  const finalWitness = arrival.getWitnessState();
  check('porte fermée, femme masquée, corps révélé', finalWitness.state === 'done' && near(finalWitness.doorAngle, 0)
    && !finalWitness.womanVisible && finalWitness.corpseVisible && near(finalWitness.corpseOpacity, 1), finalWitness);
  check('corps sans cible ni prompt d’examen', !zones.village.targets.some((target) => target.id.includes('witness'))
    && !contentSource.includes('EXAMINER LE CORPS AU SEUIL') && arrival.witness.corpse.name === 'witness-threshold-corpse');
  check('door-shadow intact', near(zones.village.targets.find((target) => target.id === 'door-shadow').x, -3)
    && near(zones.village.targets.find((target) => target.id === 'door-shadow').z, -11));

  group('pause, zone et reset de la témoin');
  arrival.reset();
  camera.position.set(initialWitness.accessPosition.x, 1.6, initialWitness.accessPosition.z);
  arrival.updateWitness(0, 0, true, true, true);
  for (let frame = 0; frame < 46; frame += 1) arrival.updateWitness(0.05, frame * 0.05, true, true, true);
  const beforePause = arrival.getWitnessState();
  const womanBeforePause = flat(arrival.witness.woman.mesh.position);
  const pauseEvents = arrival.updateWitness(0, 99, false, true, true);
  const afterPause = arrival.getWitnessState();
  check('pause pendant le murmure', beforePause.state === 'murmur' && afterPause.state === beforePause.state
    && near(afterPause.elapsed, beforePause.elapsed) && near(afterPause.visualTime, beforePause.visualTime)
    && near(arrival.witness.woman.mesh.position.x, womanBeforePause.x) && near(arrival.witness.woman.mesh.position.z, womanBeforePause.z)
    && pauseEvents.some((event) => event.type === 'witnessSubtitle' && event.text === ''), { beforePause, afterPause });
  const beforeZone = arrival.getWitnessState();
  arrival.updateWitness(1, 100, false, false, true);
  const outsideZone = arrival.getWitnessState();
  check('changement de zone sans avance ni sprite extérieur', outsideZone.state === beforeZone.state
    && near(outsideZone.elapsed, beforeZone.elapsed) && near(outsideZone.visualTime, beforeZone.visualTime)
    && !outsideZone.womanVisible && !outsideZone.corpseVisible);
  camera.position.set(initialWitness.accessPosition.x, 1.6, initialWitness.accessPosition.z);
  const resumeEvents = arrival.updateWitness(0, 101, true, true, true);
  check('reprise du sous-titre courant après le retour', resumeEvents.some((event) => event.type === 'witnessSubtitle' && event.text === 'Éteins ta lumière... il verrait...')
    && arrival.getWitnessState().state === 'murmur');
  arrival.reset();
  const resetWitness = arrival.getWitnessState();
  check('reset rejouable', resetWitness.state === 'dormant' && resetWitness.elapsed === 0 && resetWitness.visualTime === 0
    && resetWitness.doorAngle === 0 && !resetWitness.womanVisible && !resetWitness.corpseVisible);

  group('animations procédurales des villageois');
  arrival.reset();
  mission.reset();
  const actor = arrival.actors[0];
  camera.position.set(0, 1.6, 38);
  arrival.trigger();
  let actualDistance = 0;
  let walkTime = 0;
  for (let frame = 0; frame < 5; frame += 1) {
    const before = flat(actor.mesh.position);
    walkTime += 0.1;
    arrival.update(0.1, walkTime, false, true, null, true);
    actualDistance += Math.hypot(actor.mesh.position.x - before.x, actor.mesh.position.z - before.z);
  }
  const expectedFrame = (Math.floor(actor.walkDistance / 1.6 * actor.views[actor.currentView].length) + actor.config.phase) % actor.views[actor.currentView].length;
  check('distance de marche égale au déplacement réel', actor.walkDistance > 0.5 && near(actor.walkDistance, actualDistance, 1e-9), { walkDistance: actor.walkDistance, actualDistance });
  check('frame synchronisée avec la distance', actor.mesh.material.map === actor.views[actor.currentView][expectedFrame], { expectedFrame, currentView: actor.currentView, walkDistance: actor.walkDistance });
  const poseBeforePause = {
    x: actor.mesh.position.x,
    y: actor.mesh.position.y,
    z: actor.mesh.position.z,
    map: actor.mesh.material.map,
    walkDistance: actor.walkDistance,
    animationTime: actor.animationTime
  };
  arrival.update(0, 50, false, true, null, true);
  check('pose de marche figée à step zéro', near(actor.mesh.position.x, poseBeforePause.x) && near(actor.mesh.position.y, poseBeforePause.y)
    && near(actor.mesh.position.z, poseBeforePause.z) && actor.mesh.material.map === poseBeforePause.map
    && near(actor.walkDistance, poseBeforePause.walkDistance) && near(actor.animationTime, poseBeforePause.animationTime));
  const distanceBeforeResume = actor.walkDistance;
  arrival.update(0.1, 50.1, false, true, null, true);
  check('reprise par nouvelle distance parcourue', actor.walkDistance > distanceBeforeResume && actor.animationTime > poseBeforePause.animationTime);
  arrival.reset();
  arrival.update(0.25, 0.25, false, true, null, true);
  const restingY = actor.mesh.position.y;
  check('respiration discrète au repos', Math.abs(restingY - actor.height / 2) > 0.0001 && Math.abs(restingY - actor.height / 2) <= 0.0080001, { restingY, base: actor.height / 2 });
  arrival.update(0, 80, false, true, null, true);
  check('respiration figée à step zéro', near(actor.mesh.position.y, restingY));
  arrival.update(0.25, 80.25, false, true, null, false);
  check('option animation respectée', near(actor.mesh.position.y, actor.height / 2) && actor.mesh.material.map === actor.views.front[0]);

  arrival.reset();
  mission.reset();
  const interiorActor = arrival.actors[0];
  const interiorEntry = arrival.getInteriorActors().find((entry) => entry.actor === interiorActor);
  interiorActor.hidden = true;
  interiorActor.arrived = true;
  interiorActor.mesh.visible = false;
  interiorEntry.presenceState = 'inside';
  mission.getState().zone = interiorEntry.interiorZone;
  const interiorZone = zones[interiorEntry.interiorZone];
  const outwardX = interiorEntry.x - interiorZone.center[0];
  const outwardZ = interiorEntry.z - interiorZone.center[1];
  const outwardLength = Math.hypot(outwardX, outwardZ) || 1;
  camera.position.set(interiorEntry.x + outwardX / outwardLength * 1.5, 1.6, interiorEntry.z + outwardZ / outwardLength * 1.5);
  const interiorBefore = { x: interiorEntry.x, z: interiorEntry.z };
  arrival.update(0.1, 0.1, false, false, interiorEntry.interiorZone, true);
  arrival.updateInteriors(0.1, true, 0.1, interiorEntry.interiorZone);
  const interiorDistance = Math.hypot(interiorEntry.x - interiorBefore.x, interiorEntry.z - interiorBefore.z);
  const interiorView = interiorEntry.currentView || 'front';
  const interiorFrames = interiorActor.views[interiorView];
  const interiorExpectedFrame = (Math.floor(interiorActor.walkDistance / 1.6 * interiorFrames.length) + interiorActor.config.phase) % interiorFrames.length;
  check('marche intérieure synchronisée avec le déplacement réel', interiorDistance > 0.0001
    && near(interiorActor.walkDistance, interiorDistance, 1e-9)
    && interiorEntry.mesh.material.map === interiorFrames[interiorExpectedFrame], { interiorDistance, walkDistance: interiorActor.walkDistance, interiorView, interiorExpectedFrame });
  const interiorPose = { x: interiorEntry.x, y: interiorEntry.mesh.position.y, z: interiorEntry.z, map: interiorEntry.mesh.material.map, walkDistance: interiorActor.walkDistance };
  arrival.update(0, 0.1, false, false, interiorEntry.interiorZone, true);
  arrival.updateInteriors(0.1, true, 0, interiorEntry.interiorZone);
  check('pause de la marche intérieure sans glissement', near(interiorEntry.x, interiorPose.x) && near(interiorEntry.z, interiorPose.z)
    && near(interiorEntry.mesh.position.y, interiorPose.y) && interiorEntry.mesh.material.map === interiorPose.map
    && near(interiorActor.walkDistance, interiorPose.walkDistance));

  group('préservation et intégration');
  const frames = harness.evaluate('GENERATED_CHARACTER_FRAMES');
  const keys = Object.keys(frames);
  check('33 frames validées toujours présentes', keys.filter((key) => key.startsWith('villager-')).length === 24
    && keys.filter((key) => key.startsWith('mael-')).length === 6
    && keys.filter((key) => key === 'corpse' || key.startsWith('corpse-')).length === 3);
  check('15 frames de Rôdeur de base toujours présentes', keys.filter((key) => /^rodeur-(front|back|side)-[0-3]$/.test(key)).length === 12
    && keys.filter((key) => /^rodeur-(front|back|side)-attack$/.test(key)).length === 3);
  const palette = harness.evaluate('GENERATED_CHARACTER_PALETTE');
  const blackIndex = palette.indexOf('#000000');
  const blackPixels = frames['corpse-1'].rle.filter((run) => run[0] === blackIndex).reduce((sum, run) => sum + run[1], 0);
  check('le cadavre réutilisé contient du Sang Noir #000000', blackIndex >= 0 && blackPixels > 0, { blackIndex, blackPixels });
  check('la scène réutilise les textures existantes', arrivalSource.includes('getVillagerTextures(1, "front")')
    && arrivalSource.includes('getCorpseTexture(1)') && arrivalSource.includes('getDoorTexture'));
  const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)).map((match) => match[1]);
  const expectedScripts = ['three.r128.min.js', 'standalone-helpers.js', 'prologue-frames.js', 'standalone-app-prefix.js', 'audio-system.js', 'rodeur-system.js', 'arrival-system.js', 'village-interactions.js', 'prologue-draw.js', 'mission-1-content.js', 'mission-1-system.js', 'menu-prologue-init.js'].map((name) => `mission-1-30min/js/${name}`);
  const classicScripts = scripts.filter((script) => expectedScripts.includes(script));
  check('ordre relatif des 12 scripts classiques préservé avec les 8 scripts M2 insérés', classicScripts.length === 12 && JSON.stringify(classicScripts) === JSON.stringify(expectedScripts), { classicScripts, allScripts: scripts });
  check('sous-titre non modal PC et tactile', html.includes('id="witness-subtitle"') && !html.includes('id="witness-subtitle" class="witness-subtitle hidden" role="dialog"')
    && menu.includes('handleWitnessEvents(arrival.updateWitness') && menu.includes('updateWitnessSubtitle(timerActive ? worldStep : 0)')
    && menu.includes('handleWitnessEvents(arrival.updateWitness(0, worldTime, false, false, animationEnabled));')
    && menu.includes('arrival.update(0, 0, false, true, null, animationEnabled);'));
  check('claquement relié à la timeline', menu.includes('else if (event.type === "witnessSlam") playDoorSlam(1);'));
  check('tutoriel adapté au tactile', menu.includes('BOUTON ÉPÉE') && menu.includes('AUCUN KILL REQUIS'));

  const failed = checks.filter((item) => item.status === 'FAIL');
  const report = {
    status: failed.length ? 'FAIL' : 'PASS_SOFTWARE_ONLY',
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    checks,
    limits: [
      'Simulation Node avec THREE r128, vrai buildEnvironment et canvas factices.',
      'Ni navigateur réel, ni WebGL, ni rendu perçu, ni performances, ni écoute réelle, ni playtest humain.',
      'Les comparaisons octet par octet des assets gelés sont exécutées séparément.'
    ]
  };
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, total: report.total, passed: report.passed, failed: report.failed, reportPath: REPORT_PATH }, null, 2));
  if (failed.length) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  const report = { status: 'ERROR', error: error.stack || String(error), checks };
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
  console.error(error);
  process.exitCode = 1;
}
