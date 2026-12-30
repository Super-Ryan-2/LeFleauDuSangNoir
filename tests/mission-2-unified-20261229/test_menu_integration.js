"use strict";

const fs = require("fs");
const path = require("path");
const { createMenuHarness, createStorage } = require("./menu-harness.js");
const MUTANTS = require("./menu-mutants.js");
const WORLD = require("../../mission-2-40min/js/mission-2-world.js");
const {
  CONTENT,
  CORE,
  newCampaign,
  fullProgress,
  bellTowerProgress,
  bossDefeatedProgress,
  scriptoriumProgress,
  rewardedProgress,
  runtimeSave,
  initialStorage
} = require("./campaign-fixtures.js");

const reportPath = process.argv[2] || path.join(__dirname, "reports", "menu-integration.json");
const filter = process.env.MISSION2_MENU_FILTER || "";
const mutantName = process.env.MISSION2_MENU_MUTANT || "";
const mutant = mutantName ? MUTANTS.find((item) => item.name === mutantName) : null;
if (mutantName && !mutant) throw new Error(`Mutant menu inconnu: ${mutantName}`);

function compileTransforms(definitions) {
  const transforms = {};
  Object.entries(definitions || {}).forEach(([file, replacements]) => {
    transforms[file] = (source) => replacements.reduce((text, pair) => {
      const parts = text.split(pair[0]);
      if (parts.length !== 2) throw new Error(`Cible de mutation absente ou non unique dans ${file}: ${pair[0]}`);
      return parts.join(pair[1]);
    }, source);
  });
  return transforms;
}

const mutantTransforms = mutant ? compileTransforms(mutant.transforms) : {};
const results = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) throw new Error(message || "Échec du contrôle");
}

function equal(actual, expected, message) {
  check(Object.is(actual, expected), `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}`);
}

function near(actual, expected, tolerance, message) {
  check(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}, tolerance=${tolerance}`);
}

function deepEqual(actual, expected, message) {
  check(JSON.stringify(actual) === JSON.stringify(expected),
    `${message || "Structures différentes"}: actual=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
}

function expectOk(result, label) {
  check(result && result.ok === true, `${label || "Mutation"}: ${JSON.stringify(result)}`);
  return result;
}

function harness(options = {}) {
  return createMenuHarness(Object.assign({}, options, {
    transforms: Object.assign({}, mutantTransforms, options.transforms || {})
  }));
}

function frames(h, count, milliseconds = 50) {
  for (let index = 0; index < count; index += 1) h.advance(milliseconds);
}

function key(h, type, code) {
  h.sandbox.dispatchEvent({
    type,
    code,
    repeat: false,
    target: { tagName: "CANVAS" },
    preventDefault() { this.defaultPrevented = true; }
  });
}

function tap(h, code) {
  key(h, "keydown", code);
  key(h, "keyup", code);
}

function assertClean(h) {
  deepEqual(h.errors, [], "Aucune erreur console pendant le parcours");
  equal(h.document.getElementById("fatal").textContent, "", "Aucun écran fatal");
}

function createLoaded(state, hp = CONTENT.entry.maxHp, flasks = CONTENT.entry.flasks, options = {}) {
  const h = harness(Object.assign({}, options, { initialStorage: initialStorage(state, runtimeSave(hp, flasks)) }));
  const m = h.menu;
  check(m.continueMission2(), "Le bouton Continuer doit charger la fixture valide");
  m.mobileMode = Boolean(options.mobileMode);
  m.started = true;
  m.setKeys({});
  m.setTouchMove(0, 0);
  equal(m.mission.getActiveId(), "mission2");
  equal(m.mission.getState().player.hp, hp);
  equal(m.playerHealth, hp);
  return h;
}

function transitionDirect(h, hp = 73, flasks = 1) {
  const m = h.menu;
  m.startPcPlaying();
  m.started = true;
  const state = m.mission1.getState();
  Object.assign(state.flags, {
    endingSeen: true,
    riteDone: true,
    waxKey: true,
    heartCollected: true,
    heartDeposited: true,
    bossDefeated: true
  });
  state.player.maxHp = CONTENT.entry.maxHp;
  state.player.dashUnlocked = true;
  state.player.fioles = flasks;
  state.inventory.splice(0, state.inventory.length, "coeur-de-cendre");
  m.playerHealth = hp;
  check(m.startMission2FromCampaign(), "La transition directe de fixture doit être acceptée");
  equal(m.mission.getActiveId(), "mission2");
  equal(m.mission.getState().player.hp, hp);
  equal(m.mission.getState().player.flasks, flasks);
  return h;
}

function snapshotTarget(h, id) {
  const snapshot = h.menu.getDevSnapshot();
  const target = snapshot.targets.find((item) => item.id === id);
  check(target, `Cible absente: ${id}; zone=${snapshot.state.zone}; cibles=${snapshot.targets.map((item) => item.id).join(",")}`);
  return target;
}

function aim(h, target) {
  const m = h.menu;
  const eye = m.camera.position;
  const dx = target.x - eye.x;
  const dy = target.y - eye.y;
  const dz = target.z - eye.z;
  m.yaw = Math.atan2(-dx, -dz);
  m.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}

function useM1(h, id) {
  const m = h.menu;
  const target = snapshotTarget(h, id);
  m.camera.position.set(target.accessX, 1.6, target.accessZ);
  aim(h, target);
  const nearest = m.getCurrentInteraction();
  check(nearest && nearest.id === id, `Interaction M1 ${id} non sélectionnée: ${nearest && nearest.id}`);
  check(m.handleInteract(), `Interaction M1 refusée: ${id}`);
  return m.currentDialogueId;
}

function useM2(h, id) {
  const m = h.menu;
  const target = snapshotTarget(h, id);
  aim(h, target);
  const nearest = m.getCurrentInteraction();
  check(nearest && nearest.id === id, `Interaction M2 ${id} non sélectionnée: ${nearest && nearest.id}`);
  check(m.handleInteract(), `Interaction M2 refusée: ${id}`);
  return m.currentDialogueId;
}

function closeDialogue(h, expectedAdvances = null, stopAtChoiceRoot = false) {
  const m = h.menu;
  let advances = 0;
  while (m.dialogue && advances < 20) {
    if (stopAtChoiceRoot && Array.isArray(m.dialogue.choices) && m.dialogue.choices.length && m.dialoguePages.length === 0) break;
    m.advanceDialogue();
    advances += 1;
  }
  check(advances < 20, "Dialogue non terminé après 20 avances");
  if (!stopAtChoiceRoot) check(!m.dialogue, `Dialogue encore ouvert: ${m.currentDialogueId}`);
  if (expectedAdvances !== null) equal(advances, expectedAdvances, "Nombre de pages ou d’avances du dialogue");
  return advances;
}

function walkM2(h, x, z, options = {}) {
  const m = h.menu;
  const tolerance = options.tolerance === undefined ? 0.14 : options.tolerance;
  const maximum = options.maximum || 1200;
  m.setTouchMove(0, 0);
  for (let index = 0; index < maximum; index += 1) {
    check(m.mode === "playing", `Mode inattendu pendant la marche: ${m.mode}`);
    if (m.dialogue) throw new Error(`Dialogue inattendu pendant la marche vers ${x},${z}: ${m.currentDialogueId}`);
    const position = m.mission.getState().player.position;
    const dx = x - position.x;
    const dz = z - position.z;
    if (Math.hypot(dx, dz) <= tolerance) {
      m.setKeys({});
      return position;
    }
    m.yaw = Math.atan2(-dx, -dz);
    m.pitch = 0;
    m.setKeys({ KeyW: true });
    h.advance(50);
  }
  m.setKeys({});
  const position = m.mission.getState().player.position;
  throw new Error(`Marche M2 bloquée vers ${x},${z}; position=${JSON.stringify(position)}; zone=${m.mission.getState().zone}`);
}

function walkM1Forward(h, z) {
  const m = h.menu;
  m.yaw = 0;
  m.pitch = 0;
  for (let index = 0; index < 600 && m.camera.position.z > z; index += 1) {
    check(m.mode === "playing", `Mode inattendu pendant la sortie M1: ${m.mode}`);
    m.setKeys({ KeyW: true });
    h.advance(50);
  }
  m.setKeys({});
  check(m.camera.position.z <= z + 0.12, `Marche M1 bloquée à z=${m.camera.position.z}, cible=${z}`);
}

function resonator(h, id) {
  const boss = h.menu.getDevSnapshot().boss;
  const target = boss && boss.resonators.find((item) => item.id === id);
  check(target, `Résonateur absent: ${id}`);
  return target;
}

function aimResonator(h, id) {
  const target = resonator(h, id);
  aim(h, { x: target.x, y: target.y + target.height / 2, z: target.z });
  return target;
}

function attack(h) {
  const m = h.menu;
  check(m.mode === "playing" && !m.dialogue, "Attaque impossible hors du jeu ou pendant un dialogue");
  m.setAttackRequested(true);
  frames(h, 15);
  check(!m.getAttackHitPending(), "La frappe différée doit être consommée");
}

function doubleJumpForward(h) {
  const m = h.menu;
  key(h, "keydown", "KeyW");
  key(h, "keydown", "Space");
  frames(h, 1);
  key(h, "keyup", "Space");
  // Le second appel arrive à 0,50 s, près du sommet de la trajectoire.
  frames(h, 8);
  key(h, "keydown", "Space");
  frames(h, 1);
  key(h, "keyup", "Space");
  for (let index = 0; index < 70 && !m.mission.getState().flags.rewardTutorialComplete; index += 1) {
    check(m.mode === "playing", `Mode inattendu pendant le double saut: ${m.mode}`);
    frames(h, 1);
  }
  key(h, "keyup", "KeyW");
  const state = m.mission.getState();
  check(state.flags.rewardTutorialComplete,
    `Double saut non validé: position=${JSON.stringify(state.player.position)}, grounded=${state.player.grounded}, zone=${state.zone}`);
  check(state.player.grounded, "Le tutoriel de double saut doit être validé à l’atterrissage");
  return state;
}

function test(name, fn) {
  if (filter && !name.includes(filter)) return;
  const before = checks;
  try {
    fn();
    results.push({ name, ok: true, checks: checks - before });
    console.log(`PASS ${name} (${checks - before} contrôles)`);
  } catch (error) {
    results.push({ name, ok: false, checks: checks - before, error: error.stack || String(error) });
    console.log(`FAIL ${name}: ${error.message}`);
  }
}

test("Relais M1 réel, clef instantanée, sortie et transition avec PV et fioles conservés", () => {
  const h = harness();
  const m = h.menu;
  equal(m.mission.getMission2(), null, "Le runtime M2 reste paresseux à l’ouverture");
  m.ensureAudio();
  equal(m.mission.getMission2(), null, "ensureAudio ne doit pas instancier M2 pendant M1");
  m.startPcPlaying();
  m.started = true;
  equal(m.mission.getMission2(), null, "Le démarrage M1 ne doit pas instancier M2");

  const mainHp = h.evaluate("Object.values(MISSION1_ZONE_DEFINITIONS).flatMap((zone) => zone.enemies).filter((enemy) => !enemy.summoned).map((enemy) => enemy.hp)");
  deepEqual(mainHp, [45, 45, 45, 45, 45], "Les cinq Rôdeurs principaux conservent 45 PV");
  equal(m.mission1.getState().boss.maxHp, 450, "La Mère conserve 450 PV");
  equal(Array.from(m.mission1.getEnemyViews().keys()).filter((id) => id.startsWith("boss-add-")).length, 2, "Les deux invocations sont préservées");

  const state = m.mission1.getState();
  state.zone = "chapel";
  equal(useM1(h, "wax-key"), null, "La clef de cire ne doit pas créer de page vide");
  equal(state.flags.waxKey, true);
  equal(state.checkpoint.id, "clef-cire", "Le checkpoint est posé pendant le ramassage sans dialogue");

  Object.assign(state.flags, { heartCollected: true, bossDefeated: true });
  state.inventory.push("coeur-de-cendre");
  state.zone = "village";
  equal(useM1(h, "well"), "well-deposit");
  closeDialogue(h, 1);
  equal(useM1(h, "well"), "rite-formula");
  deepEqual(m.dialoguePages.map((page) => page.text), [
    "Que le sang ouvre la voie.",
    "[ les flammes noires reculent et le puits se calme. Tu crois avoir accompli une purification ]",
    "Pas de cendre et vie maximale portée à 125. Le rituel est terminé."
  ], "Les trois pages du rite M1 restent canoniques");
  closeDialogue(h, 3);
  equal(state.player.maxHp, 125);
  equal(state.player.dashUnlocked, true);
  equal(state.flags.riteDone, true);
  equal(state.flags.heartDeposited, true);
  check(state.inventory.includes("coeur-de-cendre"), "La relique M1 reste dans l’inventaire");

  equal(useM1(h, "exit-path"), null);
  equal(state.zone, "exit");
  near(m.camera.position.z, 18, 1e-9, "Spawn de la sortie M1");
  equal(m.playerHealth, 125, "Le checkpoint de sortie recharge les PV avant le test de dégâts");
  m.handleGameEvents([{ type: "playerHit", damage: 52 }]);
  equal(m.playerHealth, 73, "Le hit M1 de 52 PV est appliqué une fois par le menu");
  state.player.fioles = 1;

  walkM1Forward(h, 1);
  tap(h, "ShiftLeft");
  m.setKeys({ KeyW: true });
  frames(h, 12);
  m.setKeys({});
  equal(state.flags.holeCrossed, true, "Le premier Pas de cendre franchit le trou");
  check(m.camera.position.z < -5, "Le trou est réellement franchi");
  equal(m.playerHealth, 73, "Le premier tutoriel conserve les PV");
  walkM1Forward(h, -8.3);
  equal(m.playerHealth, 73, "L’approche des flammes conserve les PV");
  for (let index = 0; index < 30 && state.player.dashCooldown > 0; index += 1) h.advance(50);
  equal(state.player.dashCooldown, 0, "Le second Pas de cendre est disponible");
  tap(h, "ShiftLeft");
  m.setKeys({ KeyW: true });
  frames(h, 12);
  m.setKeys({});
  equal(state.flags.flameCrossed, true, "Le second Pas de cendre franchit les flammes");
  walkM1Forward(h, -16.5);
  equal(m.playerHealth, 73, "Les tutoriels de sortie ne rechargent pas les PV du relais");

  equal(useM1(h, "exit-finish"), "ending");
  deepEqual(m.dialoguePages.map((page) => page.text), [
    "Il est venu avant la cloche.",
    "Alors il était déjà ici.",
    "dans une flaque, le reflet du joueur semble brièvement porter des yeux rouges. Cut sec."
  ], "La réflexion finale M1 reste exacte");
  closeDialogue(h, 3);
  equal(m.playerHealth, 73, "La scène finale ne recharge pas les PV avant le relais");
  equal(m.mode, "rite-fade");
  equal(state.flags.endingSeen, true);
  equal(m.mission.getActiveId(), "mission1", "Le fondu précède la transition");
  frames(h, 70);
  equal(m.mode, "playing");
  equal(m.mission.getActiveId(), "mission2", "La fin M1 enchaîne directement M2 sans retour au menu");
  equal(m.mission.getState().zone, "entrance");
  equal(m.mission.getState().player.hp, 73);
  equal(m.mission.getState().player.flasks, 1);
  equal(m.playerHealth, 73);
  near(m.camera.position.y, CONTENT.player.eyeHeight, 1e-9, "Une seule hauteur yeux au relais");
  assertClean(h);
});

test("Archives réelles, extraits limités, Elianor et descente sans double hauteur", () => {
  const h = createLoaded(scriptoriumProgress(), 87, 1);
  const m = h.menu;
  walkM2(h, 0, -7);
  equal(useM2(h, "archives-door"), null);
  equal(m.mission.getState().zone, "archives");
  near(m.camera.position.y, 1.6, 1e-9, "Hauteur yeux dans les Archives");

  walkM2(h, -4, 1);
  equal(useM2(h, "royal-book"), "royal-book-excerpt");
  deepEqual(m.dialoguePages.map((page) => page.text), ["« purification »"]);
  closeDialogue(h, 1);
  equal(m.mission.getState().flags.royalBookRead, true);
  walkM2(h, 4, 1);
  equal(useM2(h, "original-book"), "original-book-excerpt");
  deepEqual(m.dialoguePages.map((page) => page.text), ["« couronnement »"]);
  closeDialogue(h, 1);
  equal(m.mission.getState().flags.originalBookRead, true);
  check(!JSON.stringify(h.evaluate("GalliaMission2Runtime.LORE_EXCERPTS")).includes("non fourni"), "Aucun placeholder dans les extraits livrés");

  walkM2(h, 0, -3);
  equal(useM2(h, "elianor-archives"), "elianor-archives");
  deepEqual(m.dialoguePages.map((page) => page.text), CONTENT.dialogues["elianor-archives"].map((page) => page.text));
  closeDialogue(h, 3);
  equal(m.mission.getState().flags.archivesSolved, true);
  walkM2(h, 0, -7);
  equal(useM2(h, "catacombs-door"), null);
  equal(m.mission.getState().zone, "catacombs");
  near(m.mission.getState().player.position.y, -6, 1e-9, "Position interne aux pieds dans les catacombes");
  near(m.mission.getState().player.eyePosition.y, -4.4, 1e-9, "Position externe aux yeux dans les catacombes");
  near(m.camera.position.y, -4.4, 1e-9, "Le menu n’ajoute pas une seconde hauteur yeux");
  assertClean(h);
});

test("Choix Elianor visibles, répétables, annulables et retour aux choix", () => {
  const h = createLoaded(scriptoriumProgress(), 87, 1);
  const m = h.menu;
  walkM2(h, 0, 2);
  equal(useM2(h, "elianor-scriptorium"), "elianor-choices");
  const container = h.document.getElementById("dialogue-choices");
  equal(container.classList.contains("hidden"), false);
  deepEqual(container.children.map((button) => button.textContent), CONTENT.dialogueChoices.map((choice) => choice.label));
  equal(container.children.length, 2);

  container.children.find((button) => button.attributes["data-choice-id"] === "wound").click();
  equal(m.currentDialogueId, "elianor-choice-wound");
  equal(m.dialoguePages.length, 2);
  m.finishDialogue(false);
  equal(m.dialogue, null, "L’annulation ferme le choix sans le compléter");
  equal(m.mission.getState().flags.elianorWoundChoice, false);
  equal(m.mission.getState().flags.elianorProtectChoice, false);

  equal(useM2(h, "elianor-scriptorium"), "elianor-choices");
  container.children.find((button) => button.attributes["data-choice-id"] === "wound").click();
  closeDialogue(h, null, true);
  equal(m.currentDialogueId, "elianor-choices", "La fin du choix ramène à la racine");
  equal(m.mission.getState().flags.elianorWoundChoice, true);
  equal(container.classList.contains("hidden"), false);

  container.children.find((button) => button.attributes["data-choice-id"] === "protect").click();
  equal(m.currentDialogueId, "elianor-choice-protect");
  closeDialogue(h, null, true);
  equal(m.currentDialogueId, "elianor-choices");
  equal(m.mission.getState().flags.elianorProtectChoice, true);

  container.children.find((button) => button.attributes["data-choice-id"] === "wound").click();
  equal(m.currentDialogueId, "elianor-choice-wound", "Le premier choix reste répétable");
  m.finishDialogue(false);
  equal(m.mission.getState().flags.elianorWoundChoice, true, "Une annulation ne retire pas un choix déjà acquis");
  equal(useM2(h, "elianor-scriptorium"), "elianor-choices", "La racine reste rouvrable après annulation");
  m.finishDialogue(false);
  assertClean(h);
});

test("Clocher, arène, HUD du boss et diagnostic F3 de la mission 2", () => {
  const h = createLoaded(bellTowerProgress(), 125, 2);
  const m = h.menu;
  near(m.camera.position.y, 13.6, 1e-9, "Hauteur yeux au clocher");
  walkM2(h, 0, 4);
  equal(useM2(h, "elianor-bell-door"), "elianor-bell-door");
  closeDialogue(h, 1);
  walkM2(h, 0, -6.6);
  equal(useM2(h, "arena-door"), null);
  equal(m.mission.getState().zone, "arena");
  equal(m.mission.getState().flags.bossIntroSeen, true);
  m.updateMissionHud();
  check(h.document.getElementById("boss-phase").textContent.includes("Chœur Écorché"), "Le HUD utilise le nom du boss M2");
  check(!h.document.getElementById("boss-phase").textContent.includes("MÈRE DES CENDRES"), "Le HUD M1 ne fuit pas dans M2");

  tap(h, "F3");
  frames(h, 1);
  equal(m.devOpen, true);
  check(h.document.getElementById("dev-world-labels").children.length > 0, "F3 reconstruit les labels M2 à la frame suivante");
  check(m.getDevSnapshot().zone.resonators.length === 3, "F3 expose les trois résonateurs");
  check(m.setDevHealth(91), "La santé dev M2 est acceptée");
  equal(m.playerHealth, 91);
  equal(m.mission.getState().player.hp, 91);
  tap(h, "Escape");
  equal(m.devOpen, false);
  equal(m.mode, "playing");
  assertClean(h);
});

test("F3 zéro PV en mission 2, blackout et respawn unique", () => {
  const h = createLoaded(fullProgress(), 125, 2);
  const m = h.menu;
  equal(m.mission.getState().zone, "arena");
  tap(h, "F3");
  frames(h, 1);
  equal(m.devOpen, true, "F3 est ouvert avant la saisie à zéro PV");
  check(m.setDevHealth(0), "La saisie F3 de zéro PV est acceptée");
  equal(m.playerHealth, 0, "Les PV du menu sont à zéro");
  equal(m.mission.getState().player.hp, 0, "Les PV autoritaires M2 sont à zéro");
  equal(m.mode, "blackout", "Zéro PV depuis F3 déclenche le blackout");
  equal(m.devOpen, false, "La mort ferme le mode développement");
  check(h.document.getElementById("dev-panel").classList.contains("hidden"), "Le panneau F3 est masqué pendant le blackout");
  equal(m.mission.getState().stats.deaths, 0, "Aucune mort n’est comptée avant le respawn");
  for (let index = 0; index < 80 && m.mode !== "playing"; index += 1) frames(h, 1);
  equal(m.mode, "playing", "Le respawn rend le contrôle");
  equal(m.mission.getState().stats.deaths, 1, "Exactement une mort est comptée au respawn");
  equal(m.mission.getState().player.hp, 125, "Les PV autoritaires sont restaurés");
  equal(m.playerHealth, 125, "Les PV du menu sont restaurés");
  frames(h, 10);
  equal(m.mission.getState().stats.deaths, 1, "Aucun second comptage après le respawn");
  assertClean(h);
});

test("Attaques menu, résonateur, dégâts autoritaires, mort et respawn", () => {
  const h = createLoaded(fullProgress(), 125, 2);
  const m = h.menu;
  walkM2(h, 0, 8);
  for (const expected of [40, 20, 0]) {
    aimResonator(h, "resonator-2");
    attack(h);
    const target = resonator(h, "resonator-2");
    equal(target.hp, expected, "PV du résonateur après une épée réelle du menu");
    equal(m.mission.getState().player.hp, m.playerHealth, "Les PV menu restent synchronisés pendant les attaques");
  }
  equal(resonator(h, "resonator-2").active, false);

  let firstDrop = null;
  for (let index = 0; index < 240 && !firstDrop; index += 1) {
    const before = m.mission.getState().player.hp;
    frames(h, 1);
    const after = m.mission.getState().player.hp;
    equal(m.playerHealth, after, "Aucun double dégât dans le menu après une frame de combat");
    if (after < before) firstDrop = { before, after };
    if (m.mode !== "playing") break;
  }
  check(firstDrop, "Le boss ou ses adds doivent toucher le joueur immobile dans cette simulation");
  equal(m.playerHealth, firstDrop.after, "Le menu reprend les PV autoritaires de l’événement");

  if (m.mode === "playing") {
    m.setDevHealth(1);
    for (let index = 0; index < 240 && m.mode === "playing"; index += 1) frames(h, 1);
  }
  equal(m.mode, "blackout", "La mort M2 ouvre le blackout");
  equal(m.playerHealth, 0);
  equal(m.mission.getState().player.hp, 0);
  equal(m.mission.getState().stats.deaths, 0, "La mort n’est comptée qu’au respawn");
  for (let index = 0; index < 80 && m.mode !== "playing"; index += 1) frames(h, 1);
  equal(m.mode, "playing");
  equal(m.mission.getState().stats.deaths, 1, "Exactement une mort comptée");
  equal(m.mission.getState().player.hp, 125);
  equal(m.playerHealth, 125);
  frames(h, 10);
  equal(m.mission.getState().stats.deaths, 1, "Aucun second comptage pendant le respawn");
  assertClean(h);
});

test("Route relique, rite, récompense, double saut, Elianor finale et fin M2", () => {
  const h = createLoaded(bossDefeatedProgress(), 91, 1);
  const m = h.menu;
  walkM2(h, 0, 1.5);
  equal(useM2(h, "lung-relic"), "lung-recovered");
  closeDialogue(h, 1);
  check(m.mission.getState().recoveredRelics.includes("poumon-de-cire"), "Le Poumon rejoint l’inventaire réel");
  walkM2(h, 0, -8.5);
  equal(useM2(h, "chapel-door"), null);
  equal(m.mission.getState().zone, "chapel");
  near(m.camera.position.y, 1.6, 1e-9, "Pas de double hauteur en entrant dans la chapelle");

  walkM2(h, 0, 0);
  equal(useM2(h, "chapel-reliquary"), "rite-formula");
  closeDialogue(h, 2);
  equal(m.mission.getState().flags.riteCompleted, true);
  check(m.mission.getState().recoveredRelics.includes("poumon-de-cire"), "Le dépôt visuel ne retire pas la relique");
  walkM2(h, 0, -4.7);
  equal(useM2(h, "air-current"), "mission-2-reward");
  closeDialogue(h, 1);
  equal(m.mission.getState().capabilities.run, true);
  equal(m.mission.getState().capabilities.doubleJump, true);
  equal(m.playerHealth, m.mission.getState().player.hp, "La récompense synchronise les PV menu");

  walkM2(h, 0, -7);
  equal(useM2(h, "gallery-door"), null);
  equal(m.mission.getState().zone, "exitGallery");
  walkM2(h, 0, 0.35);
  const landed = doubleJumpForward(h);
  near(landed.player.position.y, CONTENT.physics.finalPlatformHeight, 1e-9, "Atterrissage sur la plateforme finale");
  near(m.camera.position.y, CONTENT.physics.finalPlatformHeight + CONTENT.player.eyeHeight, 1e-9, "Hauteur yeux après le double saut");

  walkM2(h, 0, -6.2);
  equal(useM2(h, "elianor-departure"), "elianor-after-rite");
  deepEqual(m.dialoguePages.map((page) => page.text), CONTENT.dialogues["elianor-after-rite"].map((page) => page.text));
  closeDialogue(h, 2);
  equal(m.mission.getState().flags.elianorFinalSeen, true);
  walkM2(h, 0, -8.7);
  equal(useM2(h, "ruins-road"), "mission-2-complete");
  check(m.dialoguePages[0].text.includes("MISSION 2 TERMINÉE"), "Le message de fin M2 est présent");
  check(m.dialoguePages[0].text.includes("RUINES ANCIENNES"), "La prochaine étape reste les Ruines anciennes");
  check(!m.dialoguePages[0].text.includes("NON INTÉGRÉE"), "Aucun ancien placeholder de mission 3");
  closeDialogue(h, 1);
  equal(m.mission.getState().flags.missionComplete, true);
  equal(m.missionComplete, true);
  equal(m.mission.getState().world.doors.ruinsRoad, false, "La route M3 n’est pas ouverte ni intégrée");
  check(m.mission.getState().recoveredRelics.includes("coeur-de-cendre") && m.mission.getState().recoveredRelics.includes("poumon-de-cire"), "Les deux reliques sont conservées à la fin");
  assertClean(h);
});

test("Chute dans le vide, checkpoint et progression conservés sans mort supplémentaire", () => {
  const state = rewardedProgress();
  for (let index = 0; index < 3; index += 1) expectOk(CORE.recordDeath(state), "Fixture de trois morts");
  const h = createLoaded(state, 87, 1);
  const m = h.menu;
  equal(m.mission.getState().zone, "exitGallery");
  near(m.mission.getState().player.position.z, 0.35, 1e-9, "Checkpoint initial au bord du vide");
  equal(m.mission.getState().stats.deaths, 3);
  m.yaw = 0;
  m.setKeys({ KeyW: true });
  let left = false;
  let recovered = false;
  for (let index = 0; index < 240 && !recovered; index += 1) {
    frames(h, 1);
    check(m.mode === "playing", `Mode inattendu pendant la chute: ${m.mode}`);
    const player = m.mission.getState().player;
    if (player.position.z < -1) left = true;
    if (left && player.grounded && player.position.z > 0 && Math.abs(player.position.z - 0.35) <= 0.2) recovered = true;
  }
  m.setKeys({});
  check(recovered, "La chute doit revenir au checkpoint");
  const current = m.mission.getState();
  near(current.player.position.z, 0.35, 0.2, "Position du checkpoint après chute");
  equal(current.player.hp, 87, "La chute ne retire pas de PV");
  equal(m.playerHealth, 87);
  equal(current.stats.deaths, 3, "La chute n’ajoute pas de mort");
  equal(current.capabilities.doubleJump, true);
  check(current.recoveredRelics.includes("coeur-de-cendre") && current.recoveredRelics.includes("poumon-de-cire"), "Les reliques survivent à la chute");
  assertClean(h);
});

test("Continuer puis redémarrer sur place et après rechargement", () => {
  const h = harness();
  transitionDirect(h, 73, 1);
  const m = h.menu;
  m.setDevHealth(83);
  expectOk(m.mission.save(), "Sauvegarde M2 avant retour au menu");
  const savedText = h.storage.getItem(CONTENT.storageKeys.progression);
  const campaignText = h.storage.getItem(CONTENT.storageKeys.campaign);
  check(Boolean(campaignText), "Le relais initial est conservé pour les redémarrages");
  m.returnToMenu();
  equal(m.mode, "menu");
  equal(m.mission.getActiveId(), "mission1");
  equal(h.document.getElementById("continue-game").disabled, false);
  h.document.getElementById("continue-game").click();
  equal(m.mission.getActiveId(), "mission2");
  equal(m.mission.getState().player.hp, 83);
  equal(m.mission.getState().player.flasks, 1);
  equal(m.playerHealth, 83);
  m.resetPosition();
  equal(m.mission.getActiveId(), "mission2", "Recommencer ne relance pas M1");
  equal(m.mission.getState().checkpoint, "entrance");
  equal(m.mission.getState().player.hp, 125);
  equal(m.mission.getState().player.flasks, 2);
  equal(m.playerHealth, 125);

  const reloadedStorage = {
    [CONTENT.storageKeys.progression]: savedText,
    [CONTENT.storageKeys.campaign]: campaignText
  };
  const fresh = harness({ initialStorage: reloadedStorage });
  fresh.document.getElementById("continue-game").click();
  equal(fresh.menu.mission.getActiveId(), "mission2");
  equal(fresh.menu.mission.getState().player.hp, 83);
  fresh.menu.resetPosition();
  equal(fresh.menu.mission.getState().checkpoint, "entrance");
  equal(fresh.menu.mission.getState().player.hp, 125);
  equal(fresh.menu.mission.getState().player.flasks, 2);
  assertClean(h);
  assertClean(fresh);
});

test("Analogique diagonal normalisé et multiplicateur de vitesse dev transmis", () => {
  const h = createLoaded(newCampaign(), 125, 2, { mobileMode: true });
  const m = h.menu;
  const diagonal = Math.SQRT1_2;
  const start = m.mission.getState().player.position;
  m.setTouchMove(diagonal, -diagonal);
  frames(h, 14);
  m.setTouchMove(0, 0);
  let current = m.mission.getState().player.position;
  const distance = Math.hypot(current.x - start.x, current.z - start.z);
  near(distance, CONTENT.player.walkSpeed * 0.7, 1e-9, "0,7 s de joystick diagonal ne crée pas de sur-vitesse");
  near(Math.abs(current.x - start.x), Math.abs(current.z - start.z), 1e-9, "Les deux axes diagonaux sont équivalents");

  const second = Object.assign({}, current);
  m.devSpeedMultiplier = 2;
  m.setTouchMove(-diagonal, diagonal);
  frames(h, 7);
  m.setTouchMove(0, 0);
  current = m.mission.getState().player.position;
  near(Math.hypot(current.x - second.x, current.z - second.z), CONTENT.player.walkSpeed * 2 * 0.35, 1e-9, "Le septième argument transmet la vitesse dev");
  assertClean(h);
});

test("Audio M2 paresseux et relais sans pas, épée, hurt ou impact dupliqué", () => {
  const h = harness({ fakeAudio: true });
  transitionDirect(h, 73, 1);
  const m = h.menu;
  equal(h.audioContexts.length, 2, "Un contexte legacy et un contexte M2 après le geste de transition");
  m.mobileMode = true;
  m.started = true;
  const diagonal = Math.SQRT1_2;
  let counts = m.audio.getState().counts;
  const stepsBefore = counts.step || 0;
  m.setTouchMove(diagonal, -diagonal);
  frames(h, 14);
  m.setTouchMove(0, 0);
  counts = m.audio.getState().counts;
  equal((counts.step || 0) - stepsBefore, 1, "Un seul pas legacy pour le déplacement M2");

  const swordBefore = counts.playerAttack || counts.sword || 0;
  attack(h);
  counts = m.audio.getState().counts;
  equal((counts.playerAttack || counts.sword || 0) - swordBefore, 1, "Une seule épée legacy par attaque M2");
  m.setDevHealth(100);
  const hurtBefore = counts.hurt || 0;
  m.handleMission2Events([{ type: "mission2PlayerHit", hp: 75, damage: 25 }]);
  counts = m.audio.getState().counts;
  equal((counts.hurt || 0) - hurtBefore, 1, "Un seul hurt pour un événement de dégât");
  equal(m.playerHealth, 75);
  assertClean(h);

  const combat = createLoaded(fullProgress(), 125, 2, { fakeAudio: true });
  const cm = combat.menu;
  equal(combat.audioContexts.length, 2, "Continuer initialise aussi les deux mix sans instance M2 pendant le menu");
  walkM2(combat, 0, 8);
  aimResonator(combat, "resonator-2");
  const before = cm.audio.getState().counts;
  attack(combat);
  const after = cm.audio.getState().counts;
  equal((after.playerAttack || after.sword || 0) - (before.playerAttack || before.sword || 0), 1, "Épée unique pendant le combat réel");
  equal((after.impact || 0) - (before.impact || 0), 1, "Impact unique pour le résonateur touché");
  assertClean(combat);
});

test("Objectifs facultatifs comptés sans inventer la lettre absente", () => {
  const state = rewardedProgress();
  expectOk(CORE.readLore(state, "eastGalleryLetter"), "Fixture de lettre déjà présente dans une ancienne sauvegarde");
  const h = createLoaded(state, 87, 1);
  const m = h.menu;
  equal(m.mission.getState().flags.eastGalleryLetterRead, true, "Le drapeau de sauvegarde est préservé");
  equal(m.mission.getState().world.lore.eastGalleryLetter, true);
  const progress = m.mission.getHudState(m.yaw).progress;
  equal(progress.optionalTotal, 2, "Seuls le secret et le raccourci sont comptés");
  equal(progress.optional, 0, "La lettre non interactive ne gonfle pas le compteur");
  check(h.document.getElementById("mission-progress").textContent.includes("SECONDAIRES 0/2"), "Le HUD affiche 0/2");
  const east = WORLD.getZone("eastGallery");
  const letter = east.props.find((prop) => prop.id === "east-gallery-letter-prop");
  check(letter && letter.interactive === false, "La lettre est explicitement non interactive");
  check(!east.targets.some((target) => target.id.includes("letter")), "Aucune interaction inventée pour la lettre");
  const exit = WORLD.getZone("exitGallery");
  const page = exit.props.find((prop) => prop.id === "coronation-page-prop");
  check(page && page.interactive === false, "La page du couronnement reste non interactive tant que son texte intégral est absent");
  assertClean(h);
});

const failed = results.filter((result) => !result.ok);
if (results.length === 0) throw new Error(`Aucun test menu ne correspond au filtre: ${filter}`);
const report = {
  schema: "gallia.mission-2.menu-integration.v1",
  status: failed.length ? "FAIL" : "PASS",
  mode: failed.length ? "FAIL_SOFTWARE_ONLY" : "PASS_SOFTWARE_ONLY",
  mutant: mutantName || null,
  filter: filter || null,
  tests: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  checks,
  limits: [
    "Codes M1/M2 et THREE r128 réels; DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio simulés.",
    "Des fixtures placent certains états et positions de départ; les interactions, déplacements M2, attaques, dialogues, transitions et événements testés passent par le vrai menu et les vrais runtimes.",
    "Aucun navigateur, GPU, rendu WebGL réel, écoute, mesure de performance ou playtest humain validé.",
    "Les textes intégraux de la page du couronnement et de la lettre est sont absents; leurs props restent non interactives."
  ],
  results
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(`${report.status}: ${report.passed}/${report.tests} tests, ${checks} contrôles; rapport=${reportPath}`);
if (failed.length) process.exitCode = 1;
