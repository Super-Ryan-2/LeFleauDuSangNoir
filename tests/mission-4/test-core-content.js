"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Core = require("../../mission-4-cite-noire/js/core.js");
const Content = require("../../mission-4-cite-noire/js/content.js");

let passed = 0;
const failures = [];
function test(name, callback) {
  try {
    callback();
    passed += 1;
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
  }
}

function permutations(values) {
  if (values.length <= 1) return [values];
  const result = [];
  values.forEach((value, index) => {
    const rest = values.slice(0, index).concat(values.slice(index + 1));
    permutations(rest).forEach((tail) => result.push([value, ...tail]));
  });
  return result;
}

function meetRovan(state, district, choice = "prove", time = 20) {
  assert.equal(Core.prepareRovan(state, district).ok, true);
  assert.equal(Core.startRovan(state, district).ok, true);
  assert.equal(Core.finishRovan(state, choice, time).ok, true);
}

function readyDistrict(state, district, time = 10) {
  if (district === "caserne") state.bells = [true, true, true];
  if (district === "aqueduc") {
    state.valveOpen = true;
    state.riverCrossed = true;
  }
  if (district === "marche") {
    state.barricadeHp = 0;
    state.barricadeBroken = true;
  }
  if (district === "cathedrale") state.hasKey = true;
  return Core.completeObjective(state, district, time, Content.DISTRICTS[district].checkpoint);
}

function enterBoss(state) {
  const entry = Core.enterAbattoir(state, Content.CHECKPOINTS["entree-abattoir"]);
  assert.equal(entry.ok, true, JSON.stringify(entry));
}

function unlockCombo(state) {
  state.relicRecovered = true;
  state.riteCompleted = true;
  state.blackBloodRetreated = true;
  state.comboUnlocked = true;
  state.phase = "reward";
}

test("état initial valide et sauvegarde vide invalide", () => {
  const state = Core.createInitialState();
  assert.equal(Core.validateSave(state), true);
  assert.equal(Core.objectiveText(state), "Explorer les quatre quartiers de la Cité-Noire.");
  assert.equal(Core.deserializeSave(""), null);
  assert.equal(Core.deserializeSave("{}"), null);
  assert.equal(Core.deserializeSave("null"), null);
});

test("les 24 ordres de quartiers terminent toute la mission sans kill", () => {
  const orders = permutations([...Core.DISTRICTS]);
  assert.equal(orders.length, 24);
  orders.forEach((order, orderIndex) => {
    const state = Core.createInitialState();
    order.forEach((district, index) => {
      const result = readyDistrict(state, district, 10 + index);
      assert.equal(result.ok, true, `${orderIndex}:${order}:${district}:${JSON.stringify(result)}`);
      if (index === 1) meetRovan(state, district, orderIndex % 2 ? "king" : "prove", 30);
    });
    assert.deepEqual([...state.completed].sort(), [...Core.DISTRICTS].sort());
    assert.equal(state.rovanState, "done");
    assert.equal(Core.canEnterAbattoir(state), true);
    enterBoss(state);
    assert.equal(Core.damageBoss(state, 5000, 40).dead, true);
    assert.equal(Core.recoverRelic(state).ok, true);
    assert.equal(Core.completeRite(state, "formule fausse").ok, false);
    assert.equal(Core.completeRite(state, Core.RITUAL_WORDS, Content.CHECKPOINTS["citerne-rituelle"]).ok, true);
    assert.equal(state.comboUnlocked, true);
    assert.equal(Core.registerDummyHit(state, 0, 2, 50).knockback, 2);
    assert.equal(Core.unlockExit(state, Content.CHECKPOINTS["toits-sortie"]).ok, true);
    assert.equal(Core.completeMission(state, 60).ok, true);
    assert.equal(Core.validateSave(state), true, `save order ${order}`);
    const restored = Core.deserializeSave(Core.serializeSave(state));
    assert.equal(restored.phase, "complete");
    assert.deepEqual(restored.completed, state.completed);
  });
});

test("chaque objectif refuse ses prérequis manquants et les doublons", () => {
  Core.DISTRICTS.forEach((district) => {
    const state = Core.createInitialState();
    assert.equal(Core.completeObjective(state, district).reason, "objective-incomplete");
    readyDistrict(state, district);
    assert.equal(Core.completeObjective(state, district).reason, "already-complete");
  });
  assert.equal(Core.completeObjective(Core.createInitialState(), "inconnu").reason, "unknown-district");
});

test("Rovan attend deux objectifs et fuite sans état tuable", () => {
  const state = Core.createInitialState();
  assert.equal(Core.prepareRovan(state, "caserne").ok, false);
  readyDistrict(state, "caserne");
  assert.equal(state.rovanState, "waiting");
  readyDistrict(state, "marche");
  assert.equal(state.rovanState, "available");
  meetRovan(state, "marche", "king");
  assert.equal(state.rovanState, "done");
  assert.equal(state.rovanChoice, "king");
  assert.equal(state.checkpoint.id, "rovan");
  assert.equal("rovanHp" in state, false);
  assert.equal(Core.startRovan(state, "marche").ok, false);
});

test("dialogue de Rovan et ordre royal sont verbatim", () => {
  const dialogue = Content.getRovanDialogue("prove", "aqueduc");
  assert.equal(dialogue.context, "Aqueduc — au-dessus de la rivière");
  assert.deepEqual(dialogue.beforeChoice.map((line) => line.text), [
    "Arrête. Pose ton épée.",
    "Je cherche le Boucher.",
    "Bien sûr. C’est ce que tu dis à chaque fois.",
    "Tu me connais ?",
    "Je sais qui tu n’es pas.",
    "Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer."
  ]);
  assert.deepEqual(dialogue.ending.map((line) => line.text), [
    "De qui parles-tu ?",
    "Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi."
  ]);
  assert.deepEqual(Content.getRovanDialogue("king", "marche").ending.map((line) => line.text), [
    "Le roi m’envoie",
    "Alors il a choisi de te perdre aussi.",
    "Cours au palais. Tu verras bien lequel de nous il attend."
  ]);
  assert.equal(Core.ROYAL_ORDER, "Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée.");
  assert.equal(Core.RITUAL_WORDS, "Que la chair se souvienne.");
});

test("verrous de l’abattoir distingués", () => {
  const state = Core.createInitialState();
  assert.deepEqual(Core.abattoirLockReasons(state), ["districts", "key", "rovan"]);
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  assert.deepEqual(Core.abattoirLockReasons(state), ["rovan"]);
  meetRovan(state, "cathedrale");
  assert.equal(Core.canEnterAbattoir(state), true);
  assert.deepEqual(Core.abattoirLockReasons(state), []);
  enterBoss(state);
  Core.damageBoss(state, 5000, 50);
  assert.deepEqual(Core.abattoirLockReasons(state), ["boss-dead"]);
});

test("sauvegarde : aller-retour et altérations refusées", () => {
  const state = Core.createInitialState();
  readyDistrict(state, "caserne");
  readyDistrict(state, "aqueduc");
  meetRovan(state, "aqueduc");
  state.player.hp = 73;
  state.player.flasks = 1;
  state.playTime = 123.5;
  const text = Core.serializeSave(state);
  const restored = Core.deserializeSave(text);
  assert.equal(restored.player.hp, 73);
  assert.equal(restored.player.flasks, 1);
  assert.equal(restored.checkpoint.id, "rovan");
  const alterations = [
    (value) => { value.schema = 99; },
    (value) => { value.completed = ["caserne", "caserne"]; },
    (value) => { value.player.hp = 126; },
    (value) => { value.player.flasks = 3; },
    (value) => { value.player.position.x = Infinity; },
    (value) => { value.hasKey = true; value.completed.push("cathedrale"); value.bells = [false, false, false]; },
    (value) => { value.relicRecovered = true; },
    (value) => { value.comboUnlocked = true; },
    (value) => { value.boss.active = true; }
  ];
  alterations.forEach((alter) => {
    const candidate = JSON.parse(text).state;
    alter(candidate);
    assert.equal(Core.validateSave(candidate), false, JSON.stringify(candidate).slice(0, 180));
  });
});

test("reprise hors boss conserve le narratif et réinitialise vie/fioles", () => {
  const state = Core.createInitialState();
  readyDistrict(state, "caserne");
  readyDistrict(state, "marche");
  meetRovan(state, "marche");
  state.royalOrderRead = true;
  state.player.hp = 0;
  state.player.flasks = 0;
  const result = Core.respawn(state, 50);
  assert.equal(result.inBoss, false);
  assert.equal(state.player.hp, 125);
  assert.equal(state.player.flasks, 2);
  assert.equal(state.deaths, 1);
  assert.equal(state.royalOrderRead, true);
  assert.equal(state.completed.length, 2);
  assert.equal(state.rovanState, "done");
});

test("mort contre le Boucher : pleine vie du boss et entrée de l’arène", () => {
  const state = Core.createInitialState();
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  enterBoss(state);
  Core.damageBoss(state, 500, 10);
  state.player.hp = 0;
  const result = Core.respawn(state, 20);
  assert.equal(result.inBoss, true);
  assert.equal(state.boss.hp, 1250);
  assert.equal(state.boss.phase, 1);
  assert.equal(state.boss.active, true);
  assert.equal(state.player.hp, 125);
  assert.equal(state.checkpoint.id, "entree-abattoir");
  assert.deepEqual(state.player.position, Content.CHECKPOINTS["entree-abattoir"].position);
});

test("attaque de base : dégâts, arc, portée et cadence", () => {
  const state = Core.createInitialState();
  const player = new Core.PlayerCombat(state);
  const first = player.pressAttack(0);
  assert.equal(first.length, 1);
  assert.equal(first[0].damage, 20);
  assert.equal(first[0].range, 2.2);
  assert.equal(first[0].arc, 100);
  assert.equal(player.pressAttack(0.2).length, 0);
  assert.equal(player.update(0.64).length, 0);
  player.pressAttack(0.55);
  const second = player.update(0.66);
  assert.equal(second.length, 1);
  assert.equal(second[0].damage, 20);
  assert.equal(Core.inMeleeArc(Core.vec(0, 0, 0), 0, Core.vec(0, 0, -2.2)), true);
  assert.equal(Core.inMeleeArc(Core.vec(0, 0, 0), 0, Core.vec(0, 0, -2.21)), false);
  assert.equal(Core.inMeleeArc(Core.vec(0, 0, 0), 0, Core.vec(0, 0, 1)), false);
});

test("Combo de Sang : 18/18/32, mémoire, projection et vitesse", () => {
  const state = Core.createInitialState();
  unlockCombo(state);
  const player = new Core.PlayerCombat(state);
  assert.equal(player.pressAttack(0)[0].damage, 18);
  player.pressAttack(0.2);
  const second = player.update(0.38);
  assert.equal(second[0].damage, 18);
  assert.equal(second[0].comboCount, 2);
  player.pressAttack(0.59);
  const third = player.update(0.76);
  assert.equal(third[0].damage, 32);
  assert.equal(third[0].comboCount, 3);
  assert.equal(third[0].knockback, 2);
  assert.ok(Math.abs(player.nextAttackAt - 0.76 - Core.PLAYER.comboInterval) < 0.000001);
  assert.equal(player.tryDash(0.8, { x: 1, z: 0 }), null);
  assert.equal(player.tryDash(1.11, { x: 1, z: 0 }).type, "dash");
});

test("dash après le deuxième coup, distance et invulnérabilité", () => {
  const state = Core.createInitialState();
  unlockCombo(state);
  const player = new Core.PlayerCombat(state);
  player.pressAttack(0);
  player.pressAttack(0.38);
  const dash = player.tryDash(0.4, { x: 3, z: 4 });
  assert.equal(dash.type, "dash");
  assert.equal(dash.distance, 7);
  assert.equal(dash.duration, 0.22);
  assert.ok(Math.abs(Math.hypot(dash.dx, dash.dz) - 1) < 0.00001);
  assert.equal(player.receiveAttack(0.5, { damage: 30 }).type, "dodged");
  assert.equal(player.receiveAttack(0.57, { damage: 30 }).type, "hit");
  assert.equal(player.tryDash(0.6, { x: 1, z: 0 }), null);
  assert.equal(player.tryDash(1.15, { x: 1, z: 0 }).type, "dash");
  const velocity = player.dashVelocity(1.16);
  assert.ok(Math.abs(Math.hypot(velocity.x, velocity.z) - 7 / 0.22) < 0.0001);
});

test("double saut, coyote time, mémoire et absence de triple saut", () => {
  const state = Core.createInitialState();
  const player = new Core.PlayerCombat(state);
  player.setGrounded(0);
  assert.equal(player.pressJump(0, true).impulse, Core.PLAYER.jumpImpulse);
  assert.equal(player.pressJump(0.2, false).impulse, Core.PLAYER.doubleJumpImpulse);
  assert.equal(player.pressJump(0.3, false), null);
  player.setGrounded(1);
  assert.equal(player.pressJump(1.1, false).impulse, Core.PLAYER.jumpImpulse);
  const buffered = new Core.PlayerCombat(Core.createInitialState());
  assert.equal(buffered.pressJump(0, false), null);
  buffered.setGrounded(0.1);
  assert.equal(buffered.consumeJump(0.12, true).type, "jump");
});

test("contre parfait : fenêtre, étourdissement et contre-attaque de 40", () => {
  const state = Core.createInitialState();
  const player = new Core.PlayerCombat(state);
  assert.equal(player.tryParry(0).window, 0.18);
  const parry = player.receiveAttack(0.1, { id: "chaine", damage: 18, parryable: true });
  assert.equal(parry.type, "parry");
  assert.equal(parry.stun, 1.2);
  assert.equal(parry.counterDamage, 40);
  const counter = player.pressAttack(0.2);
  assert.equal(counter[0].counter, true);
  assert.equal(counter[0].damage, 40);
  const late = new Core.PlayerCombat(Core.createInitialState());
  late.tryParry(0);
  assert.equal(late.receiveAttack(0.23, { damage: 18, parryable: true }).type, "hit");
  const assist = new Core.PlayerCombat(Core.createInitialState(), { parryAssist: true });
  assist.tryParry(0);
  assert.equal(assist.receiveAttack(0.23, { damage: 18, parryable: true }).type, "parry");
});

test("attaque impossible à contrer et réduction de dégâts accessible", () => {
  const state = Core.createInitialState();
  const player = new Core.PlayerCombat(state, { reduceDamage: true });
  player.tryParry(0);
  const hit = player.receiveAttack(0.1, { damage: 30, parryable: false });
  assert.equal(hit.type, "hit");
  assert.equal(hit.damage, 24);
  assert.equal(state.player.hp, 101);
});

test("fiole : 45 PV en une seconde, interruption sans consommation", () => {
  const state = Core.createInitialState();
  state.player.hp = 50;
  const player = new Core.PlayerCombat(state);
  assert.equal(player.tryHeal(0).duration, 1);
  assert.equal(player.update(0.99).length, 0);
  const healed = player.update(1);
  assert.equal(healed[0].type, "healed");
  assert.equal(healed[0].amount, 45);
  assert.equal(state.player.hp, 95);
  assert.equal(state.player.flasks, 1);
  state.player.hp = 50;
  player.tryHeal(2);
  const hit = player.receiveAttack(2.5, { damage: 10 });
  assert.equal(hit.interrupted, true);
  assert.equal(state.player.flasks, 1);
  assert.equal(player.update(3).some((event) => event.type === "healed"), false);
});

test("Boucher : seuils 60/30, crocs et zones de feu", () => {
  const state = Core.createInitialState();
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  enterBoss(state);
  assert.equal(Core.useArenaHook(state, 0).ok, false);
  Core.damageBoss(state, 500, 1);
  assert.equal(state.boss.phase, 2);
  assert.equal(state.boss.hooksLowered, true);
  assert.equal(state.boss.fireZoneCount, 6);
  Core.damageBoss(state, 375, 2);
  assert.equal(state.boss.phase, 3);
  assert.equal(state.boss.hp, 375);
});

test("Boucher : deux contres ouvrent six secondes et doublent les dégâts", () => {
  const state = Core.createInitialState();
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  enterBoss(state);
  assert.equal(Core.registerBossParry(state, 0).counters, 1);
  const second = Core.registerBossParry(state, 1);
  assert.equal(second.opened, true);
  assert.equal(second.nodeUntil, 7);
  assert.equal(state.boss.counters, 0);
  const hit = Core.damageBoss(state, 20, 2);
  assert.equal(hit.damage, 40);
  assert.equal(hit.exposed, true);
  const after = Core.damageBoss(state, 20, 8);
  assert.equal(after.damage, 20);
  assert.equal(after.exposed, false);
});

test("compteur de contres réinitialisé après douze secondes", () => {
  const state = Core.createInitialState();
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  enterBoss(state);
  Core.registerBossParry(state, 0);
  Core.updateBossPhase(state, 12);
  assert.equal(state.boss.counters, 1);
  Core.updateBossPhase(state, 12.01);
  assert.equal(state.boss.counters, 0);
});

test("croc d’arène ouvre le Nœud seulement à partir de la phase 2", () => {
  const state = Core.createInitialState();
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  enterBoss(state);
  Core.damageBoss(state, 500, 0);
  const hook = Core.useArenaHook(state, 2);
  assert.equal(hook.ok, true);
  assert.equal(hook.nodeUntil, 8);
  assert.equal(state.boss.totalHookOpenings, 1);
  assert.equal(Core.useArenaHook(state, 3).reason, "node-already-open");
});

test("une table coupe la trajectoire du crochet", () => {
  const start = Core.vec(0, 0, 0);
  const end = Core.vec(10, 0, 0);
  const cover = { minX: 4, maxX: 5, minZ: -1, maxZ: 1, enabled: true };
  assert.equal(Core.lineBlockedByCover(start, end, [cover]), true);
  assert.equal(Core.lineBlockedByCover(start, end, [{ ...cover, minZ: 2, maxZ: 3 }]), false);
  assert.equal(Core.lineBlockedByCover(start, end, [{ ...cover, enabled: false }]), false);
});

test("interactions exigent proximité et direction du regard", () => {
  const state = Core.createInitialState();
  const front = Core.vec(-43, 0, -38);
  const behind = Core.vec(-43, 0, -42);
  assert.equal(Content.nearestInteraction(state, front, 0).id, "cloche-0");
  assert.equal(Content.nearestInteraction(state, behind, 0), null);
  assert.equal(Content.nearestInteraction(state, Core.vec(-43, 0, -30), 0), null);
});

test("cloches, archives, vanne, traversée, barricade et clef pilotent les objectifs", () => {
  const state = Core.createInitialState();
  const interactions = Content.getInteractions(state);
  const bell0 = interactions.find((item) => item.id === "cloche-0");
  Content.applyInteraction(state, bell0, 1);
  assert.equal(Core.hasDistrict(state, "caserne"), false);
  Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "cloche-1"), 2);
  Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "cloche-2"), 3);
  assert.equal(Core.hasDistrict(state, "caserne"), true);
  const order = Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "ordre-royal"), 4);
  assert.equal(order.lines[0].text, Core.ROYAL_ORDER);
  Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "vanne-aqueduc"), 5);
  assert.equal(state.valveOpen, true);
  const events = Content.updateTriggers(state, Core.vec(38, 0, -30), Core.vec(38, 0, -38), 6);
  assert.equal(events.some((event) => event.district === "aqueduc"), true);
  assert.equal(Core.hasDistrict(state, "aqueduc"), true);
  for (let index = 0; index < 3; index += 1) assert.equal(Content.damageBarricade(state, 20, 7 + index).broken, false);
  assert.equal(Content.damageBarricade(state, 20, 10).broken, true);
  assert.equal(Core.hasDistrict(state, "marche"), true);
  Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "clef-abattoir"), 11);
  assert.equal(Core.hasDistrict(state, "cathedrale"), true);
  assert.equal(state.completed.length, 4);
});

test("barricade et rivière bloquent physiquement avant leur ouverture", () => {
  const state = Core.createInitialState();
  let moved = Content.moveWithCollisions(Core.vec(-17, 0, 10), 0, 5, 0.35, Content.getSolids(state));
  assert.equal(collisionId(moved), "barricade");
  assert.ok(moved.position.z <= 12.05);
  Content.damageBarricade(state, 80);
  moved = Content.moveWithCollisions(Core.vec(-17, 0, 10), 0, 2, 0.35, Content.getSolids(state));
  assert.ok(Math.abs(moved.position.z - 12) < 0.000001);
  const riverState = Core.createInitialState();
  moved = Content.moveWithCollisions(Core.vec(30, 0, -24), 0, -8, 0.35, Content.getSolids(riverState));
  assert.equal(collisionId(moved), "riviere-courant");
  riverState.valveOpen = true;
  moved = Content.moveWithCollisions(Core.vec(30, 0, -24), 0, -2, 0.35, Content.getSolids(riverState));
  assert.ok(Math.abs(moved.position.z + 26) < 0.000001);
});

function collisionId(moved) {
  return moved.collided;
}

test("les raccourcis ont des verrous physiques retirés par leur quartier", () => {
  const state = Core.createInitialState();
  const ids = () => Content.getSolids(state).map((solid) => solid.id);
  assert.ok(ids().includes("raccourci-caserne"));
  assert.ok(ids().includes("raccourci-egout-aqueduc"));
  assert.ok(ids().includes("raccourci-egout-marche"));
  assert.ok(ids().includes("raccourci-toits-cathedrale"));
  const stopped = Content.moveWithCollisions(Core.vec(-17, 0, -8), 0, -5, 0.35, Content.getSolids(state));
  assert.equal(stopped.collided, "raccourci-caserne");
  state.shortcuts.push("caserne-fontaine", "egout-aqueduc-marche", "toits-cathedrale-citerne");
  assert.equal(ids().includes("raccourci-caserne"), false);
  assert.equal(ids().includes("raccourci-egout-aqueduc"), false);
  assert.equal(ids().includes("raccourci-egout-marche"), false);
  assert.equal(ids().includes("raccourci-toits-cathedrale"), false);
});

test("les crocs redeviennent utilisables après expiration de la fenêtre du Nœud", () => {
  const state = Core.createInitialState();
  state.boss.active = true;
  state.boss.hooksLowered = true;
  state.boss.nodeUntil = 12;
  const hookAt = (time) => Content.getInteractions(state, time).find((item) => item.id === "croc-0");
  assert.equal(hookAt(11.99).enabled, false);
  assert.equal(hookAt(12).enabled, true);
  assert.equal(hookAt(13).enabled, true);
  const nearHook = Core.vec(-9, 0, -47);
  assert.equal(Content.nearestInteraction(state, nearHook, 0, 3, 11.99), null);
  assert.equal(Content.nearestInteraction(state, nearHook, 0, 3, 12.5).id, "croc-0");
  state.boss.nodeUntil = 0;
  assert.equal(hookAt(0).enabled, true);
});

test("porte de l’abattoir : verrou narrative puis interaction d’entrée", () => {
  const state = Core.createInitialState();
  let moved = Content.moveWithCollisions(Core.vec(0, 0, -31), 0, -5, 0.35, Content.getSolids(state));
  assert.equal(moved.collided, "porte-abattoir");
  Core.DISTRICTS.forEach((district) => readyDistrict(state, district));
  meetRovan(state, "caserne");
  assert.equal(Core.canEnterAbattoir(state), true);
  moved = Content.moveWithCollisions(Core.vec(0, 0, -31), 0, -2, 0.35, Content.getSolids(state));
  assert.equal(moved.collided, "porte-abattoir");
  assert.ok(moved.position.z >= -32.650001);
  const door = Content.getInteractions(state).find((item) => item.id === "porte-abattoir");
  const entered = Content.applyInteraction(state, door);
  assert.equal(entered.type, "abattoir-door");
  assert.equal(entered.ok, true);
  assert.equal(state.boss.active, true);
  moved = Content.moveWithCollisions(Core.vec(0, 0, -31), 0, -2, 0.35, Content.getSolids(state));
  assert.equal(moved.collided, null);
  assert.ok(Math.abs(moved.position.z + 33) < 0.000001);
});

test("fontaine : collision circulaire et contour sans traversée", () => {
  const state = Core.createInitialState();
  const solids = Content.getSolids(state);
  const stopped = Content.moveWithCollisions(Core.vec(0, 0, 4), 0, -5, 0.35, solids);
  assert.equal(stopped.collided, "fontaine");
  assert.ok(Math.abs(stopped.position.z - 2.6) < 0.000001, stopped.position.z);
  const around = Content.moveWithCollisions(Core.vec(0, 0, 4), 5, -5, 0.35, solids);
  assert.ok(Math.hypot(around.position.x, around.position.z) >= 2.599999);
  assert.equal(Content.circleIntersectsSolid(0, 0, 0.35, solids.find((solid) => solid.id === "fontaine")), true);
});

test("rivière ouverte : le sol de rue laisse place au lit à moins 1,2 m", () => {
  const state = Core.createInitialState();
  assert.equal(Content.sampleGround(30, -28, 0, state).y, 0);
  state.valveOpen = true;
  assert.deepEqual(Content.sampleGround(30, -28, 0, state), { y: -1.2, type: "riverbed", id: "riviere-ouverte" });
  assert.equal(Content.sampleGround(30, -20, 0, state).y, 0);
});

test("les passerelles et les intérieurs ne traversent aucun bâtiment", () => {
  const bounds = (value) => ({
    minX: value.x - value.w / 2,
    maxX: value.x + value.w / 2,
    minZ: value.z - value.d / 2,
    maxZ: value.z + value.d / 2
  });
  const overlap = (a, b) => Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > 0.0001 && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > 0.0001;
  Content.PLATFORMS.forEach((platform) => {
    Content.BUILDINGS.forEach((building) => {
      const sharedRoof = platform.y === building.h && platform.minX <= building.x - building.w / 2 && platform.maxX >= building.x + building.w / 2 && platform.minZ <= building.z - building.d / 2 && platform.maxZ >= building.z + building.d / 2;
      assert.equal(sharedRoof || !overlap(platform, bounds(building)), true, `${platform.id} traverse ${building.id}`);
    });
  });
  Content.ROOMS.forEach((room) => {
    Content.BUILDINGS.forEach((building) => assert.equal(overlap(bounds(room), bounds(building)), false, `${room.id} empiète sur ${building.id}`));
  });
});

test("sols, toits et égouts restent sur des couches cohérentes", () => {
  assert.equal(Content.sampleGround(31, 31, 0).y, 0);
  assert.equal(Content.sampleGround(31, 31, 6).y, 6);
  assert.equal(Content.sampleGround(43, 7, -3).y, -3);
  assert.equal(Content.sampleGround(43, 7, 0).y, 0);
  assert.equal(Content.sampleGround(47, -10, -3).y, -3);
  assert.equal(Content.sampleGround(47, -2, 0).y, 0);
  assert.equal(Content.sampleGround(0, 18, 6).y, 0);
  assert.equal(Content.sampleGround(0, 18, 9).y, 9);
  assert.equal(Content.sampleGround(0, 18, 0).y, 0);
});

test("raccourci final exige la hauteur du double saut", () => {
  const state = Core.createInitialState();
  unlockCombo(state);
  let events = Content.updateTriggers(state, Core.vec(2, 6, 18), Core.vec(0, 6, 18), 1);
  assert.equal(state.exitUnlocked, false);
  events = Content.updateTriggers(state, Core.vec(2, 8.6, 18), Core.vec(0, 8.6, 18), 2);
  assert.equal(state.exitUnlocked, true);
  assert.equal(events.some((event) => event.type === "exit-unlocked"), true);
});

test("Colosse optionnel : page et fioles après sa défaite seulement", () => {
  const state = Core.createInitialState();
  assert.equal(Content.getInteractions(state).find((item) => item.id === "page-colosse").enabled, false);
  state.colosseDefeated = true;
  state.player.hp = 20;
  state.player.flasks = 0;
  const lore = Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "page-colosse"));
  assert.equal(lore.lines[0].text, "L’un porte la lumière. L’autre porte le fléau.");
  const refill = Content.applyInteraction(state, Content.getInteractions(state).find((item) => item.id === "fioles-colosse"));
  assert.equal(refill.hp, 125);
  assert.equal(refill.flasks, 2);
  assert.equal(Core.canEnterAbattoir(state), false);
});

test("tous les spawns et points critiques sont dans les limites du monde", () => {
  Content.ENEMY_SPAWNS.forEach((spawn) => {
    assert.ok(spawn.position.x >= Content.CITY.bounds.minX && spawn.position.x <= Content.CITY.bounds.maxX, spawn.id);
    assert.ok(spawn.position.z >= Content.CITY.bounds.minZ && spawn.position.z <= Content.CITY.bounds.maxZ, spawn.id);
  });
  assert.equal(new Set(Content.ENEMY_SPAWNS.map((spawn) => spawn.id)).size, Content.ENEMY_SPAWNS.length);
  assert.equal(Content.ENEMY_SPAWNS.find((spawn) => spawn.id === "egout-colosse").optional, true);
  assert.equal(Content.DUMMIES.length, 3);
  assert.equal(Content.ARENA.fires.length, 6);
  assert.equal(Content.ARENA.tables.length, 4);
  assert.equal(Content.ARENA.hooks.length, 3);
});

test("aucune dépendance réseau dans le noyau et le contenu", () => {
  ["core.js", "content.js"].forEach((file) => {
    const source = fs.readFileSync(path.join(__dirname, "../../mission-4-cite-noire/js", file), "utf8");
    assert.equal(/\bfetch\s*\(/.test(source), false, file);
    assert.equal(/https?:\/\//.test(source), false, file);
  });
});

const report = {
  suite: "mission-4-core-content",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/core-content.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exitCode = 1;
