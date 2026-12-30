'use strict';

const S = require('../js/slice3-core.js');
const M3 = require('../js/mission-3-world.js');
const M4 = require('../../mission-4-50min/js/mission-4-world.js');
const Settings = require('../js/slice3-settings.js');

function quiet(g) {
  g.enemies.forEach(function (e) {
    e.aggro = 0;
    e.speed = 0;
    if (e.state === 'idle') e.attack = null;
  });
  return g;
}

function create(world, isolateAi) {
  const g = S.createGame(world.mission, world, { assist: false });
  return isolateAi === false ? g : quiet(g);
}

function flush(g, events, dt) {
  const out = events || [];
  S.updateGame(g, {}, dt === undefined ? 0.001 : dt, out);
  quiet(g);
  return out;
}

function tick(g, dt) {
  return flush(g, [], dt);
}

function place(g, pos) {
  const p = g.player;
  p.x = pos.x;
  p.y = pos.y || 0;
  p.z = pos.z;
  p.vy = 0;
  p.grounded = true;
  p.jumpsUsed = 0;
  p.dead = false;
  return p;
}

function interaction(g, id) {
  const it = (g.world.interactions || []).filter(function (candidate) { return candidate.id === id; })[0];
  if (!it) throw new Error('Interaction inconnue: ' + id);
  return it;
}

function placeAtInteraction(g, id) {
  const it = interaction(g, id);
  const pos = S.interactionPosition(g, it);
  place(g, pos);
  return it;
}

function use(g, id, withTick) {
  placeAtInteraction(g, id);
  const events = [];
  const ok = S.useInteraction(g, id, events);
  if (withTick !== false) flush(g, events);
  return { ok: ok, events: events };
}

function strike(g, target, kind) {
  const events = [];
  const dealt = S.damageTarget(g, target, 999, { kind: kind || 'sword', frontal: false, events: events });
  flush(g, events);
  return { dealt: dealt, events: events };
}

function breakBarricade(g) {
  place(g, { x: 18.4, y: 0, z: -18 });
  g.player.yaw = -Math.PI / 2;
  const events = [];
  for (let i = 0; i < 3; i += 1) {
    g.player.attackCooldown = 0;
    S.playerStrike(g, events);
  }
  flush(g, events);
  return events;
}

function completeApproach(g, id) {
  const interactionIds = { galerie: 'galerie-fresque', archive: 'archive-fresque', chaussee: 'chaussee-fresque' };
  return use(g, interactionIds[id]);
}

function completeQuarter(g, id) {
  if (id === 'caserne') {
    use(g, 'cloche-1');
    use(g, 'cloche-2');
    return use(g, 'cloche-3');
  }
  if (id === 'aqueduc') {
    use(g, 'vanne-aqueduc');
    place(g, { x: 28, y: 0, z: 0 });
    tick(g);
    return { ok: S.objectiveDone(g, 'aqueduc'), events: [] };
  }
  if (id === 'marche') {
    breakBarricade(g);
    return { ok: S.objectiveDone(g, 'marche'), events: [] };
  }
  if (id === 'cathedrale') return use(g, 'cle-abattoir');
  throw new Error('Quartier inconnu: ' + id);
}

function finishM3(g, order, onStep) {
  (order || ['galerie', 'archive', 'chaussee']).forEach(function (id) { completeApproach(g, id); });
  if (onStep) onStep('approches', g);
  if (!S.sanctuaryUnlocked(g)) throw new Error('Sanctuaire non déverrouillé');
  use(g, 'sanctuary-door');
  if (onStep) onStep('sanctuaire-ouvert', g);
  place(g, { x: 0, y: 0, z: -16 });
  tick(g);
  const boss = g.bosses.filter(function (b) { return b.type === 'gardien'; })[0];
  if (!boss || boss.dormant) throw new Error('Gardien non éveillé');
  boss.cooldown = 999;
  boss.state = 'idle';
  const events = [];
  S.damageTarget(g, boss, 100, { kind: 'sword', events: events });
  boss.chains.forEach(function (chain) {
    S.damageTarget(g, chain, chain.hp, { kind: 'sword', events: events });
  });
  S.damageTarget(g, boss, 475, { kind: 'sword', events: events });
  flush(g, events);
  if (!g.flags.gardienDead) throw new Error('Gardien non vaincu');
  if (onStep) onStep('gardien', g);
  use(g, 'autel-oeil');
  if (onStep) onStep('rite', g);
  const tutorial = g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; })[0];
  place(g, { x: tutorial.x, y: 0, z: tutorial.z - 1 });
  g.player.counterTime = 0.18;
  const counterEvents = [];
  S.receiveAttack(g, tutorial, {
    id: 'test-tutoriel', shape: 'melee', range: 2.5, damage: 18, counterable: true,
    originX: tutorial.x, originY: tutorial.y || 0, originZ: tutorial.z
  }, counterEvents);
  flush(g, counterEvents);
  if (onStep) onStep('tutoriel', g);
  use(g, 'inscription-sortie');
  if (onStep) onStep('sortie', g);
  if (!g.flags.mission3Complete) throw new Error('Mission 3 non terminée');
  return g;
}

function finishM4(g, order, withRovan, onStep) {
  (order || ['caserne', 'aqueduc', 'marche', 'cathedrale']).forEach(function (id) { completeQuarter(g, id); });
  if (onStep) onStep('quartiers', g);
  if (withRovan) {
    place(g, { x: 0, y: 0, z: 14 });
    tick(g);
    use(g, 'rovan-parler', false);
    S.finishDialogue(g, 'rovan', []);
    tick(g);
    if (onStep) onStep('rovan', g);
  }
  if (!S.abattoirUnlocked(g)) throw new Error('Abattoir non déverrouillé');
  use(g, 'abattoir-porte');
  if (onStep) onStep('abattoir-ouvert', g);
  place(g, { x: 0, y: 0, z: -23 });
  tick(g);
  const boss = g.bosses.filter(function (b) { return b.type === 'boucher'; })[0];
  if (!boss || boss.dormant) throw new Error('Boucher non éveillé');
  boss.cooldown = 999;
  boss.state = 'idle';
  const events = [];
  S.damageTarget(g, boss, 100, { kind: 'sword', events: events });
  for (let i = 0; i < 2; i += 1) {
    boss.state = 'idle';
    boss.stagger = 0;
    place(g, { x: boss.x, y: 0, z: boss.z - 2 });
    g.player.counterTime = 0.18;
    g.player.counterRecovery = 0;
    S.receiveAttack(g, boss, {
      id: 'test-chaine-' + i, shape: 'melee', range: 3.4, damage: 18, counterable: true,
      originX: boss.x, originY: boss.y || 0, originZ: boss.z
    }, events);
    g.time += 1;
  }
  if (!boss.nodeExposed) throw new Error('Nœud non exposé');
  S.damageTarget(g, boss, 625, { kind: 'sword', events: events });
  flush(g, events);
  if (!g.flags.boucherDead) throw new Error('Boucher non vaincu');
  if (onStep) onStep('boucher', g);
  use(g, 'citerne-rite');
  if (onStep) onStep('rite', g);
  use(g, 'sortie-cite');
  if (onStep) onStep('sortie', g);
  if (!g.flags.mission4Complete) throw new Error('Mission 4 non terminée');
  return g;
}

function permutations(values) {
  if (values.length <= 1) return [values.slice()];
  const result = [];
  values.forEach(function (value, index) {
    const rest = values.slice(0, index).concat(values.slice(index + 1));
    permutations(rest).forEach(function (tail) { result.push([value].concat(tail)); });
  });
  return result;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function flatWorld() {
  return {
    mission: 3,
    spawn: { x: 0, y: 0, z: 0 },
    checkpoints: [{ id: 'start', x: 0, y: 0, z: 0 }],
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    defaultGroundY: 0,
    killY: -12,
    colliders: [], platforms: [], groundZones: [], hazards: [],
    objectives: [], enemySpawns: [], interactions: [], rules: [], saveFlags: [],
    startingCaps: { dash: true, run: true, doubleJump: true, counter: true, combo: true, attackSpeed: false }
  };
}

module.exports = {
  S: S, M3: M3, M4: M4, Settings: Settings,
  quiet: quiet, create: create, tick: tick, flush: flush, place: place,
  interaction: interaction, placeAtInteraction: placeAtInteraction, use: use,
  strike: strike, breakBarricade: breakBarricade,
  completeApproach: completeApproach, completeQuarter: completeQuarter,
  finishM3: finishM3, finishM4: finishM4,
  permutations: permutations, clone: clone, flatWorld: flatWorld
};
