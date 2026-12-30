"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createMenuHarness, ROOT } = require("./menu-harness.js");
const ASSETS = require("../../mission-2-40min/js/mission-2-assets.js");
const WORLD = require("../../mission-2-40min/js/mission-2-world.js");
const { fullProgress } = require("./campaign-fixtures.js");

const reportPath = process.argv[2] || path.join(__dirname, "reports", "da-manifest.json");
const manifestPath = path.join(ROOT, "docs/da-manifest.json");
const helperPath = path.join(ROOT, "mission-1-30min/js/standalone-helpers.js");
const assetsPath = path.join(ROOT, "mission-2-40min/js/mission-2-assets.js");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const helper = fs.readFileSync(helperPath, "utf8");
const assetsSource = fs.readFileSync(assetsPath, "utf8");
const sourceSha256 = crypto.createHash("sha256").update(assetsSource).digest("hex");
const declarations = ASSETS.ASSET_DECLARATIONS;
const allowed = ["mission-2-surfaces", "mission-2-fire", "mission-2-sang-noir", "mission-2-zone-geometry", "mission-2-props-pages"];
const blocked = ["mission-2-actors", "mission-2-choeur-ecorche"];
const NEUTRAL_WHITE = `#${"ffffff"}`;
const WALKABLE_TINT = `#${"d2d0d0"}`;
const existingPalette = new Set([
  ...manifest.families.surface.palette,
  ...manifest.families.fire.palette
].map((color) => color.toLowerCase()));
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) throw new Error(message || "Échec du contrôle DA");
}

function equal(actual, expected, message) {
  check(Object.is(actual, expected), `${message || "Valeurs différentes"}: actual=${actual}, expected=${expected}`);
}

function deepEqual(actual, expected, message) {
  check(JSON.stringify(actual) === JSON.stringify(expected), `${message || "Structures différentes"}: actual=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
}

function readDeclaredBytes(relative, encoding) {
  const bytes = fs.readFileSync(path.join(ROOT, relative));
  if (!encoding) return bytes;
  if (encoding !== "svg-xlink-png-base64") throw new Error(`Encodage déclaré non pris en charge: ${encoding}`);
  const match = bytes.toString("utf8").match(/xlink:href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
  if (!match) throw new Error(`PNG Base64 absent du wrapper SVG: ${relative}`);
  const decoded = Buffer.from(match[1], "base64");
  if (decoded.toString("hex", 0, 8) !== "89504e470d0a1a0a") throw new Error(`Signature PNG décodée absente: ${relative}`);
  return decoded;
}

const embeddedMatch = helper.match(/^const DA_MANIFEST = (.*);$/m);
check(embeddedMatch, "DA_MANIFEST embarqué introuvable");
const embedded = JSON.parse(embeddedMatch[1]);
const comparable = Object.fromEntries(Object.entries(manifest).filter(([key]) => key !== "mission1Candidate"));
deepEqual(embedded, comparable, "Le manifeste hors mission1Candidate doit égaler DA_MANIFEST");
equal(manifest.version, "1.7.0", "Version du manifeste");
equal(manifest.visualRevision, "2026-12-30-M1-FEEDBACK", "Révision visuelle");
equal(manifest.mission2Candidate.sourceSha256, sourceSha256, "SHA-256 de la source candidate");
equal(manifest.mission2Candidate.preservedAssetsChanged, false, "Aucun asset préservé déclaré modifié");
deepEqual(manifest.mission2Candidate.declaredAssets, allowed, "Déclarations M2 autorisées");
deepEqual(manifest.mission2Candidate.blockedDeclarations.map((entry) => entry.key), blocked, "Déclarations M2 bloquées");
deepEqual(manifest.mission2Candidate.newColors, [], "Aucune nouvelle couleur déclarée");
check(!/#[bB]52[aA]2[dD]|#[6fF]1518/.test(JSON.stringify(manifest)), "Les rouges à arbitrer ne doivent pas entrer dans le manifeste documenté");
check(!/#[bB]52[aA]2[dD]|#[6fF]1518/.test(JSON.stringify(embedded)), "Les rouges à arbitrer ne doivent pas entrer dans DA_MANIFEST");

check(Array.isArray(declarations), "Déclarations d’assets absentes");
equal(declarations.length, 7, "Nombre de déclarations M2");
equal(new Set(declarations.map((entry) => entry.key)).size, declarations.length, "Clés de déclaration uniques");
for (const key of allowed) {
  const declaration = declarations.find((entry) => entry.key === key);
  const entry = manifest.assets[key];
  check(declaration, `Déclaration source absente: ${key}`);
  check(entry, `Entrée de manifeste absente: ${key}`);
  deepEqual(entry.raster, declaration.raster, `Raster déclaré: ${key}`);
  equal(entry.family, declaration.family, `Famille déclarée: ${key}`);
  deepEqual(entry.palette, [...new Set(declaration.palette)], `Palette déclarée: ${key}`);
  equal(entry.sourceSha256, sourceSha256, `SHA-256 de l’asset: ${key}`);
  equal(entry.nearestNeighbor, true, `Nearest-neighbor: ${key}`);
  equal(entry.mipmaps, false, `Mipmaps: ${key}`);
  deepEqual(entry.newColors, [], `Nouvelles couleurs: ${key}`);
  for (const color of entry.palette) {
    check(existingPalette.has(color.toLowerCase()), `Couleur hors palettes existantes dans ${key}: ${color}`);
  }
  if (key === "mission-2-sang-noir") {
    deepEqual(entry.palette, ["#000000"], "Le Sang Noir M2 reste strictement noir");
    equal(entry.strictBlack, true, "Règle strict-black déclarée");
  }
}
for (const key of blocked) {
  const declaration = declarations.find((entry) => entry.key === key);
  check(declaration, `Déclaration bloquée absente de la source: ${key}`);
  check(declaration.status.includes("BLOQUEE"), `Statut bloqué absent dans la source: ${key}`);
  equal(manifest.assets[key], undefined, `Une déclaration bloquée ne doit pas être activée: ${key}`);
  const candidate = manifest.mission2Candidate.blockedDeclarations.find((entry) => entry.key === key);
  check(candidate && candidate.reason.includes("arbitrage explicite de Ryan"), `Arbitrage DA non documenté: ${key}`);
}
function checkNoFalseApproval(value, location) {
  if (typeof value === "string") {
    check(!/approuv|approved/i.test(value), `Approbation non fondée dans ${location}: ${value}`);
  } else if (Array.isArray(value)) {
    value.forEach((entry, index) => checkNoFalseApproval(entry, `${location}[${index}]`));
  } else if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) checkNoFalseApproval(entry, `${location}.${key}`);
  }
}
checkNoFalseApproval(manifest, "docs/da-manifest.json");
checkNoFalseApproval(embedded, "DA_MANIFEST");
const feedbackAllowed = ["mission1-chapel-drawing-v11", "mission1-chapel-fresco-a", "ground-mud", "road-cobbles", "m2-stone-floor", "m2-wood-floor"];
deepEqual(manifest.mission1Feedback.declaredAssets, feedbackAllowed, "Assets du retour M1 déclarés");
equal(manifest.mission1Feedback.requestedChanges.length, 7, "Les sept demandes de Ryan doivent être distinctes");
equal(manifest.mission1Feedback.newColors.length, 0, "Le retour M1 ne déclare aucune nouvelle couleur");
equal(manifest.mission1Feedback.preservedAssetsChanged, false, "Le retour M1 préserve les assets gelés");
equal(manifest.mission1Feedback.artisticApproval, "REQUISE", "La validation artistique ne doit pas être présumée");
deepEqual(manifest.mission2Candidate.derivedRasterAssets, ["m2-stone-floor", "m2-wood-floor"], "Planchers M2 dérivés déclarés");
check(!manifest.families.surface.palette.some((color) => color.toLowerCase() === NEUTRAL_WHITE), "Le blanc neutre ne doit pas entrer dans la palette surface");
check(!manifest.families.fire.palette.some((color) => color.toLowerCase() === NEUTRAL_WHITE), "Le blanc neutre ne doit pas entrer dans la palette feu");
for (const key of feedbackAllowed) {
  const entry = manifest.assets[key];
  check(entry, `Asset feedback absent du manifeste: ${key}`);
  equal(entry.family, "surface", `Famille feedback: ${key}`);
  deepEqual(entry.newColors, [], `Nouvelles couleurs feedback: ${key}`);
  equal(entry.nearestNeighbor, true, `Nearest-neighbor feedback: ${key}`);
  equal(entry.mipmaps, false, `Mipmaps feedback: ${key}`);
  check(entry.status.includes("VALIDATION ARTISTIQUE") && entry.status.includes("REQUIS"), `Statut de proposition absent: ${key}`);
  check(entry.palette.every((color) => existingPalette.has(color.toLowerCase())), `Palette feedback hors baseline: ${key}`);
  check(!entry.palette.some((color) => color.toLowerCase() === NEUTRAL_WHITE), `Blanc neutre injecté dans les pixels: ${key}`);
  const nativePath = path.join(ROOT, entry.nativeSource);
  check(fs.existsSync(nativePath), `Source native feedback absente: ${key}`);
  if (fs.existsSync(nativePath)) equal(crypto.createHash("sha256").update(readDeclaredBytes(entry.nativeSource, entry.nativeEncoding)).digest("hex"), entry.nativeSha256, `SHA native feedback décodé: ${key}`);
  if (entry.source.startsWith("docs/")) {
    const sourcePath = path.join(ROOT, entry.source);
    check(fs.existsSync(sourcePath), `Source feedback absente: ${key}`);
    if (fs.existsSync(sourcePath)) equal(crypto.createHash("sha256").update(readDeclaredBytes(entry.source, entry.sourceEncoding)).digest("hex"), entry.sourceSha256, `SHA source feedback décodé: ${key}`);
  } else {
    equal(entry.sourceSha256, sourceSha256, `SHA source procédurale feedback: ${key}`);
  }
  if (["ground-mud", "road-cobbles", "m2-stone-floor", "m2-wood-floor"].includes(key)) {
    equal(entry.walkableSurface, true, `Surface marchable déclarée: ${key}`);
    equal(entry.blackPixels, 0, `Pixel noir dans une surface marchable: ${key}`);
    equal(entry.transparentPixels, 0, `Transparence dans une surface marchable: ${key}`);
    equal(entry.material, WALKABLE_TINT, `Teint walkable: ${key}`);
  } else {
    equal(entry.walkableSurface, false, `Props de chapelle hors surfaces marchables: ${key}`);
    equal(entry.material, NEUTRAL_WHITE, `Multiplicateur neutre du prop: ${key}`);
  }
}
check(!/\.fillRect\s*\(|\bdaRawFill\s*\(/.test(assetsSource), "La fabrique M2 doit passer par pixelTexture/px, sans fillRect direct");

const h = createMenuHarness();
h.evaluate("TEXTURE_CACHE.clear()");
h.sandbox.__daProgression = fullProgress();
const instantiated = JSON.parse(h.evaluate(`JSON.stringify((() => {
  const assets = GalliaMission2Assets.createMission2Assets(__menu.scene, __menu.camera);
  const originalFog = __menu.scene.fog;
  const originalBackground = __menu.scene.background;
  assets.setActive(true);
  const zoneReports = [];
  for (const zoneId of GalliaMission2World.ZONE_ORDER) {
    const zone = GalliaMission2World.getZone(zoneId);
    const enemies = GalliaMission2Simulation.createEnemies(zone);
    const boss = zoneId === "arena" ? GalliaMission2Simulation.createBossState(zone) : null;
    if (boss) {
      GalliaMission2Simulation.startBoss(boss);
      boss.state = "exposed";
      boss.exposureRemaining = 8;
    }
    const views = ["front", "side", "back"];
    const phases = [
      { ratio: 1, state: "chase", hurtFlash: 0, dead: false, time: 0.05 },
      { ratio: 0.5, state: "telegraph", hurtFlash: 0, dead: false, time: 0.15 },
      { ratio: 0.2, state: "chase", hurtFlash: 0.1, dead: false, time: 0.25 },
      { ratio: 0, state: "dead", hurtFlash: 0, dead: true, time: 0.35 }
    ];
    for (const view of views) {
      for (const phase of phases) {
        enemies.forEach((enemy, index) => {
          enemy.yaw = 0;
          enemy.state = phase.state;
          enemy.hp = Math.round(enemy.maxHp * phase.ratio);
          enemy.hurtFlash = phase.hurtFlash;
          enemy.dead = phase.dead;
          const offset = view === "side" ? { x: 5, z: 0 } : view === "back" ? { x: 0, z: 5 } : { x: 0, z: -5 };
          __menu.camera.position.set(enemy.x + offset.x, enemy.y + 1.6, enemy.z + offset.z);
          if (boss && index === 0) __menu.camera.position.set(boss.x + offset.x, boss.y + 1.6, boss.z + offset.z);
        });
        assets.sync({
          zoneId,
          progression: __daProgression,
          player: {},
          enemies,
          boss,
          camera: __menu.camera,
          finalTouch: false,
          tutorial: {}
        }, 0.05, phase.time);
      }
    }
    zoneReports.push({ zoneId, enemies: enemies.length, boss: Boolean(boss) });
  }
  assets.handleEvent({ type: "enemyHit", x: 0, y: 0, z: 0 });
  assets.sync({
    zoneId: "exitGallery",
    progression: __daProgression,
    player: {},
    enemies: [],
    boss: null,
    camera: __menu.camera,
    finalTouch: true,
    tutorial: {}
  }, 0.05, 0.5);
  assets.onLanternChanged(false);
  assets.onLanternChanged(true);
  let meshes = 0;
  let sprites = 0;
  let floors = 0;
  let walls = 0;
  assets.getRoot().traverse((object) => {
    if (object.isMesh) meshes += 1;
    if (object.isSprite) sprites += 1;
    if (object.userData.floorId) floors += 1;
    if (object.userData.wallId) walls += 1;
  });
  const textures = Array.from(TEXTURE_CACHE.entries()).map(([key, texture]) => ({
    key,
    width: texture.image.width,
    height: texture.image.height,
    magFilter: texture.magFilter,
    minFilter: texture.minFilter,
    generateMipmaps: texture.generateMipmaps,
    imageSmoothingEnabled: texture.image.context.imageSmoothingEnabled,
    operations: texture.image.operations
  }));
  assets.setActive(false);
  return {
    zoneReports,
    textures,
    geometry: { meshes, sprites, floors, walls },
    atmosphereRestored: __menu.scene.fog === originalFog && __menu.scene.background === originalBackground,
    nearestFilter: THREE.NearestFilter
  };
})())`));

check(instantiated.textures.length >= 20, `Trop peu de textures M2 instanciées: ${instantiated.textures.length}`);
equal(instantiated.zoneReports.length, WORLD.ZONE_ORDER.length, "Toutes les zones doivent être construites");
check(instantiated.geometry.meshes > 0 && instantiated.geometry.sprites > 0, "Géométries et sprites M2 absents");
check(instantiated.geometry.floors > 0 && instantiated.geometry.walls > 0, "Sols et murs M2 absents");
equal(instantiated.atmosphereRestored, true, "L’atmosphère M1 doit être restaurée à la désactivation");
let operationCount = 0;
const operationColors = new Set();
for (const texture of instantiated.textures) {
  check(/^m2-|^fire-m2-/.test(texture.key), `Texture étrangère au périmètre M2 après purge: ${texture.key}`);
  equal(texture.imageSmoothingEnabled, false, `Lissage canvas interdit: ${texture.key}`);
  equal(texture.magFilter, instantiated.nearestFilter, `Filtre grossissant: ${texture.key}`);
  equal(texture.minFilter, instantiated.nearestFilter, `Filtre minifiant: ${texture.key}`);
  equal(texture.generateMipmaps, false, `Mipmaps interdits: ${texture.key}`);
  for (const operation of texture.operations) {
    operationCount += 1;
    equal(operation.type, "fillRect", `Opération de pixel non autorisée dans ${texture.key}: ${operation.type}`);
    const color = String(operation.color).toLowerCase();
    operationColors.add(color);
    check(existingPalette.has(color), `Couleur de pixel hors palettes surface/feu dans ${texture.key}: ${color}`);
  }
}
check(operationCount > 1000, `Opérations de pixels M2 insuffisantes: ${operationCount}`);
const keys = new Set(instantiated.textures.map((texture) => texture.key));
for (const key of ["m2-stone", "m2-wood", "fire-m2-relic-glow", "m2-book-pages", "m2-blood-particle", "m2-blood-player-vein", "fire-m2-resonator-sprite"]) {
  check(keys.has(key), `Texture réellement instanciée absente: ${key}`);
}
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-actor-charred-")), "Sprite Rôdeur calciné non instancié");
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-actor-stalker-")), "Sprite Traqueur non instancié");
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-actor-chorister-")), "Sprite Choriste non instancié");
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-actor-vein-")), "Sprite Veine non instancié");
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-actor-choeur-") && texture.key.endsWith("-boss")), "Sprite du Chœur non instancié");
check(instantiated.textures.some((texture) => texture.key === "m2-book-pages" && texture.width === 16 && texture.height === 16), "Raster des pages 16 × 16 absent");
check(instantiated.textures.some((texture) => texture.key.startsWith("fire-m2-") && texture.width === 32 && texture.height === 32), "Raster de feu 32 × 32 absent");
check(instantiated.textures.some((texture) => texture.key.startsWith("m2-blood-") && texture.width === 16 && texture.height === 16), "Raster de Sang Noir 16 × 16 absent");
deepEqual(h.errors, [], "Aucune erreur console pendant l’instanciation DA");

const report = {
  schema: "gallia.mission-2.da-manifest.v1",
  status: "PASS_SOFTWARE_ONLY",
  manifestStatus: "BLOCKED_PENDING_RYAN_FOR_ACTOR_AND_CHOEUR_DECLARATIONS",
  complete: false,
  checks,
  manifestVersion: manifest.version,
  visualRevision: manifest.visualRevision,
  sourceSha256,
  declaredAssets: allowed,
  blockedDeclarations: blocked,
  texturesInstantiated: instantiated.textures.length,
  pixelOperations: operationCount,
  operationColors: [...operationColors].sort(),
  geometry: instantiated.geometry,
  zones: instantiated.zoneReports,
  embeddedManifestExact: true,
  limits: [
    "THREE r128 et le vrai générateur M2 sont exécutés sous Node ; DOM, canvas 2D et WebGLRenderer sont simulés.",
    "Les opérations fillRect et leurs couleurs sont instrumentées, pas les pixels d’un vrai GPU ni le rendu sous lanterne.",
    "Les declarations mission-2-actors et mission-2-choeur-ecorche restent hors manifeste tant que Ryan n’a pas arbitré les deux rouges existants.",
    "Aucun rendu navigateur, WebGL réel, écoute, mesure de performance, validation artistique ou playtest humain."
  ]
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(`${report.status}: ${checks} contrôles, ${report.texturesInstantiated} textures, ${operationCount} opérations; manifeste=${report.manifestStatus}; rapport=${reportPath}`);
