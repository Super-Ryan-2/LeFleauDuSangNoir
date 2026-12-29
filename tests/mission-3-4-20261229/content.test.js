// Tests de contenu et de progression des missions 3 et 4, sans DOM ni THREE.
// Ils construisent le monde réel (engine + runtime + contenu) et vérifient :
// palette existante, textes canoniques présents dans la bible, identifiants uniques,
// checkpoints sur un plancher, progression complète et restauration des saves.

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const shared3 = path.join(root, "mission-3-45min", "js");
const da = require(path.join(shared3, "da.js"));
global.DA = da.DA;
global.px = da.px;
global.pxDither = da.pxDither;
global.pixelLine = da.pixelLine;
global.pixelTexture = da.pixelTexture;
global.daTextures = da.daTextures;
global.daHumanoidTexture = da.daHumanoidTexture;
global.daNoise = da.daNoise;
global.GalliaLogic = require(path.join(shared3, "logic.js"));
const GalliaLogic = global.GalliaLogic;
const GalliaEngine = require(path.join(shared3, "engine.js"));
const GalliaRuntime = require(path.join(shared3, "runtime.js"));
const Mission3Content = require(path.join(root, "mission-3-45min/js/mission-3-content.js"));
const Mission4Content = require(path.join(root, "mission-4-50min/js/mission-4-content.js"));

const storage = new Map();
global.localStorage = {
  getItem: (key) => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key)
};

let passed = 0;
let failed = 0;
function ok(condition, label) {
  if (condition) { passed += 1; } else { failed += 1; console.error("ECHEC: " + label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, label + " (attendu=" + JSON.stringify(expected) + " reçu=" + JSON.stringify(actual) + ")");
}

function createGame(content, progress) {
  const game = GalliaEngine.createGame(content);
  GalliaRuntime.create(game);
  let loaded = null;
  if (progress) {
    loaded = GalliaLogic.deserializeProgress(JSON.stringify(progress), content.id, content.checkpoints.map((c) => c.id));
    ok(!!loaded, content.id + " : sauvegarde relue et valide");
  }
  game.startMission(loaded);
  return game;
}
function snap(game) { return JSON.parse(JSON.stringify(game.progress)); }
function use(game, id) {
  const interaction = game.interactions.find((i) => i.id === id);
  ok(!!interaction, "interaction présente : " + id);
  if (!interaction) return;
  if (interaction.condition) ok(interaction.condition(game.api), "condition interaction : " + id);
  game.useInteraction(interaction);
}
function fire(game, id) {
  const trigger = game.triggers.find((t) => t.id === id);
  ok(!!trigger, "trigger présent : " + id);
  if (!trigger) return;
  if (trigger.condition) ok(trigger.condition(game.api), "condition trigger : " + id);
  trigger.used = true;
  trigger.inside = true;
  if (trigger.onEnter) trigger.onEnter(game.api, trigger);
}
function fireVision(game, content, triggerId, visionId) {
  let started = null;
  game.ui = {
    startVision(id) { started = id; game.mode = "vision"; game.visionState = { id, line: 0 }; },
    showCombatMessage() {}, setObjective() {}, setProgress() {}, showZoneBanner() {}
  };
  fire(game, triggerId);
  eq(started, visionId, "vision déclenchée : " + triggerId);
  eq(game.mode, "vision", "mode vision actif : " + triggerId);
  eq(game.objectiveDone(visionId), false, "approche non validée avant la fin : " + visionId);
  content.onVisionEnd(visionId, game.api);
  game.mode = "playing";
  game.visionState = null;
  game.ui = null;
  eq(game.objectiveDone(visionId), true, "approche validée à la fin de la vision : " + visionId);
}
function collider(game, id) { return game.colliders.find((c) => c.id === id); }
function floor(game, id) { return game.floors.find((f) => f.id === id); }
function groundAt(game, x, z) {
  const previous = game.player.pos.y;
  game.player.pos.y = 100;
  const ground = game.groundHeightAt(x, z);
  game.player.pos.y = previous;
  return ground;
}
function frames(game, n) {
  for (let i = 0; i < n; i += 1) game.update(0.016);
}

// ---------------------------------------------------------------- Statique
const colorSet = new Set(da.GALLIA_EXISTING_COLORS);
Object.keys(da.DA).forEach((key) => ok(colorSet.has(da.DA[key].toLowerCase()), "couleur DA existante : " + key));
eq(da.DA.black, "#000000", "Sang Noir strictement #000000");
eq(da.DA.bloodBlack, "#000000", "bloodBlack strictement #000000");

const sourceFiles = [
  "mission-3-45min/js/da.js", "mission-3-45min/js/logic.js", "mission-3-45min/js/engine.js",
  "mission-3-45min/js/runtime.js", "mission-3-45min/js/audio.js", "mission-3-45min/js/ui.js",
  "mission-3-45min/js/mission-3-content.js", "mission-4-50min/js/mission-4-content.js"
];
sourceFiles.forEach((file) => {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const hexes = source.match(/#[0-9a-fA-F]{6}\b/g) || [];
  hexes.forEach((hex) => ok(colorSet.has(hex.toLowerCase()), file + " : couleur existante " + hex));
});

const bibleCandidates = [
  path.join(__dirname, "..", "..", "bible.md"),
  path.join(__dirname, "..", "..", "docs", "bible-canonique.md"),
  path.join(__dirname, "..", "..", "..", "docs", "bible-canonique.md")
];
const biblePath = bibleCandidates.find((p) => fs.existsSync(p));
ok(!!biblePath, "bible canonique lisible pour la vérification des textes");
const bible = biblePath ? fs.readFileSync(biblePath, "utf8") : "";

function canon(text, label) { ok(bible.includes(text), "texte canonique dans la bible : " + label); }

// Textes parlés de la mission 3.
["Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.",
  "Je n’abandonnerai pas mes hommes.",
  "Le roi a parlé. Rend ton épée.",
  "Alors souviens-toi de ce serment.",
  "Scelle-le. Que Gallia oublie son nom.",
  "Je le ferai. Mais je reviendrai.",
  "Je reviendrai avec plus qu’une épée",
  "Fermez les portes. Qu’ils apprennent à mourir sans nous",
  "Pardonne-moi. Je crois encore pouvoir te sauver",
  "Le Porteur ne purifie pas. Il se souvient.",
  "Que le regard brise la chaîne.",
  "Ce que le Porteur récupère, Gallia le perd."
].forEach((text) => canon(text, "M3 " + text.slice(0, 24)));

// Textes parlés de la mission 4.
["Arrête. Pose ton épée.",
  "Je cherche le Boucher.",
  "Bien sûr. C’est ce que tu dis à chaque fois.",
  "Tu me connais ?",
  "Je sais qui tu n’es pas.",
  "Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.",
  "De qui parles-tu ?",
  "Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.",
  "Le roi m’envoie",
  "Alors il a choisi de te perdre aussi.",
  "Cours au palais. Tu verras bien lequel de nous il attend.",
  "Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée.",
  "Que la chair se souvienne."
].forEach((text) => canon(text, "M4 " + text.slice(0, 24)));

// Les répliques du contenu doivent être celles de la bible, pas des reformulations.
Object.values(Mission3Content.visions).forEach((vision) => {
  vision.lines.filter((l) => l.speaker).forEach((l) => canon(l.text, "vision M3 " + l.speaker));
});
Mission4Content.dialogues.rovan.pages.filter((p) => p.speaker).forEach((p) => canon(p.text, "Rovan " + p.speaker));
Mission4Content.dialogues.rovan.pages.forEach((p) => {
  (p.choices || []).forEach((choice) => {
    (choice.pages || []).forEach((page) => canon(page.text, "choix Rovan"));
  });
});
Mission4Content.dialogues["ordre-royal"].pages.forEach((p) => { if (p.text[0] !== "[") canon(p.text, "ordre royal"); });
ok(!bible.includes("Ne rien demander"), "libellé d'interface W4-02 assumé comme non canonique");

// ---------------------------------------------------------------- Monde et identifiants
[["mission-3", Mission3Content], ["mission-4", Mission4Content]].forEach(([name, content]) => {
  const game = createGame(content);
  eq(game.mode, "playing", name + " démarre en jeu");
  ok(content.checkpoints.map((c) => c.id).includes(game.progress.checkpoint), name + " : checkpoint initial valide");
  const reloaded = GalliaLogic.deserializeProgress(GalliaLogic.serializeProgress(game.progress), content.id, content.checkpoints.map((c) => c.id));
  ok(!!reloaded, name + " : la sauvegarde initiale est relisible (bouton Continuer)");

  [["interactions", game.interactions], ["triggers", game.triggers], ["ennemis", game.enemies], ["breakables", game.breakables]].forEach(([label, list]) => {
    const ids = list.map((x) => x.id);
    eq(new Set(ids).size, ids.length, name + " : identifiants uniques " + label);
  });
  ["colliders", "floors"].forEach((key) => {
    const ids = game[key].map((x) => x.id).filter(Boolean);
    eq(new Set(ids).size, ids.length, name + " : identifiants uniques " + key);
  });
  const points = [{ id: "spawn", x: content.spawn.x, z: content.spawn.z }].concat(content.checkpoints);
  points.forEach((p) => ok(groundAt(game, p.x, p.z) > -20, name + " : plancher sous " + p.id));

  const apiMethods = ["box", "floor", "column", "water", "fireZone", "sprite", "addInteraction", "addTrigger",
    "addEnemy", "addBreakable", "setObjective", "setProgressText", "completeObjective", "objectiveDone", "flag",
    "addRelic", "setCheckpoint", "setTutorialProtect", "dialogue", "subtitle", "vision", "message", "sound",
    "music", "setZone", "save", "spawnBoss", "endMission", "giveReward", "dropHook", "setEnemyEnabled",
    "setInteractionEnabled", "setColliderEnabled", "removeInteraction", "teleport"];
  apiMethods.forEach((m) => eq(typeof game.api[m], "function", name + " : api." + m));
  ["state", "player", "progress", "boss"].forEach((m) => ok(game.api[m] !== undefined, name + " : api." + m));
});

// ---------------------------------------------------------------- Déclencheurs sur entrée
{
  const game = createGame(Mission3Content);
  let repeat = 0;
  let once = 0;
  game.addTrigger({ id: "test-repeat", x: 0, z: 46, radius: 3, once: false, onEnter: () => { repeat += 1; } });
  game.addTrigger({ id: "test-once", x: 0, z: 46, radius: 3, once: true, onEnter: () => { once += 1; } });
  frames(game, 3);
  eq(repeat, 1, "trigger répétable : une seule activation tant que le joueur reste inside");
  eq(once, 1, "trigger once : une activation");
  game.api.teleport(0, 54);
  frames(game, 2);
  game.api.teleport(0, 46);
  frames(game, 2);
  eq(repeat, 2, "trigger répétable : réarmé après sortie puis entrée");
  eq(once, 1, "trigger once : jamais réarmé");
}

// ---------------------------------------------------------------- Mission 3 complète
{
  const game = createGame(Mission3Content);
  use(game, "catacombes-fiole");
  eq(game.player.maxFioles, 3, "M3 : fiole temporaire des catacombes");
  const sCat = snap(game);

  // Régression du 29 décembre : les anciennes assertions validaient les approches
  // immédiatement après a.vision(). Elles vérifient désormais explicitement
  // l'absence de validation pendant la vision, puis sa validation dans onVisionEnd.
  fireVision(game, Mission3Content, "galerie-fresque-trigger", "galerie");
  fireVision(game, Mission3Content, "archive-vision-trigger", "archive");
  fireVision(game, Mission3Content, "chaussee-fresque-trigger", "chaussee");
  ["galerie", "archive", "chaussee", "sanctuaire"].forEach((id) => ok(game.objectiveDone(id), "M3 : objectif " + id));
  eq(collider(game, "sanctuary-door").enabled, false, "M3 : porte du sanctuaire ouverte");
  eq(collider(game, "lock-galerie").enabled, false, "M3 : verrou galerie masqué");
  const sApproaches = snap(game);

  fire(game, "boss-trigger");
  ok(!!game.boss, "M3 : boss invoqué");
  eq(game.boss.maxHp, 950, "M3 : 950 PV du Gardien");
  GalliaLogic.damageChain(game.boss, "chain-ouest", 100, game.events);
  GalliaLogic.damageChain(game.boss, "chain-est", 100, game.events);
  game.processEvents();
  eq(game.boss.eyeExposed, true, "M3 : Œil exposé après les deux chaînes");
  GalliaLogic.damageBoss3(game.boss, 2000, game.events);
  game.processEvents();
  eq(game.boss.dead, true, "M3 : Gardien mort");
  ok(game.objectiveDone("boss"), "M3 : objectif boss");
  ok(game.interactions.some((i) => i.id === "oeil-relic"), "M3 : relique disponible après le boss");
  const sBoss = snap(game);

  use(game, "oeil-relic");
  ok(game.progress.relics.includes("oeil-de-basalte"), "M3 : Œil de basalte dans l'inventaire");
  ok(game.interactions.some((i) => i.id === "autel-rite"), "M3 : autel du rite disponible");
  const sRelic = snap(game);

  use(game, "autel-rite");
  ok(game.objectiveDone("rite"), "M3 : rite du Regard");
  eq(game.player.capabilities.counter, true, "M3 : contre parfait débloqué");
  eq(collider(game, "sanctuary-north-door").enabled, false, "M3 : sortie nord ouverte par le rite");
  const sRite = snap(game);

  fire(game, "tutorial-zone");
  eq(game.player.tutorialProtect, true, "M3 : tutoriel protege la vie");
  game.pushEvent("counterSuccess", { sourceId: "tutorial-sentinel" });
  game.processEvents();
  ok(game.objectiveDone("tutoriel-contre"), "M3 : contre appris");
  eq(game.player.tutorialProtect, false, "M3 : protection levée après réussite");
  eq(collider(game, "tutorial-barrier").enabled, false, "M3 : barrière ouverte après le contre");
  eq(game.enemies.find((e) => e.id === "tutorial-sentinel").invulnerable, false, "M3 : Sentinelle plus invulnérable");
  const sTutorial = snap(game);

  use(game, "inscription-finale");
  ok(game.objectiveDone("inscription"), "M3 : inscription lue");
  ok(game.triggers.some((t) => t.id === "exit-mission"), "M3 : sortie créée après l'inscription");
  const sInscription = snap(game);
  fire(game, "exit-mission");
  eq(game.mode, "ended", "M3 : mission terminée");
  eq(game.progress.completed, true, "M3 : progression marquée terminée");

  // Restaurations : chaque étape rechargée doit rester jouable, sans softlock.
  const stages = [
    ["catacombes", sCat, (g) => eq(g.player.maxFioles, 3, "M3 restore : fiole temporaire réappliquée")],
    ["approaches", sApproaches, (g) => eq(collider(g, "sanctuary-door").enabled, false, "M3 restore : porte ouverte")],
    ["boss", sBoss, (g) => ok(g.interactions.some((i) => i.id === "oeil-relic"), "M3 restore : relique recréée")],
    ["relique", sRelic, (g) => ok(g.interactions.some((i) => i.id === "autel-rite"), "M3 restore : autel recréé")],
    ["rite", sRite, (g) => {
      eq(collider(g, "sanctuary-north-door").enabled, false, "M3 restore : nord ouvert");
      eq(collider(g, "tutorial-barrier").enabled, true, "M3 restore : barrière encore fermée");
      eq(g.enemies.find((e) => e.id === "tutorial-sentinel").invulnerable, true, "M3 restore : Sentinelle protégée");
    }],
    ["tutoriel", sTutorial, (g) => {
      eq(collider(g, "tutorial-barrier").enabled, false, "M3 restore : barrière ouverte");
      eq(g.enemies.find((e) => e.id === "tutorial-sentinel").invulnerable, false, "M3 restore : Sentinelle vulnérable");
    }],
    ["inscription", sInscription, (g) => ok(g.triggers.some((t) => t.id === "exit-mission"), "M3 restore : sortie recréée")]
  ];
  stages.forEach(([label, progress, check]) => {
    const g = createGame(Mission3Content, progress);
    check(g);
    ok(typeof g.content.restoreObjective(g.api) === "string", "M3 restore " + label + " : objectif restauré");
    frames(g, 4);
    ok(g.player.pos.y > g.killHeight, "M3 restore " + label + " : le joueur ne tombe pas dans le vide");
    eq(g.mode, "playing", "M3 restore " + label + " : toujours en jeu");
  });
}

// Rechargement pendant une vision M3 : aucune approche ne doit être perdue ni validée.
{
  const game = createGame(Mission3Content);
  game.ui = { startVision(id) { game.mode = "vision"; game.visionState = { id, line: 0 }; } };
  fire(game, "galerie-fresque-trigger");
  eq(game.mode, "vision", "M3 : rechargement simulé pendant la vision");
  eq(game.objectiveDone("galerie"), false, "M3 : aucune validation avant rechargement");
  const duringVision = snap(game);
  const reloaded = createGame(Mission3Content, duringVision);
  eq(reloaded.objectiveDone("galerie"), false, "M3 restore : approche toujours à faire");
  eq(collider(reloaded, "lock-galerie").enabled, true, "M3 restore : verrou toujours présent");
  fireVision(reloaded, Mission3Content, "galerie-fresque-trigger", "galerie");
  eq(collider(reloaded, "lock-galerie").enabled, false, "M3 restore : vision rejouée puis verrou ouvert");
}

// ---------------------------------------------------------------- Mission 4 complète
{
  const game = createGame(Mission4Content);
  const s0 = snap(game);

  use(game, "cloche-0");
  use(game, "cloche-1");
  use(game, "cloche-2");
  ok(game.objectiveDone("caserne"), "M4 : caserne terminée");
  eq(collider(game, "shortcut-caserne").enabled, false, "M4 : raccourci caserne ouvert");
  const sCaserne = snap(game);

  use(game, "vanne-aqueduc");
  eq(collider(game, "aqueduc-gate").enabled, false, "M4 : vanne ouverte");
  fire(game, "aqueduc-traversee");
  ok(game.objectiveDone("aqueduc"), "M4 : aqueduc terminé");
  eq(collider(game, "shortcut-egout").enabled, false, "M4 : égout ouvert");
  ok(game.flag("rovan-spawned"), "M4 : Rovan apparaît après deux quartiers");
  ok(game.interactions.some((i) => i.id === "rovan-talk"), "M4 : interaction Rovan présente");
  eq(game.enemies.some((e) => e.id === "rovan"), false, "M4 : Rovan n'est pas un ennemi tuable");
  const sDeuxQuartiers = snap(game);

  Mission4Content.onDialogueEnd("rovan", game.api);
  ok(game.objectiveDone("rovan"), "M4 : rencontre Rovan terminée");
  ok(game.flag("rovan-fuite"), "M4 : fuite de Rovan déclenchée");
  eq(game.interactions.some((i) => i.id === "rovan-talk"), false, "M4 : interaction Rovan retirée après la fuite");
  Mission4Content.update(game.api, 0.016);
  const sRovan = snap(game);

  // Barricade du marché brisée par un vrai coup d'épée simulé.
  game.player.pos.x = 18;
  game.player.pos.z = -13;
  game.yaw = -Math.PI / 2;
  const barricade = game.breakables.find((b) => b.id === "barricade");
  barricade.hp = 20;
  game.resolveSwordHit({ damage: 20, range: 2.2, arcDegrees: 100, knockback: 0, step: 0 });
  game.processEvents();
  ok(game.objectiveDone("marche"), "M4 : marché terminé par la barricade");
  eq(barricade.destroyed, true, "M4 : barricade détruite");
  eq(collider(game, "barricade-collider").enabled, false, "M4 : collision de la barricade levée");
  const sMarche = snap(game);

  use(game, "clef-abattoir");
  ok(game.objectiveDone("clef"), "M4 : clef récupérée");
  ok(game.objectiveDone("cathedrale"), "M4 : cathédrale terminée");
  ok(game.objectiveDone("abattoir-ouvert"), "M4 : abattoir ouvert après quatre quartiers et la clef");
  eq(collider(game, "abattoir-door").enabled, false, "M4 : porte de l'abattoir ouverte");
  eq(floor(game, "toit-raccourci-1").enabled, true, "M4 : toits de la citerne activés");
  eq(collider(game, "toit-raccourci-gate").enabled, false, "M4 : passage des toits ouvert");
  const sCathedrale = snap(game);

  fire(game, "boss-trigger");
  ok(!!game.boss, "M4 : Boucher invoqué");
  eq(game.boss.maxHp, 1250, "M4 : 1250 PV du Boucher");
  eq(game.boss.fireZones, 3, "M4 : trois zones de feu initiales");

  // Croc suspendu : exposition du Nœud, puis cooldown partagé.
  game.boss.pos.x = -8;
  game.boss.pos.z = -20;
  const croc = game.interactions.find((i) => i.id === "croc-0");
  ok(croc.condition(game.api), "M4 : croc utilisable quand le Boucher est dessous");
  eq(game.api.dropHook(), true, "M4 : croc abaissé");
  eq(game.boss.hp, 1190, "M4 : 60 dégâts de croc");
  eq(game.boss.nodeExposed, true, "M4 : Nœud exposé par le croc");
  eq(game.api.dropHook(), false, "M4 : croc en cooldown");
  game.processEvents();

  GalliaLogic.registerBoss4Counter(game.boss, game.events);
  GalliaLogic.registerBoss4Counter(game.boss, game.events);
  game.processEvents();
  eq(game.boss.nodeExposed, true, "M4 : deux contres exposent le Nœud");
  GalliaLogic.damageBoss4(game.boss, 5000, game.events);
  game.processEvents();
  eq(game.boss.dead, true, "M4 : Boucher mort");
  ok(game.objectiveDone("boss"), "M4 : objectif boss");
  eq(collider(game, "citerne-gate").enabled, false, "M4 : citerne ouverte");
  ok(game.decorations.filter((z) => z.id && z.id.indexOf("feu") === 0).every((z) => !z.enabled), "M4 : incendies éteints après le boss");
  ok(game.interactions.some((i) => i.id === "noeud-relic"), "M4 : Nœud de chair disponible");
  const sBoss = snap(game);

  use(game, "noeud-relic");
  ok(game.progress.relics.includes("noeud-de-chair"), "M4 : Nœud de chair dans l'inventaire");
  ok(game.interactions.some((i) => i.id === "citerne-rite"), "M4 : rite de la citerne disponible");
  const sRelic = snap(game);

  use(game, "citerne-rite");
  ok(game.objectiveDone("rite"), "M4 : rite de la Chair");
  eq(game.player.capabilities.combo, true, "M4 : Combo de Sang débloqué");
  eq(floor(game, "toit-sortie-1").enabled, true, "M4 : toits de sortie activés");
  eq(collider(game, "toit-sortie-gate").enabled, false, "M4 : passage est ouvert");
  eq(game.breakables.filter((b) => b.training).length, 3, "M4 : trois pantins de sang");
  const sRite = snap(game);

  // Contre-test de progression : les pantins sont un tutoriel facultatif, pas un
  // prerequisite de la sortie. Seule la condition du rite pilote exit-mission.
  const sortieSansPantins = createGame(Mission4Content, sRite);
  eq(sortieSansPantins.objectiveDone("pantins"), false, "M4 : pantins non requis pour ce parcours");
  fire(sortieSansPantins, "exit-mission");
  eq(sortieSansPantins.mode, "ended", "M4 : sortie valide sans objectif pantins");
  eq(sortieSansPantins.progress.completed, true, "M4 : fin conservée sans pantins");

  // Verticalité : depuis le sol, le toit à 3,4 m bloque le coup à travers le plancher.
  const pantinVertical = game.breakables.find((b) => b.id === "pantin-0");
  game.player.pos.x = 32;
  game.player.pos.z = -24;
  game.player.pos.y = 0;
  game.yaw = 0;
  game.resolveSwordHit({ damage: 18, range: 2.2, arcDegrees: 100, knockback: 0, step: 1 });
  eq(pantinVertical.hp, 68, "M4 : aucun dégât à un pantin depuis le sol sous le toit");
  eq(pantinVertical.destroyed, false, "M4 : pantin intact après coup traversant le plancher");

  // Un coup isolé ne compte pas. Seule la séquence 1, 2, 3 inflige 18, 18, 32.
  game.player.pos.y = 3.4;
  game.resolveSwordHit({ damage: 32, range: 2.2, arcDegrees: 100, knockback: 2, step: 3 });
  game.processEvents();
  eq(pantinVertical.hp, 68, "M4 : un troisième coup isolé n’endommage pas le pantin");
  eq(game.flag("pantins-count") || 0, 0, "M4 : un coup isolé ne compte pas comme séquence");
  for (let n = 0; n < 3; n += 1) {
    const pantin = game.breakables.find((b) => b.id === "pantin-0");
    game.player.pos.x = 32;
    game.player.pos.z = -24;
    game.player.pos.y = 3.4;
    game.yaw = 0;
    [1, 2, 3].forEach((step) => {
      game.resolveSwordHit({ damage: GalliaLogic.RULES.combo.damages[step - 1], range: 2.2, arcDegrees: 100, knockback: step === 3 ? 2 : 0, step });
      game.processEvents();
      if (step < 3) eq(pantin.destroyed, false, "M4 : pantin encore debout après le coup " + step + " séquence " + n);
    });
    eq(pantin.destroyed, true, "M4 : pantin détruit par le Combo complet " + n);
    Mission4Content.update(game.api, 3);
    eq(pantin.destroyed, false, "M4 : pantin relevé " + n);
    eq(pantin.hp, pantin.maxHp, "M4 : pantin soigné " + n);
    eq(pantin.comboProgress, 0, "M4 : séquence réinitialisée au relevage " + n);
  }
  ok(game.objectiveDone("pantins"), "M4 : objectif pantins après trois séquences");
  const sPantins = snap(game);

  // Téléportation sur un toit : le joueur doit arriver à 3,4 m, pas dans le vide.
  game.api.teleport(34, -24);
  eq(game.player.pos.y, 3.4, "M4 : arrivée sur le toit à la bonne hauteur");
  frames(game, 4);
  eq(game.player.pos.y, 3.4, "M4 : le joueur reste sur le toit");

  fire(game, "exit-mission");
  eq(game.mode, "ended", "M4 : mission terminée");
  eq(game.progress.completed, true, "M4 : progression terminée");

  const stages = [
    ["initial", s0, (g) => ok(g.progress.checkpoint === "fontaine", "M4 restore initial : checkpoint fontaine")],
    ["caserne", sCaserne, (g) => eq(collider(g, "shortcut-caserne").enabled, false, "M4 restore caserne")],
    ["deux-quartiers", sDeuxQuartiers, (g) => ok(g.interactions.some((i) => i.id === "rovan-talk"), "M4 restore : Rovan réapparait")],
    ["rovan", sRovan, (g) => {
      eq(g.interactions.some((i) => i.id === "rovan-talk"), false, "M4 restore : Rovan parti");
      ok(g.flag("rovan-gone"), "M4 restore : fuite mémorisée");
    }],
    ["marche", sMarche, (g) => {
      eq(g.breakables.find((b) => b.id === "barricade").destroyed, true, "M4 restore : barricade détruite");
      eq(collider(g, "barricade-collider").enabled, false, "M4 restore : collision barricade levée");
    }],
    ["cathedrale", sCathedrale, (g) => {
      eq(collider(g, "abattoir-door").enabled, false, "M4 restore : abattoir ouvert");
      eq(floor(g, "toit-raccourci-1").enabled, true, "M4 restore : raccourci toits actif");
    }],
    ["boss", sBoss, (g) => {
      ok(g.interactions.some((i) => i.id === "noeud-relic"), "M4 restore : Nœud recréé");
      ok(g.decorations.filter((z) => z.id && z.id.indexOf("feu") === 0).every((z) => !z.enabled), "M4 restore : feux éteints");
    }],
    ["relique", sRelic, (g) => ok(g.interactions.some((i) => i.id === "citerne-rite"), "M4 restore : citerne recréée")],
    ["rite", sRite, (g) => {
      eq(g.breakables.filter((b) => b.training).length, 3, "M4 restore : pantins recréés");
      eq(floor(g, "toit-sortie-1").enabled, true, "M4 restore : toits de sortie actifs");
      eq(collider(g, "toit-sortie-gate").enabled, false, "M4 restore : passage est ouvert");
    }],
    ["pantins", sPantins, (g) => ok(g.objectiveDone("pantins"), "M4 restore : objectif pantins conservé")]
  ];
  stages.forEach(([label, progress, check]) => {
    const g = createGame(Mission4Content, progress);
    check(g);
    ok(typeof g.content.restoreObjective(g.api) === "string", "M4 restore " + label + " : objectif restauré");
    frames(g, 4);
    ok(g.player.pos.y > g.killHeight, "M4 restore " + label + " : pas de chute dans le vide");
    eq(g.mode, "playing", "M4 restore " + label + " : toujours en jeu");
  });
}

// ---------------------------------------------------------------- Régressions ciblées
{
  const game = createGame(Mission3Content);
  game.playTime = 12.5;
  game.deaths = 2;
  game.progress.playTime = 12.5;
  game.progress.deaths = 2;
  game.respawn();
  eq(game.deaths, 3, "Respawn : le nombre de morts est incrémenté puis conservé");
  eq(game.progress.deaths, 3, "Respawn : la progression conserve les morts");
  ok(game.playTime >= 12.5, "Respawn : le temps actif n'est pas remis à zéro");
  const saved = GalliaLogic.deserializeProgress(storage.get(Mission3Content.saveKey), "mission-3", Mission3Content.checkpoints.map((c) => c.id));
  eq(saved && saved.deaths, 3, "Respawn : les morts sont sérialisées");
}

{
  const game = createGame(Mission3Content);
  ["galerie", "archive", "chaussee"].forEach((id) => GalliaLogic.completeObjective(game.progress, id, game.events));
  game.processEvents();
  fire(game, "boss-trigger");
  GalliaLogic.damageChain(game.boss, "chain-ouest", 100, game.events);
  GalliaLogic.damageChain(game.boss, "chain-est", 100, game.events);
  GalliaLogic.damageBoss3(game.boss, 5000, game.events);
  game.processEvents();
  use(game, "oeil-relic");
  const raw = storage.get(Mission3Content.saveKey);
  const saved = GalliaLogic.deserializeProgress(raw, "mission-3", Mission3Content.checkpoints.map((c) => c.id));
  ok(saved && saved.relics.includes("oeil-de-basalte"), "Interaction : la relique est présente dans la sauvegarde sérialisée immédiate");
}

{
  const game = createGame(Mission4Content);
  ["caserne", "aqueduc", "marche"].forEach((id) => GalliaLogic.completeObjective(game.progress, id, game.events));
  use(game, "clef-abattoir");
  eq(collider(game, "abattoir-door").enabled, true, "M4 : les quatre quartiers ne suffisent pas sans la fuite requise de Rovan");
  const rovan = game.interactions.find((i) => i.id === "rovan-talk");
  ok(!!rovan, "M4 : Rovan apparaît quand les quartiers sont prêts");
  eq(rovan && rovan.x, 0, "M4 : Rovan a une position fixe sur la fontaine");
  eq(rovan && rovan.z, 9, "M4 : Rovan ne spawn pas dans la géométrie du quartier");
  ok(groundAt(game, 0, 9) > -20, "M4 : le spawn fixe de Rovan est sur un plancher");
  Mission4Content.onDialogueEnd("rovan", game.api);
  eq(collider(game, "abattoir-door").enabled, false, "M4 : la fuite de Rovan débloque l'abattoir si les quartiers sont prêts");
}

{
  const m3 = createGame(Mission3Content);
  eq(groundAt(m3, 0, 33), 0, "M3 : arrivée et parvis sont continus à z=33");
  const m4 = createGame(Mission4Content);
  [-32, -30, -28].forEach((x) => eq(groundAt(m4, x, 0), 0, "M4 : jonction est de la caserne continue à x=" + x));
}

{
  const game = createGame(Mission3Content);
  GalliaLogic.completeObjective(game.progress, "rite", game.events);
  game.events.length = 0;
  const sentinel = game.enemies.find((e) => e.id === "tutorial-sentinel");
  game.player.pos.x = 29.1;
  game.player.pos.z = -30;
  game.player.pos.y = 0;
  sentinel.pos.x = 34;
  sentinel.pos.z = -30;
  sentinel.state = "chase";
  sentinel.cooldown = 0;
  const ctx = { player: game.player, events: [], attackTokens: 0, uncounterableActive: 0, time: 0, allies: game.enemies, random: () => 0.5, world: game };
  for (let i = 0; i < 240 && sentinel.state !== "announce"; i += 1) {
    ctx.time += 1 / 60;
    GalliaLogic.updateEnemy(sentinel, 1 / 60, ctx);
  }
  ok(sentinel.pos.x >= 30.83, "M3 : la Sentinelle reste derrière la barrière grâce aux collisions");
  ok(GalliaLogic.dist2d(sentinel.pos, game.player.pos) <= sentinel.def.range + 0.4, "M3 : le tutoriel reste à portée de part et d'autre de la barrière");
  eq(sentinel.state, "announce", "M3 : la Sentinelle peut annoncer sa première attaque");
  ctx.events.length = 0;
  sentinel.timer = 0.0001;
  sentinel.attackTarget = { x: game.player.pos.x, z: game.player.pos.z };
  sentinel.attackCounterable = true;
  game.player.counterState = "window";
  game.player.counterTimer = 0.18;
  GalliaLogic.updateEnemy(sentinel, 0.001, ctx);
  game.events = ctx.events;
  game.processEvents();
  ok(game.objectiveDone("tutoriel-contre"), "M3 : le contre reste possible et termine le tutoriel");
  eq(collider(game, "tutorial-barrier").enabled, false, "M3 : la barrière s'ouvre après le contre");
}

{
  const game = createGame(Mission4Content);
  use(game, "cloche-0");
  use(game, "cloche-1");
  use(game, "cloche-2");
  use(game, "vanne-aqueduc");
  fire(game, "aqueduc-traversee");
  const sprite = { visible: true, position: { x: 0, y: 1.1, z: 9, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } };
  game.flag("rovan-sprite", sprite);
  Mission4Content.onDialogueEnd("rovan", game.api);
  eq(collider(game, "abattoir-door").enabled, true, "M4 fuite : la porte de l’abattoir reste fermée pendant le contre-test");
  const samples = [];
  for (let i = 0; i < 600 && !game.flag("rovan-gone"); i += 1) {
    Mission4Content.update(game.api, 1 / 60);
    const pos = game.flag("rovan-pos");
    samples.push({ x: pos.x, z: pos.z });
  }
  ok(samples.length > 60, "M4 fuite : la fuite est animée au lieu de disparaître immédiatement");
  ok(game.flag("rovan-gone"), "M4 fuite : Rovan atteint sa sortie technique");
  eq(sprite.visible, false, "M4 fuite : le sprite est masqué à la sortie");
  ok(samples.every((p) => p.x === 0 && p.z >= 9 && p.z <= 30), "M4 fuite : trajectoire sud bornée, sans traverser la fontaine ni l’abattoir");
  ok(samples[samples.length - 1].z > 28, "M4 fuite : Rovan parcourt réellement le couloir sud");
  samples.forEach((p, index) => {
    ok(groundAt(game, p.x, p.z) > -20, "M4 fuite : plancher présent à l’échantillon " + index);
    const blocked = game.colliders.some((c) => c.enabled !== false && c.solid !== false && c.maxY > 0.45 && c.minY < 1.7 &&
      p.x > c.minX - 0.3 && p.x < c.maxX + 0.3 && p.z > c.minZ - 0.3 && p.z < c.maxZ + 0.3);
    ok(!blocked, "M4 fuite : aucun collider traversé à l’échantillon " + index);
  });
}

console.log("CONTENT " + passed + "/" + (passed + failed));
if (failed > 0) process.exit(1);
