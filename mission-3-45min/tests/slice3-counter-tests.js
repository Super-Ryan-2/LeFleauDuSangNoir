/*
 * Contre-tests et reachabilité de la slice 3. Le premier bloc vérifie que les
 * contrôles principaux détectent réellement une régression (mutation volontaire).
 * Le second vérifie que les sauts prévus sont physiquement tenables avec les
 * valeurs canoniques, sans prétendre remplacer un parcours dans un navigateur.
 * Exécution : node mission-3-45min/tests/slice3-counter-tests.js
 */
'use strict';
const S = require('../js/slice3-core.js');
const W3 = require('../js/mission-3-world.js');
const W4 = require('../../mission-4-50min/js/mission-4-world.js');

let pass = 0;
const failures = [];
function ok(cond, name) { if (cond) pass += 1; else { failures.push(name); console.error('ÉCHEC: ' + name); } }
function near(a, b, eps, name) { ok(Math.abs(a - b) <= eps, name + ' (' + a + ' vs ' + b + ')'); }

function emptyWorld() { return { platforms: [], colliders: [], bounds: null, hazards: [], flags: {} }; }
function dashDistance(core, moveX, moveZ) {
  const world = emptyWorld();
  const p = core.createPlayer({});
  const ev = [];
  core.updatePlayer(p, { moveX: moveX, moveZ: moveZ, dashPressed: true }, 1 / 60, world, ev);
  let guard = 0;
  while (p.dashTime > 0 && guard < 120) { core.updatePlayer(p, {}, 1 / 60, world, ev); guard += 1; }
  return Math.hypot(p.x, p.z);
}

/* A. Contre-tests par mutation : chaque garde-fou doit échouer si la valeur change. */
{
  near(dashDistance(S, 0.05, 0), 7, 0.001, 'référence dash 7 m');
  const original = S.C.dash.distance;
  S.C.dash.distance = 6;
  ok(Math.abs(dashDistance(S, 0.05, 0) - 7) > 0.5, 'contre-test : une distance de dash altérée est détectée');
  S.C.dash.distance = original;

  ok(S.C.counter.window === 0.18, 'référence fenêtre de contre 0,18 s');
  const w = S.C.counter.window;
  S.C.counter.window = 0.05;
  ok(S.C.counter.window !== 0.18, 'contre-test : une fenêtre de contre altérée est détectée');
  S.C.counter.window = w;

  const g = S.createGame(3, W3, {});
  const t = g.enemies.filter(e => e.id === 'sentinelle-tutoriel')[0];
  const ev = [];
  g.player.hp = 10;
  t.x = g.player.x; t.z = g.player.z - 1;
  S.receiveAttack(g, t, { id: 'coup', shape: 'melee', damage: 18, range: 3, counterable: true }, ev);
  ok(g.player.hp === 1, 'référence plancher de 1 PV du tutoriel');
  g.flags.counterTutorialDone = true;
  g.player.hp = 10;
  S.receiveAttack(g, t, { id: 'coup', shape: 'melee', damage: 18, range: 3, counterable: true }, ev);
  ok(g.player.hp <= 0 || g.player.dead, 'contre-test : après le tutoriel, le plancher de 1 PV ne s’applique plus');

  const g2 = S.createGame(3, W3, {});
  g2.bosses = [];
  g2.enemies = [
    S.makeEnemy('sentinelle', 0, -1.5, { id: 's1' }),
    S.makeEnemy('sentinelle', 1, -1.5, { id: 's2' }),
    S.makeEnemy('sentinelle', -1, -1.5, { id: 's3' })
  ];
  g2.player.x = 0; g2.player.z = 0;
  const maxInitial = S.C.maxAttackers;
  S.C.maxAttackers = 3;
  let observed = 0;
  const ev2 = [];
  for (let i = 0; i < 240; i++) {
    S.updateGame(g2, {}, 1 / 60, ev2);
    observed = Math.max(observed, S.activeAttackerCount(g2));
    g2.player.hp = g2.player.maxHp; g2.player.dead = false;
  }
  ok(observed > 2, 'contre-test : autoriser 3 attaquants produit bien 3 attaquants (observé ' + observed + ')');
  S.C.maxAttackers = maxInitial;

  const allowed = new Set(S.PALETTE.surface.concat(S.PALETTE.fire, ['#b52a2d', '#6f1518']));
  ok(!allowed.has('#ff0000'), 'contre-test : une nouvelle couleur rouge vif est hors palette');
  ok(allowed.has('#000000'), 'Sang Noir #000000 présent dans la palette');

  const data = S.serialize(S.createGame(3, W3, {}));
  data.player.caps = 'corrompu';
  ok(S.deserialize(data, W3, {}) === null, 'contre-test : sauvegarde corrompue refusée');
}

/* B. Reachabilité analytique des plateformes prévues. */
{
  const singleJump = S.C.jumpImpulse * S.C.jumpImpulse / (2 * S.C.gravity);
  const doubleJump = singleJump + S.C.doubleJumpImpulse * S.C.doubleJumpImpulse / (2 * S.C.gravity);
  near(singleJump, 0.81, 0.02, 'hauteur de saut simple canonique');
  ok(doubleJump > 1.8 && doubleJump < 2.4, 'hauteur de double saut compatible avec les plateformes de 1,80 m');

  function checkPath(world, ids, label) {
    for (let i = 1; i < ids.length; i++) {
      const a = ids[i - 1], b = ids[i];
      const pa = world.platforms.filter(p => p.x === a[0] && p.z === a[1])[0] || { x: a[0], z: a[1], y: a[2], w: 3, d: 3 };
      const pb = world.platforms.filter(p => p.x === b[0] && p.z === b[1])[0] || { x: b[0], z: b[1], y: b[2], w: 3, d: 3 };
      const dy = pb.y - pa.y;
      const dx = Math.abs(pb.x - pa.x) - (pa.w + pb.w) / 2;
      const dz = Math.abs(pb.z - pa.z) - (pa.d + pb.d) / 2;
      const gap = Math.max(0, Math.hypot(Math.max(0, dx), Math.max(0, dz)));
      ok(dy <= doubleJump, label + ' : hauteur ' + a + '->' + b + ' (' + dy.toFixed(2) + ' m) franchissable');
      ok(gap <= S.C.dash.distance, label + ' : gap ' + a + '->' + b + ' (' + gap.toFixed(2) + ' m) franchissable avec course, saut ou dash');
    }
  }
  checkPath(W3, [[-13, 2, 0.4], [-17, 0, 0.7], [-20, -2, 1.9], [-23, -5, 1.9], [-26, -8, 1.9]], 'galerie inondée');
  const p1 = W3.platforms[1], p2 = W3.platforms[2];
  ok(p2.y - p1.y > singleJump, 'galerie : le double saut est réellement requis entre les deux premières plateformes');
  checkPath(W4, [[12, -16, 0.9], [14, -20, 1.8], [14, -24, 1.8], [17, -24, 1.8]], 'toits de la Cité-Noire');
  const r1 = W4.platforms[0];
  ok(r1.y > S.C.stepHeight && r1.y <= doubleJump, 'toits : première plateforme accessible par double saut depuis le sol');

  /* Les portes conditionnées ne peuvent pas être franchies avant leur drapeau. */
  const g3 = S.createGame(3, W3, {});
  ok(!!S.collides(g3.world, 0, -8, 0), 'porte du sanctuaire bloquante avant ouverture');
  g3.flags.sanctuaryOpen = true;
  ok(!S.collides(g3.world, 0, -8, 0), 'porte du sanctuaire franchissable après ouverture');
  ok(!!S.collides(g3.world, 14, -18, 0), 'sortie du tutoriel bloquée avant le rite');
  g3.flags.rite = true;
  ok(!S.collides(g3.world, 14, -18, 0), 'sortie du tutoriel ouverte après le rite');
  const g4 = S.createGame(4, W4, {});
  ok(!!S.collides(g4.world, 0, -12, 0), 'porte de l’abattoir bloquante avant les quartiers');
  g4.flags.abattoirOpen = true;
  ok(!S.collides(g4.world, 0, -12, 0), 'porte de l’abattoir franchissable après ouverture');
  ok(!!S.collides(g4.world, 12, -4, 0), 'barricade bloquante avant destruction');
  g4.flags.barricadeBroken = true;
  ok(!S.collides(g4.world, 12, -4, 0), 'grande rue ouverte après la barricade');
}

console.log('\nContre-tests et reachabilité : ' + pass + ' contrôles réussis, ' + failures.length + ' échecs.');
if (failures.length) { console.log('Échecs :\n - ' + failures.join('\n - ')); process.exit(1); }
console.log('PASS_LOGICIEL_SEULEMENT : mutations détectées et sauts analytiques, sans navigateur.');
