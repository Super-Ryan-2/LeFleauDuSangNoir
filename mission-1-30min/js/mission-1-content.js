// Contenu de la vertical slice « Les Cendres de Valmire ».
// Le canon reste dans docs/bible-canonique.md. Les textes ci-dessous sont des
// interactions environnementales de prototype, jamais une réécriture de l'Aveugle.
// Cible de conception. Les estimations reproductibles et leurs hypothèses sont
// calculées dans tests/audit-mission-duration.js, jamais présentées comme un playtest.
const MISSION1_DURATION_TARGET_SECONDS = 30 * 60;

const MISSION1_REQUIRED_FLAGS = Object.freeze([
  "millPathComplete", "millBarricade1", "millBarricade2", "millExteriorComplete",
  "puzzleSolved", "bossDefeated", "heartCollected", "heartDeposited", "riteDone",
  "waxKey", "holeCrossed", "flameCrossed", "endingSeen"
]);

// Seules ces cibles font avancer la mission. Les autres sont facultatives et
// ne conservent pas les anciennes chaînes de prérequis de remplissage.
const MISSION1_CORE_TARGET_IDS = Object.freeze([
  "mill-door", "mill-path-exit", "mill-barricade-1", "mill-barricade-2",
  "mill-exterior-door", "valve-eye", "valve-hand", "valve-heart", "mill-hide",
  "arena-door", "heart-relic", "arena-return", "wax-key", "exit-path", "exit-finish"
]);

const MISSION1_OPTIONAL_FLAGS = Object.freeze([
  "letter", "dollReturned", "house3Names", "drawing", "millToken", "brokenCart", "maelOptional"
]);

const MILL_HOUSE_SPRITE = HOUSE_SPRITES.find((house) => house.variant === 4);
const MILL_FACADE_POINT = Object.freeze({
  x: MILL_HOUSE_SPRITE.x,
  z: MILL_HOUSE_SPRITE.z + getHouseMetrics(MILL_HOUSE_SPRITE).depth / 2
});

function m1Page(title, text) {
  return Object.freeze({ title, text });
}

function m1Target(id, label, x, z, icon, options = {}) {
  const previouslyOptional = Boolean(options.optional);
  const exploration = !MISSION1_CORE_TARGET_IDS.includes(id);
  // Cette barricade partage le seuil de la porte : ses prérequis physiques
  // doivent être conservés pour ne jamais masquer les examens précédents.
  const preservePhysicalSequence = id === "house2-barricade";
  const stripProgressionGates = exploration && !previouslyOptional && !preservePhysicalSequence;
  return Object.freeze({
    id,
    label,
    x,
    z,
    icon,
    action: options.action || "flag",
    flag: options.flag || id,
    radius: options.radius || 2.15,
    required: exploration ? false : Boolean(options.required),
    optional: exploration || previouslyOptional,
    requires: Object.freeze(stripProgressionGates ? [] : (options.requires || [])),
    visibleIf: Object.freeze(stripProgressionGates ? [] : (options.visibleIf || [])),
    hiddenIf: Object.freeze(options.hiddenIf || []),
    hideIcon: Boolean(options.hideIcon),
    presentation: options.presentation || "procedural",
    modelScale: Number.isFinite(options.modelScale) ? options.modelScale : 1,
    staticDoor: Boolean(options.staticDoor),
    overturned: Boolean(options.overturned),
    pages: Object.freeze(options.pages || []),
    dialogueId: options.dialogueId || id,
    lockedMessage: options.lockedMessage || "Cet élément appartient à une étape ultérieure de l’enquête.",
    to: options.to || null,
    spawn: options.spawn ? Object.freeze(options.spawn) : null,
    yaw: Number.isFinite(options.yaw) ? options.yaw : 0,
    completeFlag: options.completeFlag || null,
    valve: options.valve || null,
    chime: options.chime || null,
    y: Number.isFinite(options.y) ? options.y : 0.85,
    size: options.size || 1.15,
    data: Object.freeze({ ...(options.data || {}) })
  });
}

function m1Enemy(id, zone, x, z, options = {}) {
  return Object.freeze({
    id,
    zone,
    x,
    z,
    hp: options.hp || 45,
    damage: options.damage || 18,
    speed: options.speed || 1.1,
    summoned: Boolean(options.summoned),
    phase: options.phase || 0
  });
}

const MISSION1_ZONE_DEFINITIONS = Object.freeze({
  village: Object.freeze({
    id: "village",
    title: "Valmire",
    center: Object.freeze([0, 0]),
    existingEnvironment: true,
    spawn: Object.freeze({ x: 0, z: 38, yaw: 0 }),
    targets: Object.freeze([
      m1Target("house1-door", "ENTRER DANS LA MAISON", -3.0, 3.8, "door", {
        action: "transition", to: "house1", required: true, hideIcon: true,
        spawn: { x: -80, z: 9.5, yaw: 0 }
      }),
      m1Target("house2-door", "ENTRER DANS LA MAISON", 3.0, 1.8, "door", {
        action: "transition", to: "house2", required: true, hideIcon: true,
        requires: ["house1Complete"], spawn: { x: -120, z: 10.5, yaw: 0 },
        lockedMessage: "La première maison n’a pas encore été traversée."
      }),
      m1Target("house3-door", "ENTRER DANS LA MAISON", -3.0, -3.4, "door", {
        action: "transition", to: "house3", required: true, hideIcon: true,
        requires: ["house2Complete"], spawn: { x: -160, z: 9.5, yaw: 0 },
        lockedMessage: "Les deux premières maisons gardent encore des traces à examiner."
      }),
      m1Target("door-man", "ÉCOUTER L’HOMME DERRIÈRE LA PORTE", 3.0, -6.2, "door", {
        flag: "doorMan", required: true, visibleIf: ["house3Complete"], hideIcon: true,
        pages: [m1Page("Homme derrière la porte", "Nous attendions le chevalier du roi.")]
      }),
      m1Target("door-shadow", "ÉCOUTER LA PORTE SANS LUMIÈRE", -3.0, -11.0, "door", {
        flag: "doorShadow", required: true, visibleIf: ["house3Complete"], hideIcon: true,
        pages: [m1Page("Derrière la porte", "[ une femme retient sa respiration. Elle ne prononce aucun nom et ne donne aucune direction ]")]
      }),
      m1Target("door-blood", "EXAMINER LA PORTE MARQUÉE DE SANG NOIR", 3.0, -14.2, "door", {
        flag: "doorBlood", required: true, visibleIf: ["house3Complete"], hideIcon: true,
        pages: [m1Page("Porte marquée", "[ trois entailles noires traversent le bois. Derrière la porte, une main frappe trois fois puis se tait ]")]
      }),
      m1Target("chapel-door", "ENTRER DANS LA CHAPELLE", -2.4, -25.8, "door", {
        action: "transition", to: "chapel", required: true, hideIcon: true,
        requires: ["doorMan", "doorShadow", "doorBlood", "brokenBell"],
        spawn: { x: -200, z: 12.5, yaw: 0 },
        lockedMessage: "Les portes et la cloche brisée doivent être examinées."
      }),
      m1Target("well", "EXAMINER LE PUITS", 2.8, -22.0, "well", {
        action: "well", required: true, radius: 2.0, y: 0.85, presentation: "existingR2"
      }),
      m1Target("mill-door", "REJOINDRE LE CHEMIN DU MOULIN", MILL_FACADE_POINT.x, MILL_FACADE_POINT.z, "door", {
        action: "transition", to: "millPath", required: true, hideIcon: true,
        presentation: "existingFacade", radius: 2.6,
        data: { automatic: true, aimY: 1.95 },
        spawn: { x: 40, z: 100, yaw: 0 },
        lockedMessage: "Approche de la façade du moulin : le chemin commence automatiquement."
      }),
      m1Target("exit-path", "REJOINDRE LE CHEMIN DE SORTIE", 0, 8.3, "exit", {
        action: "transition", to: "exit", required: true, visibleIf: ["riteDone"],
        requires: ["riteDone", "waxKey"], presentation: "existingFacade", hideIcon: true,
        data: { accessX: 0, accessZ: 6.4, interactionRadius: 2.2, aimY: 1.4 },
        spawn: { x: 200, z: 18, yaw: 0 },
        lockedMessage: "La clef de cire du monastère doit être récupérée avant de quitter Valmire."
      })
    ]),
    enemies: Object.freeze([])
  }),

  house1: Object.freeze({
    id: "house1", title: "Première maison", center: Object.freeze([-80, 0]), width: 20, depth: 24,
    spawn: Object.freeze({ x: -80, z: 9.5, yaw: 0 }),
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: -85, z: -11.06, r: 1.37, targetId: "house1-hearth" }),
      Object.freeze({ x: -70.715, z: -6.5, r: 0.78, targetId: "house1-lamp" }),
      Object.freeze({ x: -89.285, z: 3, r: 0.82, targetId: "house1-letter" }),
      Object.freeze({ x: -71.63, z: 4, r: 1.65, targetId: "house1-hide" }),
      Object.freeze({ x: -89.39, z: 7.5, r: 0.89, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -87.8, z: 11.34, r: 0.70, kind: "crate", yaw: Math.PI }),
      Object.freeze({ x: -72.2, z: 11.215, r: 0.76, kind: "barrel" }),
      Object.freeze({ x: -89.48, z: -1, r: 0.84, kind: "shelf", yaw: Math.PI / 2 }),
      Object.freeze({ x: -88.38, z: 3, r: 0.51, kind: "chair", yaw: -Math.PI / 2 })
    ]),
    targets: Object.freeze([
      m1Target("house1-hearth", "EXAMINER LE FOYER FROID", -85, -11.06, "clue", {
        flag: "house1Hearth", required: true, radius: 2.5,
        pages: [
          m1Page("Foyer froid", "[ la soupe a brûlé bien après le départ des habitants. Une cuillère est encore plantée dans la croûte ]"),
          m1Page("Trace sur le mur", "[ une traînée noire monte contre la pente du mur, puis s’arrête net au niveau d’une botte ]")
        ]
      }),
      m1Target("house1-lamp", "EXAMINER LA LAMPE GRÉSILLANTE", -70.715, -6.5, "lamp", {
        flag: "house1Lamp", required: true, yaw: -Math.PI / 2,
        pages: [
          m1Page("Lampe grésillante", "[ le verre est chaud. La flamme se couche lorsque tu approches, comme si elle attendait ton souffle ]"),
          m1Page("Apprentissage", "Éteins ta lanterne avec [F] pour observer le réflexe de la flamme. L’apprentissage facultatif de l’épée attendra le chemin du moulin.")
        ]
      }),
      m1Target("house1-letter", "LIRE LA LETTRE OPTIONNELLE", -89.285, 3, "letter", {
        flag: "letter", optional: true, y: 0.45, yaw: Math.PI / 2,
        pages: [m1Page("Lettre sans signature", "Les cloches sonnent seules depuis trois nuits. Je n’ose plus ouvrir après la deuxième. Le moulin n’était pas silencieux hier.")]
      }),
      m1Target("house1-hide", "SE CACHER SOUS LE LIT", -71.63, 4, "hatch", {
        action: "hide", required: true, requires: ["lanternTutorial"], yaw: Math.PI / 2, radius: 2.8,
        lockedMessage: "Examine la lampe et éteins ta lanterne avant d’utiliser ta cachette."
      }),
      m1Target("house1-exit", "SORTIR DE LA MAISON", -80, 10.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house1Complete",
        data: { doorScale: 0.5 },
        requires: ["house1Hearth", "house1Lamp", "lanternTutorial", "house1Hidden"],
        spawn: { x: -3.0, z: 4.8, yaw: 0 },
        lockedMessage: "Examine le foyer et la lampe, éteins la lanterne et utilise la cachette."
      })
    ]),
    enemies: Object.freeze([])
  }),

  house2: Object.freeze({
    id: "house2", title: "Deuxième maison", center: Object.freeze([-120, 0]), width: 24, depth: 26,
    spawn: Object.freeze({ x: -120, z: 10.5, yaw: 0 }),
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: -131.085, z: -6.5, r: 1.72, targetId: "house2-table" }),
      Object.freeze({ x: -120, z: -12.66, r: 0.93, targetId: "house2-window" }),
      Object.freeze({ x: -131.625, z: 5, r: 1.25, targetId: "house2-inner-door" }),
      Object.freeze({ x: -131.39, z: 7.5, r: 0.89, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -109.63, z: 8.5, r: 1.61, kind: "bed", yaw: Math.PI }),
      Object.freeze({ x: -129.68, z: -6.5, r: 0.51, kind: "chair", yaw: -Math.PI / 2 }),
      Object.freeze({ x: -108.66, z: -1, r: 0.70, kind: "crate", yaw: -Math.PI / 2 }),
      Object.freeze({ x: -131.48, z: 2, r: 0.84, kind: "shelf", yaw: Math.PI / 2 })
    ]),
    targets: Object.freeze([
      m1Target("house2-table", "EXAMINER LA TABLE BOULEVERSÉE", -131.085, -6.5, "clue", {
        flag: "house2Table", required: true, yaw: Math.PI / 2, radius: 2.9,
        pages: [
          m1Page("Table bouleversée", "[ cinq bols sont alignés. Six personnes vivaient ici. Le sixième bol est brisé depuis l’intérieur ]"),
          m1Page("Inscription grattée", "[ sous la table, une phrase a été effacée avec soin. Il reste seulement : « nous attendions » ]")
        ]
      }),
      m1Target("house2-window", "OBSERVER LA FENÊTRE CONDAMNÉE", -120, -12.66, "clue", {
        flag: "house2Window", required: true, radius: 2.3,
        pages: [
          m1Page("Fenêtre condamnée", "[ les planches ont été clouées de l’intérieur. Les entailles sont tournées vers la pièce, pas vers la forêt ]"),
          m1Page("Empreinte", "[ une paume noire marque le montant. Elle est trop haute pour être celle d’un enfant ]")
        ]
      }),
      m1Target("house2-inner-door", "EXAMINER LA PORTE INTÉRIEURE", -131.625, 5, "door", {
        flag: "house2Door", required: true, presentation: "fullDoor", staticDoor: true, yaw: Math.PI / 2,
        pages: [m1Page("Porte intérieure", "[ le verrou est intact. Quelqu’un est sorti par la fenêtre après avoir barricadé cette porte ]")]
      }),
      m1Target("house2-barricade", "RENFORCER LA BARRICADE", -131.40, 5, "barricade", {
        flag: "house2Barricade", required: true, radius: 2.6, yaw: Math.PI / 2,
        visibleIf: ["house2Table", "house2Window", "house2Door"],
        requires: ["house2Table", "house2Window", "house2Door"],
        lockedMessage: "Examine la table, la fenêtre et la porte intérieure avant de renforcer la barricade.",
        pages: [
          m1Page("Barricade", "[ tu replaces les planches et bloques le verrou. Derrière toi, la maison cesse de craquer ]"),
          m1Page("Trace découverte", "[ sous la dernière planche, une fresque minuscule montre une auréole brisée. Elle renvoie au symbole de la chapelle ]")
        ]
      }),
      m1Target("house2-doll", "RAMASSER LE JOUET OPTIONNEL", -130.85, -5.85, "clue", {
        flag: "dollPicked", optional: true, y: 0.35, radius: 2.8, yaw: Math.PI / 2,
        pages: [m1Page("Jouet de chiffon", "[ un petit chevalier sans visage gît sous la table. Le ramasser ne donne aucun pouvoir ]")]
      }),
      m1Target("house2-doll-return", "POSER LE JOUET SUR LA TABLE", -131.085, -7.25, "clue", {
        flag: "dollReturned", optional: true, visibleIf: ["dollPicked"], hiddenIf: ["dollReturned"], y: 0.89, radius: 2.8, yaw: Math.PI / 2,
        pages: [m1Page("Jouet remplacé", "[ tu poses le chevalier près des cinq bols. Ce geste facultatif ne débloque ni clef ni capacité ]")]
      }),
      m1Target("house2-exit", "SORTIR DE LA MAISON", -120, 11.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house2Complete",
        data: { doorScale: 0.5 },
        requires: ["house2Table", "house2Window", "house2Door", "house2Barricade"],
        spawn: { x: 3.0, z: 3.0, yaw: 0 },
        lockedMessage: "Les trois traces et la barricade doivent être examinées."
      })
    ]),
    enemies: Object.freeze([])
  }),

  house3: Object.freeze({
    id: "house3", title: "Troisième maison", center: Object.freeze([-160, 0]), width: 20, depth: 24,
    spawn: Object.freeze({ x: -160, z: 9.5, yaw: 0 }),
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: -168.295, z: -6, r: 1.74, targetId: "house3-bed" }),
      Object.freeze({ x: -150.35, z: 4, r: 1.04, targetId: "house3-names" }),
      Object.freeze({ x: -169.39, z: 5, r: 0.89, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -150.84, z: 7, r: 1.25, kind: "table", yaw: -Math.PI / 2 }),
      Object.freeze({ x: -151.86, z: 7, r: 0.51, kind: "chair", yaw: Math.PI / 2 }),
      Object.freeze({ x: -167, z: 11.34, r: 0.70, kind: "crate", yaw: Math.PI }),
      Object.freeze({ x: -150.52, z: -1, r: 0.84, kind: "shelf", yaw: -Math.PI / 2 })
    ]),
    hazards: Object.freeze([Object.freeze({ type: "blackPool", x: -160, z: -1, radius: 1.55, retreatRadius: 3.0 })]),
    targets: Object.freeze([
      m1Target("house3-bed", "EXAMINER LE LIT DÉFAIT", -168.295, -6, "clue", {
        flag: "house3Bed", required: true, radius: 2.9,
        pages: [m1Page("Lit défait", "[ les draps sont froids. Une botte a laissé une empreinte de cendre sur le bord, puis une seconde empreinte sur le sol ]")]
      }),
      m1Target("house3-mark", "SUIVRE LA TRACE APRÈS LA FLAQUE", -155, -6, "clue", {
        flag: "house3Mark", required: true, visibleIf: ["house3Pool"],
        pages: [
          m1Page("Trace après la flaque", "[ le Sang Noir s’est retiré vers la pente. La lampe grésille au même moment ]"),
          m1Page("Observation", "[ le phénomène semble lié à ta présence, mais rien ne prouve encore son origine ]")
        ]
      }),
      m1Target("house3-names", "LIRE LES NOMS OPTIONNELS", -150.35, 4, "clue", {
        flag: "house3Names", optional: true, y: 0.45, yaw: -Math.PI / 2,
        pages: [m1Page("Noms sur une poutre", "[ sept prénoms sont gravés. Le dernier a été recouvert de cendre. Cette trace facultative ne donne aucune direction ]")]
      }),
      m1Target("house3-exit", "SORTIR DE LA MAISON", -160, 10.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house3Complete",
        data: { doorScale: 0.5 },
        requires: ["house3Bed", "house3Pool", "house3Mark"],
        spawn: { x: -3.0, z: -2.2, yaw: 0 },
        lockedMessage: "Examine le lit, approche puis recule devant la flaque, et suis la trace qu’elle laisse."
      })
    ]),
    enemies: Object.freeze([])
  }),

  chapel: Object.freeze({
    id: "chapel", title: "Chapelle de Valmire", center: Object.freeze([-200, 0]), width: 24, depth: 30,
    spawn: Object.freeze({ x: -200, z: 12.5, yaw: 0 }),
    rects: Object.freeze([
      Object.freeze({ x: -196, z: 3, w: 4.9, d: 1.8, targetId: "chapel-pews", yaw: Math.PI }),
      Object.freeze({ x: -204, z: 3, w: 4.9, d: 1.8, kind: "pew", yaw: Math.PI }),
      Object.freeze({ x: -204, z: -3, w: 4.9, d: 1.8, kind: "pew", yaw: Math.PI }),
      Object.freeze({ x: -196, z: -3, w: 4.9, d: 1.8, kind: "pew", overturned: true, yaw: Math.PI })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: -200, z: -14.08, r: 1.49, kind: "altar", yaw: 0 }),
      Object.freeze({ x: -211.425, z: -10, r: 0.98, targetId: "fresco" }),
      Object.freeze({ x: -188.715, z: -10, r: 0.82, targetId: "registry" }),
      Object.freeze({ x: -210, z: 10, r: 0.80, kind: "column" }),
      Object.freeze({ x: -190, z: 10, r: 0.80, kind: "column" }),
      Object.freeze({ x: -210, z: -12, r: 0.80, kind: "column" }),
      Object.freeze({ x: -190, z: -12, r: 0.80, kind: "column" }),
      Object.freeze({ x: -211.34, z: 7, r: 0.70, kind: "crate", yaw: Math.PI / 2 }),
      Object.freeze({ x: -191, z: 7, r: 0.49, kind: "candles" })
    ]),
    targets: Object.freeze([
      m1Target("fresco", "EXAMINER LA FRESQUE ABÎMÉE", -211.425, -10, "fresco", {
        flag: "frescoRead", required: true, yaw: Math.PI / 2,
        pages: [
          m1Page("Fresque abîmée", "[ deux personnages. L’un porte une auréole brisée. L’autre possède une tache noire à la place du visage ]"),
          m1Page("Inscription", "L’un porte la lumière. L’autre porte le fléau.")
        ]
      }),
      m1Target("registry", "LIRE LE REGISTRE PAROISSIAL", -188.715, -10, "registry", {
        flag: "registryRead", required: true, yaw: -Math.PI / 2,
        pages: [
          m1Page("Registre paroissial", "L’œil voit. La main retient. Le cœur saigne. Que le sang ouvre la voie."),
          m1Page("Note de lecture", "[ les trois premières phrases décrivent un ordre. La dernière est une formule à prononcer après avoir récupéré une relique ]")
        ]
      }),
      m1Target("chapel-pews", "EXAMINER LES BANCS RENVERSÉS", -196, 3, "clue", {
        flag: "chapelPews", required: true, presentation: "pew", yaw: Math.PI, overturned: true,
        pages: [
          m1Page("Bancs renversés", "[ les fidèles se sont enfuis vers l’arrière. Une trace noire contourne l’autel sans le toucher ]"),
          m1Page("Corde immobile", "[ la corde de la cloche est arrachée. Pourtant, une vibration faible court encore dans le bois ]")
        ]
      }),
      m1Target("drawing", "RAMASSER LE DESSIN OPTIONNEL", -200, 4, "clue", {
        flag: "drawing", optional: true, y: 0.40,
        pages: [
          m1Page("Dessin à la craie", "[ deux silhouettes se tenaient devant une cloche brisée. L’une a été effacée par une main d’enfant ]"),
          m1Page("Phrase au dos", "Maman dit qu’il ne faut pas regarder ses yeux.")
        ]
      }),
      m1Target("wax-key", "RECUPERER LA CLEF DE CIRE", -189.2, -8, "wax-key", {
        action: "waxKey", flag: "waxKey", required: true, hiddenIf: ["waxKey"],
        presentation: "procedural", y: 0.08, size: 0.8,
        data: { accessX: -190.2, accessZ: -8, interactionRadius: 1.6, aimY: 0.18 }
      }),
      m1Target("chapel-exit", "REJOINDRE LE PUITS", -200, 13.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "chapelComplete",
        data: { doorScale: 0.5 },
        requires: ["frescoRead", "registryRead", "chapelPews"],
        spawn: { x: -2.4, z: -24.8, yaw: 0 },
        lockedMessage: "La fresque, le registre et les bancs doivent être examinés."
      })
    ]),
    enemies: Object.freeze([])
  }),

  millPath: Object.freeze({
    id: "millPath", title: "Chemin des cendres", center: Object.freeze([40, -20]), width: 44, depth: 260,
    outdoor: true,
    spawn: Object.freeze({ x: 40, z: 100, yaw: 0 }),
    // Deux limites latérales seulement. Aucun mur ne traverse la route.
    rects: Object.freeze([
      Object.freeze({ x: 19.5, z: -20, w: 0.8, d: 260, visual: false }),
      Object.freeze({ x: 60.5, z: -20, w: 0.8, d: 260, visual: false }),
      // Empreinte au sol du refuge doublé : 4,8 × 2 × 0,48 en profondeur
      // et 4,8 × 2 en largeur après sa rotation. Le toit déborde sans collision.
      Object.freeze({ x: 50, z: -70, w: 4.608, d: 9.6, targetId: "path-refuge", visual: false }),
      Object.freeze({ x: 40, z: -148.2, w: 7.4, d: 0.4, visual: false })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: 46, z: 72, r: 1.51, targetId: "path-cart" }),
      Object.freeze({ x: 46, z: 48, r: 1.12, targetId: "path-corpse" }),
      Object.freeze({ x: 28, z: 20, r: 0.73, targetId: "path-chime-large" }),
      Object.freeze({ x: 52, z: 20, r: 0.65, targetId: "path-chime-medium" }),
      Object.freeze({ x: 52, z: 4, r: 0.65, targetId: "path-chime-small" }),
      Object.freeze({ x: 50, z: -20, r: 3.22, targetId: "path-collapsed-house" }),
      Object.freeze({ x: 25, z: 88, r: 1.80, kind: "brokenCart", yaw: Math.PI / 2 }),
      Object.freeze({ x: 55, z: 60, r: 0.65, kind: "barrel", yaw: 0 }),
      Object.freeze({ x: 24, z: 36, r: 1.51, kind: "brokenFence", yaw: Math.PI / 2, width: 3 }),
      Object.freeze({ x: 56, z: 12, r: 0.65, kind: "brokenBarrel", yaw: 0 }),
      Object.freeze({ x: 25, z: -12, r: 0.65, kind: "brokenBarrel", yaw: 0 }),
      Object.freeze({ x: 55, z: -36, r: 1.51, kind: "fence", yaw: Math.PI / 2, width: 3 }),
      Object.freeze({ x: 24, z: -60, r: 0.65, kind: "barrel", yaw: 0 }),
      Object.freeze({ x: 56, z: -84, r: 0.65, kind: "brokenBarrel", yaw: 0 }),
      Object.freeze({ x: 25, z: -108, r: 1.51, kind: "brokenFence", yaw: Math.PI / 2, width: 3 }),
      Object.freeze({ x: 55, z: -132, r: 1.80, kind: "brokenCart", yaw: -Math.PI / 2 }),
      Object.freeze({ x: 24, z: -144, r: 0.65, kind: "brokenBarrel", yaw: 0 }),
      Object.freeze({ x: 56, z: 96, r: 0.65, kind: "barrel", yaw: 0 })
    ]),
    structures: Object.freeze([
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 37, z: -148, yaw: 0, width: 3.2, height: 1.4, name: "mill-path-end-fence-left" }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 40, z: -148, yaw: 0, width: 3.2, height: 1.4, name: "mill-path-end-fence-center" }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 43, z: -148, yaw: 0, width: 3.2, height: 1.4, name: "mill-path-end-fence-right" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ type: "blackPool", x: 36, z: 34, radius: 1.55, retreatRadius: 3.0 }),
      Object.freeze({ type: "blackPool", x: 44, z: -44, radius: 1.55, retreatRadius: 3.0 })
    ]),
    targets: Object.freeze([
      m1Target("path-cart", "EXAMINER LE CHARIOT RENVERSÉ", 46, 72, "clue", {
        flag: "pathCart", optional: true, size: 0.85, radius: 2.8, presentation: "r2Cart", yaw: Math.PI / 2,
        pages: [m1Page("Chariot renversé", "[ des planches de barricade sont encore attachées au chariot. Les habitants ont fui dans la même direction ]")]
      }),
      m1Target("path-corpse", "EXAMINER LE CORPS DU CHEMIN", 46, 48, "clue", {
        flag: "pathCorpse", optional: true, y: 0.035, size: 1, presentation: "r2Corpse", yaw: Math.PI / 2,
        pages: [m1Page("Corps du chemin", "[ les veines sont noires. Sa main pointe vers une flaque qui semble suivre la pente ]")]
      }),
      m1Target("path-chime-large", "FRAPPER LE GRAND ÉCLAT", 28, 20, "clue", {
        action: "chime", chime: "large", flag: "pathChimeLarge", optional: true, presentation: "r2Bell", size: 1.20,
        pages: [m1Page("Grand éclat", "[ une note grave traverse le chemin ]")]
      }),
      m1Target("path-chime-medium", "FRAPPER L’ÉCLAT MOYEN", 52, 20, "clue", {
        action: "chime", chime: "medium", flag: "pathChimeMedium", optional: true, presentation: "r2Bell", size: 1.00,
        pages: [m1Page("Éclat moyen", "[ une note intermédiaire répond ]")]
      }),
      m1Target("path-chime-small", "FRAPPER LE PETIT ÉCLAT", 52, 4, "clue", {
        action: "chime", chime: "small", flag: "pathChimeSmall", optional: true, presentation: "r2Bell", size: 0.80,
        pages: [m1Page("Petit éclat", "[ une note aiguë achève la phrase ]")]
      }),
      m1Target("path-collapsed-house", "EXAMINER LA MAISON EFFONDRÉE", 50, -20, "clue", {
        flag: "pathCollapsedHouse", optional: true, size: 1, radius: 4.5,
        presentation: "r2CollapsedHouse", yaw: -Math.PI / 2,
        pages: [m1Page("Maison effondrée", "[ le toit est tombé vers l’intérieur. Les habitants ont barricadé la porte avant de fuir par l’arrière ]")]
      }),
      m1Target("path-refuge", "EXAMINER LE REFUGE DES FUYARDS", 50, -70, "door", {
        flag: "pathRefuge", optional: true, size: 2, radius: 4.2, presentation: "r2Refuge", yaw: -Math.PI / 2,
        // Le volume double, mais la hitbox d’interaction est divisée par deux
        // et reste sur le seuil avant, pas au milieu de la route.
        data: { accessX: 47.2, accessZ: -70, interactionRadius: 2.1, aimY: 1.8 },
        pages: [
          m1Page("Refuge des fuyards", "[ des couvertures sont encore tièdes. Les survivants sont partis avant toi, vers le moulin ]"),
          m1Page("Marques de peur", "[ toutes les ouvertures sont tournées vers le chemin. Personne ne surveillait la forêt ]")
        ]
      }),
      m1Target("path-mill-sign", "EXAMINER LES MARQUES SUR LA BARRIÈRE", 25, -108, "letter", {
        flag: "pathMillSign", optional: true, size: 1, presentation: "existingR2",
        data: { accessX: 28, accessZ: -108, interactionRadius: 2.4, aimY: 1.0 },
        pages: [m1Page("Marques sur la barrière", "[ une meule, un œil, une main et un cœur sont gravés dans le bois. Une flèche indique les vannes souterraines ]")]
      }),
      m1Target("mill-path-exit", "REJOINDRE L’EXTÉRIEUR DU MOULIN", 40, -147, "exit", {
        action: "transition", to: "millExterior", required: true, completeFlag: "millPathComplete",
        presentation: "existingR2", hideIcon: true,
        data: { automatic: true, automaticHalfWidth: 21.5, interactionRadius: 1.2, aimY: 1.0 },
        spawn: { x: 80, z: 16, yaw: 0 },
        lockedMessage: "La barrière de fin du chemin déclenche la transition automatiquement."
      })
    ]),
    enemies: Object.freeze([
      m1Enemy("rodeur-path-1", "millPath", 38, 64, { phase: 1 }),
      m1Enemy("rodeur-path-2", "millPath", 38, -2, { phase: 2 }),
      m1Enemy("rodeur-path-3", "millPath", 38, -120, { phase: 0 })
    ])
  }),

  millExterior: Object.freeze({
    id: "millExterior", title: "Moulin, extérieur", center: Object.freeze([80, 0]), width: 36, depth: 40,
    outdoor: true,
    spawn: Object.freeze({ x: 80, z: 16, yaw: 0 }),
    // Union de deux vrais couloirs extérieurs. Les limites ne sont plus les
    // quatre murs d'une maison étirée et le plafond est supprimé.
    walkableRects: Object.freeze([
      Object.freeze({ x: 80, z: 4, w: 6, d: 28 }),
      Object.freeze({ x: 85, z: -7, w: 16, d: 6 })
    ]),
    rects: Object.freeze([
      Object.freeze({ x: 89, z: -1.5, w: 14, d: 4.2, visual: false }),
      Object.freeze({ x: 69.5, z: -13, w: 14, d: 4.2, visual: false }),
      Object.freeze({ x: 80, z: 8, w: 5.8, d: 0.55, visual: false, targetId: "mill-barricade-1" }),
      Object.freeze({ x: 85, z: -7, w: 0.55, d: 5.8, visual: false, targetId: "mill-barricade-2" })
    ]),
    structures: Object.freeze([
      Object.freeze({ kind: "r2House", name: "mill-exterior-native-mill", x: 89, z: -1.5, yaw: Math.PI, scale: 1.4, w: 10, h: 7, variant: 4 }),
      Object.freeze({ kind: "r2House", name: "mill-exterior-second-wing", x: 69.5, z: -13, yaw: 0, scale: 1.4, w: 10, h: 6, variant: 1 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 76.6, z: 12, yaw: Math.PI / 2, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 76.6, z: 4, yaw: Math.PI / 2, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "brokenFence", x: 76.6, z: -4, yaw: Math.PI / 2, width: 5.5, height: 1.2 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 83.4, z: 12, yaw: Math.PI / 2, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 83.4, z: 4, yaw: Math.PI / 2, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "brokenFence", x: 80, z: -10.4, yaw: 0, width: 5.5, height: 1.2 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 85, z: -10.4, yaw: 0, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "fence", x: 90, z: -10.4, yaw: 0, width: 5.5, height: 1.4 }),
      Object.freeze({ kind: "r2Prop", prop: "brokenFence", x: 78.5, z: -3.8, yaw: 0, width: 3, height: 1.2 }),
      Object.freeze({ kind: "r2Prop", prop: "barrel", x: 78.2, z: -8.6, yaw: 0, width: 0.85, height: 1.25, name: "mill-token-physical-barrel" }),
      Object.freeze({ kind: "r2Prop", prop: "brokenCart", x: 72, z: -2, yaw: Math.PI / 2, width: 2.5, height: 1.2 }),
      Object.freeze({ kind: "r2Prop", prop: "brokenBarrel", x: 94.5, z: -8, yaw: 0, width: 0.85, height: 1.25 })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: 78.2, z: -8.6, r: 0.48 })
    ]),
    targets: Object.freeze([
      m1Target("mill-wheel", "EXAMINER LA ROUE DU MOULIN", 88.78, -3.62, "clue", {
        flag: "millWheel", required: true, presentation: "existingR2",
        data: { accessX: 88.8, accessZ: -5.2, interactionRadius: 2, aimY: 6.5 },
        pages: [
          m1Page("Roue du moulin", "[ la roue tourne par à-coups alors que le courant est faible. Des veines noires serrent son axe ]"),
          m1Page("Mécanisme", "[ deux barricades retiennent les vannes. Elles peuvent être déplacées sans tuer les créatures qui rôdent ]")
        ]
      }),
      m1Target("mill-barricade-1", "DÉPLACER LA BARRICADE", 80, 8, "barricade", {
        flag: "millBarricade1", required: true, presentation: "r2Barricade", size: 1, yaw: 0,
        data: {
          accessX: 80, accessZ: 10.8, interactionRadius: 2.4, aimY: 0.9,
          movedX: 77.2, movedZ: 8, movedYaw: Math.PI / 2, movedW: 0.55, movedD: 5.8,
          movedAccessX: 78.5, movedAccessZ: 10.8
        },
        lockedMessage: "La barricade peut être déplacée directement.",
        pages: [m1Page("Première barricade", "[ les planches cèdent. Un couloir s’ouvre, mais un Rôdeur a entendu le bois craquer ]")]
      }),
      m1Target("mill-barricade-2", "DÉPLACER LA BARRICADE", 85, -7, "barricade", {
        flag: "millBarricade2", required: true, requires: ["millBarricade1"], presentation: "r2Barricade", size: 1, yaw: Math.PI / 2,
        data: {
          accessX: 81.8, accessZ: -7, interactionRadius: 2.4, aimY: 0.9,
          movedX: 85, movedZ: -4, movedYaw: 0, movedW: 5.8, movedD: 0.55,
          movedAccessX: 81.8, movedAccessZ: -5.5
        },
        lockedMessage: "La première barricade doit être déplacée.",
        pages: [m1Page("Seconde barricade", "[ le second passage s’ouvre. Les deux Rôdeurs restent évitables : aucun kill n’est compté pour ouvrir le moulin ]")]
      }),
      m1Target("mill-token", "RAMASSER LE JETON OPTIONNEL", 78.2, -8.6, "clue", {
        flag: "millToken", optional: true, y: 0.35, size: 0.85, presentation: "existingR2",
        data: { accessX: 79.2, accessZ: -7.6, interactionRadius: 1.6, aimY: 0.75 },
        pages: [m1Page("Jeton de meunier", "[ un jeton porte une meule et trois gouttes. Il est posé sur le tonneau, pas suspendu en l’air ]")]
      }),
      m1Target("mill-exterior-door", "ENTRER DANS LE MOULIN", 89, -3.62, "door", {
        action: "transition", to: "millInterior", required: true, completeFlag: "millExteriorComplete",
        requires: ["millBarricade1", "millBarricade2"], presentation: "existingFacade", hideIcon: true,
        data: { accessX: 89, accessZ: -5.2, aimY: 2.25 },
        spawn: { x: 120, z: 12, yaw: 0 },
        lockedMessage: "Déplace les deux barricades. La roue et les Rôdeurs ne conditionnent pas la porte."
      })
    ]),
    enemies: Object.freeze([
      m1Enemy("rodeur-mill-1", "millExterior", 80, 2, { phase: 3 }),
      m1Enemy("rodeur-mill-2", "millExterior", 88, -7, { phase: 4 })
    ])
  }),

  millInterior: Object.freeze({
    id: "millInterior", title: "Moulin, intérieur", center: Object.freeze([120, 0]), width: 26, depth: 30,
    spawn: Object.freeze({ x: 120, z: 12, yaw: 0 }),
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: 114, z: 1, r: 0.55 }), Object.freeze({ x: 126, z: 1, r: 0.55 }),
      Object.freeze({ x: 114, z: -4, r: 0.55 }), Object.freeze({ x: 126, z: -4, r: 0.55 }),
      Object.freeze({ x: 120, z: 9, r: 0.72, targetId: "mill-hide" }),
      Object.freeze({ x: 120, z: -5, r: 0.85, targetId: "mill-puzzle-note" })
    ]),
    targets: Object.freeze([
      m1Target("valve-eye", "ACTIONNER LA VANNE DE L’ŒIL", 112, -9, "eye", {
        action: "valve", valve: "eye", required: true, data: { aimY: 1.28 },
        pages: [m1Page("Vanne de l’œil", "L’œil voit.")]
      }),
      m1Target("valve-hand", "ACTIONNER LA VANNE DE LA MAIN", 120, -9, "hand", {
        action: "valve", valve: "hand", required: true, data: { aimY: 1.28 },
        pages: [m1Page("Vanne de la main", "La main retient.")]
      }),
      m1Target("valve-heart", "ACTIONNER LA VANNE DU CŒUR", 128, -9, "heart", {
        action: "valve", valve: "heart", required: true, data: { aimY: 1.28 },
        pages: [m1Page("Vanne du cœur", "Le cœur saigne.")]
      }),
      m1Target("mill-hide", "SE CACHER SOUS LE PLANCHER", 120, 9, "hatch", {
        action: "hide", required: true, presentation: "procedural",
        data: { accessX: 120, accessZ: 10.5, interactionRadius: 1.6, aimY: 0.25 }
      }),
      m1Target("mill-puzzle-note", "LIRE LA NOTE DU MEUNIER", 120, -5, "letter", {
        action: "note", flag: "millNoteRead", optional: true, y: 0.95, presentation: "procedural",
        data: { accessX: 120, accessZ: -3.2, interactionRadius: 2, aimY: 1.0 },
        pages: [
          m1Page("Note du meunier", "« L’œil voit d’abord. La main retient ensuite. Le cœur saigne en dernier. »"),
          m1Page("Correction du meunier", "« Si une vanne se trompe, les trois se réinitialisent. Reprends par l’œil, puis la main et le cœur. »")
        ]
      }),
      m1Target("mill-return", "REVENIR À VALMIRE", 114, 14.55, "exit", {
        action: "transition", to: "village", presentation: "fullDoor", staticDoor: true, yaw: Math.PI,
        data: { doorScale: 0.5, accessX: 114, accessZ: 13.1, interactionRadius: 1.075, aimY: 1.2 },
        spawn: { x: 6.2, z: -26, yaw: 0 }
      }),
      m1Target("arena-door", "ENTRER DANS L’ARÈNE", 120, -14.55, "door", {
        action: "transition", to: "arena", required: true, requires: ["puzzleSolved"],
        presentation: "fullDoor", yaw: 0,
        data: { doorScale: 0.5, accessX: 120, accessZ: -13.1, interactionRadius: 1.075, aimY: 1.2, openIf: ["puzzleSolved"] },
        spawn: { x: 160, z: 10, yaw: 0 }, dialogueId: "boss-intro",
        lockedMessage: "Le bon enchaînement des vannes doit couper le Sang Noir et exposer le Cœur.",
        pages: [
          m1Page("Mère des Cendres", "[ la créature déplie ses bras calcinés. Son Cœur de cendre brûle dans sa cage thoracique ]"),
          m1Page("Signaux de combat", "[ bras lumineux : balayage, saute à l’impact ou sors du cône. Anneaux : pluie de cendre. Inspiration et grand anneau : étreinte. Deux cercles rapprochés : frappe des deux mains au sol. Les piliers arrêtent certaines attaques ]")
        ]
      })
    ]),
    enemies: Object.freeze([])
  }),

  arena: Object.freeze({
    id: "arena", title: "Arène du moulin", center: Object.freeze([160, 0]), width: 24, depth: 24,
    interiorHeight: 7,
    spawn: Object.freeze({ x: 160, z: 10, yaw: 0 }), arenaRadius: 11.4,
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: 155, z: -5, r: 0.62 }), Object.freeze({ x: 165, z: -5, r: 0.62 }),
      Object.freeze({ x: 155, z: 5, r: 0.62 }), Object.freeze({ x: 165, z: 5, r: 0.62 })
    ]),
    targets: Object.freeze([
      m1Target("heart-relic", "RÉCUPÉRER LE CŒUR DE CENDRE", 160, 0.85, "heart", {
        action: "heart", required: true, visibleIf: ["bossDefeated"], hiddenIf: ["heartCollected"],
        presentation: "digitizedRelic", y: 0.08, size: 0.8,
        data: { accessX: 160, accessZ: 2.4, interactionRadius: 1.8, aimY: 0.48 }
      }),
      m1Target("arena-return", "RAPPORTER LE CŒUR AU PUITS", 160, 11.55, "exit", {
        action: "transition", to: "village", required: true, requires: ["heartCollected"],
        visibleIf: ["heartCollected"], presentation: "fullDoor", yaw: Math.PI,
        data: { doorScale: 0.5, accessX: 160, accessZ: 10.2, interactionRadius: 1.075, aimY: 1.2, openIf: ["heartCollected"] },
        spawn: { x: 2.8, z: -20.5, yaw: 0 },
        lockedMessage: "Récupère le Cœur de cendre avant de quitter l’arène."
      })
    ]),
    enemies: Object.freeze([])
  }),

  exit: Object.freeze({
    id: "exit", title: "Chemin de sortie", center: Object.freeze([200, 0]), width: 10, depth: 44,
    spawn: Object.freeze({ x: 200, z: 18, yaw: 0 }), outdoor: true,
    rects: Object.freeze([]), obstacles: Object.freeze([]),
    structures: Object.freeze([]),
    hazards: Object.freeze([
      Object.freeze({ type: "hole", x: 200, z: -2.5, width: 10, depth: 5 }),
      Object.freeze({ type: "flames", x: 200, z: -10, width: 10, depth: 1.1 })
    ]),
    targets: Object.freeze([
      m1Target("exit-finish", "QUITTER VALMIRE", 200, -18, "exit", {
        action: "finish", required: true, requires: ["holeCrossed", "flameCrossed", "waxKey"], presentation: "existingFacade", hideIcon: true,
        data: { accessX: 200, accessZ: -16.5, interactionRadius: 2, aimY: 1.0 },
        lockedMessage: "Franchis le trou de 5 mètres puis la ligne de flammes avec Pas de cendre [Maj gauche].",
        pages: [
          m1Page("Villageois 1", "Il est venu avant la cloche."),
          m1Page("Villageois 2", "Alors il était déjà ici."),
          m1Page("Dernière image", "dans une flaque, le reflet du joueur semble brièvement porter des yeux rouges. Cut sec.")
        ]
      })
    ]),
    enemies: Object.freeze([])
  })
});
