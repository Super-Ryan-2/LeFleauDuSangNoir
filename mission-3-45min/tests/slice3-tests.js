'use strict';

const fs = require('fs');
const path = require('path');
const H = require('./slice3-test-helpers.js');
const R = require('./slice3-runtime-smoke.js');
const S = H.S;
const M3 = H.M3;
const M4 = H.M4;
const Settings = H.Settings;

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed += 1; } catch (error) { failures.push({ name: name, error: error }); }
}
function assert(value, message) { if (!value) throw new Error(message || 'Assertion fausse'); }
function eq(actual, expected, message) {
  if (!Object.is(actual, expected)) throw new Error((message || 'Valeur différente') + ' : ' + JSON.stringify(actual) + ' !== ' + JSON.stringify(expected));
}
function near(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > (tolerance === undefined ? 0.0001 : tolerance)) throw new Error((message || 'Valeur proche attendue') + ' : ' + actual + ' !== ' + expected);
}
function okUse(result, label) { assert(result.ok, (label || 'Interaction') + ' refusée'); }
function done(g, id) { return S.objectiveDone(g, id); }
function validRoundtrip(g, world, label) {
  const data = S.serialize(g);
  assert(S.validateSave(data, world), (label || 'Sauvegarde') + ' invalide');
  const restored = S.deserialize(H.clone(data), world, { assist: false });
  assert(restored, (label || 'Sauvegarde') + ' non désérialisée');
  assert(S.validateSave(S.serialize(restored), world), (label || 'Sauvegarde') + ' invalide après roundtrip');
  return restored;
}
function sourceFiles() {
  return [
    'mission-3-45min/js/slice3-core.js', 'mission-3-45min/js/slice3-settings.js',
    'mission-3-45min/js/slice3-audio.js', 'mission-3-45min/js/slice3-render.js', 'mission-3-45min/js/mission-3-world.js',
    'mission-3-45min/js/slice3-boot.js', 'mission-3-45min/css/slice3.css',
    'mission-4-50min/js/mission-4-world.js', 'mission-4-50min/js/slice3-boot.js',
    'LeFleauDuSangNoir-Mission3.html', 'LeFleauDuSangNoir-Mission4.html'
  ];
}
function simulateFrames(g, seconds, inputForFrame, dt) {
  const step = dt || 1 / 60;
  const count = Math.ceil(seconds / step);
  const events = [];
  for (let i = 0; i < count; i += 1) {
    const input = inputForFrame ? inputForFrame(i, i * step, g) : {};
    S.updateGame(g, input || {}, step, events);
    if (g.player.dead) break;
  }
  return events;
}
function createStartedRuntime(mission) {
  const rt = R.createRuntime(mission || 3);
  rt.elements['new-game'].click();
  rt.frame();
  return rt;
}
function mouseDown(rt, button) {
  const canvas = rt.elements.viewport.children[0];
  canvas.dispatch('mousedown', { button: button, preventDefault: function () {}, stopPropagation: function () {} });
}
function isolateRuntimeGame(rt) {
  const g = rt.app.getGame();
  g.world.enemySpawns = [];
  g.world.rules = [];
  g.world.hazards = [];
  g.world.fireZones = [];
  g.enemies = [];
  g.bosses = [];
  g.fireZones = [];
  return g;
}

/* Structure, canon et ressources statiques. */
test('M3 déclare trois approches, les catacombes optionnelles et le tutoriel', function () {
  eq(M3.requiredApproaches, 3);
  eq(M3.approachIds.join(','), 'galerie,archive,chaussee');
  eq(M3.objectives.filter(function (o) { return o.id === 'catacombes'; })[0].required, false);
  assert(M3.enemySpawns.some(function (s) { return s.opts && s.opts.tutorial; }));
  eq(M3.bossSpawn.type, 'gardien');
});
test('M4 déclare quatre quartiers, Rovan optionnel, six feux et trois pantins', function () {
  eq(M4.requiredQuarters, 4);
  eq(M4.quarterIds.join(','), 'caserne,aqueduc,marche,cathedrale');
  eq(M4.requiresRovanForAbattoir, false);
  eq(M4.fireZones.filter(function (z) { return z.minPhase === 1; }).length, 3);
  eq(M4.fireZones.filter(function (z) { return z.minPhase === 2; }).length, 3);
  eq(M4.pantins.length, 3);
  eq(M4.enemySpawns.filter(function (s) { return s.type === 'colosse'; }).length, 1);
});
test('Dialogue canonical de l’archive M3 conservé ligne par ligne', function () {
  const expected = [
    ['Le roi', 'Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.'],
    ['Le champion', 'Je n’abandonnerai pas mes hommes.'],
    ['Lucian', 'Le roi a parlé. Rend ton épée.'],
    ['Le champion', 'Alors souviens-toi de ce serment.'],
    ['Le roi', 'Scelle-le. Que Gallia oublie son nom.'],
    ['Lucian', 'Je le ferai. Mais je reviendrai.']
  ];
  const pages = M3.dialogues['fresque-archive'].filter(function (p) { return p.speaker; });
  eq(pages.length, expected.length);
  pages.forEach(function (page, i) { eq(page.speaker, expected[i][0]); eq(page.text, expected[i][1]); });
  assert(M3.dialogues['fresque-galerie'].some(function (p) { return p.text === 'Je reviendrai avec plus qu’une épée'; }));
  assert(M3.dialogues['fresque-chaussee'].some(function (p) { return p.text === 'Fermez les portes. Qu’ils apprennent à mourir sans nous'; }));
  assert(M3.dialogues['fresque-sanctuaire'].some(function (p) { return p.text === 'Pardonne-moi. Je crois encore pouvoir te sauver'; }));
});
test('Dialogue de base et branche de Rovan conservés', function () {
  const g = H.create(M4);
  g.rovan.quarter = 'caserne';
  const pages = M4.dialogues.rovan(g);
  eq(pages[0].provisional, true);
  const base = pages.slice(1).map(function (p) { return [p.speaker, p.text]; });
  const expected = [
    ['Rovan', 'Arrête. Pose ton épée.'], ['Joueur', 'Je cherche le Boucher.'],
    ['Rovan', 'Bien sûr. C’est ce que tu dis à chaque fois.'], ['Joueur', 'Tu me connais ?'],
    ['Rovan', 'Je sais qui tu n’es pas.'],
    ['Rovan', 'Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.'],
    ['Joueur', 'De qui parles-tu ?'],
    ['Rovan', 'Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.']
  ];
  eq(JSON.stringify(base), JSON.stringify(expected));
  eq(M4.dialogues['rovan-branche'][0].text, 'Le roi m’envoie');
  eq(M4.dialogues['rovan-branche'][1].text, 'Alors il a choisi de te perdre aussi.');
  eq(M4.dialogues['rovan-branche'][2].text, 'Cours au palais. Tu verras bien lequel de nous il attend.');
});
test('Textes provisoires explicitement étiquetés', function () {
  [M3, M4].forEach(function (world) {
    Object.keys(world.dialogues).forEach(function (id) {
      const source = world.dialogues[id];
      const pages = typeof source === 'function' ? source(H.create(world)) : source;
      pages.forEach(function (page) {
        if (/provisoire/i.test(page.text || '')) eq(page.provisional, true, id + ' doit être étiqueté');
      });
    });
  });
});
test('Palette des fichiers Slice incluse dans le manifeste DA', function () {
  const root = path.resolve(__dirname, '../..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/da-manifest.json'), 'utf8'));
  const allowed = new Set(JSON.stringify(manifest).match(/#[0-9a-fA-F]{6}/g) || []);
  sourceFiles().forEach(function (file) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    const colors = content.match(/#[0-9a-fA-F]{6}/g) || [];
    colors.forEach(function (color) { assert(allowed.has(color), file + ' utilise hors manifeste ' + color); });
    assert(!content.includes('—'), file + ' contient un em dash');
  });
});
test('Sang Noir strictement noir sur les props concernés', function () {
  [M3, M4].forEach(function (world) {
    world.props.forEach(function (p) {
      if (p.kind === 'pantin' || p.kind === 'fountain') eq(p.color, '#000000');
    });
  });
  eq(S.PALETTE.signals.black, '#000000');
  eq(S.COLORS, undefined);
});
test('Pages racines : identifiants DOM, scripts locaux et ordre de chargement', function () {
  const root = path.resolve(__dirname, '../..');
  const runtime = fs.readFileSync(path.join(root, 'mission-3-45min/js/slice3-render.js'), 'utf8');
  const referenced = new Set();
  const pattern = /(?:el|text)\('([a-zA-Z0-9-]+)'/g;
  let match;
  while ((match = pattern.exec(runtime))) referenced.add(match[1]);
  ['LeFleauDuSangNoir-Mission3.html', 'LeFleauDuSangNoir-Mission4.html'].forEach(function (file) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const ids = new Set();
    const idPattern = /id="([^"]+)"/g;
    while ((match = idPattern.exec(html))) {
      assert(!ids.has(match[1]), file + ' ID dupliqué ' + match[1]);
      ids.add(match[1]);
    }
    referenced.forEach(function (id) {
      if (id.slice(-1) === '-') return;
      assert(ids.has(id), file + ' ne contient pas #' + id);
    });
    ['assist', 'sound', 'shake', 'subtitles', 'subtitleBackground', 'objective', 'compass', 'invertY', 'mono'].forEach(function (key) {
      assert(ids.has('toggle-' + key), file + ' ne contient pas le toggle ' + key);
    });
    ['musicVolume', 'effectsVolume', 'ambienceVolume'].forEach(function (key) {
      assert(ids.has(key + '-input') && ids.has(key + '-value'), file + ' ne contient pas le réglage ' + key);
    });
    assert(ids.has('damage-indicator') && ids.has('heal-flash'), file + ' ne contient pas les retours visuels');
    const scripts = Array.from(html.matchAll(/<script src="([^"]+)"/g)).map(function (m) { return m[1]; });
    scripts.forEach(function (src) { assert(!/^https?:/.test(src), 'Script externe ' + src); });
    eq(scripts[0], 'mission-1-30min/js/three.r128.min.js');
    assert(scripts.indexOf('mission-3-45min/js/slice3-core.js') < scripts.indexOf('mission-3-45min/js/slice3-render.js'));
    assert(scripts.indexOf('mission-3-45min/js/slice3-settings.js') < scripts.indexOf('mission-3-45min/js/slice3-render.js'));
    assert(scripts.indexOf('mission-3-45min/js/slice3-audio.js') > 0, file + ' ne charge pas le module audio');
    assert(scripts.indexOf('mission-3-45min/js/slice3-audio.js') < scripts.indexOf('mission-3-45min/js/slice3-render.js'));
    assert(html.startsWith('<!DOCTYPE html>'), file + ' sans doctype');
    if (file.indexOf('Mission4') !== -1) {
      assert(scripts.indexOf('mission-3-45min/js/mission-3-world.js') < scripts.indexOf('mission-4-50min/js/mission-4-world.js'));
      assert(scripts.indexOf('mission-4-50min/js/mission-4-world.js') < scripts.indexOf('mission-3-45min/js/slice3-render.js'));
    }
  });
});

/* Progression complète et sauvegardes. */
test('Sauvegardes initiales M3 et M4 valides et roundtrip', function () {
  [M3, M4].forEach(function (world) { validRoundtrip(H.create(world), world, 'Initial M' + world.mission); });
});
test('M3 terminée sans kill normal, relique conservée et contre acquis', function () {
  const g = H.finishM3(H.create(M3));
  eq(g.defeatedEnemies.length, 0);
  assert(g.enemies.every(function (e) { return !e.dead; }));
  assert(done(g, 'rite') && done(g, 'tutoriel') && done(g, 'traverser-cite-noire'));
  eq(done(g, 'catacombes'), false);
  eq(g.player.caps.counter, true);
  assert(g.player.relics.includes('oeil-de-basalte'));
  assert(g.player.rites.includes('regard'));
  validRoundtrip(g, M3, 'M3 finale');
});
test('M3 terminée dans les six ordres des approches', function () {
  H.permutations(M3.approachIds).forEach(function (order) {
    const g = H.finishM3(H.create(M3), order);
    eq(g.defeatedEnemies.length, 0, order.join(','));
    validRoundtrip(g, M3, 'M3 ' + order.join(','));
  });
});
test('Catacombes M3 : fiole temporaire et mémoire survivent correctement au respawn', function () {
  const g = H.create(M3);
  okUse(H.use(g, 'catacombe-fiole'));
  eq(g.player.fioles, 3);
  eq(g.player.maxFioles, 2);
  okUse(H.use(g, 'catacombe-memoire'));
  assert(done(g, 'catacombes'));
  assert(g.flags.catacombMemoryRead);
  S.respawn(g, []);
  eq(g.player.fioles, 2);
  eq(g.flags.catacombFioleTaken, false);
  eq(g.flags.catacombMemoryRead, true);
  assert(done(g, 'catacombes'));
  okUse(H.use(g, 'catacombe-fiole'));
  eq(g.player.fioles, 3);
  validRoundtrip(g, M3, 'Catacombes');
});
test('M4 terminée sans Rovan et sans kill normal', function () {
  const g = H.finishM4(H.create(M4), null, false);
  eq(g.defeatedEnemies.length, 0);
  eq(g.flags.rovanDone, false);
  eq(done(g, 'rovan'), false);
  assert(done(g, 'rite') && done(g, 'entrer-palais'));
  eq(g.player.caps.combo, true);
  eq(g.player.caps.attackSpeed, true);
  assert(g.player.relics.includes('noeud-de-chair'));
  assert(g.player.rites.includes('chair'));
  validRoundtrip(g, M4, 'M4 finale sans Rovan');
});
test('M4 terminée dans les 24 ordres de quartiers', function () {
  H.permutations(M4.quarterIds).forEach(function (order) {
    const g = H.finishM4(H.create(M4), order, false);
    eq(g.defeatedEnemies.length, 0, order.join(','));
    validRoundtrip(g, M4, 'M4 ' + order.join(','));
  });
});
test('M4 avec conversation Rovan finalisée et sauvegarde valide', function () {
  const g = H.finishM4(H.create(M4), ['marche', 'cathedrale', 'caserne', 'aqueduc'], true);
  eq(g.flags.rovanDone, true);
  eq(g.rovan.met, true);
  eq(g.rovan.fled, true);
  assert(done(g, 'rovan'));
  assert(g.log.some(function (entry) { return entry.id === 'rovan'; }));
  validRoundtrip(g, M4, 'M4 avec Rovan');
});
test('Archives M4 débloquent le Palais sans terminer la sortie', function () {
  const g = H.create(M4);
  okUse(H.use(g, 'archives-caserne'));
  eq(g.flags.ordreLu, true);
  eq(g.flags.palaceObjective, true);
  eq(done(g, 'entrer-palais'), false);
  validRoundtrip(g, M4, 'Archives M4');
  H.finishM4(g);
  eq(done(g, 'entrer-palais'), true);
  eq(g.flags.sortieCite, true);
  validRoundtrip(g, M4, 'Sortie M4 après archives');
});
test('Colosse M4 optionnel : page et fiole sans kill, recharge après respawn', function () {
  const g = H.create(M4);
  g.player.fioles = 0;
  okUse(H.use(g, 'colosse-page'));
  okUse(H.use(g, 'egout-fiole'));
  eq(g.player.fioles, g.player.maxFioles);
  eq(g.defeatedEnemies.length, 0);
  assert(g.enemies.some(function (e) { return e.type === 'colosse' && !e.dead; }));
  S.respawn(g, []);
  eq(g.flags.colossePageRead, true);
  eq(g.flags.sewerFioleTaken, false);
  g.player.fioles = 0;
  okUse(H.use(g, 'egout-fiole'));
  eq(g.player.fioles, g.player.maxFioles);
});
test('Import M3 vers M4 strict et reliques réelles conservées', function () {
  const incomplete = S.serialize(H.create(M3));
  eq(S.importCampaign(incomplete, M4, { assist: false }, M3), null);
  const complete = S.serialize(H.finishM3(H.create(M3)));
  const imported = S.importCampaign(H.clone(complete), M4, { assist: false }, M3);
  assert(imported);
  eq(imported.flags.campaignImported, true);
  eq(imported.player.caps.counter, true);
  eq(imported.player.caps.combo, false);
  assert(imported.player.relics.includes('oeil-de-basalte'));
  assert(imported.player.rites.includes('regard'));
  eq(imported.player.hp, imported.player.maxHp);
  eq(imported.player.fioles, imported.player.maxFioles);
  validRoundtrip(imported, M4, 'Import campagne');
  eq(S.importCampaign(complete, M4, { assist: false }, M4), null);
});

/* Interactions, checkpoints et reprises. */
test('Interaction refusée hors portée, hors verticalité et hors direction', function () {
  const g = H.create(M3);
  let events = [];
  eq(S.useInteraction(g, 'archive-fresque', events), false);
  eq(events[events.length - 1].reason, 'proximity');
  H.place(g, { x: 28, y: 2, z: -6 });
  events = [];
  eq(S.useInteraction(g, 'archive-fresque', events), false);
  eq(events[events.length - 1].reason, 'proximity');
  H.place(g, { x: 28, y: 0, z: -4 });
  g.player.yaw = Math.PI;
  events = [];
  eq(S.useInteraction(g, 'archive-fresque', events), false);
  eq(events[events.length - 1].reason, 'proximity');
  g.player.yaw = 0;
  events = [];
  eq(S.useInteraction(g, 'archive-fresque', events), true);
});
test('Dialogue de lore refusé pendant une attaque proche', function () {
  const g = H.create(M3);
  const enemy = g.enemies[0];
  H.place(g, { x: 28, y: 0, z: -6 });
  enemy.x = 28; enemy.z = -8; enemy.state = 'windup'; enemy.attack = { counterable: false };
  const events = [];
  eq(S.useInteraction(g, 'archive-fresque', events), false);
  eq(events[events.length - 1].reason, 'combat');
  enemy.state = 'recover';
  eq(S.useInteraction(g, 'archive-fresque', []), true);
});
test('Checkpoint canonique et condition de déverrouillage appliqués', function () {
  const g = H.create(M4);
  eq(S.setCheckpoint(g, { id: 'abattoir', x: 999, y: 999, z: 999 }, []), false);
  eq(g.checkpoint.id, 'fontaine');
  H.completeQuarter(g, 'caserne');
  eq(g.checkpoint.id, 'caserne');
  eq(g.checkpoint.x, -18);
  const fake = S.setCheckpoint(g, { id: 'caserne', x: 999, y: 0, z: 0 }, []);
  eq(fake, true);
  eq(g.checkpoint.x, -18);
});
test('Positions canoniques, interactions et spawns utilisables', function () {
  [M3, M4].forEach(function (world) {
    const g = H.create(world);
    Object.keys(g.flags).forEach(function (key) { g.flags[key] = true; });
    const fallback = world.checkpoints[0];
    const positions = world.checkpoints.concat(world.interactions.map(function (it) {
      const pos = S.interactionPosition(g, it);
      return { x: pos.x, y: pos.y || 0, z: pos.z };
    })).concat(world.enemySpawns.map(function (s) { return { x: s.x, y: s.y || 0, z: s.z }; }));
    positions.forEach(function (pos) {
      const resumed = S.safeResumePosition(g.world, fallback, pos);
      near(resumed.x, pos.x, 0.0001, world.id + ' position x refusée ' + JSON.stringify(pos));
      near(resumed.y, pos.y, 0.0001, world.id + ' position y refusée ' + JSON.stringify(pos));
      near(resumed.z, pos.z, 0.0001, world.id + ' position z refusée ' + JSON.stringify(pos));
    });
  });
});
test('Reprise sur position dangereuse ramenée au checkpoint sûr', function () {
  const g = H.create(M4);
  H.completeQuarter(g, 'caserne');
  const data = S.serialize(g);
  data.player.x = 0; data.player.y = -11; data.player.z = 4;
  assert(S.validateSave(data, M4));
  const restored = S.deserialize(data, M4, { assist: false });
  eq(restored.player.x, g.checkpoint.x);
  eq(restored.player.y, g.checkpoint.y);
  eq(restored.player.z, g.checkpoint.z);
});
test('Boss jamais éveillé à travers une porte fermée', function () {
  const g = H.create(M4);
  M4.quarterIds.forEach(function (id) { H.completeQuarter(g, id); });
  H.place(g, { x: 0, y: 0, z: -23 });
  H.tick(g);
  eq(g.bosses[0].dormant, true);
  okUse(H.use(g, 'abattoir-porte'));
  H.place(g, { x: 0, y: 0, z: -23 });
  H.tick(g);
  eq(g.bosses[0].dormant, false);
});
test('Mort contre boss : pleine vie, boss réinitialisé et reprise devant arène', function () {
  const g = H.create(M4);
  M4.quarterIds.forEach(function (id) { H.completeQuarter(g, id); });
  okUse(H.use(g, 'abattoir-porte'));
  H.place(g, { x: 0, y: 0, z: -23 });
  H.tick(g);
  const boss = g.bosses[0];
  boss.hp = 200;
  g.player.hp = 1;
  S.respawn(g, []);
  eq(g.player.hp, g.player.maxHp);
  eq(g.player.fioles, g.player.maxFioles);
  eq(g.player.z, -8);
  eq(g.bosses[0].hp, g.bosses[0].maxHp);
  eq(g.bosses[0].dormant, true);
  eq(g.flags.awake_boucher, false);
});

/* Déplacement, collisions, rampes et rivière. */
test('Dash exact de 7 m quelle que soit la frame et avec entrée partielle', function () {
  [1 / 120, 1 / 60, 0.05, 0.1, 0.22, 0.3].forEach(function (dt) {
    const world = H.flatWorld();
    const p = S.createPlayer({ dash: true, run: true, doubleJump: true });
    const events = [];
    S.updatePlayer(p, { dashPressed: true, moveX: 0.01, moveZ: 0 }, dt, world, events);
    let guard = 0;
    while (p.dashTime > 0 && guard < 100) { S.updatePlayer(p, {}, dt, world, events); guard += 1; }
    near(Math.hypot(p.x, p.z), 7, 0.00001, 'Dash dt=' + dt);
  });
});
test('Frame longue de 1 s : sol conservé et pression de saut non répétée', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const events = S.updateGame(g, { jumpPressed: true }, 1, []);
  eq(g.player.dead, false);
  eq(g.player.grounded, true);
  near(g.player.y, 0, 0.0001);
  near(g.time, 1, 0.0001);
  eq(events.filter(function (e) { return e.type === 'jump'; }).length, 1);
  eq(events.filter(function (e) { return e.type === 'doubleJump'; }).length, 0);
});
test('Frame longue de 1 s : atterrissage sur plateforme sans traversée du sol', function () {
  const world = H.flatWorld();
  world.defaultGroundY = undefined;
  world.spawn = { x: 0, y: 5, z: 0 };
  world.checkpoints = [{ id: 'start', x: 0, y: 5, z: 0 }];
  world.platforms = [{ x: 0, z: 0, w: 4, d: 4, y: 0 }];
  const g = S.createGame(3, world, {});
  g.player.grounded = false;
  const events = S.updateGame(g, {}, 1, []);
  eq(g.player.dead, false);
  eq(g.player.grounded, true);
  near(g.player.y, 0, 0.0001);
  assert(events.some(function (e) { return e.type === 'land'; }));
});
test('Dash borné par un mur mince et aucune frappe pendant le dash', function () {
  const world = H.flatWorld();
  world.colliders.push({ x: 3, z: 0, w: 0.2, d: 4, y0: 0, y1: 3 });
  const g = S.createGame(3, world, {});
  const target = S.makeEnemy('rodeur', 1, 0, { id: 'cible' });
  g.enemies.push(target);
  const events = [];
  S.updateGame(g, { dashPressed: true, moveX: 1, attackPressed: true }, 0.05, events);
  assert(g.player.x < 2.56, 'Dash à travers le mur : ' + g.player.x);
  eq(target.hp, target.maxHp);
  eq(S.playerStrike(g, []), null);
});
test('Invulnérabilité du dash limitée à 0,16 s', function () {
  const g = H.create(M3);
  H.place(g, { x: 0, y: 0, z: 0 });
  const source = { id: 'source', x: 0, y: 0, z: -1 };
  const attack = { shape: 'melee', range: 3, damage: 10, counterable: false, originX: 0, originY: 0, originZ: -1 };
  g.player.dashTime = 0.1; g.player.dashInvuln = 0.05;
  eq(S.receiveAttack(g, source, attack, []), 'dodged');
  g.player.dashTime = 0.05; g.player.dashInvuln = 0;
  eq(S.receiveAttack(g, source, attack, []), 'hit');
});
test('Chute dans le vide : mort du joueur et de l’ennemi, pas de sol à killY', function () {
  const world = H.flatWorld();
  world.defaultGroundY = undefined;
  world.groundZones = [{ x: 0, z: 0, w: 2, d: 2, y: 0, suppressDefault: true }];
  const g = S.createGame(3, world, {});
  H.place(g, { x: 20, y: -11.9, z: 20 });
  g.player.vy = -2;
  const events = S.updateGame(g, {}, 0.1, []);
  eq(g.player.dead, true);
  assert(events.some(function (e) { return e.type === 'death' && e.cause === 'fall'; }));
  const enemy = S.makeEnemy('rodeur', 20, 20, {});
  enemy.y = -11.9; enemy.vy = -2;
  eq(S.updateEnemyGround(g, enemy, 0.1, []), false);
  eq(enemy.dead, true);
});
test('Double saut, absence de triple saut, coyote et buffer', function () {
  const world = H.flatWorld();
  const p = S.createPlayer({ dash: true, run: true, doubleJump: true });
  const events = [];
  S.updatePlayer(p, { jumpPressed: true }, 0.01, world, events);
  eq(p.jumpsUsed, 1);
  S.updatePlayer(p, { jumpPressed: true }, 0.01, world, events);
  eq(p.jumpsUsed, 2);
  S.updatePlayer(p, { jumpPressed: true }, 0.01, world, events);
  eq(p.jumpsUsed, 2);
  const coyote = S.createPlayer({ doubleJump: true });
  coyote.grounded = false; coyote.coyote = 0.1; coyote.jumpsUsed = 0;
  S.updatePlayer(coyote, { jumpPressed: true }, 0.01, world, []);
  eq(coyote.jumpsUsed, 1);
  const buffered = S.createPlayer({ doubleJump: true });
  buffered.grounded = false; buffered.jumpsUsed = 2; buffered.y = 0.05; buffered.vy = -2;
  S.updatePlayer(buffered, { jumpPressed: true }, 0.05, world, []);
  S.updatePlayer(buffered, {}, 0.01, world, []);
  eq(buffered.jumpsUsed, 1);
});
test('Rampe M3 descendue et remontée par déplacement réel', function () {
  const g = H.create(M3);
  H.place(g, { x: -18, y: 0, z: 14 });
  simulateFrames(g, 3.2, function () { return { moveZ: -1 }; });
  near(g.player.y, -3, 0.0001);
  assert(g.player.z < 2);
  simulateFrames(g, 4.2, function () { return { moveZ: 1 }; });
  near(g.player.y, 0, 0.0001);
  assert(g.player.z > 14);
  eq(g.player.dead, false);
});
test('Rampe d’égout M4 descendue et remontée par déplacement réel', function () {
  const g = H.create(M4);
  H.place(g, { x: 38, y: 0, z: 2 });
  simulateFrames(g, 4, function () { return { moveZ: -1 }; });
  near(g.player.y, -3, 0.0001);
  assert(g.player.z < -14);
  simulateFrames(g, 4.8, function () { return { moveZ: 1 }; });
  near(g.player.y, 0, 0.0001);
  assert(g.player.z > 2);
  eq(g.player.dead, false);
});
test('Rivière M4 : eau avant vanne, pont et objectif après traversée réelle', function () {
  const g = H.create(M4);
  H.place(g, { x: 34, y: 0, z: 4 });
  const events = H.tick(g, 0.016);
  assert(events.some(function (e) { return e.type === 'fallRecovered'; }));
  eq(done(g, 'aqueduc'), false);
  okUse(H.use(g, 'vanne-aqueduc'));
  near(S.groundHeight(g.world, 34, 4, 0), -2, 0.0001);
  near(S.groundHeight(g.world, 28, 4, 0), 0, 0.0001);
  H.place(g, { x: 28, y: 0, z: 6.5 });
  simulateFrames(g, 1.8, function () { return { moveZ: -1 }; });
  assert(done(g, 'aqueduc'));
  eq(g.flags.riverCrossed, true);
  assert(g.player.z < 0);
  eq(g.player.dead, false);
});
test('Lit drainé traversable avec double saut hors du pont', function () {
  const g = H.create(M4);
  okUse(H.use(g, 'vanne-aqueduc'));
  H.place(g, { x: 34, y: 0, z: 6.4 });
  let second = false;
  const events = simulateFrames(g, 2.2, function (i, t) {
    const input = { moveZ: -1, jumpPressed: i === 0 };
    if (!second && t >= 0.34) { input.jumpPressed = true; second = true; }
    return input;
  });
  eq(g.player.dead, false, 'Mort dans la rivière drainée');
  assert(done(g, 'aqueduc'), 'Rive sud non atteinte : ' + JSON.stringify(g.player));
  assert(!events.some(function (e) { return e.type === 'fallRecovered'; }));
});
test('Matière sonore liée au support visible et aux tables en bois', function () {
  const g = H.create(M4);
  const table = M4.colliders.filter(function (collider) { return collider.surface === 'wood'; })[0];
  assert(table, 'Table en bois absente');
  H.place(g, { x: table.x, y: table.y1, z: table.z });
  eq(S.surfaceAt(g), 'wood');
  H.place(g, { x: table.x + table.w, y: 0, z: table.z });
  eq(S.surfaceAt(g), 'stone');
  eq(M4.colliders.filter(function (collider) { return collider.surface === 'wood'; }).length, 3);
});
test('Soin en une seconde, fiole consommée et coup interruptif', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  g.player.hp = 50;
  const events = [];
  S.updateGame(g, { healPressed: true }, 0.01, events);
  eq(g.player.fioles, 1);
  eq(g.player.hp, 50);
  for (let i = 0; i < 60; i += 1) S.updateGame(g, {}, 1 / 60, events);
  eq(g.player.hp, 95);
  eq(g.player.dead, false);
  g.player.hp = 50;
  S.updateGame(g, { healPressed: true }, 0.01, events);
  S.receiveAttack(g, { id: 'ennemi', x: 0, z: -1 }, { shape: 'melee', range: 2, damage: 5, counterable: false }, events);
  eq(g.player.healTime, 0);
  for (let i = 0; i < 66; i += 1) S.updateGame(g, {}, 1 / 60, events);
  near(g.player.hp, 45, 0.0001);
});

/* Combat et boss. */
test('Épée : arc, portée, verticalité, dégâts et bouclier de Sentinelle', function () {
  const g = H.create(M3);
  const target = S.makeEnemy('rodeur', 0, -1.5, { id: 'cible', hp: 500 });
  g.enemies = [target];
  H.place(g, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  let result = S.playerStrike(g, []);
  eq(result.damage, 20);
  eq(target.hp, 480);
  g.player.attackCooldown = 0; g.player.yaw = Math.PI;
  S.playerStrike(g, []);
  eq(target.hp, 480);
  g.player.yaw = 0; g.player.y = 3;
  g.player.attackCooldown = 0;
  S.playerStrike(g, []);
  eq(target.hp, 480);
  const sentinel = S.makeEnemy('sentinelle', 0, -1.5, { id: 'sentinelle', hp: 500, yaw: Math.PI });
  g.player.y = 0;
  eq(S.damageTarget(g, sentinel, 20, { kind: 'sword', frontal: true }), 4);
  eq(S.damageTarget(g, sentinel, 20, { kind: 'sword', frontal: false }), 20);
});
test('Memoire d’entrée et cooldown hors Combo à ×0,85', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  g.player.caps.combo = false;
  g.player.caps.attackSpeed = true;
  const target = S.makeEnemy('rodeur', 0, -1, { hp: 500 });
  g.enemies = [target];
  g.player.attackCooldown = 0.1;
  const events = [];
  S.updateGame(g, { attackPressed: true }, 0.05, events);
  eq(target.hp, 500);
  S.updateGame(g, {}, 0.05, events);
  eq(target.hp, 480);
  near(g.player.attackCooldown, S.C.sword.cooldown * 0.85, 0.0001);
});
test('Combo 18/18/32, cadence 0,38 s, mémoire 0,18 s et projection 2 m', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  g.player.caps.combo = true;
  const target = S.makeEnemy('rodeur', 0, -1.5, { hp: 1000 });
  g.enemies = [target];
  const damages = [];
  for (let i = 0; i < 3; i += 1) {
    g.player.attackCooldown = 0;
    g.player.comboTimer = i === 0 ? 99 : S.C.combo.interval;
    const result = S.playerStrike(g, []);
    damages.push(result.damage);
    near(g.player.attackCooldown, S.C.combo.interval, 0.0001);
    if (i < 2) target.z = -1.5;
  }
  eq(damages.join(','), '18,18,32');
  near(target.z, -3.5, 0.0001);
  g.player.attackCooldown = 0.2;
  S.updatePlayer(g.player, { attackPressed: true }, 0.01, world, []);
  near(g.player.attackBuffer, S.C.combo.memory, 0.0001);
});
test('Dash annule le Combo après le deuxième coup', function () {
  const world = H.flatWorld();
  const p = S.createPlayer({ dash: true, combo: true, doubleJump: true });
  p.comboActive = true; p.comboIndex = 1;
  S.updatePlayer(p, { dashPressed: true, moveZ: -1 }, 0.01, world, []);
  eq(p.comboActive, false);
  eq(p.comboIndex, 0);
});
test('Contre : fenêtre, échec, assistance, étourdissement et contre-attaque 40', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const enemy = S.makeEnemy('rodeur', 0, -1, { hp: 500 });
  g.enemies = [enemy];
  S.updatePlayer(g.player, { counterPressed: true }, 0.01, world, []);
  near(g.player.counterTime, 0.17, 0.0001);
  const outcome = S.receiveAttack(g, enemy, { shape: 'melee', range: 2, damage: 18, counterable: true }, []);
  eq(outcome, 'countered');
  near(enemy.stagger, 1.2, 0.0001);
  g.player.attackCooldown = 0;
  const result = S.playerStrike(g, []);
  eq(result.kind, 'counterAttack');
  eq(result.damage, 40);
  const assist = S.createPlayer({ counter: true });
  S.updatePlayer(assist, { counterPressed: true, assist: true }, 0.01, world, []);
  near(assist.counterTime, 0.24, 0.0001);
  const late = S.createPlayer({ counter: true });
  g.player = late;
  eq(S.receiveAttack(g, enemy, { shape: 'melee', range: 2, damage: 18, counterable: false }, []), 'hit');
});
test('Accessibilité réduit les dégâts ennemis de 20 %', function () {
  const g = H.create(M3);
  H.place(g, { x: 0, y: 0, z: 0 });
  g.options.assist = true;
  const hp = g.player.hp;
  S.receiveAttack(g, { id: 'e', x: 0, z: -1 }, { shape: 'melee', range: 2, damage: 19, counterable: false }, []);
  eq(g.player.hp, hp - 15);
});
test('Tutoriel : la Sentinelle est absente avant le rite et apparaît après', function () {
  const g = H.create(M3);
  eq(g.enemies.some(function (e) { return e.id === 'sentinelle-tutoriel'; }), false);
  g.flags.rite = true;
  S.syncEncounterSpawns(g);
  eq(g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; }).length, 1);
  S.syncEncounterSpawns(g);
  eq(g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; }).length, 1);
});
test('Tutoriel : le mur bloque aggro et coup, pas le combat du même côté', function () {
  const g = H.create(M3, false);
  g.flags.rite = true;
  S.syncEncounterSpawns(g);
  const tutorial = g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; })[0];
  Object.assign(tutorial, { x: 26, y: 0, z: -23.4, state: 'idle', speed: 0 });
  H.place(g, { x: 26, y: 0, z: -21.2 });
  eq(S.hasLineOfSight(g.world, tutorial, g.player), false);
  const events = [];
  S.updateEnemy(g, tutorial, 0.01, events);
  eq(tutorial.state, 'idle');
  eq(events.some(function (e) { return e.type === 'aggro'; }), false);
  const hp = g.player.hp;
  const attack = { shape: 'melee', range: 3, damage: 18, counterable: false,
    originX: tutorial.x, originY: 0, originZ: tutorial.z };
  eq(S.receiveAttack(g, tutorial, attack, []), 'blocked');
  eq(g.player.hp, hp);
  H.place(g, { x: 26, y: 0, z: -24.4 });
  eq(S.hasLineOfSight(g.world, tutorial, g.player), true);
  eq(S.receiveAttack(g, tutorial, attack, []), 'hit');
  eq(g.player.hp, hp - 18);
});
test('Tutoriel : plancher de 1 PV et Sentinelle invincible avant le contre', function () {
  const g = H.create(M3);
  g.flags.rite = true;
  S.syncEncounterSpawns(g);
  const tutorial = g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; })[0];
  H.place(g, { x: tutorial.x, y: 0, z: tutorial.z - 1 });
  g.player.hp = 5;
  S.receiveAttack(g, tutorial, { shape: 'melee', range: 3, damage: 18, counterable: false }, []);
  eq(g.player.hp, 1);
  eq(g.player.dead, false);
  S.damageTarget(g, tutorial, 999, { kind: 'sword' });
  eq(tutorial.hp, 1);
  eq(tutorial.dead, false);
  g.flags.counterTutorialDone = true;
  S.damageTarget(g, tutorial, 999, { kind: 'sword' });
  eq(tutorial.dead, true);
});
test('Emprise : deux attaques légères sur l’ancre, pas le boss', function () {
  const g = H.create(M3);
  const boss = g.bosses[0];
  boss.dormant = false;
  H.place(g, { x: 0, y: 0, z: -15 });
  const hp = boss.hp;
  S.receiveAttack(g, boss, { shape: 'line', dir: { x: 0, z: 1 }, length: 10, width: 1, damage: 0, grab: true, grabDuration: 1.5, counterable: false, originX: 0, originY: 0, originZ: -18 }, []);
  assert(g.player.grabbed > 0);
  eq(g.anchors.length, 1);
  g.player.attackCooldown = 0;
  S.playerStrike(g, []);
  eq(g.anchors[0].hp, 1);
  eq(boss.hp, hp);
  g.player.attackCooldown = 0;
  S.playerStrike(g, []);
  eq(g.player.grabbed, 0);
  eq(g.anchors[0].broken, true);
  eq(boss.hp, hp);
});
test('Gardien : protection, chaînes, Œil permanent et double dégâts pendant 6 s', function () {
  const g = H.create(M3);
  const boss = g.bosses[0];
  boss.dormant = false;
  eq(S.damageTarget(g, boss, 100, { kind: 'sword' }), 0);
  boss.chains.forEach(function (chain) { S.damageTarget(g, chain, 60, { kind: 'sword' }); });
  eq(boss.eyeExposed, true);
  eq(S.damageTarget(g, boss, 20, { kind: 'sword' }), 40);
  S.updateGardien(g, boss, 6.1, []);
  eq(boss.eyeExposed, true);
  eq(boss.doubleTimer, 0);
  eq(S.damageTarget(g, boss, 20, { kind: 'sword' }), 20);
  eq(S.gardienPhase(boss), 1);
  boss.hp = 285;
  eq(S.gardienPhase(boss), 3);
});
test('Boucher : le compteur de contres expire après 12 s', function () {
  const g = H.create(M4);
  const boss = g.bosses[0];
  boss.dormant = false;
  S.registerBoucherCounter(g, boss, []);
  eq(boss.counterCount, 1);
  g.time = 11.999;
  S.registerBoucherCounter(g, boss, []);
  eq(boss.nodeExposed, true);
  eq(boss.counterCount, 0);
  S.updateBoucher(g, boss, 6.1, []);
  eq(boss.nodeExposed, false);

  const other = H.create(M4);
  const otherBoss = other.bosses[0];
  otherBoss.dormant = false;
  S.registerBoucherCounter(other, otherBoss, []);
  other.time = 12;
  const events = [];
  S.registerBoucherCounter(other, otherBoss, events);
  eq(otherBoss.counterCount, 1);
  eq(otherBoss.nodeExposed, false);
  assert(events.some(function (e) { return e.type === 'boucherCounterReset'; }));
  other.time = 23.999;
  S.registerBoucherCounter(other, otherBoss, []);
  eq(otherBoss.nodeExposed, true);
});
test('Boucher : la boucle expire aussi le compteur et la fenêtre dure 6 s', function () {
  const g = H.create(M4);
  const boss = g.bosses[0];
  boss.dormant = false;
  S.registerBoucherCounter(g, boss, []);
  g.time = 12;
  const events = [];
  S.updateBoucher(g, boss, 0.01, events);
  eq(boss.counterCount, 0);
  assert(events.some(function (e) { return e.type === 'boucherCounterReset'; }));
  S.registerBoucherCounter(g, boss, []);
  S.registerBoucherCounter(g, boss, []);
  eq(boss.nodeExposed, true);
  near(boss.windowTimer, 6, 0.0001);
  eq(S.damageTarget(g, boss, 20, { kind: 'sword' }), 40);
  S.updateBoucher(g, boss, 6.1, []);
  eq(boss.nodeExposed, false);
  eq(S.damageTarget(g, boss, 20, { kind: 'sword' }), 0);
});
test('Crocs du Boucher inactifs en phase 1 et utilisables en phase 2', function () {
  const g = H.create(M4);
  M4.quarterIds.forEach(function (id) { H.completeQuarter(g, id); });
  okUse(H.use(g, 'abattoir-porte'));
  const boss = g.bosses[0];
  boss.dormant = false;
  boss.phase = 1;
  boss.state = 'windup';
  boss.stateTime = 0.001;
  boss.attack = { id: 'charge', shape: 'line', damage: 25, length: 9, width: 1.1, counterable: false, croc: true,
    originX: 0, originY: 0, originZ: -26, dir: { x: -1, z: 0 } };
  boss.x = 0; boss.z = -26;
  H.place(g, { x: 20, y: 0, z: 20 });
  S.updateBoucher(g, boss, 0.01, []);
  eq(boss.nodeExposed, false);
  boss.hp = 600;
  boss.phase = 2;
  boss.state = 'windup';
  boss.stateTime = 0.001;
  boss.attack = { id: 'charge', shape: 'line', damage: 25, length: 9, width: 1.1, counterable: false, croc: true,
    originX: 0, originY: 0, originZ: -26, dir: { x: -1, z: 0 } };
  boss.x = 0; boss.z = -26;
  S.updateBoucher(g, boss, 0.01, []);
  eq(boss.nodeExposed, true);
});
test('Feux M4 actifs par phase, un impact par activation et réarmement', function () {
  const g = H.create(M4);
  const boss = g.bosses[0];
  boss.dormant = false;
  boss.phase = 1;
  H.place(g, { x: -6, y: 0, z: -16 });
  let events = [];
  S.updateFireZones(g, 0.01, events);
  eq(g.fireZones[0].state, 'windup');
  eq(g.fireZones[3].state, 'idle');
  S.updateFireZones(g, 1.01, events);
  eq(g.fireZones[0].state, 'active');
  const hp = g.player.hp;
  S.updateFireZones(g, 0.01, events);
  eq(g.player.hp, hp - 20);
  S.updateFireZones(g, 0.01, events);
  eq(g.player.hp, hp - 20);
  boss.phase = 2;
  S.updateFireZones(g, 3, events);
  assert(g.fireZones[3].state !== 'idle');
});
test('Veine : la zone verticale reste active depuis un mur ou un plafond', function () {
  const g = H.create(M4);
  H.place(g, { x: 0, y: 0, z: 0 });
  const source = { id: 'veine-test', x: 0, y: 6, z: 0, isEnemy: true };
  const zone = { id: 'veine-impact', shape: 'zone', point: { x: 0, z: 0 }, radius: 1.4,
    originX: 0, originY: 6, originZ: 0, damage: 15, counterable: false, avoidJump: false };
  const hp = g.player.hp;
  eq(S.receiveAttack(g, source, zone, []), 'hit');
  eq(g.player.hp, hp - 15);
  const melee = { id: 'coup-horizontal', shape: 'melee', range: 20,
    originX: 0, originY: 6, originZ: 0, damage: 15, counterable: false };
  eq(S.receiveAttack(g, source, melee, []), 'miss');
});
test('Feux M4 phase 2 : dégâts réels et hauteur du foyer vérifiée', function () {
  const g = H.create(M4);
  const boss = g.bosses[0];
  boss.dormant = false;
  boss.phase = 2;
  g.fireZones.forEach(function (zone, index) {
    zone.state = index === 3 ? 'active' : 'idle';
    zone.timer = index === 3 ? zone.active : 999;
    zone.hitDone = false;
  });
  const zone = g.fireZones[3];
  H.place(g, { x: zone.x, y: zone.y, z: zone.z });
  const hp = g.player.hp;
  S.updateFireZones(g, 0.01, []);
  eq(g.player.hp, hp - zone.damage);
  zone.hitDone = false;
  zone.timer = zone.active;
  H.place(g, { x: zone.x, y: zone.y + 2, z: zone.z });
  const hpAbove = g.player.hp;
  S.updateFireZones(g, 0.01, []);
  eq(g.player.hp, hpAbove);
});
test('Rovan et Lucian ne sont jamais des cibles', function () {
  const g = H.create(M4);
  g.rovan.available = true;
  g.flags.rovanAvailable = true;
  const ids = S.allTargets(g).map(function (t) { return t.id; });
  assert(!ids.includes('rovan'));
  assert(!ids.includes('lucian'));
  assert(!g.enemies.some(function (e) { return e.type === 'rovan' || e.type === 'lucian'; }));
});

/* Options pures et remappage. */
test('Options normalisées et bornées', function () {
  const options = Settings.normalizeOptions({
    sensitivity: 99, fov: 1, textScale: -4, assist: 'oui', sound: false,
    musicVolume: 4, effectsVolume: -2, ambienceVolume: 'fort', mono: true,
    subtitleBackground: false, objective: false
  });
  eq(options.sensitivity, 2);
  eq(options.fov, 60);
  eq(options.textScale, 0.85);
  eq(options.assist, false);
  eq(options.sound, false);
  eq(options.musicVolume, 1);
  eq(options.effectsVolume, 0);
  eq(options.ambienceVolume, 0.45);
  eq(options.mono, true);
  eq(options.subtitleBackground, false);
  eq(options.objective, false);
  eq(options.version, 3);
});
test('Remappage refuse les doublons, codes invalides, F et M', function () {
  const defaults = Settings.normalizeOptions(null);
  eq(defaults.bindings.attack, 'KeyQ');
  eq(Settings.allowedCode('KeyF'), false);
  eq(Settings.allowedCode('KeyM'), false);
  eq(Settings.setBinding(defaults, 'jump', defaults.bindings.forward), null);
  eq(Settings.setBinding(defaults, 'jump', 'KeyF'), null);
  eq(Settings.setBinding(defaults, 'unknown', 'KeyQ'), null);
  const changed = Settings.setBinding(defaults, 'jump', 'KeyB');
  eq(changed.bindings.jump, 'KeyB');
  eq(Settings.actionForCode(changed, 'KeyB'), 'jump');
  const reset = Settings.resetBindings(changed);
  eq(reset.bindings.jump, 'Space');
  eq(Settings.bindingLabel('Space'), 'Espace');
  eq(Settings.bindingLabel('KeyQ'), 'Q');
});
test('Bindings normalisés restent uniques même avec une entrée corrompue', function () {
  const raw = {};
  Settings.ACTIONS.forEach(function (action) { raw[action] = 'KeyA'; });
  raw.jump = 'KeyM';
  const bindings = Settings.normalizeBindings(raw);
  const values = Settings.ACTIONS.map(function (action) { return bindings[action]; });
  eq(new Set(values).size, values.length);
  assert(bindings.jump !== 'KeyM');
  assert(Settings.allowedCode(bindings.jump));
});

/* Régressions adversariales confirmées sur la baseline, avec témoins de non-régression. */
test('Entrée Combo simultanée souris et clavier : une seule attaque malgré une frame longue', function () {
  const rt = createStartedRuntime(4);
  const g = isolateRuntimeGame(rt);
  const target = S.makeEnemy('rodeur', 0, -1.5, { id: 'cible-entree', hp: 1000 });
  target.aggro = 0; target.speed = 0;
  g.enemies = [target];
  H.place(g, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  g.player.caps.combo = true;
  mouseDown(rt, 0);
  rt.keydown('KeyQ');
  rt.frame(250);
  rt.keyup('KeyQ');
  for (let i = 0; i < 55; i += 1) rt.frame();
  eq(target.hp, 982, 'Une pression combinée a produit une attaque Combo fantôme');
});

test('Fiole M3 : mesh visible, masqué après pickup puis restauré au respawn', function () {
  const rt = createStartedRuntime(3);
  const g = rt.app.getGame();
  const world = rt.context.GalliaMission3World;
  const index = world.props.findIndex(function (p) { return p.kind === 'fiole'; });
  const scene = rt.instances.renderers[0].lastScene;
  const mesh = scene.getObjectByName('prop-' + index);
  const initial = mesh.visible;
  g.flags.catacombFioleTaken = true;
  rt.frame();
  const taken = mesh.visible;
  S.respawn(g, []);
  rt.frame();
  const respawned = mesh.visible;
  eq(JSON.stringify([initial, taken, respawned]), JSON.stringify([true, false, true]), 'États du mesh fiole');
});

test('Épée : mur bloquant, témoin du même côté et barricade frappable', function () {
  const world = H.flatWorld();
  world.colliders.push({ x: 0, z: -1, w: 4, d: 0.2, y0: 0, y1: 3 });
  const g = S.createGame(3, world, {});
  const target = S.makeEnemy('rodeur', 0, -2, { id: 'cible-mur', hp: 500 });
  g.enemies = [target];
  H.place(g, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  g.player.caps.combo = false;
  S.playerStrike(g, []);
  eq(target.hp, 500, 'Coup à travers le mur');

  const controlWorld = H.flatWorld();
  const control = S.createGame(3, controlWorld, {});
  const controlTarget = S.makeEnemy('rodeur', 0, -1.5, { id: 'cible-libre', hp: 500 });
  control.enemies = [controlTarget];
  H.place(control, { x: 0, y: 0, z: 0 });
  control.player.yaw = 0;
  control.player.caps.combo = false;
  S.playerStrike(control, []);
  eq(controlTarget.hp, 480, 'Témoin du même côté');

  const m4 = H.create(H.M4);
  H.breakBarricade(m4);
  eq(m4.flags.barricadeBroken, true, 'Barricade impossible à briser');

  const blockedM4 = H.create(H.M4);
  H.place(blockedM4, { x: 18.4, y: 0, z: -18 });
  blockedM4.player.yaw = -Math.PI / 2;
  blockedM4.player.caps.combo = false;
  const behind = S.makeEnemy('rodeur', 21, -18, { id: 'derriere-barricade', hp: 500 });
  blockedM4.enemies = [behind];
  S.playerStrike(blockedM4, []);
  eq(behind.hp, 500, 'L’exception de la barricade laisse frapper un ennemi à travers elle');
});

test('Sol ennemi : pas de téléportation depuis dessous et atterrissage depuis dessus', function () {
  const world = H.flatWorld();
  world.defaultGroundY = -2;
  world.platforms = [{ x: 0, z: 0, w: 4, d: 4, y: 0.4 }];
  const g = S.createGame(3, world, {});
  const below = S.makeEnemy('rodeur', 0, 0, { id: 'dessous' });
  below.y = 0; below.vy = 0; below.grounded = false;
  S.updateEnemyGround(g, below, 1 / 60, []);
  assert(below.y < 0 && !below.grounded, 'Ennemi téléporté sur une plateforme depuis dessous : y=' + below.y);

  const above = S.makeEnemy('rodeur', 0, 0, { id: 'dessus' });
  above.y = 0.45; above.vy = -20; above.grounded = false;
  S.updateEnemyGround(g, above, 0.05, []);
  near(above.y, 0.4, 0.0001, 'Atterrissage depuis dessus');
  eq(above.grounded, true, 'Ennemi non posé après crossing');

  const stepWorld = H.flatWorld();
  stepWorld.platforms = [{ x: 0, z: 0, w: 4, d: 4, y: 0.4 }];
  const stepGame = S.createGame(3, stepWorld, {});
  const step = S.makeEnemy('rodeur', 0, 0, { id: 'ressaut' });
  step.y = 0; step.vy = 0; step.grounded = true;
  S.updateEnemyGround(stepGame, step, 1 / 60, []);
  near(step.y, 0.4, 0.0001, 'Ressaut au sol conservé');
});

test('Emprise pendant la fin du dash : dash interrompu et deux coups libèrent', function () {
  const g = H.create(H.M3);
  H.place(g, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  g.player.dashTime = 0.05;
  g.player.dashInvuln = 0;
  g.player.dashX = 0; g.player.dashZ = -1;
  const source = { id: 'source-emprise', x: 0, y: 0, z: -1 };
  const attack = { shape: 'melee', range: 2, damage: 0, grab: true, grabDuration: 1.5,
    counterable: false, originX: 0, originY: 0, originZ: -1 };
  eq(S.receiveAttack(g, source, attack, []), 'grabbed');
  eq(g.player.dashTime, 0, 'Dash figé pendant emprise');
  g.player.attackCooldown = 0;
  S.playerStrike(g, []);
  g.player.attackCooldown = 0;
  S.playerStrike(g, []);
  eq(g.anchors[0].hp, 0, 'Ancre non fracturée');
  eq(g.player.grabbed, 0, 'Joueur toujours maintenu');

  const control = H.create(H.M3);
  H.place(control, { x: 0, y: 0, z: 0 });
  control.player.dashTime = 0.05; control.player.dashInvuln = 0.05;
  eq(S.receiveAttack(control, source, attack, []), 'dodged', 'Invulnérabilité de début de dash');
  eq(control.player.grabbed, 0, 'Emprise acceptée pendant invulnérabilité');
  near(control.player.dashTime, 0.05, 0.0001, 'Dash invulnérable interrompu');
});

test('Choriste : soin dirigé vers un autre ennemi, jamais vers lui-même', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const singer = S.makeEnemy('choriste', 0, -5, { id: 'choriste' });
  const ally = S.makeEnemy('rodeur', 1, -5, { id: 'allie' });
  singer.hp = 40; ally.hp = 30;
  singer.speed = 0; singer.healCooldown = 0; singer.interruptLock = 0; singer.state = 'chase';
  ally.speed = 0; ally.aggro = 0;
  g.enemies = [singer, ally];
  H.place(g, { x: 0, y: 0, z: 0 });
  const events = [];
  S.updateEnemy(g, singer, 0.01, events);
  eq(singer.state, 'heal', 'Soin non préparé');
  singer.stateTime = 0.001;
  S.updateEnemy(g, singer, 0.01, events);
  eq(singer.hp, 40, 'Choriste soigné lui-même');
  eq(ally.hp, 55, 'Allié non soigné');
  const healed = events.filter(function (e) { return e.type === 'enemyHealed'; }).pop();
  eq(healed && healed.target, 'allie', 'Cible du soin');
});

test('Choriste : si le seul allié disparaît, aucun auto-soin de secours', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const singer = S.makeEnemy('choriste', 0, -5, { id: 'choriste-seul' });
  const ally = S.makeEnemy('rodeur', 1, -5, { id: 'allie-disparu' });
  singer.hp = 40; ally.hp = 30;
  singer.speed = 0; singer.healCooldown = 0; singer.state = 'chase';
  g.enemies = [singer, ally];
  H.place(g, { x: 0, y: 0, z: 0 });
  const events = [];
  S.updateEnemy(g, singer, 0.01, events);
  ally.dead = true;
  singer.stateTime = 0.001;
  S.updateEnemy(g, singer, 0.01, events);
  eq(singer.hp, 40, 'Auto-soin après disparition de l’allié');
  eq(events.some(function (e) { return e.type === 'enemyHealed'; }), false, 'Soin fantôme émis');
});

test('Choriste : épée et deux premiers coups du Combo interrompent', function () {
  ['sword', 'combo1', 'combo2'].forEach(function (kind) {
    const world = H.flatWorld();
    const g = S.createGame(3, world, {});
    const singer = S.makeEnemy('choriste', 0, -5, { id: 'choriste-' + kind, hp: 55 });
    singer.state = 'heal'; singer.stateTime = 0.5;
    g.enemies = [singer];
    const events = [];
    S.damageTarget(g, singer, 18, { kind: kind, events: events });
    eq(singer.state, 'chase', 'Soin non interrompu par ' + kind);
    near(singer.interruptLock, 3, 0.0001, 'Verrou absent pour ' + kind);
    eq(events.some(function (e) { return e.type === 'healInterrupted'; }), true, 'Événement absent pour ' + kind);
  });

  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const singer = S.makeEnemy('choriste', 0, -5, { id: 'choriste-combo3' });
  singer.state = 'heal'; singer.stateTime = 0.5;
  g.enemies = [singer];
  const events = [];
  S.damageTarget(g, singer, 32, { kind: 'combo3', events: events });
  eq(singer.state, 'heal', 'Le troisième coup projeté change le comportement existant');
  eq(singer.interruptLock, 0, 'Verrou ajouté sans arbitrage au troisième coup');
  eq(events.some(function (e) { return e.type === 'healInterrupted'; }), false, 'Interruption combo3 inattendue');
});

test('Choriste : verrouillage de trois secondes après interruption', function () {
  const world = H.flatWorld();
  const g = S.createGame(3, world, {});
  const singer = S.makeEnemy('choriste', 0, -5, { id: 'choriste-verrou', hp: 55 });
  const ally = S.makeEnemy('rodeur', 1, -5, { id: 'allie-verrou' });
  ally.hp = 30;
  singer.speed = 0; singer.healCooldown = 0; singer.interruptLock = 3; singer.state = 'chase';
  ally.speed = 0; ally.aggro = 0;
  g.enemies = [singer, ally];
  H.place(g, { x: 0, y: 0, z: 0 });
  const events = [];
  for (let i = 0; i < 179; i += 1) S.updateEnemy(g, singer, 1 / 60, events);
  eq(singer.state === 'heal', false, 'Soin repris avant trois secondes');
  S.updateEnemy(g, singer, 1 / 60, events);
  S.updateEnemy(g, singer, 1 / 60, events);
  eq(singer.state, 'heal', 'Soin ne reprend pas après trois secondes, tolérance de frame');
});

test('HUD : sortie disponible avant la fin, mission terminée après', function () {
  [3, 4].forEach(function (mission) {
    const rt = createStartedRuntime(mission);
    const g = rt.app.getGame();
    g.objectives.forEach(function (o) { o.done = true; });
    const flag = mission === 3 ? 'mission3Complete' : 'mission4Complete';
    g.flags[flag] = false;
    rt.frame();
    const before = rt.elements['objective-label'].textContent;
    assert(before.indexOf('Sortie disponible') !== -1, 'Témoin avant fin absent M' + mission);
    g.flags[flag] = true;
    rt.frame();
    const after = rt.elements['objective-label'].textContent;
    assert(after.indexOf('Mission terminée') !== -1 && after.indexOf('Sortie disponible') === -1,
      'HUD trompeur après fin M' + mission + ' : ' + after);
  });
});

test('Répétition clavier F : la lanterne ne bascule qu’une fois', function () {
  const rt = createStartedRuntime(3);
  rt.key('keydown', 'KeyF', false);
  rt.frame();
  eq(rt.instances.pointLights[0].intensity, 0, 'Préparation lanterne');
  rt.key('keydown', 'KeyF', true);
  rt.frame();
  eq(rt.instances.pointLights[0].intensity, 0, 'Répétition F rallume la lanterne');
});

test('Répétition clavier M : le son ne bascule qu’une fois', function () {
  const rt = createStartedRuntime(3);
  eq(rt.app.getOptions().sound, true, 'Son initial');
  rt.key('keydown', 'KeyM', false);
  eq(rt.app.getOptions().sound, false, 'Préparation son');
  rt.key('keydown', 'KeyM', true);
  eq(rt.app.getOptions().sound, false, 'Répétition M réactive le son');
});

test('Répétition clavier Échap : la pause ne bascule qu’une fois', function () {
  const rt = createStartedRuntime(3);
  rt.key('keydown', 'Escape', false);
  eq(rt.visible('pause-screen'), true, 'Pause initiale');
  rt.key('keydown', 'Escape', true);
  eq(rt.visible('pause-screen'), true, 'Répétition Échap quitte la pause');
});

test('Répétition clavier J : le journal reste ouvert', function () {
  const rt = createStartedRuntime(3);
  rt.key('keydown', 'KeyJ', false);
  eq(rt.visible('journal-screen'), true, 'Journal initial');
  rt.key('keydown', 'KeyJ', true);
  eq(rt.visible('journal-screen'), true, 'Répétition J referme le journal');
});

test('Répétition clavier E : une page de dialogue ne défile pas toute seule', function () {
  const rt = createStartedRuntime(3);
  const g = rt.app.getGame();
  H.placeAtInteraction(g, 'archive-fresque');
  rt.key('keydown', 'KeyE', false);
  rt.frame();
  eq(rt.visible('dialogue'), true, 'Dialogue initial');
  const page = rt.elements['dialogue-text'].textContent;
  rt.key('keydown', 'KeyE', true);
  eq(rt.elements['dialogue-text'].textContent, page, 'Répétition E change la page');
});

const total = passed + failures.length;
failures.forEach(function (failure) {
  console.error('FAIL ' + failure.name + '\n  ' + failure.error.stack);
});
console.log('RESULT ' + passed + '/' + total + ' controls passed, ' + failures.length + ' failed');
console.log(failures.length ? 'FAIL_LOGICIEL' : 'PASS_LOGICIEL_SEULEMENT');
if (failures.length) process.exitCode = 1;
