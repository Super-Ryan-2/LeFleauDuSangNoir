/*
 * Traversées physiques logicielles M3/M4, à 60 Hz avec updateGame.
 * Collisions, plateformes unidirectionnelles, rampes et hazards réels ; IA et
 * règles narratives isolées. Cela ne remplace ni WebGL ni un playtest humain.
 * Exécution : node mission-3-45min/tests/slice3-traversal-tests.js
 */
'use strict';

const H = require('./slice3-test-helpers.js');
const R = require('./slice3-reachability-helpers.js');
const S = H.S;
const M3 = H.M3;
const M4 = H.M4;

let passed = 0;
const failures = [];
const measurements = [];
function test(name, fn) {
  try { fn(); passed += 1; } catch (error) { failures.push({ name: name, error: error }); }
}
function assert(value, message) { if (!value) throw new Error(message || 'Assertion fausse'); }
function near(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) throw new Error((message || 'Valeur différente') + ' : ' + actual + ' !== ' + expected);
}
function inHazard(world, p) {
  return (world.hazards || []).some(function (h) {
    if (!S.flagAllows(world, h)) return false;
    if (h.minY !== undefined && p.y < h.minY) return false;
    return S.insideRect(p.x, p.z, h) && p.y <= (h.y || 0) + 0.05;
  });
}
function traversalGame(world, flags) {
  const g = S.createGame(world.mission, world, { assist: false });
  Object.assign(g.flags, flags || {});
  g.world = Object.assign({}, g.world);
  g.world.flags = g.flags;
  g.world.enemySpawns = [];
  g.world.rules = [];
  g.world.fireZones = [];
  g.world.bossSpawn = null;
  g.world.interactions = [];
  g.world.breakables = [];
  g.world.pantins = [];
  g.enemies = []; g.bosses = []; g.fireZones = []; g.breakables = []; g.pantins = [];
  return g;
}
function simulate(world, flags, start, target, policy) {
  const g = traversalGame(world, flags);
  H.place(g, start);
  const p = g.player;
  const dir = S.norm(target.x - start.x, target.z - start.z);
  const events = [];
  let maxY = p.y;
  let doubled = false;
  if (S.collides(g.world, p.x, p.z, p.y) || inHazard(g.world, p)) {
    return { ok: false, reason: 'départ invalide', maxY: maxY, doubled: doubled };
  }
  for (let i = 0; i < 180; i += 1) {
    const overTarget = S.insideRect(p.x, p.z, target);
    const input = {
      moveX: overTarget ? 0 : dir.x, moveZ: overTarget ? 0 : dir.z,
      jumpPressed: !policy.walk && (i === 0 || i === policy.second),
      dashPressed: i === (policy.dash === undefined ? -1 : policy.dash)
    };
    S.updateGame(g, input, 1 / 60, events);
    maxY = Math.max(maxY, p.y);
    if (events.some(function (e) { return e.type === 'doubleJump'; })) doubled = true;
    if (p.dead || events.some(function (e) { return e.type === 'death' || e.type === 'fallRecovered'; })) {
      return { ok: false, reason: 'chute ou hazard', frame: i, maxY: maxY, doubled: doubled,
        x: p.x, y: p.y, z: p.z };
    }
    if (i > 0 && p.grounded && S.insideRect(p.x, p.z, target) && Math.abs(p.y - target.y) < 0.0001) {
      return { ok: true, frame: i, maxY: maxY, doubled: doubled, x: p.x, y: p.y, z: p.z };
    }
  }
  return { ok: false, reason: 'cible non atteinte', maxY: maxY, doubled: doubled, x: p.x, y: p.y, z: p.z };
}
function edgeDistance(r, dir) {
  const tx = Math.abs(dir.x) > 0.00000001 ? (r.w / 2) / Math.abs(dir.x) : Infinity;
  const tz = Math.abs(dir.z) > 0.00000001 ? (r.d / 2) / Math.abs(dir.z) : Infinity;
  return Math.min(tx, tz);
}
function transitionStart(a, b, inset) {
  const dir = S.norm(b.x - a.x, b.z - a.z);
  const distance = edgeDistance(a, dir) - inset;
  return { x: a.x + dir.x * distance, y: a.y, z: a.z + dir.z * distance };
}
const SECOND_FRAMES = [1, 6, 12, 18, 22, 26, 30, 34, 38, 42];
const INSETS = [0.05, 0.5, 1, 1.5];
function findTransition(world, flags, a, b) {
  const walkStart = transitionStart(a, b, 0.05);
  const walk = simulate(world, flags, walkStart, b, { walk: true });
  if (walk.ok) return { ok: true, kind: 'marche', policy: { walk: true }, start: walkStart, result: walk, successes: 1 };
  const successes = [];
  for (let i = 0; i < INSETS.length; i += 1) {
    for (let j = 0; j < SECOND_FRAMES.length; j += 1) {
      const policy = { second: SECOND_FRAMES[j], dash: -1 };
      const start = transitionStart(a, b, INSETS[i]);
      const result = simulate(world, flags, start, b, policy);
      if (result.ok && result.doubled) {
        successes.push({ policy: policy, start: start, result: result, inset: INSETS[i] });
        if (successes.length >= 3) return { ok: true, kind: 'double saut', successes: successes.length,
          policy: policy, start: start, result: result };
      }
    }
  }
  if (successes.length) {
    return { ok: true, kind: 'double saut', successes: successes.length, policy: successes[0].policy,
      start: successes[0].start, result: successes[0].result };
  }
  /* Le dash reste une solution de secours, jamais une preuve de confort. */
  const dashFrames = [0, 6, 12, 18];
  const dashSeconds = [1, 12, 22, 30];
  for (let i = 0; i < 2; i += 1) {
    for (let d = 0; d < dashFrames.length; d += 1) {
      for (let s = 0; s < dashSeconds.length; s += 1) {
        const policy = { second: dashSeconds[s], dash: dashFrames[d] };
        const start = transitionStart(a, b, INSETS[i]);
        const result = simulate(world, flags, start, b, policy);
        if (result.ok) return { ok: true, kind: 'double saut et dash', successes: 1,
          policy: policy, start: start, result: result };
      }
    }
  }
  return { ok: false, kind: 'aucune', successes: 0, result: walk };
}
function findFirstAccess(world, flags, start, target) {
  const walk = simulate(world, flags, start, target, { walk: true });
  if (walk.ok) return { ok: true, kind: 'marche', policy: { walk: true }, result: walk, successes: 1 };
  let successes = 0;
  let first = null;
  for (let i = 0; i < SECOND_FRAMES.length; i += 1) {
    const policy = { second: SECOND_FRAMES[i], dash: -1 };
    const result = simulate(world, flags, start, target, policy);
    if (result.ok && result.doubled) {
      successes += 1;
      if (!first) first = { policy: policy, result: result };
    }
  }
  return first ? { ok: true, kind: 'double saut', policy: first.policy, result: first.result, successes: successes }
    : { ok: false, kind: 'aucune', successes: 0, result: walk };
}
function checkTransition(label, world, flags, a, b) {
  test(label, function () {
    const found = findTransition(world, flags, a, b);
    assert(found.ok, label + ' infranchissable : ' + JSON.stringify(found.result));
    measurements.push({ label: label, kind: found.kind, policies: found.successes, frame: found.result.frame });
  });
}
function checkFirstAccess(label, world, flags, pathStart, start, target) {
  test(label, function () {
    const path = R.findGroundPath(S, traversalGame(world, flags).world, pathStart, start, { step: 0.5 });
    assert(path.found, 'Point de départ inaccessible au sol : ' + path.reason);
    const found = findFirstAccess(world, flags, start, target);
    assert(found.ok, 'Première plateforme inaccessible : ' + JSON.stringify(found.result));
    measurements.push({ label: label, kind: found.kind, policies: found.successes, frame: found.result.frame });
  });
}

/* Régression du ancien snap ascendant : 0,77 m de saut simple ne doit pas
 * devenir 1,22 m en absorbant silencieusement le stepHeight de 0,45 m. */
const flat = H.flatWorld();
flat.platforms = [{ x: 0, z: -2, w: 3, d: 3, y: 0.9 }];
const flatStart = { x: 0, y: 0, z: 0 };
test('Plateforme de 0,9 m refusée au saut simple', function () {
  const result = simulate(flat, {}, flatStart, flat.platforms[0], { second: -1, dash: -1 });
  assert(!result.ok, 'Le saut simple a absorbé la plateforme');
  assert(result.maxY < 0.9, 'Le saut simple a matériellement dépassé 0,9 m : ' + result.maxY);
});
test('Plateforme de 0,9 m franchie au double saut', function () {
  const result = findFirstAccess(flat, {}, flatStart, flat.platforms[0]);
  assert(result.ok && result.result.doubled, JSON.stringify(result.result));
});
test('Ressaut de 0,4 m toujours franchissable en marchant', function () {
  const world = H.flatWorld();
  world.platforms = [{ x: 0, z: -2, w: 3, d: 3, y: 0.4 }];
  const result = simulate(world, {}, flatStart, world.platforms[0], { walk: true });
  assert(result.ok, JSON.stringify(result));
  near(result.y, 0.4, 0.0001);
});

const m3Open = { sanctuaryOpen: true, rite: true };
checkFirstAccess('M3 galerie : accès au sol puis première plateforme', M3, {}, { x: 0, y: 0, z: 28 },
  { x: -18, y: 0, z: 16 }, M3.platforms[0]);
checkFirstAccess('M3 sanctuaire : plateforme ouest', M3, m3Open, { x: 0, y: 0, z: -12 },
  { x: -7, y: 0, z: -22 }, M3.platforms[5]);
checkFirstAccess('M3 sanctuaire : plateforme est', M3, m3Open, { x: 0, y: 0, z: -12 },
  { x: 7, y: 0, z: -22 }, M3.platforms[6]);
for (let i = 0; i < 4; i += 1) {
  checkTransition('M3 galerie : plateforme ' + i + ' vers ' + (i + 1), M3, {}, M3.platforms[i], M3.platforms[i + 1]);
}

const m4Roofs = {
  cloche1: true, cloche2: true, cloche3: true, caserne: true,
  valveOpen: true, riverCrossed: true, aqueduc: true,
  barricadeBroken: true, marche: true, cleAbattoir: true, cathedrale: true,
  abattoirOpen: true, boucherDead: true, rite: true
};
checkFirstAccess('M4 caserne : accès au sol puis premier toit', M4, m4Roofs, { x: -28, y: 0, z: 10 },
  { x: -38, y: 0, z: 16 }, M4.platforms[0]);
checkFirstAccess('M4 marché : accès au sol puis premier toit', M4, m4Roofs, { x: 28, y: 0, z: -18 },
  { x: 26, y: 0, z: -24 }, M4.platforms[5]);
checkFirstAccess('M4 cathédrale : accès au sol puis premier toit', M4, m4Roofs, { x: -28, y: 0, z: -18 },
  { x: -28, y: 0, z: -26 }, M4.platforms[9]);
checkFirstAccess('M4 sortie abattoir : accès au sol puis premier toit', M4, m4Roofs, { x: 0, y: 0, z: -8 },
  { x: 12, y: 0, z: -26 }, M4.platforms[23]);

const groups = [
  { label: 'M4 toits caserne', indexes: [0, 1, 2, 3] },
  { label: 'M4 toits marché', indexes: [5, 6, 7, 8] },
  { label: 'M4 toits cathédrale-citerne', indexes: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22] },
  { label: 'M4 toits sortie', indexes: [23, 24, 25, 26, 27, 28, 29] }
];
groups.forEach(function (group) {
  for (let i = 1; i < group.indexes.length; i += 1) {
    const a = group.indexes[i - 1], b = group.indexes[i];
    checkTransition(group.label + ' : ' + a + ' vers ' + b, M4, m4Roofs, M4.platforms[a], M4.platforms[b]);
  }
});

test('Contre-test mur sud des toits : clef requise', function () {
  const a = M4.platforms[21], b = M4.platforms[22];
  const start = transitionStart(a, b, 0.5);
  const policy = { second: 1, dash: -1 };
  const open = simulate(M4, m4Roofs, start, b, policy);
  assert(open.ok, 'Passage ouvert inattendu : ' + JSON.stringify(open));
  const closedFlags = Object.assign({}, m4Roofs, { cleAbattoir: false });
  const closed = simulate(M4, closedFlags, start, b, policy);
  assert(!closed.ok, 'Le mur sud est franchissable sans la clef');
});
test('Contre-test mur est du marché : Boucher requis', function () {
  const a = M4.platforms[23], b = M4.platforms[24];
  const start = transitionStart(a, b, 0.5);
  const policy = { second: 1, dash: -1 };
  const open = simulate(M4, m4Roofs, start, b, policy);
  assert(open.ok, 'Passage ouvert inattendu : ' + JSON.stringify(open));
  const closedFlags = Object.assign({}, m4Roofs, { boucherDead: false });
  const closed = simulate(M4, closedFlags, start, b, policy);
  assert(!closed.ok, 'Le mur est est franchissable avant le Boucher');
});

const total = passed + failures.length;
failures.forEach(function (failure) { console.error('FAIL ' + failure.name + '\n  ' + failure.error.stack); });
console.log('RESULT ' + passed + '/' + total + ' traversal-controls passed, ' + failures.length + ' failed');
console.log('TRAVERSAL_LOGICIEL firstAccess=7 transitions=29 politiques=' + measurements.map(function (m) {
  return m.kind + ':' + m.policies;
}).join(','));
console.log(failures.length ? 'FAIL_LOGICIEL' : 'PASS_LOGICIEL_SEULEMENT : physique du noyau à 60 Hz, sans navigateur ni IA.');
if (failures.length) process.exitCode = 1;
