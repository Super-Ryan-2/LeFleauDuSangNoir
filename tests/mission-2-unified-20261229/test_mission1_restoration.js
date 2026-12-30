const fs = require('fs');
const path = require('path');
const { createHarness } = require('../r5/runtime-harness.js');

const root = process.env.MISSION1_ROOT || path.resolve(__dirname, '../..');
const reportPath = process.env.MISSION1_REPORT || path.join(__dirname, 'reports', 'mission1-restoration.json');
const checks = [];
function check(name, condition, details = null) {
  checks.push({ name, ok: Boolean(condition), details });
}
function equal(name, actual, expected) {
  check(name, Object.is(actual, expected), { actual, expected });
}
function deepEqual(name, actual, expected) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  check(name, a === b, { actual, expected });
}

const h = createHarness(root);
let api;
try {
  h.loadCore();
  const { scene, camera } = h.createScene();
  const environment = h.createEnvironment(scene);
  h.sandbox.scene = scene;
  h.sandbox.camera = camera;
  h.sandbox.environment = environment;
  api = h.evaluate('createMission1System(scene, camera, { villageObjects: [] })');

  const expectedZones = ['village', 'house1', 'house2', 'house3', 'chapel', 'millPath', 'millExterior', 'millInterior', 'arena'];
  const zoneIds = h.evaluate('Object.keys(MISSION1_ZONE_DEFINITIONS)');
  deepEqual('nine-zones-without-obsolete-exit', zoneIds, expectedZones);
  const coreIds = h.evaluate('MISSION1_CORE_TARGET_IDS');
  ['mill-hide', 'mill-path-return', 'mill-exterior-return', 'mill-return', 'arena-return'].forEach((id) => check('core-target-' + id, coreIds.includes(id)));
  ['wax-key', 'exit-path', 'exit-finish'].forEach((id) => check('obsolete-core-target-absent-' + id, !coreIds.includes(id)));
  const allTargets = h.evaluate('Object.values(MISSION1_ZONE_DEFINITIONS).flatMap((zone) => zone.targets.map((target) => target.id))');
  ['wax-key', 'exit-path', 'exit-finish'].forEach((id) => check('obsolete-target-absent-' + id, !allTargets.includes(id)));
  equal('no-invented-miller-service-page', h.evaluate('MISSION1_ZONE_DEFINITIONS.millInterior.targets.find(t => t.id === "mill-puzzle-note").pages.length'), 2);

  const returnTargets = h.evaluate(`(() => {
    const ids = ['arena-return', 'mill-return', 'mill-exterior-return', 'mill-path-return'];
    return Object.values(MISSION1_ZONE_DEFINITIONS).flatMap((zone) => zone.targets).filter((target) => ids.includes(target.id)).map((target) => ({
      id: target.id,
      to: target.to,
      spawn: target.spawn,
      preserveCheckpoint: Boolean(target.data && target.data.preserveCheckpoint),
      automatic: Boolean(target.data && target.data.automatic)
    }));
  })()`);
  equal('four-return-transitions', returnTargets.length, 4);
  check('return-transitions-preserve-checkpoint', returnTargets.every((target) => target.preserveCheckpoint), returnTargets);
  deepEqual('return-destinations', returnTargets.map((target) => [target.id, target.to]), [
    ['mill-path-return', 'village'],
    ['mill-exterior-return', 'millPath'],
    ['mill-return', 'millExterior'],
    ['arena-return', 'millInterior']
  ]);

  const enemyData = h.evaluate(`(() => {
    const regular = Object.values(MISSION1_ZONE_DEFINITIONS).flatMap(z => z.enemies);
    return { count: regular.length, hp: regular.map(e => e.hp), zones: regular.map(e => e.zone) };
  })()`);
  equal('five-primary-rodeurs', enemyData.count, 5);
  check('rodeur-hp-45', enemyData.hp.every((hp) => hp === 45), enemyData.hp);
  equal('boss-hp-450', api.getState().boss.maxHp, 450);
  equal('two-summons', h.evaluate('["boss-add-1","boss-add-2"].filter(id => MISSION1_ACTIVE.getEnemyViews().has(id)).length'), 2);

  // La clef et le chandelier près du banc sont absents, pas les bougies de l’autel.
  equal('chapel-has-no-candle-obstacle', h.evaluate('MISSION1_ZONE_DEFINITIONS.chapel.obstacles.some((obstacle) => obstacle.kind === "candles")'), false);
  const chapelNames = [];
  api.getZoneGroups().chapel.traverse((object) => { if (object.name) chapelNames.push(object.name); });
  check('chapel-chandelier-meshes-removed', !chapelNames.some((name) => /^(candle-stand|candle-tray|stand-candle-)/.test(name)), chapelNames.filter((name) => name.includes('candle')));
  check('chapel-altar-candles-preserved', chapelNames.some((name) => name.includes('altar-flame-')), chapelNames.filter((name) => name.includes('flame')));
  equal('chapel-drawing-target-preserved', allTargets.includes('drawing'), true);
  equal('chapel-fresco-target-preserved', allTargets.includes('fresco'), true);

  // Erreur de vanne : poursuite scriptée, lanterne obligatoirement éteinte, cachette.
  api.reset();
  api.getState().zone = 'millInterior';
  h.sandbox.camera.position.set(120, 1.6, -9);
  const wrongValve = api.interact(h.sandbox.camera.position, null, 'valve-hand');
  equal('valve-error-dialogue', wrongValve && wrongValve.id, 'valve-error');
  check('pursuit-started', Boolean(api.getState().pursuit));
  equal('pursuit-does-not-add-enemy', api.getEnemyViews().size, 7);
  check('pursuit-event', api.drainEvents().some((event) => event.type === 'pursuit'));
  h.sandbox.camera.position.set(120, 1.6, 10.5);
  const lockedHide = api.interact(h.sandbox.camera.position, null, 'mill-hide');
  equal('hide-locked-with-lantern', lockedHide && lockedHide.locked, true);
  equal('hide-not-entered-with-lantern', api.getState().player.hidden, false);
  api.onLanternChanged(false);
  const hidden = api.interact(h.sandbox.camera.position, null, 'mill-hide');
  equal('hide-entered-lantern-off', api.getState().player.hidden, true);
  equal('pursuit-ended-by-hide', api.getState().pursuit, null);
  equal('valves-reset-by-hide', api.getState().valves.length, 0);
  equal('mill-hidden-flag', api.getState().flags.millHidden, true);
  check('hide-event', hidden && hidden.id === 'mill-hide-enter');
  api.update(0.1, 0.1, { active: true, mode: 'playing', timerActive: false, lanternOn: false, animationEnabled: false });
  equal('pursuit-view-hidden-while-hidden', api.getPursuitView().visible, false);

  // Étreinte canonique restaurée sans supprimer groundSlam ni ses couleurs.
  api.reset();
  api.getState().zone = 'arena';
  api.getState().flags.puzzleSolved = true;
  api.getState().boss.state = 'chase';
  api.getState().boss.attackIndex = 2;
  api.getState().boss.cooldown = 0;
  api.getState().boss.x = 160;
  api.getState().boss.z = 0;
  h.sandbox.camera.position.set(160, 1.6, 2);
  api.update(0.016, 0.016, { active: true, mode: 'playing', timerActive: false, lanternOn: true, animationEnabled: false });
  equal('embrace-selected', api.getState().boss.attack && api.getState().boss.attack.type, 'embrace');
  equal('embrace-warning-duration', api.getState().boss.timer > 1 && api.getState().boss.timer <= 1.1, true);
  equal('embrace-range', api.getState().boss.attack.range, 2.3);
  equal('embrace-telegraph-visible', api.getTelegraphs().embrace.visible, true);
  equal('embrace-telegraph-color', api.getTelegraphs().embrace.material.color.getHexString(), 'd2d0d0');
  const embraceEvents = api.update(1.2, 1.216, { active: true, mode: 'playing', timerActive: false, lanternOn: true, animationEnabled: false });
  const embraceHit = embraceEvents.find((event) => event.type === 'playerHit' && event.attack === 'embrace');
  check('embrace-damage-25', embraceHit && embraceHit.damage === 25, {
    hit: embraceHit ? { ...embraceHit } : null,
    events: embraceEvents.map((event) => ({ ...event })),
    boss: { ...api.getState().boss, attack: api.getState().boss.attack ? { ...api.getState().boss.attack } : null },
    camera: { x: h.sandbox.camera.position.x, y: h.sandbox.camera.position.y, z: h.sandbox.camera.position.z }
  });
  equal('ground-slam-telegraph-preserved', api.getTelegraphs().groundSlam[0].material.color.getHexString(), 'f07d28');

  // Le dépôt est visuel : la relique reste dans l’inventaire et le relais.
  api.reset();
  api.getState().zone = 'village';
  api.getState().flags.heartCollected = true;
  api.getState().inventory.push('coeur-de-cendre');
  h.sandbox.camera.position.set(2.8, 1.6, -20.5);
  const deposit = api.interact(h.sandbox.camera.position, null, 'well');
  equal('well-deposit-dialogue', deposit && deposit.id, 'well-deposit');
  deepEqual('relic-conserved-after-visual-deposit', api.getState().inventory, ['coeur-de-cendre']);
  api.completeDialogue('well-deposit');
  const formula = api.interact(h.sandbox.camera.position, null, 'well');
  equal('rite-formula-dialogue', formula && formula.id, 'rite-formula');
  deepEqual('rite-pages-canonical', formula.pages.map((page) => page.text), [
    'Que le sang ouvre la voie.',
    '[ les flammes noires reculent et le puits se calme. Tu crois avoir accompli une purification ]',
    'Pas de cendre et vie maximale portée à 125. Le rituel est terminé.'
  ]);
  api.completeDialogue('rite-formula');
  equal('rite-done', api.getState().flags.riteDone, true);
  equal('dash-unlocked', api.getState().player.dashUnlocked, true);
  equal('max-hp-125', api.getMaxHp(), 125);
  deepEqual('relic-conserved-after-rite', api.getState().inventory, ['coeur-de-cendre']);
  check('no-premature-complete-at-rite', !api.drainEvents().some((event) => event.type === 'complete'));
  equal('no-obsolete-ending-flag', api.getState().flags.endingSeen, undefined);

  const handoff = api.getCampaignHandoff({ hp: 73, flasks: 1 });
  equal('handoff-version', handoff.progression.version, 2);
  equal('handoff-complete', handoff.progression.mission1Complete, true);
  equal('handoff-without-key', handoff.progression.waxKey, undefined);
  equal('handoff-gate-open', handoff.progression.monasteryGateOpen, true);
  deepEqual('handoff-relic-inventory', handoff.progression.recoveredRelics, ['coeur-de-cendre']);
  deepEqual('handoff-rite', handoff.progression.completedRites, ['sang']);
  deepEqual('handoff-runtime-hp-flasks', handoff.runtime, { version: 1, hp: 73, maxHp: 125, flasks: 1 });

  // Activation complète pour le relais de campagne, lumières comprises.
  api.reset();
  api.setActive(false);
  check('set-active-false-groups', Object.values(api.getZoneGroups()).every((group) => !group.visible));
  equal('set-active-false-root', h.sandbox.scene.children.find((object) => object.name === 'mission-1-root').visible, false);
  equal('set-active-false-particles', h.sandbox.scene.children.find((object) => object.name === 'mission-1-hit-particles').visible, false);
  api.setActive(true);
  equal('set-active-true-root', h.sandbox.scene.children.find((object) => object.name === 'mission-1-root').visible, true);
  equal('set-active-restores-current-zone', api.getZoneGroups().village.visible, true);
  check('set-active-hides-other-zones', Object.entries(api.getZoneGroups()).every(([id, group]) => id === 'village' || !group.visible));

  const sources = ['mission-1-30min/js/mission-1-content.js', 'mission-1-30min/js/mission-1-system.js', 'mission-1-30min/js/menu-prologue-init.js']
    .map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  check('no-obsolete-key-or-exit-code', !/waxKey|wax-key|exit-path|exit-finish|endingSeen|clef-cire/.test(sources));
  check('no-obsolete-missing-mission2-meta', !sources.includes('La mission 2 et l’emplacement de la clef de cire ne sont pas inclus'));
  check('no-physical-relic-loss-wording', !sources.includes('Déposé physiquement sur le puits'));
  check('no-invented-service-note', !sources.includes('Consigne de service'));
  check('embrace-warning-canonical', sources.includes('embrace: "! · ÉTREINTE · PASSE DERRIÈRE UN PILIER"'));
  check('embrace-warning-not-ring-exit', !sources.includes('SORS DE L’ANNEAU OU UTILISE UN PILIER'));
} catch (error) {
  check('harness-exception', false, { message: error.message, stack: error.stack });
}

const failed = checks.filter((entry) => !entry.ok);
const report = {
  status: failed.length ? 'FAIL' : 'PASS_SOFTWARE_ONLY',
  root: '.',
  tests: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
  checks,
  limits: ['Node et THREE r128 simulés', 'Aucun vrai navigateur, WebGL, rendu GPU, écoute réelle ou playtest humain']
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, passed: report.passed, failed: report.failed, failures: failed }, null, 2));
process.exitCode = failed.length ? 1 : 0;
