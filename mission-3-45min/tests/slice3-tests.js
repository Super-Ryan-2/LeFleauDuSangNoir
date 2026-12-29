/*
 * Tests Node de la slice 3 (noyau pur + données des deux mondes).
 * Ces tests sont logiciels : ils ne valident ni le rendu WebGL, ni le navigateur,
 * ni l'audio perçu, ni l'équilibrage, ni une durée humaine.
 * Exécution : node mission-3-45min/tests/slice3-tests.js
 */
'use strict';
const path = require('path');
const S = require('../js/slice3-core.js');
const W3 = require('../js/mission-3-world.js');
const W4 = require('../../mission-4-50min/js/mission-4-world.js');

let pass = 0;
const failures = [];
function ok(condition, name) {
  if (condition) { pass += 1; } else { failures.push(name); console.error('ÉCHEC: ' + name); }
}
function eq(a, b, name) { ok(a === b, name + ' (attendu ' + b + ', obtenu ' + a + ')'); }
function near(a, b, eps, name) { ok(Math.abs(a - b) <= eps, name + ' (attendu ~' + b + ', obtenu ' + a + ')'); }

function emptyWorld() {
  return { platforms: [], colliders: [], bounds: null, hazards: [], flags: {} };
}
function stepPlayer(p, input, world, seconds, events, dt) {
  dt = dt || 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    const current = Object.assign({}, input);
    if (i > 0) { current.dashPressed = false; current.jumpPressed = false; current.attackPressed = false; current.counterPressed = false; current.healPressed = false; }
    S.updatePlayer(p, current, dt, world, events);
  }
}

/* 1. Dash : 7 m quoi que soit la magnitude ou la diagonale de l'entrée. */
{
  const world = emptyWorld();
  function dashOnce(moveX, moveZ) {
    const p = S.createPlayer({});
    const ev = [];
    S.updatePlayer(p, { moveX: moveX, moveZ: moveZ, dashPressed: true }, 1 / 60, world, ev);
    let guard = 0;
    while (p.dashTime > 0 && guard < 120) { S.updatePlayer(p, {}, 1 / 60, world, ev); guard += 1; }
    return { p: p, ev: ev };
  }
  const d1 = dashOnce(0.05, 0);
  const p1 = d1.p, ev1 = d1.ev;
  near(Math.hypot(p1.x, p1.z), 7, 0.001, 'dash entrée analogique partielle conserve 7 m');
  const d2 = dashOnce(1, 1);
  const p2 = d2.p, ev2 = d2.ev;
  near(Math.hypot(p2.x, p2.z), 7, 0.001, 'dash diagonal normalisé conserve 7 m');
  near(Math.abs(p2.x) - Math.abs(p2.z), 0, 0.001, 'dash diagonal à 45 degrés');
  ok(ev2.some(e => e.type === 'dash'), 'événement dash émis');
  ok(p2.dashRecovery > 0.4, 'récupération du dash active après le dash');
  const x = p2.x, z = p2.z;
  stepPlayer(p2, { moveX: 1, moveZ: 0, dashPressed: true }, world, 0.1, ev2);
  near(Math.hypot(p2.x - x, p2.z - z), 0.1 * S.C.runSpeed, 0.05, 'second dash refusé pendant la récupération');
}

/* 2. Sauts : hauteur simple, double saut unique, pas de triple saut. */
{
  const world = emptyWorld();
  const p = S.createPlayer({});
  const ev = [];
  let maxY = 0;
  stepPlayer(p, { jumpPressed: true }, world, 0.01, ev);
  for (let i = 0; i < 120; i++) { S.updatePlayer(p, {}, 1 / 60, world, ev); maxY = Math.max(maxY, p.y); }
  near(maxY, 0.81, 0.05, 'saut simple ≈ 0,81 m');
  const p2 = S.createPlayer({});
  const ev2 = [];
  S.updatePlayer(p2, { jumpPressed: true }, 1 / 60, world, ev2);
  for (let i = 0; i < 20; i++) S.updatePlayer(p2, {}, 1 / 60, world, ev2);
  S.updatePlayer(p2, { jumpPressed: true }, 1 / 60, world, ev2);
  eq(p2.jumpsUsed, 2, 'double saut consommé en vol');
  let maxY2 = p2.y;
  for (let i = 0; i < 30; i++) { S.updatePlayer(p2, { jumpPressed: i === 5 }, 1 / 60, world, ev2); maxY2 = Math.max(maxY2, p2.y); }
  eq(p2.jumpsUsed, 2, 'pas de triple saut');
  ok(maxY2 > 1.8, 'double saut au-dessus de 1,80 m');
  ok(!ev2.some(e => e.type === 'doubleJump' && ev2.indexOf(e) !== ev2.findIndex(x => x.type === 'doubleJump')), 'un seul double saut');
}

/* 3. Épée : arc, portée, cooldown, combo. */
{
  const g = S.createGame(3, W3, {});
  g.enemies = [];
  g.bosses = [];
  const p = g.player;
  p.x = 0; p.z = 0; p.yaw = 0; /* regard vers -z */
  const target = S.makeEnemy('sentinelle', 0, -1.8, { id: 'cible' });
  target.state = 'idle'; target.aggro = 0;
  g.enemies.push(target);
  const ev = [];
  const hit = S.playerStrike(g, ev);
  eq(hit.hits.length, 1, 'épée touche une cible dans l’arc');
  eq(target.hp, 100, 'épée inflige 20 dégâts (bouclier frontal : choix de travail)');
  const behind = S.makeEnemy('traqueur', 0, 1.8, { id: 'derriere' });
  behind.aggro = 0;
  g.enemies.push(behind);
  const hpBefore = behind.hp;
  p.attackCooldown = 0;
  S.playerStrike(g, ev);
  eq(behind.hp, hpBefore, 'épée ne touche pas une cible dans le dos du joueur');
  p.attackCooldown = 0;
  const instant = S.playerStrike(g, ev);
  ok(instant === null || p.attackCooldown > 0, 'cooldown épée appliqué');
  p.attackCooldown = 0.65;
  eq(S.playerStrike(g, ev), null, 'frappe refusée pendant le cooldown de 0,65 s');

  /* Combo de Sang. */
  const g2 = S.createGame(4, W4, {});
  g2.enemies = []; g2.bosses = []; g2.breakables = [];
  const p2 = g2.player;
  p2.caps.combo = true;
  p2.x = 0; p2.z = 0; p2.yaw = 0;
  const dummy = S.makeEnemy('rodeur', 0, -1.5, { id: 'sac', hp: 5000 });
  dummy.aggro = 0; dummy.state = 'idle';
  g2.enemies.push(dummy);
  const ev2 = [];
  const d1 = S.playerStrike(g2, ev2);
  eq(d1.damage, 18, 'combo coup 1 : 18 dégâts');
  near(p2.attackCooldown, 0.38, 0.001, 'cadence combo 0,38 s');
  p2.attackCooldown = 0; p2.comboTimer = 0.2;
  const d2 = S.playerStrike(g2, ev2);
  eq(d2.damage, 18, 'combo coup 2 : 18 dégâts');
  p2.attackCooldown = 0; p2.comboTimer = 0.2;
  const hpBefore3 = dummy.hp;
  const xBefore = dummy.x, zBefore = dummy.z;
  const d3 = S.playerStrike(g2, ev2);
  eq(d3.damage, 32, 'combo coup 3 : 32 dégâts');
  eq(hpBefore3 - dummy.hp, 32, 'coup 3 appliqué à la cible');
  ok(ev2.some(e => e.type === 'knockback'), 'projection au troisième coup');
  ok(Math.hypot(dummy.x - xBefore, dummy.z - zBefore) >= 1.9, 'projection de 2 m');
  /* Mémoire d'entrée : au-delà de 0,38 + 0,18 s, la séquence recommence. */
  p2.attackCooldown = 0; p2.comboTimer = 0.38 + 0.18 + 0.05; p2.comboActive = true; p2.comboIndex = 1;
  const d4 = S.playerStrike(g2, ev2);
  eq(d4.damage, 18, 'séquence réinitialisée hors mémoire d’entrée');
  /* Dash : pas d'annulation après le premier coup, annulation après le deuxième. */
  const g3 = S.createGame(4, W4, {});
  g3.enemies = []; g3.bosses = []; g3.breakables = [];
  const p3 = g3.player; p3.caps.combo = true;
  const ev3 = [];
  S.playerStrike(g3, ev3);
  S.updatePlayer(p3, { dashPressed: true, moveX: 1 }, 1 / 60, g3.world, ev3);
  ok(!ev3.some(e => e.type === 'comboCancelled'), 'dash n’annule pas après le premier coup');
  p3.attackCooldown = 0; p3.comboTimer = 0.2; p3.dashRecovery = 0; p3.dashTime = 0;
  S.playerStrike(g3, ev3);
  S.updatePlayer(p3, { dashPressed: true, moveX: 1 }, 1 / 60, g3.world, ev3);
  ok(ev3.some(e => e.type === 'comboCancelled'), 'dash annule après le deuxième coup');
}

/* 4. Contre parfait : réussite, échec, attaque impossible à contrer, accessibilité. */
{
  const g = S.createGame(4, W4, {});
  g.enemies = []; g.bosses = []; g.breakables = [];
  const p = g.player;
  p.caps.counter = true;
  const e = S.makeEnemy('sentinelle', 0, -1.5, { id: 'attaquant' });
  g.enemies.push(e);
  p.x = 0; p.z = 0;
  const ev = [];
  const attack = { id: 'coup', shape: 'melee', damage: 18, range: 2.4, counterable: true, signal: 'counter' };
  S.updatePlayer(p, { counterPressed: true }, 1 / 60, g.world, ev);
  ok(p.counterTime > 0, 'fenêtre de contre ouverte');
  near(p.counterTime, S.C.counter.window, 0.02, 'fenêtre canonique 0,18 s');
  const result = S.receiveAttack(g, e, attack, ev);
  eq(result, 'countered', 'attaque contrée');
  eq(p.hp, p.maxHp, 'aucun dégât sur un contre réussi');
  near(e.stagger, S.C.counter.staggerEnemy, 0.001, 'ennemi étourdi 1,20 s');
  ok(p.counterAttackTimer > 0, 'contre-attaque disponible');
  p.attackCooldown = 0;
  p.x = 0; p.z = 0; p.yaw = 0;
  const hpBefore = e.hp;
  const strike = S.playerStrike(g, ev);
  eq(strike.kind, 'counterAttack', 'contre-attaque spéciale');
  ok(hpBefore - e.hp >= 40, 'contre-attaque de 40 dégâts (bouclier étourdi)');

  const g2 = S.createGame(4, W4, {});
  g2.enemies = []; g2.bosses = []; g2.breakables = [];
  const p2 = g2.player; p2.caps.counter = true;
  p2.x = 0; p2.z = 0;
  const ev2 = [];
  S.updatePlayer(p2, { counterPressed: true }, 1 / 60, g2.world, ev2);
  let failChecked = false;
  for (let i = 0; i < 30; i++) {
    S.updatePlayer(p2, {}, 1 / 60, g2.world, ev2);
    if (!failChecked && ev2.some(e2 => e2.type === 'counterFail')) {
      near(p2.counterRecovery, S.C.counter.failRecovery, 0.02, 'récupération d’échec 0,45 s');
      failChecked = true;
    }
  }
  ok(ev2.some(e2 => e2.type === 'counterFail'), 'échec du contre signalé');
  const e2 = S.makeEnemy('traqueur', 0, -1.5, { id: 'a2' });
  p2.x = 0; p2.z = 0; p2.counterRecovery = 0; p2.counterTime = 0;
  const red = { id: 'rouge', shape: 'melee', damage: 18, range: 2.4, counterable: false, signal: 'dodge' };
  S.updatePlayer(p2, { counterPressed: true }, 1 / 60, g2.world, ev2);
  p2.counterRecovery = 0;
  S.updatePlayer(p2, { counterPressed: true }, 1 / 60, g2.world, ev2);
  const r2 = S.receiveAttack(g2, e2, red, ev2);
  eq(r2, 'hit', 'attaque à symbole brisé rouge impossible à contrer');
  ok(p2.hp < p2.maxHp, 'dégâts subis malgré le contre sur attaque rouge');

  const g3 = S.createGame(4, W4, { assist: true });
  g3.enemies = []; g3.bosses = []; g3.breakables = [];
  g3.options.assist = true;
  const p3 = g3.player; p3.caps.counter = true;
  p3.x = 0; p3.z = 0;
  const ev3 = [];
  S.updatePlayer(p3, { counterPressed: true, assist: true }, 1 / 60, g3.world, ev3);
  near(p3.counterTime, S.C.counter.assistWindow, 0.02, 'option accessibilité : fenêtre 0,25 s');
  const e3 = S.makeEnemy('traqueur', 0, -1.5, { id: 'a3' });
  const r3 = S.receiveAttack(g3, e3, { id: 'x', shape: 'melee', damage: 20, range: 2.4, counterable: false }, ev3);
  eq(r3, 'hit', 'attaque non contrée avec accessibilité');
  eq(p3.maxHp - p3.hp, 16, 'dégâts ennemis réduits de 20 % avec accessibilité');
}

/* 5. Tutoriel de la Sentinelle : plancher de 1 PV puis validation par le contre. */
{
  const g = S.createGame(3, W3, {});
  const t = g.enemies.filter(e => e.id === 'sentinelle-tutoriel')[0];
  ok(!!t && t.tutorial, 'Sentinelle de tutoriel présente');
  const ev = [];
  g.player.hp = 10;
  const atk = { id: 'coup', shape: 'melee', damage: 18, range: 3, counterable: true };
  t.x = g.player.x; t.z = g.player.z - 1.5;
  S.receiveAttack(g, t, atk, ev);
  eq(g.player.hp, 1, 'vie plancher à 1 PV tant que le tutoriel n’est pas réussi');
  g.player.caps.counter = true;
  S.updatePlayer(g.player, { counterPressed: true }, 1 / 60, g.world, ev);
  const r = S.receiveAttack(g, t, atk, ev);
  eq(r, 'countered', 'contre du tutoriel réussi');
  eq(g.flags.counterTutorialDone, true, 'drapeau tutoriel validé');
  S.updateGame(g, {}, 1 / 60, ev);
  ok(g.objectives.filter(o => o.id === 'tutoriel')[0].done, 'objectif tutoriel complété par la règle');
}

/* 6.Groupes : deux attaquants maximum, interruption du Choriste, bonds espacés. */
{
  const g = S.createGame(3, W3, {});
  g.bosses = [];
  g.enemies = [
    S.makeEnemy('sentinelle', 0, -1.5, { id: 's1' }),
    S.makeEnemy('sentinelle', 1, -1.5, { id: 's2' }),
    S.makeEnemy('sentinelle', -1, -1.5, { id: 's3' })
  ];
  g.player.x = 0; g.player.z = 0;
  let maxAttackers = 0;
  const ev = [];
  for (let i = 0; i < 240; i++) {
    S.updateGame(g, {}, 1 / 60, ev);
    maxAttackers = Math.max(maxAttackers, S.activeAttackerCount(g));
    g.player.hp = g.player.maxHp; g.player.dead = false;
  }
  ok(maxAttackers <= 2, 'deux ennemis normaux maximum attaquent simultanément (max observé ' + maxAttackers + ')');
  ok(maxAttackers > 0, 'les ennemis attaquent réellement');

  const g2 = S.createGame(3, W3, {});
  g2.bosses = [];
  const cho = S.makeEnemy('choriste', 5, 5, { id: 'cho' });
  const hurt = S.makeEnemy('traqueur', 5, 6, { id: 'blesse' });
  hurt.hp = 10;
  g2.enemies = [cho, hurt];
  g2.player.x = 0; g2.player.z = 0;
  const ev2 = [];
  cho.state = 'heal'; cho.stateTime = 1;
  S.damageTarget(g2, cho, 20, { kind: 'sword', frontal: true, events: ev2 });
  eq(cho.interruptLock, S.C.choristeHealLock, 'interruption du soin : verrou de 3 s');
  ok(ev2.some(e => e.type === 'healInterrupted'), 'événement interruption du soin');
  eq(cho.state, 'chase', 'soin interrompu');

  const g3 = S.createGame(3, W3, {});
  g3.bosses = [];
  const t1 = S.makeEnemy('traqueur', 0, -2, { id: 't1' });
  t1.state = 'chase';
  g3.enemies = [t1];
  g3.player.x = 0; g3.player.z = 0;
  g3.lastTraqueurLeap = g3.time;
  const ev3 = [];
  S.updateEnemy(g3, t1, 1 / 60, ev3);
  eq(t1.state, 'chase', 'un Traqueur ne bondit pas à moins de 0,8 s du précédent');
}

/* 7. Gardien aux Deux Visages : chaînes, Œil, phases, absence de contre. */
{
  const g = S.createGame(3, W3, {});
  const b = g.bosses[0];
  eq(b.hp, 950, 'Gardien : 950 PV');
  eq(b.chains.length, 2, 'deux chaînes');
  ok(b.dormant, 'boss dormant avant les approches');
  ok(g.player.caps.counter === false, 'contre non acquis avant le rite');
  const ev = [];
  b.dormant = false;
  b.cooldown = 0;
  S.updateGardien(g, b, 1 / 60, ev);
  eq(b.attack.face, 'red', 'phase 1 : visage rouge uniquement');
  eq(b.attack.counterable, false, 'aucune attaque du Gardien n’est contrable');
  b.chains.forEach(ch => {
    S.damageTarget(g, ch, 20, { events: ev });
    S.damageTarget(g, ch, 20, { events: ev });
    S.damageTarget(g, ch, 20, { events: ev });
    ok(ch.broken, ch.id + ' brisée après 60 dégâts');
  });
  ok(b.eyeExposed, 'Œil exposé après les deux chaînes');
  near(b.doubleTimer, 6, 0.001, 'fenêtre de dégâts doublés de 6 s');
  const hpBefore = b.hp;
  S.damageTarget(g, b, 20, { events: ev });
  eq(hpBefore - b.hp, 40, 'dégâts doublés pendant la fenêtre');
  b.doubleTimer = 0;
  const hp2 = b.hp;
  S.damageTarget(g, b, 20, { events: ev });
  eq(hp2 - b.hp, 20, 'dégâts normaux après la fenêtre, chaînes non reforgées');
  ok(b.chains.every(ch => ch.broken), 'les chaînes ne se reforment pas');
  b.hp = b.maxHp * 0.6;
  eq(S.gardienPhase(b), 2, 'phase 2 à 65 %');
  b.hp = b.maxHp * 0.25;
  eq(S.gardienPhase(b), 3, 'phase 3 à 30 %');
  b.cooldown = 0; b.state = 'idle'; b.attackIndex = 1;
  const ev2 = [];
  S.updateGardien(g, b, 1 / 60, ev2);
  ok(['red', 'metal'].indexOf(b.attack.face) !== -1, 'phase 3 : attaques des deux visages');
  eq(b.chained, 1, 'phase 3 : deux attaques enchaînées');
}

/* 8. Progression mission 3 sans aucun kill requis. */
{
  const g = S.createGame(3, W3, {});
  const ev = [];
  S.useInteraction(g, 'galerie-fresque', ev);
  S.useInteraction(g, 'archive-fresque', ev);
  ok(S.sanctuaryUnlocked(g), 'sanctuaire ouvert après deux approches');
  ok(g.enemies.every(e => !e.dead), 'aucun ennemi tué pour ouvrir le sanctuaire');
  eq(S.useInteraction(g, 'sanctuary-door', ev), true, 'porte du sanctuaire utilisable');
  eq(g.flags.sanctuaryOpen, true, 'porte ouverte');
  const b = g.bosses[0];
  b.dormant = false;
  b.chains.forEach(ch => { ch.hp = 1; S.damageTarget(g, ch, 20, { events: ev }); });
  S.damageTarget(g, b, 5000, { events: ev });
  ok(b.dead, 'Gardien vaincu');
  S.updateGame(g, {}, 1 / 60, ev);
  ok(g.objectives.filter(o => o.id === 'gardien')[0].done, 'objectif Gardien complété');
  eq(S.useInteraction(g, 'autel-oeil', ev), true, 'rite utilisable après le boss');
  ok(g.player.caps.counter, 'contre parfait débloqué par le rite');
  ok(g.player.relics.indexOf('oeil-de-basalte') !== -1, 'Œil de basalte dans l’inventaire');
  ok(g.player.relics.indexOf('coeur-de-cendre') !== -1 && g.player.relics.indexOf('poumon-de-cire') !== -1, 'reliques précédentes conservées');
  S.applyRite(g, 'oeil-de-basalte', 'regard', 'counter', ev);
  eq(g.player.relics.filter(r => r === 'oeil-de-basalte').length, 1, 'pas de doublon de relique');
  /* Tutoriel puis inscription. */
  const t = g.enemies.filter(e => e.id === 'sentinelle-tutoriel')[0];
  t.x = g.player.x; t.z = g.player.z - 1;
  S.updatePlayer(g.player, { counterPressed: true }, 1 / 60, g.world, ev);
  S.receiveAttack(g, t, { id: 'coup', shape: 'melee', damage: 18, range: 3, counterable: true }, ev);
  S.updateGame(g, {}, 1 / 60, ev);
  eq(S.useInteraction(g, 'inscription-sortie', ev), true, 'inscription lisible après le tutoriel');
  ok(g.flags.mission3Complete, 'mission 3 terminée');
  ok(g.objectives.filter(o => o.id === 'traverser-cite-noire')[0].done, 'objectif Cité-Noire');
  /* Sauvegarde : aller-retour et refus d’une donnée invalide. */
  const data = S.serialize(g);
  const g2 = S.deserialize(JSON.parse(JSON.stringify(data)), W3, {});
  ok(!!g2, 'sauvegarde relue');
  eq(g2.player.caps.counter, true, 'capacité conservée par la sauvegarde');
  eq(g2.player.relics.length, g.player.relics.length, 'reliques conservées par la sauvegarde');
  eq(g2.objectives.filter(o => o.done).length, g.objectives.filter(o => o.done).length, 'objectifs conservés');
  eq(S.deserialize({ version: 99 }, W3, {}), null, 'version inconnue refusée');
  eq(S.deserialize({ version: 1, player: null }, W3, {}), null, 'donnée invalide refusée');
  const imported = S.importCampaign(data, W4, {});
  ok(!!imported, 'import de campagne vers la mission 4');
  eq(imported.player.caps.counter, true, 'contre conservé dans la mission 4');
  eq(imported.player.caps.combo, false, 'combo toujours verrouillé à l’arrivée');
  eq(imported.player.relics.length, 3, 'trois reliques importées');
}

/* 9. Chute dans l'eau : replacement sans mort ni reset des rencontres. */
{
  const g = S.createGame(3, W3, {});
  const ev = [];
  g.player.x = -21; g.player.z = -2; g.player.y = 0;
  const deaths = g.deaths;
  const enemyCount = g.enemies.length;
  S.updateGame(g, {}, 1 / 60, ev);
  ok(ev.some(e => e.type === 'fallRecovered'), 'chute dans l’eau récupérée');
  eq(g.deaths, deaths, 'aucune mort comptabilisée pour une chute');
  eq(g.enemies.length, enemyCount, 'rencontres non réinitialisées par une chute');
  near(g.player.x, g.checkpoint.x, 0.001, 'retour au checkpoint après chute');
}

/* 10. Mort contre un boss : reset du boss, reliques conservées. */
{
  const g = S.createGame(3, W3, {});
  const ev = [];
  const b = g.bosses[0];
  b.dormant = false;
  b.hp = 100;
  b.chains[0].broken = true;
  g.player.relics.push('oeil-de-basalte');
  g.player.hp = 1;
  g.player.dead = true;
  S.respawn(g, ev);
  eq(g.player.hp, g.player.maxHp, 'vie restaurée au respawn');
  eq(g.bosses[0].hp, 950, 'boss réinitialisé à pleine vie');
  ok(g.bosses[0].chains.every(ch => !ch.broken), 'chaînes réinitialisées avec le boss');
  ok(g.player.relics.indexOf('oeil-de-basalte') !== -1, 'reliques conservées après la mort');
  eq(g.player.fioles, S.C.startingFioles, 'fioles restaurées');
}

/* 11. Mission 4 : quartiers, Rovan, Boucher, rite, Combo, pantins. */
{
  const g = S.createGame(4, W4, {});
  const ev = [];
  eq(g.player.caps.counter, true, 'contre acquis en mission 4');
  eq(g.player.caps.combo, false, 'combo verrouillé avant le rite');
  S.useInteraction(g, 'cloche-1', ev);
  S.useInteraction(g, 'cloche-2', ev);
  S.useInteraction(g, 'cloche-3', ev);
  S.updateGame(g, {}, 1 / 60, ev);
  ok(g.flags.caserne, 'caserne terminée après trois cloches');
  ok(g.enemies.every(e => !e.dead), 'aucun kill requis pour la caserne');
  const bar = g.breakables[0];
  S.damageTarget(g, bar, 20, { events: ev });
  S.damageTarget(g, bar, 20, { events: ev });
  S.damageTarget(g, bar, 20, { events: ev });
  ok(bar.broken, 'barricade brisée par l’épée');
  S.updateGame(g, {}, 1 / 60, ev);
  ok(g.flags.marche, 'marché terminé après la barricade');
  ok(S.abattoirUnlocked(g), 'abattoir ouvert après deux quartiers');
  ok(S.rovanReady(g), 'Rovan apparaît après deux objectifs');
  eq(S.useInteraction(g, 'rovan-parler', ev), true, 'conversation de Rovan');
  ok(ev.some(e => e.type === 'dialogue' && e.id === 'rovan'), 'dialogue canonique de Rovan');
  ok(g.rovan.met && g.rovan.fled, 'Rovan rencontre puis fuit');
  ok(S.allTargets(g).every(t => t.id !== 'rovan-parler' && t.type !== 'rovan'), 'Rovan n’est jamais une cible');
  eq(S.useInteraction(g, 'abattoir-porte', ev), true, 'porte de l’abattoir');
  const b = g.bosses[0];
  eq(b.hp, 1250, 'Boucher : 1 250 PV');
  b.dormant = false;
  S.registerBoucherCounter(g, b, ev);
  eq(b.counterCount, 1, 'premier contre comptabilisé');
  ok(!b.nodeExposed, 'pas de fenêtre après un seul contre');
  S.registerBoucherCounter(g, b, ev);
  ok(b.nodeExposed, 'deux contres ouvrent le Nœud');
  near(b.windowTimer, 6, 0.001, 'fenêtre de 6 s');
  const hpBefore = b.hp;
  S.damageTarget(g, b, 20, { events: ev });
  eq(hpBefore - b.hp, 40, 'dégâts doublés pendant la fenêtre du Nœud');
  b.windowTimer = 0; b.nodeExposed = false;
  b.counterCount = 1; b.lastCounterTime = g.time - 13;
  S.updateBoucher(g, b, 1 / 60, ev);
  eq(b.counterCount, 0, 'compteur de contres réinitialisé après 12 s');
  /* Croc : une charge dans un croc ouvre aussi la fenêtre. */
  const b2 = S.makeBoucher(0, -24);
  const g2 = S.createGame(4, W4, {});
  g2.bosses = [b2];
  b2.dormant = false;
  b2.state = 'windup';
  b2.attack = { id: 'charge', shape: 'line', windup: 0.8, damage: 25, length: 9, width: 1.1, counterable: false, croc: true, dir: S.norm(-6 - 0, -26 + 24) };
  b2.stateTime = 0.0001;
  g2.player.x = 20; g2.player.z = 20; /* hors de la ligne */
  const ev2 = [];
  S.updateBoucher(g2, b2, 1 / 60, ev2);
  ok(ev2.some(e => e.type === 'crocHit'), 'charge stoppée par un croc');
  ok(b2.nodeExposed, 'croc ouvre la fenêtre du Nœud');
  /* Fin de mission. */
  S.damageTarget(g, b, 5000, { events: ev });
  S.updateGame(g, {}, 1 / 60, ev);
  ok(g.objectives.filter(o => o.id === 'boucher')[0].done, 'objectif Boucher');
  eq(S.useInteraction(g, 'citerne-rite', ev), true, 'rite de la citerne');
  ok(g.player.caps.combo, 'Combo de Sang débloqué');
  ok(g.player.relics.indexOf('noeud-de-chair') !== -1, 'Nœud de chair dans l’inventaire');
  eq(g.pantins.length, 3, 'trois pantins apparus après le rite');
  ok(g.enemies.some(e => e.id === 'sentinelle-combo'), 'Sentinelle de test du Combo apparue');
  const pantin = g.pantins[0];
  g.player.x = pantin.x; g.player.z = pantin.z + 1; g.player.yaw = 0;
  g.player.attackCooldown = 0;
  S.playerStrike(g, ev);
  eq(pantin.hits, 1, 'pantin touche par le Combo');
  eq(pantin.lastKind, 'combo1', 'premier coup du Combo sur pantin');
  eq(S.useInteraction(g, 'sortie-cite', ev), true, 'sortie de la Cité-Noire');
  ok(g.flags.mission4Complete, 'mission 4 terminée');
  ok(g.objectives.filter(o => o.id === 'entrer-palais')[0].done, 'objectif Palais de Gallia');
}

/* 12. Intégrité des données des deux mondes et palette. */
{
  [W3, W4].forEach(world => {
    const g = S.createGame(world.mission, world, {});
    ok(!S.collides(g.world, world.spawn.x, world.spawn.z, world.spawn.y || 0), world.id + ' : spawn hors collision');
    world.checkpoints.forEach(cp => {
      ok(!S.collides(g.world, cp.x, cp.z, cp.y || 0), world.id + ' : checkpoint ' + cp.id + ' hors collision');
    });
    world.interactions.forEach(it => {
      ok(!S.collides(g.world, it.x, it.z, it.y || 0), world.id + ' : interaction ' + it.id + ' hors collision');
      ok(!!world.handlers[it.id], world.id + ' : handler présent pour ' + it.id);
    });
    Object.keys(world.handlers).forEach(id => {
      ok(world.interactions.some(it => it.id === id), world.id + ' : interaction déclarée pour ' + id);
    });
    (world.rules || []).forEach(r => eq(typeof r, 'function', world.id + ' : règle fonction'));
    const dialogueIds = Object.keys(world.dialogues || {});
    ok(dialogueIds.length > 0, world.id + ' : dialogues présents');
    Object.keys(world.dialogueChoices || {}).forEach(id => {
      ok(!!world.dialogues[id], world.id + ' : choix rattaché à ' + id);
      world.dialogueChoices[id].forEach(c => {
        ok(c.dialogue === null || !!world.dialogues[c.dialogue], world.id + ' : branche ' + c.label + ' existante');
      });
    });
    /* Textes canoniques sensibles. */
    const allText = JSON.stringify(world.dialogues);
    if (world.mission === 3) {
      ok(allText.indexOf('Que le regard brise la chaîne.') !== -1, 'formule du Regard exacte');
      ok(allText.indexOf('Ce que le Porteur récupère, Gallia le perd.') !== -1, 'inscription de sortie exacte');
      ok(allText.indexOf('Le Porteur ne purifie pas. Il se souvient.') !== -1, 'inscription des fresques exacte');
      ok(allText.indexOf('Je le ferai. Mais je reviendrai.') !== -1, 'dialogue Lucian de la vision exact');
    } else {
      ok(allText.indexOf('Que la chair se souvienne.') !== -1, 'formule de la Chair exacte');
      ok(allText.indexOf('Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.') !== -1, 'phrase de Rovan exacte');
      ok(allText.indexOf('Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée.') !== -1, 'ordre royal exact');
    }
    ok(allText.indexOf('vous êtes Sir Lucian') === -1, world.id + ' : jamais « vous êtes Sir Lucian »');
    /* Palette : aucune couleur hors manifestes et signaux existants. */
    const allowed = new Set(S.PALETTE.surface.concat(S.PALETTE.fire, ['#b52a2d', '#6f1518', '#f05a44']));
    const colors = [];
    (world.colliders || []).forEach(c => colors.push(c.color));
    (world.props || []).forEach(p => colors.push(p.color));
    colors.filter(Boolean).forEach(c => ok(allowed.has(c), world.id + ' : couleur autorisée ' + c));
    (world.props || []).filter(p => p.kind === 'pantin').forEach(p => eq(p.color, '#000000', world.id + ' : pantin en Sang Noir strict'));
  });
  /* Les dialogues de Rovan ne proposent jamais de le tuer. */
  const rovanText = JSON.stringify(W4.dialogues.rovan.concat(W4.dialogues['rovan-branche']));
  ok(rovanText.indexOf('tuer') === -1 && rovanText.indexOf('Tue') === -1, 'aucune option pour tuer Rovan');
}

console.log('\nRésultat : ' + pass + ' contrôles réussis, ' + failures.length + ' échecs.');
if (failures.length) {
  console.log('Échecs :\n - ' + failures.join('\n - '));
  process.exit(1);
} else {
  console.log('PASS_LOGICIEL_SEULEMENT : noyau et données, sans navigateur ni WebGL.');
}
