"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");
const Combat = require("../../mission-4-cite-noire/js/combat.js");

let passed = 0;
const failures = [];
const evidence = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

function record(name, data) {
  evidence.push({ name, data });
}

function makeState(activeBoss = false) {
  const state = Core.createInitialState();
  if (activeBoss) {
    state.phase = "boss";
    state.boss.active = true;
  }
  return state;
}

function spawn(type, id, position, group = "test", extra = {}) {
  return { id, type, group, district: "test", position: Core.copyVec(position), optional: false, elite: false, ...extra };
}

function sword(extra = {}) {
  return { damage: 20, range: 2.2, arc: 100, comboStep: 0, counter: false, knockback: 0, ...extra };
}

function activeBossController() {
  const state = makeState(true);
  const combat = new Combat.Mission4Combat(state, { spawns: [] });
  combat.boss.cooldownUntil = 0;
  return { state, combat, boss: combat.boss };
}

test("les santés et télégraphes canoniques du bestiaire sont exacts", () => {
  assert.equal(Combat.ENEMY_STATS.traqueur.hp, 45);
  assert.equal(Combat.ENEMY_STATS.traqueur.windup, 0.45);
  assert.equal(Combat.ENEMY_STATS.choriste.hp, 55);
  assert.equal(Combat.ENEMY_STATS.choriste.healDuration, 1);
  assert.equal(Combat.ENEMY_STATS.sentinel.hp, 120);
  assert.equal(Combat.ENEMY_STATS.veine.hp, 70);
  assert.equal(Combat.ENEMY_STATS.veine.windup, 0.55);
  assert.equal(Combat.ENEMY_STATS.colosse.hp, 220);
  assert.equal(Combat.ENEMY_STATS.colosse.windup, 1.2);
});

test("le director limite chaque groupe à deux attaquants", () => {
  const spawns = [-2, -1, 0, 1, 2].map((x, index) => spawn("sentinel", `sentinel-${index}`, Core.vec(x, 0, 11)));
  const combat = new Combat.Mission4Combat(makeState(), { spawns });
  const player = Core.vec(0, 0, 14);
  let maximum = 0;
  for (let frame = 0; frame < 600; frame += 1) {
    const time = frame / 60;
    combat.updateEnemies(time, 1 / 60, player);
    const attackers = combat.enemies.filter((enemy) => enemy.hasToken && (enemy.state === "windup" || enemy.state === "leap")).length;
    maximum = Math.max(maximum, attackers);
    assert.ok(attackers <= 2, `frame ${frame}: ${attackers} attaquants`);
  }
  assert.equal(maximum, 2, "le test doit atteindre la limite de deux, pas seulement rester en dessous");
  record("director-max-attaquants", { maximum, frames: 600 });
});

test("les bonds de Traqueurs sont espacés d’au moins 0,8 s", () => {
  const spawns = [-2, -1, 0, 1, 2].map((x, index) => spawn("traqueur", `leap-${index}`, Core.vec(x, 0, 11)));
  const combat = new Combat.Mission4Combat(makeState(), { spawns });
  const player = Core.vec(0, 0, 14);
  const starts = [];
  for (let frame = 0; frame < 900; frame += 1) {
    const time = frame / 60;
    const events = combat.updateEnemies(time, 1 / 60, player);
    events.filter((event) => event.type === "traqueur-leap-start").forEach((event) => starts.push(event.time));
  }
  starts.sort((a, b) => a - b);
  assert.ok(starts.length >= 4, `seulement ${starts.length} bonds`);
  for (let index = 1; index < starts.length; index += 1) {
    assert.ok(starts[index] - starts[index - 1] >= 0.8 - 1e-9, `intervalle ${starts[index] - starts[index - 1]}`);
  }
  record("traqueur-leap-starts", starts);
});

test("deux attaques impossibles à contrer ne se chevauchent pas dans un groupe", () => {
  const spawns = [
    spawn("veine", "veine-a", Core.vec(-2, 2.5, 11)),
    spawn("veine", "veine-b", Core.vec(2, 2.5, 11))
  ];
  const combat = new Combat.Mission4Combat(makeState(), { spawns });
  const player = Core.vec(0, 0, 14);
  const intervals = [];
  for (let frame = 0; frame < 360; frame += 1) {
    const time = frame / 60;
    const events = combat.updateEnemies(time, 1 / 60, player);
    events.filter((event) => event.type === "telegraph" && !event.parryable).forEach((event) => intervals.push({ start: event.time, end: event.until, id: event.enemyId }));
    const simultaneous = combat.enemies.filter((enemy) => enemy.hasToken && enemy.state === "windup" && (enemy.type === "veine" || enemy.type === "colosse")).length;
    assert.ok(simultaneous <= 1, `frame ${frame}: ${simultaneous} zones impossibles à contrer`);
  }
  intervals.sort((a, b) => a.start - b.start);
  assert.ok(intervals.length >= 2);
  for (let index = 1; index < intervals.length; index += 1) {
    assert.ok(intervals[index].start >= intervals[index - 1].end - 1e-9, JSON.stringify(intervals));
  }
});

test("une attaque légère interrompt le soin et verrouille le Choriste pendant 3 s", () => {
  const spawns = [
    spawn("choriste", "choriste", Core.vec(0, 0, 10)),
    spawn("traqueur", "blesse", Core.vec(1, 0, 10))
  ];
  const combat = new Combat.Mission4Combat(makeState(), { spawns });
  const choriste = combat.getEnemy("choriste");
  const blesse = combat.getEnemy("blesse");
  blesse.hp = 20;
  blesse.stunUntil = 999;
  const player = Core.vec(0, 0, 16);
  const opening = combat.updateEnemies(0, 1 / 60, player);
  assert.ok(opening.some((event) => event.type === "telegraph" && event.enemyId === "choriste" && event.attackType === "channel"));
  assert.equal(choriste.state, "channel");
  const hit = combat.damageEnemy(choriste, 20, 0.2, sword(), player);
  assert.equal(hit.interrupted, true);
  assert.equal(choriste.healLockUntil, 3.2);
  assert.notEqual(choriste.state, "channel");
  const during = combat.updateEnemies(1.01, 1 / 60, player);
  assert.equal(during.some((event) => event.type === "enemy-heal" && event.enemyId === "choriste"), false);
  const after = combat.updateEnemies(3.21, 1 / 60, player);
  assert.ok(after.some((event) => event.type === "telegraph" && event.enemyId === "choriste" && event.attackType === "channel"));
});

test("un coup hors canal ne crée pas un faux verrou de soin", () => {
  const combat = new Combat.Mission4Combat(makeState(), { spawns: [spawn("choriste", "choriste", Core.vec(0, 0, 0))] });
  const choriste = combat.getEnemy("choriste");
  choriste.state = "chase";
  const result = combat.damageEnemy(choriste, 20, 1, sword(), Core.vec(0, 0, 2));
  assert.equal(result.interrupted, false);
  assert.equal(choriste.healLockUntil, 0);
});

test("un contre qui interrompt un canal applique aussi le verrou de 3 s", () => {
  const combat = new Combat.Mission4Combat(makeState(), { spawns: [spawn("choriste", "choriste", Core.vec(0, 0, 0))] });
  const choriste = combat.getEnemy("choriste");
  choriste.state = "channel";
  choriste.attackType = "channel";
  const result = combat.resolvePlayerDefense({ type: "enemy-impact", enemyId: "choriste" }, { type: "parry", stun: 1.2 }, 0.5);
  assert.equal(result.type, "enemy-parried");
  assert.equal(choriste.healLockUntil, 3.5);
  assert.equal(choriste.stunUntil, 1.7);
});

test("le bouclier réduit une frappe frontale mais pas un contournement", () => {
  const frontal = new Combat.Mission4Combat(makeState(), { spawns: [spawn("sentinel", "sentinel", Core.vec(0, 0, 0))] });
  const enemy = frontal.getEnemy("sentinel");
  enemy.facing = 0;
  const front = frontal.damageEnemy(enemy, 40, 0, sword(), Core.vec(0, 0, -1));
  assert.equal(front.blocked, true);
  assert.equal(front.damage, 10);
  const behind = frontal.damageEnemy(enemy, 40, 1, sword(), Core.vec(0, 0, 1));
  assert.equal(behind.blocked, false);
  assert.equal(behind.damage, 40);
});

test("le double saut, le contre et l’étourdissement ouvrent le bouclier", () => {
  ["jump", "counter", "stun"].forEach((mode) => {
    const combat = new Combat.Mission4Combat(makeState(), { spawns: [spawn("sentinel", "sentinel", Core.vec(0, 0, 0))] });
    const enemy = combat.getEnemy("sentinel");
    enemy.facing = 0;
    if (mode === "stun") enemy.stunUntil = 2;
    const result = combat.damageEnemy(enemy, 40, 1, sword({ counter: mode === "counter" }), Core.vec(0, mode === "jump" ? 1 : 0, -1));
    assert.equal(result.blocked, false, mode);
    assert.equal(result.damage, 40, mode);
  });
});

test("la troisième attaque projette un ennemi et détecte le décor", () => {
  const combat = new Combat.Mission4Combat(makeState(), { spawns: [spawn("traqueur", "traqueur", Core.vec(0, 0, 14))] });
  const enemy = combat.getEnemy("traqueur");
  const origin = Core.vec(0, 0, 12);
  const yaw = Core.yawTo(origin, enemy.position);
  const result = combat.performPlayerAttack(sword({ comboStep: 2, knockback: 2 }), origin, yaw, 0);
  const hit = result.events.find((event) => event.type === "enemy-hit");
  assert.ok(hit);
  assert.ok(Core.distance2D(enemy.position, Core.vec(0, 0, 14)) >= 1.8);
  const building = Content.BUILDINGS[1];
  const westWall = building.x - building.w / 2;
  enemy.position = Core.vec(westWall - 0.6, 0, building.z);
  const wall = combat.damageEnemy(enemy, 1, 1, sword({ knockback: 2.5 }), Core.vec(westWall - 3, 0, building.z));
  assert.equal(wall.wallImpact, true);
});

test("une Veine est intouchable pendant son télégraphe puis descend à hauteur du joueur", () => {
  const combat = new Combat.Mission4Combat(makeState(), { spawns: [spawn("veine", "veine", Core.vec(0, 2.5, 11))] });
  const enemy = combat.getEnemy("veine");
  const player = Core.vec(0, 0, 13);
  combat.updateEnemies(0, 1 / 60, player);
  const yaw = Core.yawTo(player, enemy.position);
  const early = combat.performPlayerAttack(sword(), player, yaw, 0.1);
  assert.equal(early.confirmed, false);
  assert.equal(enemy.hp, 70);
  combat.updateEnemies(0.56, 1 / 60, player);
  assert.equal(enemy.lowered, true);
  assert.equal(enemy.position.y, 0);
  const opening = combat.performPlayerAttack(sword(), player, Core.yawTo(player, enemy.position), 0.56);
  assert.equal(opening.confirmed, true);
  assert.equal(enemy.hp, 50);
  combat.updateEnemies(1.42, 1 / 60, player);
  assert.equal(enemy.lowered, false);
  assert.equal(enemy.position.y, 2.5);
});

test("les Veines des toits sont accrochées 2,5 m au-dessus de leur plateforme", () => {
  ["aqueduc-veine-3", "aqueduc-veine-4", "cathedrale-veine-0", "cathedrale-veine-1"].forEach((id) => {
    const spawnPoint = Content.ENEMY_SPAWNS.find((item) => item.id === id);
    const ground = Content.sampleGround(spawnPoint.position.x, spawnPoint.position.z, spawnPoint.position.y, makeState());
    assert.ok(ground.y > -10, `${id}: sol introuvable`);
    assert.ok(Math.abs(spawnPoint.position.y - ground.y - 2.5) < 1e-9, `${id}: ${spawnPoint.position.y} vs sol ${ground.y}`);
  });
});

test("aucun kill n’est requis et Rovan ne peut pas être touché", () => {
  const state = makeState();
  state.completed = Core.DISTRICTS.slice();
  state.hasKey = true;
  state.rovanState = "done";
  assert.equal(Core.canEnterAbattoir(state), true);
  assert.equal(state.colosseDefeated, false);
  const combat = new Combat.Mission4Combat(state, { spawns: [] });
  const rovan = Content.DISTRICTS.caserne.rovan;
  const origin = Core.vec(rovan.x, rovan.y, rovan.z + 1);
  const result = combat.performPlayerAttack(sword({ damage: 999 }), origin, Core.yawTo(origin, rovan), 0);
  assert.equal(result.confirmed, false);
  assert.equal(state.rovanState, "done");
  assert.equal(Core.canEnterAbattoir(state), true);
});

test("le Colosse est optionnel et ses récompenses restent conditionnées à sa défaite", () => {
  const state = makeState();
  const colosseSpawn = Content.ENEMY_SPAWNS.find((item) => item.id === "egout-colosse");
  const combat = new Combat.Mission4Combat(state, { spawns: [colosseSpawn] });
  assert.equal(Content.getInteractions(state).find((item) => item.id === "page-colosse").enabled, false);
  const result = combat.damageEnemy(combat.getEnemy("egout-colosse"), 220, 0, sword());
  assert.equal(result.dead, true);
  assert.equal(state.colosseDefeated, true);
  const loreInteraction = Content.getInteractions(state).find((item) => item.id === "page-colosse");
  assert.equal(loreInteraction.enabled, true);
  const lore = Content.applyInteraction(state, loreInteraction);
  assert.equal(lore.lines[0].text, "L’un porte la lumière. L’autre porte le fléau.");
  state.player.hp = 10;
  state.player.flasks = 0;
  const refill = Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "fioles-colosse"));
  assert.equal(refill.hp, Core.PLAYER.maxHp);
  assert.equal(refill.flasks, Core.PLAYER.flasks);
});

test("les pantins valident le combo sans risque ni kill", () => {
  const state = makeState();
  state.comboUnlocked = true;
  const combat = new Combat.Mission4Combat(state, { spawns: [] });
  const dummy = Content.DUMMIES[0].position;
  const origin = Core.vec(dummy.x, dummy.y, dummy.z + 1.5);
  const hp = state.player.hp;
  const result = combat.performPlayerAttack(sword({ comboStep: 2, damage: 32, knockback: 2 }), origin, Core.yawTo(origin, dummy), 0);
  const hit = result.events.find((event) => event.type === "dummy-hit");
  assert.ok(hit);
  assert.equal(hit.safe, true);
  assert.equal(hit.knockback, 2);
  assert.equal(state.player.hp, hp);
  assert.equal(state.dummiesHit[0], 1);
});

test("les quatre attaques du Boucher conservent dégâts, signaux et télégraphes canoniques", () => {
  assert.equal(makeState(true).boss.maxHp, 1250);
  assert.deepEqual(
    ["chain", "cleaver", "charge", "hook"].map((id) => [id, Combat.BOSS_ATTACKS[id].damage, Combat.BOSS_ATTACKS[id].telegraph, Combat.BOSS_ATTACKS[id].parryable]),
    [["chain", 18, 0.65, true], ["cleaver", 30, 1.1, false], ["charge", 25, 0.8, false], ["hook", 15, 0.75, false]]
  );
  assert.equal(Combat.BOSS_ATTACKS.chain.signal, "white-shield");
  assert.equal(Combat.BOSS_ATTACKS.cleaver.signal, "red-broken");
});

test("le balayage de chaîne touche dans son arc et peut être contré", () => {
  const { state, combat, boss } = activeBossController();
  const player = new Core.PlayerCombat(state, {});
  const position = Core.vec(0, 0, -46);
  boss.startAttack("chain", 0, position);
  const events = boss.update(0.66, 1 / 60, position);
  const impact = events.find((event) => event.type === "boss-impact");
  assert.ok(impact);
  assert.equal(impact.hit, true);
  player.tryParry(0.6);
  const defense = player.receiveAttack(0.66, impact.attack);
  assert.equal(defense.type, "parry");
  const result = combat.resolvePlayerDefense(impact, defense, 0.66);
  assert.equal(result.ok, true);
  assert.equal(state.boss.counters, 1);
  assert.equal(boss.stunUntil, 1.31);
  assert.equal(state.player.hp, Core.PLAYER.maxHp);
});

test("le hachoir fait 30 dégâts au sol et seul le double saut suffisamment haut l’évite", () => {
  [1.05, 1.2].forEach((height) => {
    [0, 1, 2].forEach((jumpsUsed) => {
      const { boss } = activeBossController();
      const position = Core.vec(0, height, -46);
      const attack = boss.startAttack("cleaver", 0, Core.vec(0, 0, -46)).attack;
      const impact = boss.impactEvent(attack, 1.1, position, null, { jumpsUsed });
      const avoided = height > 1.1 && jumpsUsed >= 2;
      assert.equal(impact.hit, !avoided, `hauteur ${height}, sauts ${jumpsUsed}`);
      assert.equal(impact.attack.damage, 30);
    });
  });
  const { boss } = activeBossController();
  const position = Core.vec(0, 1.2, -46);
  boss.startAttack("cleaver", 0, position);
  const single = boss.update(1.11, 1 / 60, position, { jumpsUsed: 1 }).find((event) => event.type === "boss-impact");
  assert.equal(single.hit, true, "le runtime ne doit pas confondre hauteur et double saut");
});

test("une attaque impossible à contrer traverse une fenêtre de contre et inflige ses dégâts", () => {
  const { boss } = activeBossController();
  const state = boss.state;
  const player = new Core.PlayerCombat(state, {});
  const position = Core.vec(0, 0, -46);
  const attack = boss.startAttack("cleaver", 0, position).attack;
  player.tryParry(1.05);
  const defense = player.receiveAttack(1.1, attack);
  assert.equal(defense.type, "hit");
  assert.equal(defense.damage, 30);
  assert.equal(state.player.hp, Core.PLAYER.maxHp - 30);
});

test("la charge suit une ligne et exige le double saut ou une esquive latérale", () => {
  const { boss } = activeBossController();
  const attack = boss.startAttack("charge", 0, Core.vec(0, 0, -40)).attack;
  const ground = boss.impactEvent(attack, 0.8, Core.vec(0, 0, -44), null, { jumpsUsed: 0 });
  assert.equal(ground.hit, true);
  assert.equal(ground.attack.damage, 25);
  const single = boss.impactEvent(attack, 0.8, Core.vec(0, 1.2, -44), null, { jumpsUsed: 1 });
  assert.equal(single.hit, true, "un simple saut ne neutralise pas la charge");
  const double = boss.impactEvent(attack, 0.8, Core.vec(0, 1.2, -44), null, { jumpsUsed: 2 });
  assert.equal(double.hit, false);
  const side = boss.impactEvent(attack, 0.8, Core.vec(4, 0, -44), null, { jumpsUsed: 0 });
  assert.equal(side.hit, false);
});

test("une table coupe le crochet et une trajectoire libre tractionne vers le Boucher", () => {
  const { combat, boss } = activeBossController();
  const coveredAttack = boss.startAttack("hook", 0, Core.vec(-6, 0, -43)).attack;
  const covered = boss.impactEvent(coveredAttack, 0.75, Core.vec(-6, 0, -43));
  assert.equal(covered.blockedByCover, true);
  assert.equal(covered.hit, false);
  assert.equal(covered.pull, null);
  boss.currentAttack = null;
  const openAttack = boss.startAttack("hook", 1, Core.vec(0, 0, -41)).attack;
  const open = boss.impactEvent(openAttack, 1.75, Core.vec(0, 0, -41));
  assert.equal(open.blockedByCover, false);
  assert.equal(open.hit, true);
  assert.ok(open.pull);
  const playerPosition = Core.vec(0, 0, -41);
  const pull = combat.applyHookPull(open, playerPosition);
  assert.equal(pull.ok, true);
  assert.ok(Math.abs(pull.distance - 4) < 1e-9);
  assert.ok(playerPosition.z < -41);
});

test("les phases à 60 % et 30 % abaissent les crocs et portent le feu à 3 puis 6 zones", () => {
  const { state, combat, boss } = activeBossController();
  let result = Core.damageBoss(state, 500, 0);
  assert.equal(result.phase, 2);
  assert.equal(state.boss.hooksLowered, true);
  assert.equal(state.boss.fireZoneCount, 6);
  let events = boss.update(0.01, 1 / 60, Core.vec(0, 0, -36));
  assert.ok(events.some((event) => event.type === "boss-phase" && event.phase === 2));
  result = Core.damageBoss(state, 375, 1);
  assert.equal(result.phase, 3);
  events = boss.update(1.01, 1 / 60, Core.vec(0, 0, -36));
  assert.ok(events.some((event) => event.type === "boss-phase" && event.phase === 3));
  assert.equal(state.boss.hp, 375);
  assert.equal(combat.boss.lastPhase, 3);
});

test("la phase 3 enchaîne trois attaques et la dernière est toujours une chaîne contrable", () => {
  const { state, boss } = activeBossController();
  Core.damageBoss(state, 875, 0);
  assert.equal(state.boss.phase, 3);
  boss.cooldownUntil = 0;
  const player = Core.vec(0, 0, -35);
  const attacks = [];
  for (let frame = 0; frame < 140; frame += 1) {
    const time = frame / 20;
    const events = boss.update(time, 1 / 20, player);
    events.filter((event) => event.type === "boss-telegraph").forEach((event) => attacks.push(event.attack));
  }
  assert.ok(attacks.length >= 3, `seulement ${attacks.length} attaques`);
  assert.deepEqual(attacks.slice(0, 3).map((attack) => attack.id), ["cleaver", "charge", "chain"]);
  assert.equal(attacks[2].parryable, true);
  assert.equal(attacks[2].signal, "white-shield");
  record("boucher-phase-3", attacks.slice(0, 3).map((attack) => ({ id: attack.id, start: attack.startTime, telegraph: attack.telegraph, parryable: attack.parryable })));
});

test("deux contres ouvrent le Nœud 6 s et doublent les dégâts", () => {
  const { state, boss } = activeBossController();
  const first = boss.registerParry(0);
  assert.equal(first.opened, false);
  const second = boss.registerParry(1);
  assert.equal(second.opened, true);
  assert.equal(state.boss.nodeUntil, 7);
  assert.equal(state.boss.counters, 0);
  const doubled = Core.damageBoss(state, 20, 2);
  assert.equal(doubled.exposed, true);
  assert.equal(doubled.damage, 40);
  const closed = Core.damageBoss(state, 20, 7.01);
  assert.equal(closed.exposed, false);
  assert.equal(closed.damage, 20);
});

test("le compteur de contres se réinitialise après 12 s même sans coup porté", () => {
  const { state, boss } = activeBossController();
  boss.registerParry(0);
  assert.equal(state.boss.counters, 1);
  boss.update(11.99, 1 / 60, Core.vec(0, 0, -36));
  assert.equal(state.boss.counters, 1);
  boss.currentAttack = null;
  boss.stunUntil = 0;
  boss.update(12.01, 1 / 60, Core.vec(0, 0, -36));
  assert.equal(state.boss.counters, 0);
});

test("un croc abaisse le Boucher sous lui et ouvre le Nœud, jamais à distance", () => {
  const { state, boss } = activeBossController();
  Core.damageBoss(state, 500, 0);
  const hook = Content.ARENA.hooks[0];
  boss.position = Core.copyVec(hook.ground);
  const far = boss.registerHook(1, Core.vec(0, 0, -36), 0);
  assert.equal(far.ok, false);
  assert.equal(far.reason, "distance");
  const valid = boss.registerHook(1, Core.copyVec(hook.ground), 0);
  assert.equal(valid.ok, true);
  assert.equal(state.boss.nodeUntil, 7);
  assert.equal(boss.stunUntil, 2.2);
  const { state: otherState, boss: otherBoss } = activeBossController();
  Core.damageBoss(otherState, 500, 0);
  otherBoss.position = Core.copyVec(Content.ARENA.bossSpawn);
  const notUnder = otherBoss.registerHook(1, Core.copyVec(hook.ground), 0);
  assert.equal(notUnder.ok, false);
  assert.equal(notUnder.reason, "boss-not-under-hook");
});

test("les zones de feu infligent leur tick provisoire une fois par seconde", () => {
  const { state, boss } = activeBossController();
  const firstZone = Content.ARENA.fires[0];
  const first = boss.updateFire(0, firstZone);
  assert.equal(first.attack.damage, 10);
  assert.equal(first.provisional, true);
  assert.equal(boss.updateFire(0.5, firstZone), null);
  assert.ok(boss.updateFire(1.01, firstZone));
  assert.equal(boss.updateFire(2, Content.ARENA.fires[5]), null);
  Core.damageBoss(state, 500, 2.1);
  assert.equal(state.boss.fireZoneCount, 6);
  assert.ok(boss.updateFire(3.2, Content.ARENA.fires[5]));
});

test("la mort réinitialise les ennemis et le Boucher sans effacer les acquis narratifs", () => {
  const state = makeState(true);
  state.colosseDefeated = true;
  state.relicRecovered = false;
  const combat = new Combat.Mission4Combat(state);
  combat.enemies.forEach((enemy) => { enemy.hp = 1; });
  combat.boss.startAttack("chain", 0, Core.vec(0, 0, -46));
  Core.damageBoss(state, 100, 0);
  Core.respawn(state, 1);
  combat.resetAfterDeath(true);
  assert.ok(combat.enemies.filter((enemy) => enemy.type !== "colosse").every((enemy) => !enemy.dead && enemy.hp === enemy.maxHp));
  assert.equal(combat.getEnemy("egout-colosse").dead, true);
  assert.equal(state.colosseDefeated, true);
  assert.equal(state.boss.hp, state.boss.maxHp);
  assert.equal(state.boss.nodeUntil, 0);
  assert.equal(combat.boss.currentAttack, null);
  assert.deepEqual(combat.boss.position, Content.ARENA.bossSpawn);
});

test("aucune dépendance réseau et aucun sang rouge dans le module de combat", () => {
  const source = fs.readFileSync(path.join(__dirname, "../../mission-4-cite-noire/js/combat.js"), "utf8");
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/#(?:[fF][0-9a-fA-f]{2}){3}\b/.test(source), false);
  assert.equal(/rovan.*(?:damage|kill|dead)/i.test(source), false);
});

const report = {
  suite: "mission-4-combat",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  canon: {
    bossHp: 1250,
    bossDamages: { chain: 18, cleaver: 30, charge: 25, hook: 15 },
    phaseThresholds: [0.6, 0.3],
    nodeWindowSeconds: 6,
    counterResetSeconds: 12,
    normalAttackersMaximum: 2,
    traqueurLeapSpacingSeconds: 0.8,
    choristeInterruptionLockSeconds: 3
  },
  provisionalValues: {
    reason: "La bible ne fixe pas ces valeurs ; elles nécessitent un playtest d’équilibrage.",
    normalEnemyDamage: Object.fromEntries(Object.entries(Combat.ENEMY_STATS).map(([key, value]) => [key, value.damage])),
    fireDamagePerSecond: 10,
    sentinelFrontalMultiplier: 0.25,
    hookPullDistance: 4
  },
  limits: ["Simulation Node uniquement", "Aucun rendu WebGL ou navigateur réel", "Aucun playtest humain", "Équilibrage et lisibilité des télégraphes non validés"],
  evidence,
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/combat.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode }, null, 2));
if (failures.length) process.exitCode = 1;
