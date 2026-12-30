/*
 * Contre-tests, sauvegardes et reachabilité logicielle des missions 3 et 4.
 * A* utilise les colliders, sols et hazards réels sur une grille de 0,5 m.
 * Les contrôles de toits comparent la géométrie à une enveloppe de saut mesurée
 * avec le noyau à 60 Hz. Ce ne sont pas des parcours dans un vrai navigateur.
 * Exécution : node mission-3-45min/tests/slice3-counter-tests.js
 */
'use strict';

const H = require('./slice3-test-helpers.js');
const R = require('./slice3-reachability-helpers.js');
const S = H.S;
const M3 = H.M3;
const M4 = H.M4;

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed += 1; } catch (error) { failures.push({ name: name, error: error }); }
}
function assert(value, message) { if (!value) throw new Error(message || 'Assertion fausse'); }
function near(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) throw new Error((message || 'Valeur différente') + ' : ' + actual + ' !== ' + expected);
}
function gameWithFlags(world, flags) {
  const g = H.create(world);
  Object.assign(g.flags, flags || {});
  return g;
}
function roundtripData(data, world) {
  assert(S.validateSave(H.clone(data), world), 'Sauvegarde source invalide');
  const restored = S.deserialize(H.clone(data), world, { assist: false });
  assert(restored, 'Sauvegarde source non désérialisée');
  const again = S.serialize(restored);
  assert(S.validateSave(H.clone(again), world), 'Sauvegarde roundtrip invalide');
  assert(JSON.stringify(again.objectives) === JSON.stringify(data.objectives), 'Objectifs modifiés par le roundtrip');
  assert(JSON.stringify(again.flags) === JSON.stringify(data.flags), 'Drapeaux modifiés par le roundtrip');
  assert(JSON.stringify(again.player.relics) === JSON.stringify(data.player.relics), 'Reliques modifiées par le roundtrip');
  assert(JSON.stringify(again.player.rites) === JSON.stringify(data.player.rites), 'Rites modifiés par le roundtrip');
  assert(again.checkpoint.id === data.checkpoint.id, 'Checkpoint modifié par le roundtrip');
  return restored;
}
function rejection(name, base, world, mutate) {
  test(name, function () {
    const original = H.clone(base);
    assert(S.validateSave(original, world), 'Base de mutation invalide : ' + name);
    const data = H.clone(base);
    mutate(data);
    assert(!S.validateSave(data, world), 'Mutation acceptée : ' + name);
  });
}
function pathCheck(name, g, start, goal, expected) {
  test(name, function () {
    const result = R.findGroundPath(S, g.world, start, goal, { step: 0.5 });
    assert(result.found === expected, name + ' : found=' + result.found + ', raison=' + result.reason + ', visites=' + result.visited);
    if (expected) {
      assert(result.path.length > 0, 'Chemin vide');
      result.path.forEach(function (p) {
        const ix = Math.round(p.x / 0.5);
        const iz = Math.round(p.z / 0.5);
        assert(R.nodeValid(S, g.world, ix, iz, p.y, 0.5), 'Nœud du chemin invalide ' + JSON.stringify(p));
      });
    } else {
      assert(result.reason !== 'départ invalide' && result.reason !== 'arrivée invalide', 'Le refus ne doit pas venir d’un waypoint invalide : ' + result.reason);
      assert(result.reason === 'composante connexe épuisée', 'Refus A* inattendu : ' + result.reason);
    }
  });
}

/* Capture les sauvegardes à chaque étape, sans compter la préparation comme un
 * contrôle supplémentaire. Les allers-retours sont comptés individuellement ci-dessous. */
const steps3 = [];
H.finishM3(H.create(M3), ['galerie', 'archive', 'chaussee'], function (step, g) {
  steps3.push({ step: step, data: S.serialize(g) });
});
steps3.forEach(function (entry) {
  test('Roundtrip M3 à chaque étape : ' + entry.step, function () { roundtripData(entry.data, M3); });
});

const steps4 = [];
H.finishM4(H.create(M4), ['caserne', 'aqueduc', 'marche', 'cathedrale'], true, function (step, g) {
  steps4.push({ step: step, data: S.serialize(g) });
});
steps4.forEach(function (entry) {
  test('Roundtrip M4 à chaque étape : ' + entry.step, function () { roundtripData(entry.data, M4); });
});

test('Roundtrip M3 des deux interactions optionnelles des catacombes', function () {
  const g = H.create(M3);
  H.use(g, 'catacombe-fiole');
  roundtripData(S.serialize(g), M3);
  H.use(g, 'catacombe-memoire');
  roundtripData(S.serialize(g), M3);
});

test('Rovan transitoire : sauvegarde pendant le dialogue puis nouvelle rencontre', function () {
  const g = H.create(M4);
  H.completeQuarter(g, 'caserne');
  H.completeQuarter(g, 'marche');
  H.place(g, { x: 0, y: 0, z: 14 });
  H.tick(g);
  assert(g.rovan.available, 'Rovan devrait être disponible');
  H.use(g, 'rovan-parler', false);
  assert(g.flags.rovanTalking === true, 'Dialogue transitoire non ouvert');
  const data = S.serialize(g);
  assert(data.flags.rovanTalking === undefined && data.flags.rovanAvailable === undefined, 'État transitoire sérialisé');
  assert(data.rovan.met === false && data.rovan.fled === false && data.flags.rovanDone === false, 'Rencontre validée prématurément');
  const restored = roundtripData(data, M4);
  H.place(restored, { x: 0, y: 0, z: 14 });
  H.tick(restored);
  assert(restored.rovan.available && S.rovanReady(restored), 'Rovan non proposé après reprise');
  H.use(restored, 'rovan-parler', false);
  S.finishDialogue(restored, 'rovan', []);
  H.tick(restored);
  assert(restored.flags.rovanDone && restored.rovan.fled, 'Seconde rencontre non finalisable');
  roundtripData(S.serialize(restored), M4);
});

/* Mutations de sauvegardes : chaque base est d'abord validée, puis la mutation
 * doit être refusée. Ces contrôles testent le validateur, pas seulement son code. */
const initial3 = S.serialize(H.create(M3));
const initial4 = S.serialize(H.create(M4));
const final3 = S.serialize(H.finishM3(H.create(M3)));
const final4 = S.serialize(H.finishM4(H.create(M4), null, true));

const twoApproaches = H.create(M3);
H.completeApproach(twoApproaches, 'galerie');
H.completeApproach(twoApproaches, 'archive');
const twoApproachesSave = S.serialize(twoApproaches);

const threeQuarters = H.create(M4);
H.completeQuarter(threeQuarters, 'caserne');
H.completeQuarter(threeQuarters, 'aqueduc');
H.completeQuarter(threeQuarters, 'marche');
const threeQuartersSave = S.serialize(threeQuarters);

const open4 = H.create(M4);
M4.quarterIds.forEach(function (id) { H.completeQuarter(open4, id); });
H.use(open4, 'abattoir-porte');
H.place(open4, { x: 0, y: 0, z: -23 });
H.tick(open4);
assert(open4.bosses[0].dormant === false, 'Base boss éveillé non préparée');
const open4Save = S.serialize(open4);
assert(S.validateSave(open4Save, M4), 'Base boss éveillé invalide');

rejection('Mutation version de sauvegarde', final3, M3, function (d) { d.version += 1; });
rejection('Mutation mission de sauvegarde', final3, M3, function (d) { d.mission = 4; });
rejection('Mutation position non finie', final3, M3, function (d) { d.player.x = NaN; });
rejection('Mutation PV à zéro', final3, M3, function (d) { d.player.hp = 0; });
rejection('Mutation PV maximum', final3, M3, function (d) { d.player.maxHp = 100; });
rejection('Mutation fioles hors borne', initial3, M3, function (d) { d.player.fioles = 99; });
rejection('Mutation capacites non objet', initial3, M3, function (d) { d.player.caps = 'corrompu'; });
rejection('Mutation capacite inconnue', initial3, M3, function (d) { d.player.caps.unknown = true; });
rejection('Mutation double inventaire de reliques divergent', final3, M3, function (d) { d.relics.pop(); });
rejection('Mutation relique du Gardien absente des deux inventaires', final3, M3, function (d) {
  d.relics = d.relics.filter(function (id) { return id !== 'oeil-de-basalte'; });
  d.player.relics = d.player.relics.filter(function (id) { return id !== 'oeil-de-basalte'; });
});
rejection('Mutation relique du Boucher absente des deux inventaires', final4, M4, function (d) {
  d.relics = d.relics.filter(function (id) { return id !== 'noeud-de-chair'; });
  d.player.relics = d.player.relics.filter(function (id) { return id !== 'noeud-de-chair'; });
});
rejection('Mutation objectif retire sans retire son drapeau', final3, M3, function (d) {
  d.objectives = d.objectives.filter(function (id) { return id !== 'rite'; });
});
rejection('Mutation drapeau objectif sans objectif', initial3, M3, function (d) { d.flags.rite = true; });
rejection('Mutation drapeau inconnu', initial3, M3, function (d) { d.flags.unknownFlag = true; });
rejection('Mutation checkpoint inconnu', initial3, M3, function (d) { d.checkpoint.id = 'inconnu'; });
rejection('Mutation checkpoint encore verrouille', initial3, M3, function (d) { d.checkpoint.id = 'sanctuaire'; });
rejection('Mutation tutoriel vaincu avant le contre', initial3, M3, function (d) { d.defeatedEnemies.push('sentinelle-tutoriel'); });
rejection('Mutation journal inconnu', initial3, M3, function (d) { d.log.push('inconnu'); });
rejection('Mutation progression de pantin incoherente', final4, M4, function (d) {
  d.pantinProgress = { 'pantin-1': { hits: 0, kinds: ['sword'], lastKind: null } };
});
rejection('Mutation quartier de Rovan inconnu', final4, M4, function (d) { d.rovan.quarter = 'egout'; });
rejection('Mutation sanctuaire ouvert avec deux approches', twoApproachesSave, M3, function (d) { d.flags.sanctuaryOpen = true; });
rejection('Mutation Gardien éveillé porte fermée', initial3, M3, function (d) { d.flags.awake_gardien = true; });
rejection('Mutation Gardien éveillé après sa mort', final3, M3, function (d) { d.flags.awake_gardien = true; });
rejection('Mutation fiole temporaire sans pickup', initial3, M3, function (d) { d.player.fioles = 3; });
rejection('Mutation contre acquis sans rite', initial3, M3, function (d) { d.player.caps.counter = true; });
rejection('Mutation mission 3 complete sans sortie', initial3, M3, function (d) { d.flags.mission3Complete = true; });
rejection('Mutation abattoir ouvert avec trois quartiers', threeQuartersSave, M4, function (d) { d.flags.abattoirOpen = true; });
rejection('Mutation Boucher éveillé porte fermée', initial4, M4, function (d) { d.flags.awake_boucher = true; });
rejection('Mutation Boucher éveillé après sa mort', final4, M4, function (d) { d.flags.awake_boucher = true; });
rejection('Mutation boss éveillé puis porte refermée', open4Save, M4, function (d) { d.flags.abattoirOpen = false; });
rejection('Mutation Combo acquis sans rite', initial4, M4, function (d) {
  d.player.caps.combo = true;
  d.player.caps.attackSpeed = true;
});
rejection('Mutation Rovan valide avant deux quartiers', initial4, M4, function (d) {
  d.flags.rovanDone = true;
  d.flags.rovan = true;
  d.objectives.push('rovan');
  d.rovan = { met: true, fled: true, quarter: 'fontaine' };
});
rejection('Mutation dialogue Rovan fige comme transitoire', initial4, M4, function (d) { d.flags.rovanTalking = true; });
rejection('Mutation objectif Palais sans archives ni sortie', initial4, M4, function (d) { d.flags.palaceObjective = true; });
rejection('Mutation entree Palais sans sortie', initial4, M4, function (d) {
  d.flags.ordreLu = true;
  d.flags.palaceObjective = true;
  d.flags['entrer-palais'] = true;
  d.objectives.push('entrer-palais');
});
rejection('Mutation mission 4 complete diferent de la sortie', final4, M4, function (d) { d.flags.mission4Complete = false; });

/* Contre-tests comportementaux déterministes avec restauration systématique. */
function dashDistance() {
  const world = H.flatWorld();
  const p = S.createPlayer({ dash: true, run: true, doubleJump: true });
  const events = [];
  S.updatePlayer(p, { moveX: 0.05, moveZ: 0, dashPressed: true }, 1 / 60, world, events);
  let guard = 0;
  while (p.dashTime > 0 && guard < 120) {
    S.updatePlayer(p, {}, 1 / 60, world, events);
    guard += 1;
  }
  return Math.hypot(p.x, p.z);
}
test('Contre-test dash : 6 m détectés puis référence 7 m restaurée', function () {
  const original = S.C.dash.distance;
  try {
    near(dashDistance(), 7, 0.0001, 'Référence avant mutation');
    S.C.dash.distance = 6;
    near(dashDistance(), 6, 0.0001, 'Mutation non détectée');
  } finally { S.C.dash.distance = original; }
  near(dashDistance(), 7, 0.0001, 'Référence après restauration');
});

test('Contre-test limite de deux attaquants avec restauration', function () {
  const g = H.create(M3);
  const first = S.makeEnemy('sentinelle', -2, -1, { id: 'first' });
  const second = S.makeEnemy('sentinelle', 2, -1, { id: 'second' });
  const third = S.makeEnemy('sentinelle', 0, -1, { id: 'third' });
  first.state = 'windup'; second.state = 'windup'; third.state = 'chase';
  g.enemies = [first, second, third];
  H.place(g, { x: 0, y: 0, z: 0 });
  const original = S.C.maxAttackers;
  try {
    S.updateEnemy(g, third, 1 / 60, []);
    assert(third.state === 'chase', 'Un troisième attaquant démarre avec la limite de deux');
    S.C.maxAttackers = 3;
    third.state = 'chase'; third.attack = null;
    S.updateEnemy(g, third, 1 / 60, []);
    assert(third.state === 'windup', 'La mutation à trois attaquants ne produit pas le comportement attendu');
  } finally { S.C.maxAttackers = original; }
});

/* Reachabilité A* à niveau constant. Les refus négatifs épuisent la composante
 * connexe et vérifient que les deux waypoints sont eux-mêmes valides. */
const m3 = gameWithFlags(M3);
pathCheck('M3 A* entrée vers rampe des catacombes', m3, { x: 0, y: 0, z: 28 }, { x: -18, y: 0, z: 14 }, true);
pathCheck('M3 A* sanctuaire fermé', m3, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -12 }, false);
pathCheck('M3 A* sanctuaire ouvert', gameWithFlags(M3, { sanctuaryOpen: true }), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -12 }, true);
pathCheck('M3 A* tutoriel fermé depuis sanctuaire ouvert', gameWithFlags(M3, { sanctuaryOpen: true }), { x: 0, y: 0, z: -18 }, { x: 26, y: 0, z: -26 }, false);
pathCheck('M3 A* tutoriel ouvert après rite', gameWithFlags(M3, { sanctuaryOpen: true, rite: true }), { x: 0, y: 0, z: -18 }, { x: 26, y: 0, z: -26 }, true);
pathCheck('M3 A* catacombes vers fiole', m3, { x: -18, y: -3, z: 2 }, { x: -28, y: -3, z: -10 }, true);
pathCheck('M3 A* catacombes vers inscription', m3, { x: -18, y: -3, z: 2 }, { x: -22, y: -3, z: -10 }, true);

const quarterTargets = {
  caserne: { x: -28, y: 0, z: 10 },
  aqueduc: { x: 28, y: 0, z: 10 },
  marche: { x: 28, y: 0, z: -18 },
  cathedrale: { x: -28, y: 0, z: -18 }
};
Object.keys(quarterTargets).forEach(function (id) {
  pathCheck('M4 A* accès indépendant initial : ' + id, gameWithFlags(M4), { x: 0, y: 0, z: 26 }, quarterTargets[id], true);
});
const m4 = gameWithFlags(M4);
pathCheck('M4 A* ouest du marché bloqué avant barricade', m4, { x: 28, y: 0, z: -18 }, { x: 17, y: 0, z: -18 }, false);
pathCheck('M4 A* ouest du marché ouvert après barricade', gameWithFlags(M4, { barricadeBroken: true }), { x: 28, y: 0, z: -18 }, { x: 17, y: 0, z: -18 }, true);
pathCheck('M4 A* abattoir fermé', m4, { x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: -12 }, false);
pathCheck('M4 A* abattoir ouvert', gameWithFlags(M4, { abattoirOpen: true }), { x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: -12 }, true);
pathCheck('M4 A* rivière infranchissable avant vanne', m4, { x: 28, y: 0, z: 8 }, { x: 28, y: 0, z: 0 }, false);
pathCheck('M4 A* rivière franchie par le pont après vanne', gameWithFlags(M4, { valveOpen: true }), { x: 28, y: 0, z: 8 }, { x: 28, y: 0, z: 0 }, true);
pathCheck('M4 A* égout vers page du Colosse', m4, { x: 38, y: -3, z: -14 }, { x: 34, y: -3, z: -28 }, true);
pathCheck('M4 A* égout vers réapprovisionnement', m4, { x: 38, y: -3, z: -14 }, { x: 38, y: -3, z: -28 }, true);

test('M4 citerne refusée depuis le sol sous les toits', function () {
  const g = gameWithFlags(M4, { boucherDead: true });
  H.place(g, { x: 17, y: 0, z: -30 });
  const events = [];
  assert(!S.useInteraction(g, 'citerne-rite', events), 'Citerne utilisable à 1,8 m au-dessus');
  assert(events.some(function (e) { return e.type === 'interactionRefused' && e.reason === 'proximity'; }), 'Refus vertical non explicite');
});
test('M4 sortie refusée depuis le sol sous les toits', function () {
  const g = gameWithFlags(M4, { rite: true });
  H.place(g, { x: 34, y: 0, z: -41 });
  const events = [];
  assert(!S.useInteraction(g, 'sortie-cite', events), 'Sortie utilisable à 3,6 m au-dessus');
  assert(events.some(function (e) { return e.type === 'interactionRefused' && e.reason === 'proximity'; }), 'Refus vertical non explicite');
});

/* Enveloppe mesurée avec updatePlayer à 60 Hz. Height et distance sont couplées
 * au double saut de hauteur maximale ; 6,67 m n'est pas la distance absolue
 * maximale de tous les doubles sauts possibles. */
const envelope = R.measureMaxHeightDoubleJump(S);
test('Enveloppe 60 Hz : hauteur maximale du double saut 2,1233 m', function () {
  near(envelope.height, 2.1233333333, 0.000001);
});
test('Enveloppe 60 Hz : distance à hauteur maximale 6,67 m', function () {
  near(envelope.distance, 6.67, 0.000001);
  assert(envelope.doubleJump && envelope.secondFrame === 22, 'Double saut optimal inattendu');
});

function measureSingleJump() {
  const world = H.flatWorld();
  const p = S.createPlayer({ run: true, doubleJump: false });
  let height = 0;
  for (let i = 0; i < 120; i += 1) {
    S.updatePlayer(p, { jumpPressed: i === 0 }, 1 / 60, world, []);
    height = Math.max(height, p.y);
    if (i > 0 && p.grounded) break;
  }
  return height;
}
test('Galerie M3 : la hausse de 1,2 m exige réellement le double saut', function () {
  const single = measureSingleJump();
  near(single, 0.77, 0.0001);
  assert(M3.platforms[2].y - M3.platforms[1].y > single, 'La hausse ne dépasse pas le saut simple');
});

function geometricTransition(name, a, b) {
  test(name, function () {
    const rise = b.y - a.y;
    const gap = R.rectangleGap(a, b);
    assert(rise <= envelope.height + 0.0001, 'Hausse au-dessus de l’enveloppe : ' + rise);
    assert(gap <= envelope.distance + 0.0001, 'Gap au-dessus de l’enveloppe couplée : ' + gap);
  });
}
function geometricGroup(label, platforms, indexes) {
  for (let i = 1; i < indexes.length; i += 1) {
    geometricTransition(label + ' ' + indexes[i - 1] + '->' + indexes[i], platforms[indexes[i - 1]], platforms[indexes[i]]);
  }
}
geometricGroup('M3 galerie, conditions géométriques', M3.platforms, [0, 1, 2, 3, 4]);
geometricGroup('M4 toits caserne, conditions géométriques', M4.platforms, [0, 1, 2, 3]);
geometricGroup('M4 toits marché, conditions géométriques', M4.platforms, [5, 6, 7, 8]);
geometricGroup('M4 toits cathédrale-citerne, conditions géométriques', M4.platforms, [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
geometricGroup('M4 toits sortie, conditions géométriques', M4.platforms, [23, 24, 25, 26, 27, 28, 29]);

function geometricFirstAccess(label, g, platform) {
  test(label, function () {
    assert(platform.y > S.C.stepHeight && platform.y <= envelope.height + 0.0001, 'Première plateforme hors enveloppe');
    const ix = Math.round(platform.x / 0.5);
    const iz = Math.round(platform.z / 0.5);
    assert(R.nodeValid(S, g.world, ix, iz, 0, 0.5), 'Sol de départ sous la plateforme invalide');
  });
}
geometricFirstAccess('M3 sanctuaire ouest, accès initial géométrique', gameWithFlags(M3, { sanctuaryOpen: true }), M3.platforms[5]);
geometricFirstAccess('M3 sanctuaire est, accès initial géométrique', gameWithFlags(M3, { sanctuaryOpen: true }), M3.platforms[6]);
geometricFirstAccess('M4 caserne, accès initial géométrique', m4, M4.platforms[0]);
geometricFirstAccess('M4 marché, accès initial géométrique', m4, M4.platforms[5]);
geometricFirstAccess('M4 cathédrale, accès initial géométrique', m4, M4.platforms[9]);
geometricFirstAccess('M4 sortie, accès initial géométrique', gameWithFlags(M4, { boucherDead: true }), M4.platforms[23]);

const total = passed + failures.length;
failures.forEach(function (failure) { console.error('FAIL ' + failure.name + '\n  ' + failure.error.stack); });
console.log('RESULT ' + passed + '/' + total + ' counter-controls passed, ' + failures.length + ' failed');
console.log('REACHABILITY_LOGICIELLE grille=0.5m sautHauteur=' + envelope.height.toFixed(4) + 'm sautDistanceCouplée=' + envelope.distance.toFixed(2) + 'm');
console.log(failures.length ? 'FAIL_LOGICIEL' : 'PASS_LOGICIEL_SEULEMENT : mutations, sauvegardes, A* et géométries, sans navigateur.');
if (failures.length) process.exitCode = 1;
