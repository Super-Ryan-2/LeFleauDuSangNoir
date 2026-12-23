function noise(seed) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}


const clampNumber = (value, min, max) => Math.max(min, Math.min(max, value));

const PLAYER_BOUNDS = { minX: -22, maxX: 22, minZ: -36, maxZ: 40 };
const PLAYER_START = [0, 1.6, 38];
const PLAYER_COLLISION_RADIUS = 0.34;
const VILLAGE_ENTRY_Z = 7.2;
const APPROACH_HALF_WIDTH = 3;
const MAEL_POSITION = [-1.5, 0, -21.5];
const BROKEN_BELL_POSITION = [-7.8, 0, -30.5];
const MAEL_INTERACTION_DISTANCE = 2.0;
const INTERACTION_DISTANCE = 2.4;

const HOUSE_SPRITES = [
  { x: -5.4, z: 3.8, w: 5.8, h: 5.4, variant: 0, r: 1.35 },
  { x: 5.7, z: 1.8, w: 5.4, h: 5.0, variant: 1, r: 1.30 },
  { x: -6.0, z: -3.4, w: 5.2, h: 4.9, variant: 2, r: 1.25 },
  { x: 6.1, z: -6.2, w: 5.8, h: 5.6, variant: 0, r: 1.35 },
  { x: -6.2, z: -11.0, w: 5.6, h: 5.2, variant: 1, r: 1.30 },
  { x: 6.3, z: -14.2, w: 5.4, h: 5.0, variant: 2, r: 1.30 },
  { x: -6.0, z: -18.2, w: 5.8, h: 5.5, variant: 0, r: 1.35, ruined: true },
  { x: 5.9, z: -22.0, w: 5.2, h: 4.9, variant: 1, r: 1.25 },
  { x: -2.4, z: -28.0, w: 7.2, h: 8.2, variant: 3, r: 2.10 },
  { x: 6.2, z: -31.5, w: 6.2, h: 8.4, variant: 4, r: 0, solid: false },
  // Extension de la mission 1 : ajout après les indices existants pour préserver
  // les quatre portes et les trajectoires de fuite des villageois.
  { x: -17.2, z: -7.5, w: 5.4, h: 5.2, variant: 2, r: 1.30 },
  { x: 17.4, z: -13.5, w: 5.8, h: 5.5, variant: 0, r: 1.35 },
  { x: -17.4, z: -21.5, w: 5.6, h: 5.4, variant: 1, r: 1.30, ruined: true },
  { x: 17.8, z: -29.5, w: 6.0, h: 6.2, variant: 2, r: 1.35 }
];

const TREE_SPRITES = [
  { x: -8.4, z: 5.0, w: 2.8, h: 5.6 },
  { x: 8.6, z: 4.5, w: 3.1, h: 6.0 },
  { x: -8.7, z: -1.0, w: 2.6, h: 5.2 },
  { x: 8.8, z: -4.0, w: 3.0, h: 5.8 },
  { x: -8.5, z: -8.0, w: 3.2, h: 6.2 },
  { x: 8.7, z: -11.0, w: 2.7, h: 5.4 },
  { x: -8.8, z: -15.5, w: 3.0, h: 5.9 },
  { x: 8.5, z: -19.0, w: 3.2, h: 6.3 },
  { x: -8.2, z: -23.0, w: 2.8, h: 5.5 },
  { x: 8.8, z: -26.0, w: 3.0, h: 6.0 },
  { x: -5.0, z: -33.0, w: 3.8, h: 7.2 },
  { x: -1.0, z: -35.0, w: 4.0, h: 7.8 },
  { x: 2.5, z: -34.0, w: 3.6, h: 7.0 },
  { x: 10.5, z: -31.0, w: 4.2, h: 8.0 },
  { x: -6.2, z: 12.5, w: 3.4, h: 6.4 },
  { x: 6.4, z: 15.5, w: 3.1, h: 5.9 },
  { x: -6.6, z: 20.5, w: 3.8, h: 7.0 },
  { x: 6.5, z: 23.5, w: 3.5, h: 6.6 },
  { x: -6.1, z: 27.5, w: 3.2, h: 6.1 },
  { x: 6.3, z: 28.5, w: 3.7, h: 6.8 },
  { x: -7.2, z: 32.5, w: 3.4, h: 6.5 },
  { x: 7.4, z: 35.5, w: 3.6, h: 6.9 },
  { x: -19.5, z: 2.0, w: 3.4, h: 6.6 },
  { x: 19.6, z: -4.0, w: 3.2, h: 6.2 },
  { x: -19.8, z: -14.5, w: 3.5, h: 6.8 },
  { x: 19.5, z: -22.0, w: 3.3, h: 6.4 },
  { x: -19.2, z: -33.5, w: 3.8, h: 7.2 }
];

const PROP_SPRITES = [
  { kind: "palisade", x: -5.8, z: 8.3, w: 6.4, h: 2.3, r: 0 },
  { kind: "palisade", x: 5.8, z: 8.3, w: 6.4, h: 2.3, r: 0 },
  { kind: "fence", x: -4.25, z: 10.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 10.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 14.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 14.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 18.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 18.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 22.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 22.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 26.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 26.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 30.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 30.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 34.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 34.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: -4.25, z: 38.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "fence", x: 4.25, z: 38.5, w: 2.4, h: 1.5, r: 0.45 },
  { kind: "well", x: 2.8, z: -22.0, w: 2.5, h: 2.8, r: 0.95 },
  { kind: "cart", x: -3.4, z: -7.2, w: 2.8, h: 1.6, r: 1.00 },
  { kind: "cart", x: 4.2, z: -18.5, w: 2.6, h: 1.5, r: 0.90 },
  { kind: "barrel", x: 3.8, z: 3.8, w: 0.7, h: 1.0, r: 0.35 },
  { kind: "barrel", x: -3.8, z: -14.8, w: 0.7, h: 1.0, r: 0.35 },
  { kind: "barrel", x: 4.1, z: -20.5, w: 0.8, h: 1.1, r: 0.35 },
  { kind: "fence", x: -4.0, z: -15.8, w: 3.2, h: 1.4, r: 0.55 },
  { kind: "fence", x: 4.6, z: -9.5, w: 3.0, h: 1.4, r: 0.55 },
  { kind: "brokenCart", x: -1.9, z: -5.8, w: 2.5, h: 1.2, r: 0.55, yaw: 0.35 },
  { kind: "brokenBarrel", x: 1.8, z: 3.0, w: 0.75, h: 0.65, r: 0.28, yaw: -0.4 },
  { kind: "brokenBarrel", x: -2.0, z: -12.0, w: 0.8, h: 0.6, r: 0.28, yaw: 0.7 },
  { kind: "brokenFence", x: 2.7, z: 8.9, w: 2.0, h: 1.0, r: 0.35, yaw: 0.2 },
  { kind: "cart", x: -10.2, z: -10.5, w: 2.6, h: 1.5, r: 0.90, yaw: -0.2 },
  { kind: "barrel", x: 10.4, z: -16.0, w: 0.8, h: 1.1, r: 0.35 },
  { kind: "brokenCart", x: 10.0, z: -25.5, w: 2.5, h: 1.2, r: 0.55, yaw: 0.5 },
  { kind: "fence", x: -10.0, z: -27.5, w: 3.0, h: 1.4, r: 0.55 },
  { kind: "bell", x: BROKEN_BELL_POSITION[0], z: BROKEN_BELL_POSITION[2], w: 0.85, h: 1.0, r: 0.30 }
];

const GROUND_DEBRIS = [
  { kind: "planks", x: -1.2, z: 5.8, w: 1.8, h: 0.8, r: 0.2 },
  { kind: "rubble", x: 1.4, z: 1.0, w: 1.5, h: 1.1, r: -0.3 },
  { kind: "tiles", x: -1.5, z: -2.8, w: 1.7, h: 1.0, r: 0.4 },
  { kind: "planks", x: 1.3, z: -8.8, w: 2.0, h: 0.7, r: -0.2 },
  { kind: "rubble", x: -1.4, z: -16.0, w: 1.8, h: 1.2, r: 0.1 },
  { kind: "tiles", x: 1.5, z: -21.0, w: 1.4, h: 0.9, r: 0.5 },
  { kind: "planks", x: -4.8, z: -18.0, w: 2.8, h: 1.0, r: 0.3 },
  { kind: "rubble", x: -4.5, z: -17.0, w: 2.4, h: 1.4, r: -0.4 }
];

const CORPSE_DECALS = [
  { x: -2.2, z: 4.5, w: 2.2, h: 1.1, r: 0.35, variant: 0 },
  { x: 2.4, z: -2.5, w: 2.0, h: 1.0, r: -0.5, variant: 1 },
  { x: -1.8, z: -17.5, w: 2.1, h: 1.0, r: 0.2, variant: 2 },
  { x: 1.1, z: 6.0, w: 1.8, h: 0.9, r: -0.4, variant: 1 },
  { x: -1.0, z: -0.8, w: 1.9, h: 0.9, r: 0.6, variant: 0 },
  { x: 2.0, z: -10.5, w: 1.7, h: 0.9, r: -0.2, variant: 2 },
  { x: -2.8, z: -13.2, w: 2.0, h: 1.0, r: 0.4, variant: 1 },
  { x: 1.4, z: -19.0, w: 1.8, h: 0.9, r: -0.6, variant: 0 },
  { x: -3.8, z: -23.0, w: 2.0, h: 1.0, r: 0.1, variant: 2 },
  { x: 3.0, z: 5.0, w: 1.7, h: 0.9, r: 0.8, variant: 1 },
  { x: -10.5, z: -5.5, w: 2.0, h: 1.0, r: -0.2, variant: 0 },
  { x: 10.5, z: -18.5, w: 2.1, h: 1.0, r: 0.4, variant: 1 },
  { x: -10.8, z: -24.5, w: 2.0, h: 1.0, r: -0.5, variant: 2 },
  { x: 1.2, z: 32.5, w: 1.8, h: 0.9, r: 0.3, variant: 0 }
];

const FIRE_SPRITES = [
  { x: -3.7, z: 1.8, scale: 1.0 },
  { x: 4.1, z: -4.5, scale: 0.9 },
  { x: -3.8, z: -16.8, scale: 1.1 },
  { x: 3.6, z: -23.0, scale: 0.85 },
  { x: -10.8, z: -12.5, scale: 0.80 },
  { x: 10.8, z: -27.0, scale: 0.90 }
];

function getHouseMetrics(data) {
  return {
    depth: clampNumber(data.w * 0.48, 1.8, 3.0),
    yaw: data.variant >= 3 ? 0 : data.x < 0 ? Math.PI / 2 : -Math.PI / 2
  };
}

function getHouseRoofMetrics(data) {
  // Seules les maisons ordinaires sont converties dans cette révision. La
  // chapelle, le moulin et les deux ruines conservent leur silhouette validée.
  if (data.ruined || data.variant > 2) return null;
  return Object.freeze({
    rasterHeight: 64,
    eaveCanvasY: 20,
    // Le trait de faîtage de 2 px commence à y=2 et occupe donc aussi y=1.
    ridgeCanvasY: 1,
    overhangX: 0.14,
    overhangZ: 0.12
  });
}

const HOUSE_COLLIDERS = HOUSE_SPRITES.filter((house) => house.solid !== false).map((house) => {
  const metrics = getHouseMetrics(house);
  return {
    x: house.x,
    z: house.z,
    halfX: house.w / 2,
    halfZ: metrics.depth / 2,
    yaw: metrics.yaw,
    ruined: Boolean(house.ruined)
  };
});

const OBSTACLES = [
  { x: MAEL_POSITION[0], z: MAEL_POSITION[2], r: 0.42 },
  ...TREE_SPRITES.filter((tree) => Math.abs(tree.x) < PLAYER_BOUNDS.maxX && tree.z > PLAYER_BOUNDS.minZ && tree.z < PLAYER_BOUNDS.maxZ).map((tree) => ({ x: tree.x, z: tree.z, r: 0.32 })),
  ...PROP_SPRITES.filter((prop) => prop.r > 0).map((prop) => ({ x: prop.x, z: prop.z, r: prop.r })),
  ...FIRE_SPRITES.map((fire) => ({ x: fire.x, z: fire.z, r: 0.42 * fire.scale }))
];

// Pipeline DA commun : manifeste versionné, palettes fixes et Bayer 4x4.
// Les assets numérisés validés sont exclus ; toute nouvelle famille doit être déclarée dans da-manifest.json.
const DA_MANIFEST = {"version":"1.1.0","status":"Règle de production du jeu en développement, application aux assets actuels et futurs obligatoire","pipeline":["Source originale conservée et empreinte SHA-256 enregistrée","Détourage ou recadrage sans modifier les assets validés","Réduction à la résolution native de la famille d’assets","Contraste et désaturation paramétrés par famille","Quantification vers une palette fixe déclarée dans ce manifeste","Dithering ordonné Bayer 4x4, jamais de bruit coloré aléatoire","Encodage RLE hors ligne ou dessin exclusif via pixelTexture/px","Upscale nearest-neighbor, imageSmoothingEnabled=false, mipmaps désactivés","Inspection de planche et tests de préservation avant livraison"],"bayer4x4":[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],"ditherStrength":14,"families":{"surface":{"saturation":0.72,"contrast":1.08,"brightness":0.92,"palette":["#000000","#050811","#090d12","#11141b","#171922","#1c1d25","#23232a","#293039","#303741","#383d46","#3d4148","#454c52","#565c60","#646b6a","#747875","#90827e","#afafb5","#d2d0d0","#1c1816","#302822","#44382e","#58483a","#6f5040","#886a58","#ac8368","#d3bdae","#1d2424","#293330","#38453d","#4b5848","#626b55","#7b8063"]},"fire":{"saturation":0.9,"contrast":1.05,"brightness":1.0,"palette":["#000000","#1b1d24","#2b1c15","#4a2b1a","#7e2d18","#c84c1d","#f07d28","#ffb34d","#ffe0a0","#fff0b0","#6b4a2c","#d66a28"]}},"selection":{"fireKeyPattern":"^(fire-|first-person-lantern)","defaultFamily":"surface","preservedKeyPattern":"^(villager-|mael-|corpse(?:-|$)|rodeur-)","strictBlackKeyPattern":"blood|puddle"},"preservedAssets":{"validatedFrames":33,"policy":"Les 24 frames de villageois, les 6 frames du villageois aveugle validé et les 3 rasters de cadavres ne sont ni recompressés ni requantifiés.","rodeurDesign":"EN ATTENTE DE VALIDATION PAR RYAN","blackBlood":"#000000","humanBlood":"Réservé aux 6 frames du villageois aveugle non infecté ; jamais utilisé pour un Rôdeur.","redEyes":"Réservés aux Rôdeurs et aux autres infectés explicitement prévus par le canon ; jamais à Sir Lucian dans le prologue."},"prologue":{"raster":[384,216],"viewport":[384,216],"paletteFamilies":["surface","fire"],"saturation":0.76,"contrast":1.08,"brightness":1.0,"gamma":0.92,"ditherStrength":12,"blackThreshold":24,"frames":[{"file":"prologue-source-01.jpg","source":"gen-image://24491574","crop":[0,89,1024,665]},{"file":"prologue-source-02.jpg","source":"gen-image://3f80875a","crop":[5,81,1018,650]},{"file":"prologue-source-03.jpg","source":"gen-image://5881e6ab","crop":[0,70,1024,646]}],"durationsSeconds":[16.5,11.5,17.5],"automatic":true,"manualAdvance":false,"visibleChapter":false,"visibleCounter":false,"visibleButtons":false,"movingVeinOverlays":false,"tapeTrackingDuringPrologue":false,"publicOriginText":"Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants.","narrativePerspective":"Connaissance publique du prologue ; la vérité cachée du Porteur, de Lucian et du roi reste distincte.","grainDuringPrologue":false,"arbitraryBlackLineOverlays":false,"animation":"Recadrage lent et braises seulement ; aucun grain, tracking ou réseau de lignes noires ajouté."},"futureAssetRule":"Tout nouvel asset doit déclarer sa source, sa résolution, sa famille de palette et son statut de validation ici avant intégration. Toute nouvelle couleur impose une révision explicite du manifeste et des tests ; les clés préservées ne peuvent pas être modifiées par le post-traitement global.","visualRevision":"2026-12-22-R2","assets":{"first-person-sword":{"source":"Dessin procédural original dans patch_visual_corrections.py","sourceSha256":"5a8be54ba1d65f1cad66008c9cd12e09389a628349d8c5ef99d40208282416aa","raster":[64,96],"family":"surface","status":"PROPOSITION R2 EN ATTENTE DE VALIDATION PAR RYAN","mechanicsChanged":false},"first-person-lantern":{"source":"Dessin procédural original dans patch_visual_corrections.py","sourceSha256":"5a8be54ba1d65f1cad66008c9cd12e09389a628349d8c5ef99d40208282416aa","raster":[24,32],"family":"fire","status":"PROPOSITION R2 EN ATTENTE DE VALIDATION PAR RYAN"},"house-roof-0..2":{"source":"Dessin procédural original dans patch_visual_corrections.py","sourceSha256":"5a8be54ba1d65f1cad66008c9cd12e09389a628349d8c5ef99d40208282416aa","raster":[64,64],"family":"surface","status":"PROPOSITION R2 · PANS 3D PARTAGEANT FAÎTAGE ET ÉGOUTS","ridgeCanvasY":1,"eaveCanvasY":20,"overhangX":0.14,"overhangZ":0.12,"ridgeNote":"Le trait de 2 px commençant à y=2 occupe aussi y=1 ; le faîtage 3D suit le pixel visible."},"house-wall-side-0..2":{"source":"Dessin procédural original dans patch_visual_corrections.py","sourceSha256":"5a8be54ba1d65f1cad66008c9cd12e09389a628349d8c5ef99d40208282416aa","raster":[32,64],"family":"surface","status":"PROPOSITION R2 · MURS RECTANGULAIRES JUSQU’AUX ÉGOUTS"},"rodeur-eyes-r2":{"source":"decoded-villager-male.png, repères des iris source","sourceSha256":"0629e48e73c2127e029d2e5d552572446f75436fde89938e7d54eaba864c8cb7","raster":[48,80],"family":"preserved-derived-rodeur","status":"PROPOSITION R2 EN ATTENTE DE VALIDATION PAR RYAN","targetLandmarksBeforeWarp":{"front":[[21.95,9.05],[25.28,9.02]],"side":[[27.83,8.59]]},"finalPixels":{"front":[[23,9],[26,9]],"side":[[30,9]]},"brightHighlightsUsed":false},"hud-health-r2":{"source":"menu-prologue-template.html, menu-prologue-style.css et mise à jour de standalone-app.js","raster":null,"family":"interface-html-css","palette":["#100f0d","#1c1816","#58483a","#8a8068","#a49792"],"status":"SUPPRIMÉ À LA DEMANDE DE RYAN, REMPLACÉ PAR first-person-sword-blood","layout":"Jauge horizontale unie de 132 x 6 pixels CSS, remplissage piloté par style.width","recIndicator":false,"segmentedFill":false,"terminalPrefix":false,"scienceFictionSegments":false,"obsolete":true,"replacedBy":"first-person-sword-blood"},"house-0..2":{"source":"Dessin procédural original dans patch_visual_corrections.py","sourceSha256":"5a8be54ba1d65f1cad66008c9cd12e09389a628349d8c5ef99d40208282416aa","raster":[64,64],"family":"surface","status":"PROPOSITION R2 · PIGNONS VERTICAUX CONSERVÉS, MURS SOUS ÉGOUTS, TUILES EN GÉOMÉTRIE SÉPARÉE"},"first-person-sword-blood":{"source":"Calque procédural dynamique dans standalone-app-prefix.js, aligné sur first-person-sword","sourceSha256":"750d8f2e4613c590a64778cbd2e602961eac34b8d1cf09411c4f5d75768e3649","raster":[64,96],"family":"surface","palette":["#000000"],"strictBlack":true,"steps":21,"direction":"De la pointe vers la garde quand les PV diminuent, puis sur le manche uniquement à 0 PV","baseAssetPreserved":"first-person-sword","combatRulesChanged":false,"status":"IMPLÉMENTÉ, PUBLICATION ET VALIDATION ARTISTIQUE PAR RYAN REQUISES"}}};
const DA_PALETTE_RGB = {};
Object.keys(DA_MANIFEST.families).forEach((family) => {
  DA_PALETTE_RGB[family] = {};
  DA_MANIFEST.families[family].palette.forEach((hex) => {
    DA_PALETTE_RGB[family][hex] = [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  });
});
let ACTIVE_TEXTURE_KEY = null;

function daFamilyForKey(key) {
  if (!key) return null;
  if (new RegExp(DA_MANIFEST.selection.preservedKeyPattern).test(key)) return null;
  if (new RegExp(DA_MANIFEST.selection.strictBlackKeyPattern).test(key)) return null;
  if (new RegExp(DA_MANIFEST.selection.fireKeyPattern).test(key)) return "fire";
  return DA_MANIFEST.selection.defaultFamily;
}

function daParseColor(color) {
  if (typeof color !== "string") return null;
  const value = color.trim();
  let match = /^#([0-9a-f]{6})$/i.exec(value);
  if (match) {
    const hex = "#" + match[1].toLowerCase();
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16),
      a: 1,
      hex
    };
  }
  match = /^#([0-9a-f]{3})$/i.exec(value);
  if (match) {
    const hex = "#" + match[1].split("").map((part) => part + part).join("").toLowerCase();
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16),
      a: 1,
      hex
    };
  }
  match = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*(?:,\s*([0-9.]+)\s*)?\)$/i.exec(value);
  if (!match) return null;
  const r = clampNumber(Math.round(Number(match[1])), 0, 255);
  const g = clampNumber(Math.round(Number(match[2])), 0, 255);
  const b = clampNumber(Math.round(Number(match[3])), 0, 255);
  const a = match[4] === undefined ? 1 : clampNumber(Number(match[4]), 0, 1);
  const hex = "#" + [r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("");
  return { r, g, b, a, hex };
}

function daMapParsedColor(parsed, x, y, family) {
  const config = DA_MANIFEST.families[family];
  const palette = config.palette;
  if (palette.includes(parsed.hex)) return parsed.a < 1 ? `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${parsed.a})` : parsed.hex;
  const luma = parsed.r * 0.2126 + parsed.g * 0.7152 + parsed.b * 0.0722;
  let r = luma + (parsed.r - luma) * config.saturation;
  let g = luma + (parsed.g - luma) * config.saturation;
  let b = luma + (parsed.b - luma) * config.saturation;
  r = (r - 128) * config.contrast + 128;
  g = (g - 128) * config.contrast + 128;
  b = (b - 128) * config.contrast + 128;
  r *= config.brightness;
  g *= config.brightness;
  b *= config.brightness;
  const bayerX = ((x % 4) + 4) % 4;
  const bayerY = ((y % 4) + 4) % 4;
  const threshold = (DA_MANIFEST.bayer4x4[bayerY][bayerX] - 7.5) / 7.5 * DA_MANIFEST.ditherStrength;
  r += threshold;
  g += threshold;
  b += threshold;
  let best = palette[0];
  let bestDistance = Infinity;
  palette.forEach((hex) => {
    const candidate = DA_PALETTE_RGB[family][hex];
    const dr = r - candidate[0];
    const dg = g - candidate[1];
    const db = b - candidate[2];
    const distance = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = hex;
    }
  });
  if (parsed.a < 1) {
    const rgb = DA_PALETTE_RGB[family][best];
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${parsed.a})`;
  }
  return best;
}

function daRawFill(context, color, x, y, width, height) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

const TEXTURE_CACHE = new Map();

function pixelTexture(key, width, height, draw) {
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  const previousTextureKey = ACTIVE_TEXTURE_KEY;
  ACTIVE_TEXTURE_KEY = key;
  try {
    draw(context, width, height);
  } finally {
    ACTIVE_TEXTURE_KEY = previousTextureKey;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.encoding = THREE.sRGBEncoding;
  texture.needsUpdate = true;
  TEXTURE_CACHE.set(key, texture);
  return texture;
}

function px(context, color, x, y, width = 1, height = 1) {
  const left = Math.round(x);
  const top = Math.round(y);
  const w = Math.round(width);
  const h = Math.round(height);
  const family = daFamilyForKey(ACTIVE_TEXTURE_KEY);
  const parsed = family ? daParseColor(color) : null;
  if (!family || !parsed || w <= 0 || h <= 0 || DA_MANIFEST.families[family].palette.includes(parsed.hex)) {
    daRawFill(context, color, left, top, w, h);
    return;
  }
  // Bayer est évalué par pixel, puis les pixels voisins de même couleur sont
  // regroupés en runs pour limiter le nombre d'appels fillRect.
  for (let row = 0; row < h; row += 1) {
    let runStart = 0;
    let runColor = daMapParsedColor(parsed, left, top + row, family);
    for (let column = 1; column <= w; column += 1) {
      const next = column < w ? daMapParsedColor(parsed, left + column, top + row, family) : null;
      if (next === runColor) continue;
      daRawFill(context, runColor, left + runStart, top + row, column - runStart, 1);
      runStart = column;
      runColor = next;
    }
  }
}

function pixelLine(context, color, x0, y0, x1, y1, size = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let index = 0; index <= steps; index += 1) {
    const amount = index / steps;
    px(
      context,
      color,
      x0 + (x1 - x0) * amount - size / 2,
      y0 + (y1 - y0) * amount - size / 2,
      size,
      size
    );
  }
}

function pixelCircle(context, color, centerX, centerY, radius) {
  for (let y = -radius; y <= radius; y += 1) {
    const half = Math.floor(Math.sqrt(Math.max(0, radius * radius - y * y)));
    px(context, color, centerX - half, centerY + y, half * 2 + 1, 1);
  }
}

function dither(context, colors, x, y, width, height, seed, probability = 0.35) {
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const value = noise(seed + row * 97 + column * 17);
      if (value < probability) {
        const color = colors[Math.floor(noise(seed + row * 31 + column * 43) * colors.length) % colors.length];
        px(context, color, x + column, y + row, 1, 1);
      }
    }
  }
}

function getGroundTexture() {
  return pixelTexture("ground-mud", 64, 64, (context) => {
    px(context, "#11141b", 0, 0, 64, 64);
    dither(context, ["#171922", "#1c1d25", "#23232a", "#0c1016", "#20241f"], 0, 0, 64, 64, 11, 0.72);
    for (let index = 0; index < 24; index += 1) {
      const x = Math.floor(noise(index + 81) * 64);
      const y = Math.floor(noise(index + 131) * 64);
      px(context, index % 3 ? "#292a2d" : "#0a0d12", x, y, 1 + (index % 3), 1);
    }
  });
}

function getRoadTexture() {
  return pixelTexture("road-cobbles", 64, 128, (context) => {
    px(context, "#11151c", 0, 0, 64, 128);
    const stoneColors = ["#293039", "#303741", "#383d46", "#242b34", "#3d4148"];
    for (let row = 0; row < 16; row += 1) {
      const y = row * 8;
      let x = row % 2 === 0 ? -5 : -1;
      let column = 0;
      while (x < 64) {
        const width = 7 + Math.floor(noise(row * 31 + column * 7 + 5) * 7);
        const color = stoneColors[Math.floor(noise(row * 47 + column * 13 + 9) * stoneColors.length) % stoneColors.length];
        px(context, color, x + 1, y + 1, width - 2, 6);
        px(context, "#454952", x + 2, y + 1, Math.max(1, width - 5), 1);
        if (noise(row * 71 + column * 19) > 0.55) {
          pixelLine(context, "#151a22", x + 3, y + 2, x + width - 3, y + 6, 1);
        }
        x += width;
        column += 1;
      }
    }
    dither(context, ["#121820", "#1b2128", "#4a4640"], 0, 0, 64, 128, 27, 0.16);
    pixelLine(context, "#10151c", 13, 0, 10, 128, 2);
    pixelLine(context, "#10151c", 51, 0, 55, 128, 2);
  });
}

function drawWindow(context, x, y, lit, boarded = false) {
  px(context, "#141217", x - 2, y - 2, 12, 14);
  px(context, lit ? "#7d351d" : "#070a10", x, y, 8, 10);
  if (lit) {
    dither(context, ["#c85b24", "#ed8735", "#ffc065", "#8e3c20"], x, y, 8, 10, x * 13 + y, 0.72);
  }
  px(context, "#1a1618", x + 3, y, 2, 10);
  px(context, "#1a1618", x, y + 4, 8, 2);
  if (boarded) {
    pixelLine(context, "#332720", x - 2, y + 1, x + 10, y + 9, 2);
    pixelLine(context, "#292119", x - 1, y + 9, x + 9, y + 1, 2);
  }
}

function drawAttackDamage(context, variant = 0, side = false) {
  const shift = (variant % 3) * 2;
  const width = side ? 32 : 64;
  const holeX = side ? 5 + shift : 10 + shift;
  const secondX = side ? 20 : 45 - shift;
  px(context, "#070a0f", holeX, 28 + (variant % 2) * 3, side ? 6 : 8, 6);
  px(context, "#070a0f", holeX + 2, 25 + (variant % 2) * 3, side ? 3 : 4, 3);
  px(context, "#090c11", secondX, 49 - (variant % 2) * 2, side ? 5 : 7, 8);
  px(context, "#000000", secondX + 1, 51, side ? 2 : 3, 5);
  pixelLine(context, "#11151b", holeX + 2, 34, holeX - 2, 43, 1);
  pixelLine(context, "#11151b", holeX - 2, 43, holeX + 3, 50, 1);
  pixelLine(context, "#11151b", secondX, 43, secondX - 4, 49, 1);
  pixelLine(context, "#5a4638", holeX - 2, 27, holeX + 7, 35, 2);
  pixelLine(context, "#2b2221", secondX - 2, 57, secondX + 5, 48, 2);
  px(context, "#000000", Math.max(1, holeX - 1), 45, 2, 4);
  px(context, "#000000", Math.min(width - 2, secondX + 2), 57, 2, 2);
}

function getHouseTexture(variant) {
  return pixelTexture(`house-${variant}`, 64, 64, (context) => {
    const plasters = ["#666870", "#555860", "#6d6a68"];
    const plaster = plasters[variant % plasters.length];
    const center = 32;

    // Pignon vertical uniquement : les tuiles sont portées par les deux vrais
    // pans 3D qui partagent ce faîtage et ces égouts dans standalone-app.js.
    for (let y = 2; y <= 20; y += 1) {
      const half = Math.max(1, Math.floor((y - 2) * 32 / 18));
      const rowColor = y % 5 === 0 ? "#4b4d53" : plaster;
      px(context, rowColor, center - half, y, half * 2, 1);
      if (y % 4 === 0) px(context, "#3f434b", center - half + 2, y, Math.max(1, half * 2 - 4), 1);
    }
    pixelLine(context, "#17191f", center, 2, 0, 20, 2);
    pixelLine(context, "#17191f", center, 2, 63, 20, 2);
    pixelLine(context, "#2a201c", center, 5, center, 20, 2);
    px(context, "#211a18", 0, 19, 64, 3);

    // Mur opaque jusqu'aux bords : les quatre plans se rejoignent sans fentes.
    px(context, "#343a43", 0, 20, 64, 44);
    dither(context, ["#242a32", "#3f434b", "#4b4d53"], 0, 20, 64, 44, 300 + variant, 0.28);
    px(context, plaster, 3, 20, 58, 41);
    dither(context, ["#3f434b", "#4b4d53", "#7a7978", "#30343d"], 3, 20, 58, 41, 40 + variant, 0.20);
    px(context, "#11151b", 0, 61, 64, 3);
    px(context, "#383c44", 8, 52, 13, 9);
    px(context, "#42454b", 45, 55, 11, 6);
    dither(context, ["#24282f", "#30343b", "#55565a"], 8, 51, 48, 10, 61 + variant, 0.48);

    px(context, "#1a1516", 0, 20, 3, 44);
    px(context, "#1a1516", 61, 20, 3, 44);
    px(context, "#1a1516", 7, 22, 3, 39);
    px(context, "#1a1516", 54, 22, 3, 39);
    px(context, "#211a18", 0, 23, 64, 3);
    px(context, "#211a18", 0, 43, 64, 3);
    px(context, "#171316", 0, 58, 64, 3);
    px(context, "#241c19", 19, 23, 2, 36);
    px(context, "#241c19", 44, 23, 2, 36);
    pixelLine(context, "#2a201c", 10, 25, 19, 42, 2);
    pixelLine(context, "#2a201c", 54, 25, 45, 42, 2);
    pixelLine(context, "#2a201c", 20, 45, 28, 57, 2);
    pixelLine(context, "#2a201c", 44, 45, 36, 57, 2);
    pixelLine(context, "#17191f", 10, 28, 15, 37, 1);
    pixelLine(context, "#17191f", 15, 37, 12, 45, 1);
    pixelLine(context, "#17191f", 51, 45, 47, 52, 1);

    drawWindow(context, 12, 31, variant === 1, variant === 2);
    drawWindow(context, 44, 31, variant === 0, variant === 1);
    px(context, "#0a0b10", 27, 46, 12, 16);
    px(context, "#241a17", 29, 48, 8, 14);
    px(context, "#121016", 31, 49, 1, 13);
    px(context, "#121016", 35, 49, 1, 13);
    px(context, "#8a6a3d", 36, 54, 1, 1);
    px(context, "#3d3d42", 25, 61, 16, 2);
    for (let index = 0; index < 8; index += 1) {
      px(context, index % 2 ? "#34373e" : "#24282f", 8 + index * 6, 59 + (index % 2), 5, 3);
    }

    if (variant === 1) {
      px(context, "#07090d", 45, 48, 8, 9);
      px(context, "#07090d", 47, 46, 5, 2);
      pixelLine(context, "#080a0e", 34, 7, 38, 15, 2);
      px(context, "#080a0e", 35, 6, 5, 3);
    } else if (variant === 2) {
      pixelLine(context, "#11131a", 15, 46, 20, 53, 1);
      pixelLine(context, "#11131a", 20, 53, 17, 59, 1);
      pixelLine(context, "#11131a", 49, 27, 46, 39, 1);
    } else {
      pixelLine(context, "#11131a", 52, 28, 48, 39, 1);
      pixelLine(context, "#11131a", 48, 39, 52, 47, 1);
    }
    drawAttackDamage(context, variant, false);
  });
}

function getHouseSideTexture(variant = 0) {
  return pixelTexture(`house-side-${variant}`, 32, 64, (context) => {
    const plasters = ["#555a62", "#494e56", "#5d5b5b", "#5d626d", "#4c525d"];
    const plaster = plasters[variant] || plasters[0];
    px(context, "#343a43", 0, 23, 32, 41);
    dither(context, ["#242a32", "#3f434b", "#555a62"], 0, 23, 32, 41, 360 + variant, 0.28);
    px(context, "#11151b", 0, 60, 32, 4);
    for (let y = 4; y <= 24; y += 1) {
      const half = Math.floor(3 + (y - 4) * 0.56);
      px(context, y % 5 === 0 ? "#272b35" : "#151923", 16 - half, y, half * 2, 1);
    }
    pixelLine(context, "#0e1118", 16, 3, 1, 25, 3);
    pixelLine(context, "#0e1118", 16, 3, 31, 25, 3);
    px(context, plaster, 3, 23, 26, 37);
    dither(context, ["#343942", "#666a70", "#292e37"], 3, 23, 26, 37, 131 + variant, 0.30);
    px(context, "#1a1517", 0, 23, 2, 41);
    px(context, "#1a1517", 30, 23, 2, 41);
    px(context, "#211a18", 0, 26, 32, 3);
    px(context, "#211a18", 0, 42, 32, 3);
    px(context, "#171316", 0, 57, 32, 3);
    pixelLine(context, "#292119", 5, 28, 12, 41, 2);
    pixelLine(context, "#292119", 27, 28, 20, 41, 2);
    if (variant === 3) {
      px(context, "#0a0c11", 12, 31, 8, 18);
      px(context, "#3d434e", 14, 33, 4, 14);
      px(context, "#171219", 15, 33, 2, 14);
    } else {
      drawWindow(context, 12, 32, variant === 1, variant === 2);
    }
    for (let index = 0; index < 5; index += 1) {
      px(context, index % 2 ? "#30353d" : "#22272f", 3 + index * 5, 59 + (index % 2), 5, 3);
    }
    if (variant === 2 || variant === 4) {
      pixelLine(context, "#11131a", 23, 45, 19, 53, 1);
      pixelLine(context, "#11131a", 19, 53, 22, 59, 1);
    }
    drawAttackDamage(context, variant, true);
  });
}

function getHouseWallSideTexture(variant = 0) {
  return pixelTexture(`house-wall-side-${variant}`, 32, 64, (context) => {
    const plasters = ["#555a62", "#494e56", "#5d5b5b"];
    const plaster = plasters[variant] || plasters[0];
    // Texture rectangulaire pleine hauteur : le plan latéral s'arrête à l'égout,
    // sans second toit triangulaire peint qui ferait concurrence au pan 3D.
    px(context, "#343a43", 0, 0, 32, 64);
    dither(context, ["#242a32", "#3f434b", "#555a62"], 0, 0, 32, 64, 360 + variant, 0.28);
    px(context, plaster, 2, 0, 28, 60);
    dither(context, ["#343942", "#666a70", "#292e37"], 2, 0, 28, 60, 131 + variant, 0.30);
    px(context, "#1a1517", 0, 0, 2, 64);
    px(context, "#1a1517", 30, 0, 2, 64);
    px(context, "#211a18", 0, 0, 32, 3);
    px(context, "#211a18", 0, 22, 32, 3);
    px(context, "#211a18", 0, 42, 32, 3);
    px(context, "#171316", 0, 57, 32, 3);
    px(context, "#11151b", 0, 60, 32, 4);
    pixelLine(context, "#292119", 5, 5, 12, 40, 2);
    pixelLine(context, "#292119", 27, 5, 20, 40, 2);
    drawWindow(context, 12, 30, variant === 1, variant === 2);
    for (let index = 0; index < 5; index += 1) {
      px(context, index % 2 ? "#30353d" : "#22272f", 3 + index * 5, 59 + (index % 2), 5, 3);
    }
    if (variant === 2) {
      pixelLine(context, "#11131a", 23, 45, 19, 53, 1);
      pixelLine(context, "#11131a", 19, 53, 22, 59, 1);
    }
    drawAttackDamage(context, variant, true);
  });
}

function getRoofTexture(variant = 0) {
  return pixelTexture(`house-roof-${variant}`, 64, 64, (context) => {
    const tiles = ["#171922", "#23232a", "#293039", "#303741"];
    px(context, "#11141b", 0, 0, 64, 64);
    for (let row = 0; row < 16; row += 1) {
      const y = row * 4;
      const offset = row % 2 ? -4 : 0;
      px(context, "#050811", 0, y, 64, 1);
      for (let column = -1; column < 9; column += 1) {
        const x = offset + column * 8;
        const base = tiles[Math.floor(noise(row * 31 + column * 17 + variant * 71) * tiles.length)];
        px(context, base, x + 1, y + 1, 7, 3);
        px(context, "#383d46", x + 2, y + 1, 5, 1);
        px(context, "#050811", x, y + 1, 1, 3);
        if (noise(row * 47 + column * 13 + variant) > 0.76) px(context, "#454c52", x + 5, y + 2, 2, 1);
      }
    }
    px(context, "#293039", 0, 0, 64, 2);
    if (variant === 1) {
      px(context, "#000000", 43, 19, 9, 7);
      px(context, "#000000", 45, 17, 5, 2);
      px(context, "#050811", 41, 22, 2, 4);
      pixelLine(context, "#050811", 43, 27, 39, 35, 1);
    } else if (variant === 2) {
      pixelLine(context, "#050811", 15, 4, 20, 17, 1);
      pixelLine(context, "#050811", 20, 17, 17, 29, 1);
      pixelLine(context, "#050811", 49, 35, 45, 49, 1);
      px(context, "#11141b", 47, 51, 8, 4);
    }
  });
}

function getCollapsedHouseTexture(variant = 0) {
  return pixelTexture(`collapsed-house-${variant}`, 64, 64, (context) => {
    const plaster = ["#4b4d55", "#41464e", "#56504e"][variant % 3];
    // Le haut reste ouvert et irrégulier ; le bas forme un intérieur sombre opaque.
    px(context, "#05080d", 0, 31, 64, 33);
    px(context, "#05080d", 5, 31, 54, 31);
    for (let x = 5; x < 59; x += 4) {
      const top = 22 + Math.floor(noise(x + variant * 37) * 15);
      const bottom = 59 + Math.floor(noise(x + 91) * 4);
      px(context, x % 8 === 0 ? "#30343d" : plaster, x, top, 4, bottom - top);
      if (x % 12 === 0) px(context, "#11151b", x + 1, top + 5, 2, bottom - top - 7);
    }
    px(context, "#070a0f", 20, 35, 24, 22);
    px(context, "#000000", 25, 39, 14, 18);
    pixelLine(context, "#17131a", 7, 27, 29, 54, 4);
    pixelLine(context, "#5a4638", 8, 26, 29, 52, 2);
    pixelLine(context, "#17131a", 56, 24, 35, 55, 4);
    pixelLine(context, "#4a392e", 55, 25, 36, 53, 2);
    pixelLine(context, "#211a18", 11, 45, 52, 45, 3);
    pixelLine(context, "#211a18", 15, 55, 48, 32, 2);
    drawWindow(context, 10, 39, false, true);
    px(context, "#080b10", 45, 37, 8, 13);
    pixelLine(context, "#000000", 46, 39, 51, 48, 1);
    for (let index = 0; index < 12; index += 1) {
      const x = 3 + index * 5;
      const y = 58 + (index % 3);
      px(context, index % 2 ? "#33363d" : "#1d2229", x, y, 4, 63 - y);
    }
    drawAttackDamage(context, variant + 1, false);
  });
}

function getCollapsedHouseSideTexture(variant = 0) {
  return pixelTexture(`collapsed-house-side-${variant}`, 32, 64, (context) => {
    px(context, "#05080d", 0, 33, 32, 31);
    px(context, "#05080d", 2, 33, 28, 29);
    for (let x = 2; x < 30; x += 4) {
      const top = 27 + Math.floor(noise(x + variant * 19) * 13);
      px(context, x % 8 === 0 ? "#30353d" : "#454a52", x, top, 4, 61 - top);
    }
    px(context, "#000000", 10, 39, 13, 18);
    pixelLine(context, "#17131a", 3, 29, 27, 57, 3);
    pixelLine(context, "#5a4638", 4, 29, 26, 55, 1);
    pixelLine(context, "#211a18", 4, 48, 28, 48, 2);
    for (let index = 0; index < 6; index += 1) {
      px(context, index % 2 ? "#30353d" : "#1d2229", 2 + index * 5, 59 + (index % 2), 4, 3);
    }
  });
}

function getChapelTexture() {
  return pixelTexture("chapel", 64, 80, (context) => {
    px(context, "#3d434e", 0, 35, 64, 45);
    dither(context, ["#2d333e", "#4b505b", "#5d626d"], 0, 35, 64, 45, 301, 0.30);
    px(context, "#5d626d", 9, 35, 46, 41);
    dither(context, ["#3d434e", "#737780", "#4b505b", "#2d333e"], 9, 35, 46, 41, 71, 0.32);

    for (let y = 20; y <= 39; y += 1) {
      const half = Math.floor(7 + (y - 20) * 1.25);
      px(context, y % 5 === 0 ? "#272b38" : "#151a27", 32 - half, y, half * 2, 1);
    }
    pixelLine(context, "#0d111a", 32, 18, 5, 40, 4);
    pixelLine(context, "#0d111a", 32, 18, 59, 40, 4);

    px(context, "#626873", 26, 15, 13, 31);
    dither(context, ["#3c424d", "#7a7e85"], 26, 15, 13, 31, 83, 0.28);
    for (let y = 5; y <= 17; y += 1) {
      const half = Math.floor((y - 4) * 1.25);
      px(context, y % 4 === 0 ? "#2b3040" : "#171c29", 32 - half, y, half * 2, 1);
    }
    pixelLine(context, "#777d87", 32, 0, 32, 6, 1);
    pixelLine(context, "#777d87", 29, 2, 35, 2, 1);
    px(context, "#090c12", 29, 18, 7, 9);
    px(context, "#b86a32", 31, 20, 3, 5);
    px(context, "#e5a24f", 32, 20, 1, 3);

    pixelCircle(context, "#171219", 32, 36, 6);
    pixelCircle(context, "#a94f27", 32, 36, 4);
    pixelCircle(context, "#f0a34d", 32, 36, 2);
    px(context, "#1a1518", 31, 31, 2, 11);
    px(context, "#1a1518", 27, 35, 11, 2);

    drawWindow(context, 14, 47, true, false);
    drawWindow(context, 43, 47, true, false);
    px(context, "#0a0c11", 26, 55, 13, 21);
    px(context, "#2b201c", 28, 58, 9, 18);
    px(context, "#b65b2b", 29, 55, 7, 4);
    px(context, "#f2b85e", 31, 55, 3, 2);
    px(context, "#17131a", 32, 59, 1, 17);
    px(context, "#8b6a3e", 35, 66, 1, 1);

    px(context, "#262c35", 0, 73, 64, 7);
    for (let index = 0; index < 9; index += 1) {
      px(context, index % 2 ? "#3b414b" : "#4a4e55", 8 + index * 6, 74, 5, 3);
    }
    pixelLine(context, "#090b10", 12, 38, 18, 52, 1);
    pixelLine(context, "#090b10", 18, 52, 14, 67, 1);
    pixelLine(context, "#090b10", 52, 39, 46, 55, 1);
    pixelLine(context, "#090b10", 46, 55, 51, 71, 1);
    pixelLine(context, "#090b10", 18, 52, 24, 48, 1);
    pixelLine(context, "#090b10", 46, 55, 40, 50, 1);
    drawAttackDamage(context, 3, false);
  });
}

function getMillTexture() {
  return pixelTexture("mill", 64, 80, (context) => {
    px(context, "#353c47", 0, 27, 64, 53);
    dither(context, ["#252c37", "#4c525d", "#616670"], 0, 27, 64, 53, 302, 0.30);
    px(context, "#4c525d", 21, 27, 24, 49);
    dither(context, ["#303642", "#616670", "#3d434d"], 21, 27, 24, 49, 91, 0.35);
    for (let y = 13; y <= 29; y += 1) {
      const half = Math.floor((y - 11) * 1.35);
      px(context, "#171c28", 33 - half, y, half * 2, 1);
    }
    px(context, "#11151e", 28, 48, 9, 28);
    drawWindow(context, 27, 33, true, false);
    px(context, "#252b35", 0, 74, 64, 6);

    const centerX = 33;
    const centerY = 27;
    const ends = [[33, 2], [61, 27], [33, 53], [5, 27]];
    ends.forEach(([x, y], index) => {
      pixelLine(context, "#17151a", centerX, centerY, x, y, 4);
      pixelLine(context, "#4a4038", centerX, centerY, x, y, 2);
      const offsetX = index % 2 === 0 ? 4 : 0;
      const offsetY = index % 2 === 0 ? 0 : 4;
      pixelLine(context, "#2d2928", x - offsetX, y - offsetY, x + offsetX, y + offsetY, 2);
    });
    pixelCircle(context, "#17151a", centerX, centerY, 4);
    pixelCircle(context, "#5a4a3c", centerX, centerY, 2);
    drawAttackDamage(context, 4, false);
  });
}

function getTreeTexture() {
  return pixelTexture("dead-tree", 32, 64, (context) => {
    pixelLine(context, "#1b1d25", 16, 63, 15, 29, 6);
    pixelLine(context, "#38343d", 16, 62, 15, 30, 3);
    pixelLine(context, "#242630", 15, 42, 5, 25, 3);
    pixelLine(context, "#242630", 5, 25, 2, 12, 2);
    pixelLine(context, "#242630", 5, 25, 10, 15, 2);
    pixelLine(context, "#242630", 15, 36, 26, 22, 3);
    pixelLine(context, "#242630", 26, 22, 29, 7, 2);
    pixelLine(context, "#242630", 26, 22, 20, 11, 2);
    pixelLine(context, "#242630", 15, 29, 12, 5, 2);
    pixelLine(context, "#242630", 12, 14, 7, 5, 1);
    pixelLine(context, "#242630", 26, 22, 31, 18, 1);
    pixelLine(context, "#242630", 15, 58, 5, 63, 3);
    pixelLine(context, "#242630", 16, 58, 27, 63, 3);
    pixelLine(context, "#514a55", 15, 55, 14, 35, 1);
    pixelLine(context, "#3b3742", 6, 24, 3, 17, 1);
    pixelLine(context, "#3b3742", 25, 21, 28, 12, 1);
    dither(context, ["#45404b", "#11141b"], 12, 31, 7, 31, 101, 0.22);
  });
}

function getPalisadeTexture(fence = false) {
  return pixelTexture(fence ? "fence" : "palisade", 64, 32, (context) => {
    const count = fence ? 9 : 13;
    for (let index = 0; index < count; index += 1) {
      const x = Math.floor((index / count) * 64);
      const width = fence ? 4 : 5;
      const top = 3 + Math.floor(noise(index + (fence ? 141 : 121)) * 8);
      const color = index % 3 === 0 ? "#2b2322" : index % 2 ? "#1c191b" : "#241d1c";
      px(context, color, x, top + 3, width, 28 - top);
      px(context, color, x + 1, top + 1, Math.max(1, width - 2), 2);
      px(context, color, x + 2, top, 1, 1);
      px(context, "#3a2d27", x + 1, top + 4, 1, 22 - top);
    }
    px(context, "#121217", 0, 19, 64, 3);
    px(context, "#40342c", 0, 19, 64, 1);
    if (!fence) {
      pixelLine(context, "#55504a", 0, 15, 64, 23, 1);
      pixelLine(context, "#55504a", 0, 23, 64, 15, 1);
    }
  });
}

function getWellTexture() {
  return pixelTexture("well", 32, 32, (context) => {
    pixelLine(context, "#1a1516", 5, 11, 5, 27, 3);
    pixelLine(context, "#1a1516", 27, 11, 27, 27, 3);
    for (let y = 2; y <= 11; y += 1) {
      const half = Math.floor((y - 1) * 1.5);
      px(context, "#1a1d28", 16 - half, y, half * 2, 1);
    }
    pixelLine(context, "#0d1016", 16, 1, 1, 12, 2);
    pixelLine(context, "#0d1016", 16, 1, 31, 12, 2);
    px(context, "#3a332d", 4, 12, 24, 2);
    pixelLine(context, "#57504a", 16, 13, 16, 23, 1);
    px(context, "#11151b", 5, 22, 22, 7);
    for (let index = 0; index < 7; index += 1) {
      px(context, index % 2 ? "#414852" : "#303741", 4 + index * 4, 23 + (index % 2), 4, 5);
    }
    px(context, "#000000", 9, 22, 14, 3);
    px(context, "#2b2522", 13, 17, 6, 5);
  });
}

function getCartTexture() {
  return pixelTexture("cart", 48, 32, (context) => {
    pixelLine(context, "#241b17", 5, 12, 42, 8, 4);
    for (let index = 0; index < 6; index += 1) {
      pixelLine(context, index % 2 ? "#3b2b22" : "#2d231e", 7 + index * 6, 10, 5 + index * 6, 21, 3);
    }
    pixelLine(context, "#17151a", 5, 20, 43, 17, 3);
    pixelLine(context, "#3a2b22", 40, 13, 47, 5, 2);
    pixelCircle(context, "#111318", 13, 25, 7);
    pixelCircle(context, "#3a332e", 13, 25, 5);
    pixelCircle(context, "#111318", 13, 25, 2);
    pixelCircle(context, "#111318", 36, 23, 7);
    pixelCircle(context, "#3a332e", 36, 23, 5);
    pixelCircle(context, "#111318", 36, 23, 2);
    pixelLine(context, "#57504a", 13, 19, 13, 31, 1);
    pixelLine(context, "#57504a", 7, 25, 19, 25, 1);
    pixelLine(context, "#57504a", 36, 17, 36, 29, 1);
    pixelLine(context, "#57504a", 30, 23, 42, 23, 1);
  });
}

function getBarrelTexture() {
  return pixelTexture("barrel", 16, 24, (context) => {
    for (let y = 2; y < 23; y += 1) {
      const inset = Math.abs(11 - y) > 7 ? 3 : Math.abs(11 - y) > 4 ? 2 : 1;
      px(context, y % 5 === 0 ? "#3a2a20" : "#281f1b", inset, y, 16 - inset * 2, 1);
    }
    px(context, "#111418", 1, 6, 14, 2);
    px(context, "#111418", 1, 17, 14, 2);
    px(context, "#4a4640", 2, 6, 12, 1);
    px(context, "#4a4640", 2, 17, 12, 1);
    px(context, "#4a3527", 5, 3, 1, 19);
    px(context, "#4a3527", 11, 3, 1, 19);
  });
}

function getBrokenCartTexture() {
  return pixelTexture("broken-cart", 48, 32, (context) => {
    pixelLine(context, "#17151a", 4, 15, 34, 9, 4);
    pixelLine(context, "#4a3528", 5, 14, 33, 9, 2);
    for (let index = 0; index < 5; index += 1) {
      pixelLine(context, index % 2 ? "#392a22" : "#241d1b", 7 + index * 6, 12, 4 + index * 7, 23, 2);
    }
    pixelLine(context, "#17151a", 7, 22, 29, 18, 3);
    pixelLine(context, "#5a4638", 31, 11, 45, 3, 2);
    pixelLine(context, "#17151a", 35, 14, 46, 23, 2);
    pixelCircle(context, "#111318", 12, 25, 6);
    pixelCircle(context, "#3a332e", 12, 25, 4);
    pixelCircle(context, "#000000", 12, 25, 2);
    pixelCircle(context, "#111318", 39, 27, 5);
    pixelLine(context, "#57504a", 35, 23, 43, 31, 1);
    pixelLine(context, "#000000", 18, 13, 25, 20, 1);
    px(context, "#080b10", 23, 17, 7, 5);
  });
}

function getBrokenBarrelTexture() {
  return pixelTexture("broken-barrel", 16, 24, (context) => {
    px(context, "#080b10", 4, 8, 9, 13);
    pixelLine(context, "#2b211c", 3, 22, 1, 5, 3);
    pixelLine(context, "#4a3527", 6, 22, 5, 3, 2);
    pixelLine(context, "#2b211c", 10, 22, 14, 7, 3);
    pixelLine(context, "#4a3527", 13, 22, 15, 12, 2);
    pixelLine(context, "#111418", 1, 15, 14, 11, 2);
    pixelLine(context, "#4a4640", 2, 18, 13, 15, 1);
    px(context, "#000000", 6, 12, 5, 7);
    pixelLine(context, "#6a5540", 7, 21, 11, 15, 1);
  });
}

function getBrokenFenceTexture() {
  return pixelTexture("broken-fence", 64, 32, (context) => {
    const posts = [[5, 8], [19, 14], [36, 5], [52, 17]];
    posts.forEach(([x, top], index) => {
      pixelLine(context, "#1c191b", x, 30, x + (index % 2 ? 5 : -3), top, 4);
      pixelLine(context, "#3a2d27", x + 1, 28, x + (index % 2 ? 5 : -3), top + 2, 1);
    });
    pixelLine(context, "#121217", 2, 22, 27, 17, 3);
    pixelLine(context, "#40342c", 31, 20, 61, 25, 2);
    pixelLine(context, "#121217", 42, 13, 58, 7, 2);
    px(context, "#000000", 26, 25, 5, 3);
  });
}

function getBellTexture() {
  return pixelTexture("broken-bell", 24, 24, (context) => {
    pixelLine(context, "#171316", 4, 20, 20, 20, 3);
    pixelLine(context, "#4a4640", 5, 18, 18, 18, 2);
    pixelCircle(context, "#17191f", 12, 13, 8);
    pixelCircle(context, "#625e55", 12, 13, 6);
    px(context, "#17191f", 6, 13, 13, 6);
    px(context, "#000000", 11, 7, 3, 12);
    pixelLine(context, "#000000", 12, 8, 16, 15, 1);
    px(context, "#8a8172", 7, 10, 3, 2);
    pixelLine(context, "#2b2522", 17, 16, 22, 22, 2);
    px(context, "#000000", 4, 21, 16, 2);
  });
}

function getDebrisTexture(kind = "rubble") {
  const safeKind = ["planks", "rubble", "tiles"].includes(kind) ? kind : "rubble";
  return pixelTexture(`debris-${safeKind}`, 48, 32, (context) => {
    if (safeKind === "planks") {
      pixelLine(context, "#17151a", 3, 23, 43, 8, 5);
      pixelLine(context, "#4a382b", 4, 22, 42, 8, 2);
      pixelLine(context, "#211a18", 8, 28, 39, 17, 4);
      pixelLine(context, "#5a4638", 9, 27, 38, 17, 1);
      pixelLine(context, "#17151a", 17, 5, 31, 27, 3);
      px(context, "#0a0c11", 14, 16, 3, 3);
      px(context, "#000000", 34, 20, 5, 2);
    } else if (safeKind === "tiles") {
      for (let index = 0; index < 12; index += 1) {
        const x = 2 + (index * 11) % 43;
        const y = 5 + (index * 7) % 23;
        pixelLine(context, index % 2 ? "#3d434b" : "#252b34", x, y, x + 5, y + 3, 2);
        px(context, "#11151b", x + 1, y + 3, 3, 2);
      }
      px(context, "#000000", 20, 25, 9, 3);
    } else {
      for (let index = 0; index < 20; index += 1) {
        const x = 2 + (index * 13) % 42;
        const y = 8 + (index * 7) % 21;
        const width = 2 + (index % 4);
        px(context, index % 3 === 0 ? "#555a62" : index % 2 ? "#303741" : "#1d2229", x, y, width, 2 + (index % 3));
      }
      pixelLine(context, "#000000", 7, 27, 39, 24, 2);
      px(context, "#080b10", 19, 13, 10, 7);
    }
  });
}

// Rasterisation originale à palette limitée pour les personnages du prototype.
// Aucun asset de Basilisk n'est copié : seules des contraintes de rendu rétro sont réutilisées.
const DIGITIZED_BAYER = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5
];

const DIGITIZED_PALETTES = {
  skin: ["#111217", "#1d1e22", "#2c2b2e", "#403c3b", "#57504a", "#6d6258", "#847668"],
  skinFemale: ["#121116", "#201d22", "#302a30", "#453b40", "#5d4e50", "#756161", "#8b7470"],
  skinOld: ["#141416", "#222124", "#343132", "#4a4440", "#615850", "#796d60", "#918172"],
  hair: ["#050609", "#0b0d11", "#14171c", "#22252a", "#34363a", "#484a4d"],
  hairFemale: ["#08070a", "#100e13", "#1b171e", "#29232d", "#3b323e", "#51434f"],
  hairOld: ["#17191b", "#25282a", "#383b3c", "#505254", "#6b6d6c", "#8a8b85", "#a3a29a"],
  clothMale: ["#080d12", "#101820", "#1b2630", "#293842", "#3b4c55", "#53636a", "#6c7478"],
  clothFemale: ["#0d0b10", "#17131b", "#241d29", "#352a3a", "#4a3b4c", "#65515f", "#796574"],
  clothOld: ["#0d0d0c", "#171713", "#24231c", "#353228", "#4a4536", "#625b49", "#7a715b"],
  leather: ["#070807", "#100f0d", "#1b1815", "#2a231d", "#3d3128", "#55463a", "#6b5a49"],
  armor: ["#05070a", "#0a0e14", "#111923", "#1c2935", "#2d3e4c", "#465a68", "#647680"],
  metal: ["#0b0e12", "#171d24", "#29323b", "#414c55", "#606b72", "#859098", "#b0b7b8"],
  bandage: ["#1d1c1a", "#2b2823", "#3b362e", "#4c4539", "#5d5445", "#6e6351", "#7d715d"]
};

function digitizedInk(palette, light, x, y, seed = 0) {
  const grain = (noise(seed + x * 13.17 + y * 7.31) - 0.5) * 0.07;
  const scaled = clampNumber(light + grain, 0, 0.9999) * (palette.length - 1);
  const lower = Math.floor(scaled);
  const fraction = scaled - lower;
  const threshold = (DIGITIZED_BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const index = clampNumber(lower + (fraction > threshold ? 1 : 0), 0, palette.length - 1);
  return palette[index];
}

function digitizedEllipse(context, palette, centerX, centerY, radiusX, radiusY, seed, shade) {
  const left = Math.floor(centerX - radiusX);
  const right = Math.ceil(centerX + radiusX);
  const top = Math.floor(centerY - radiusY);
  const bottom = Math.ceil(centerY + radiusY);
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const nx = (x + 0.5 - centerX) / radiusX;
      const ny = (y + 0.5 - centerY) / radiusY;
      if (nx * nx + ny * ny > 1) continue;
      const light = shade ? shade(nx, ny, x, y) : 0.56 - nx * 0.18 - ny * 0.10;
      px(context, digitizedInk(palette, light, x, y, seed), x, y);
    }
  }
}

function digitizedCapsule(context, palette, x0, y0, x1, y1, radius, seed, shade) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const lengthSquared = Math.max(0.0001, vx * vx + vy * vy);
  const length = Math.sqrt(lengthSquared);
  const left = Math.floor(Math.min(x0, x1) - radius);
  const right = Math.ceil(Math.max(x0, x1) + radius);
  const top = Math.floor(Math.min(y0, y1) - radius);
  const bottom = Math.ceil(Math.max(y0, y1) + radius);
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const px0 = x + 0.5 - x0;
      const py0 = y + 0.5 - y0;
      const amount = clampNumber((px0 * vx + py0 * vy) / lengthSquared, 0, 1);
      const dx = px0 - vx * amount;
      const dy = py0 - vy * amount;
      const distance = Math.hypot(dx, dy);
      if (distance > radius) continue;
      const side = clampNumber((dx * -vy + dy * vx) / (length * radius), -1, 1);
      const light = shade ? shade(amount, side, distance / radius, x, y) : 0.58 - side * 0.20 - amount * 0.05;
      px(context, digitizedInk(palette, light, x, y, seed), x, y);
    }
  }
}

function digitizedPolygon(context, palette, points, seed, shade) {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const left = Math.floor(Math.min(...xs));
  const right = Math.ceil(Math.max(...xs));
  const top = Math.floor(Math.min(...ys));
  const bottom = Math.ceil(Math.max(...ys));
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const sampleX = x + 0.5;
      const sampleY = y + 0.5;
      let inside = false;
      for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
        const xi = points[index][0];
        const yi = points[index][1];
        const xj = points[previous][0];
        const yj = points[previous][1];
        const crosses = (yi > sampleY) !== (yj > sampleY);
        if (crosses && sampleX < (xj - xi) * (sampleY - yi) / ((yj - yi) || 0.00001) + xi) inside = !inside;
      }
      if (!inside) continue;
      const light = shade ? shade(sampleX, sampleY, x, y) : 0.54 - (sampleX - centerX) * 0.018 - (sampleY - top) * 0.004;
      px(context, digitizedInk(palette, light, x, y, seed), x, y);
    }
  }
}

function digitizedDetail(context, palette, index, x, y, width = 1, height = 1) {
  px(context, palette[clampNumber(index, 0, palette.length - 1)], x, y, width, height);
}

function getBloodTexture(key = "blood-stream") {
  return pixelTexture(key, 32, 64, (context) => {
    for (let y = 0; y < 64; y += 1) {
      const center = 16 + Math.sin(y * 0.18) * 3 + (noise(y + 171) - 0.5) * 2;
      const width = 4 + Math.floor(noise(y + 201) * 5);
      px(context, "#000000", center - width / 2, y, width, 1);
      if (noise(y + 241) > 0.72) {
        px(context, "#000000", center + width / 2, y, 2, 1);
      }
    }
    pixelLine(context, "#000000", 15, 20, 26, 27, 2);
    pixelLine(context, "#000000", 26, 27, 29, 33, 1);
    pixelLine(context, "#000000", 14, 40, 5, 47, 2);
    pixelLine(context, "#000000", 5, 47, 3, 52, 1);
    for (let y = 57; y < 64; y += 1) {
      const width = 8 + Math.floor(noise(y + 271) * 9);
      px(context, "#000000", 16 - width / 2 + Math.sin(y) * 2, y, width, 1);
    }
  });
}

function getPuddleTexture() {
  return pixelTexture("black-puddle", 32, 32, (context) => {
    for (let y = 5; y < 28; y += 1) {
      const normalized = (y - 16) / 12;
      const half = Math.floor(Math.sqrt(Math.max(0, 1 - normalized * normalized)) * (11 + noise(y + 221) * 3));
      px(context, "#000000", 16 - half, y, half * 2, 1);
    }
    pixelCircle(context, "#000000", 5, 23, 3);
    pixelCircle(context, "#000000", 27, 9, 2);
  });
}

// Sprites originaux générés pour ce prototype, puis détourés, réduits et quantifiés localement.
// Aucune ressource réseau : les pixels sont incorporés ci-dessous.
// Sources : villageois gen-image://11bfc11f et gen-image://cf200588 ; villageois aveugle gen-image://31ecf43b.
// Les 24 frames de villageois et les 3 cadavres validés sont préservés à l’identique.
// Le villageois aveugle est validé et préservé ; les 15 frames de Rôdeur sont une proposition en attente de validation.
const GENERATED_CHARACTER_PALETTE = ["#000000","#0c0b12","#130e13","#131119","#16141c","#1b1117","#1c161a","#1c171e","#221417","#231b1d","#2a191a","#30201d","#181723","#1b1e27","#211c25","#261f26","#2c2127","#2a2629","#302629","#34282a","#232831","#33292f","#2c2e34","#30373f","#3c2722","#3c292c","#3f312c","#3d3032","#423633","#3e3e44","#48322d","#4b3c2f","#493833","#4c3d34","#4a403f","#513c31","#513e36","#51443d","#554137","#584238","#603e39","#6e423a","#554944","#5b4a3f","#614c3d","#645043","#454c52","#575352","#665851","#4e555b","#565c60","#5d6364","#646b6a","#6f5040","#705445","#705d47","#72635a","#845548","#886a58","#9b6956","#b2735a","#7c746a","#ac8368","#747875","#90827e","#a49792","#afafb5","#c78e71","#db9c78","#e2ad88","#d3bdae","#d2d0d0","#1c1816","#26201c","#302822","#3a3028","#44382e","#4e4034","#58483a","#342d28","#3e0a10","#581016","#74181e","#912326","#ac3030","#1d2424","#293330","#38453d","#4b5848","#626b55","#7b8063","#10161b","#1b252a","#2b383b","#465150","#6f1518","#b52a2d","#f05a44","#5d5b4d","#8a8068"];
DIGITIZED_PALETTES.generated = GENERATED_CHARACTER_PALETTE;
