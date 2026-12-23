// Contenu de la vertical slice « Les Cendres de Valmire ».
// Le canon reste dans docs/bible-canonique.md. Les textes ci-dessous sont des
// interactions environnementales de prototype, jamais une réécriture de l'Aveugle.
// Cible de conception. Les estimations reproductibles et leurs hypothèses sont
// calculées dans tests/audit-mission-duration.js, jamais présentées comme un playtest.
const MISSION1_DURATION_TARGET_SECONDS = 30 * 60;

const MISSION1_REQUIRED_FLAGS = Object.freeze([
  "millPathComplete", "millBarricade1", "millBarricade2", "millExteriorComplete",
  "puzzleSolved", "bossDefeated", "heartCollected", "heartDeposited", "riteDone",
  "holeCrossed", "flameCrossed"
]);

// Seules ces cibles font avancer la mission. Les autres sont facultatives et
// ne conservent pas les anciennes chaînes de prérequis de remplissage.
const MISSION1_CORE_TARGET_IDS = Object.freeze([
  "mill-door", "mill-path-exit", "mill-barricade-1", "mill-barricade-2",
  "mill-exterior-door", "valve-eye", "valve-hand", "valve-heart", "mill-hide",
  "arena-door", "heart-relic", "arena-return", "exit-path", "exit-finish"
]);

const MISSION1_OPTIONAL_FLAGS = Object.freeze([
  "letter", "dollReturned", "house3Names", "drawing", "millToken", "brokenCart", "maelOptional"
]);

function m1Page(title, text) {
  return Object.freeze({ title, text });
}

function m1Target(id, label, x, z, icon, options = {}) {
  const previouslyOptional = Boolean(options.optional);
  const exploration = !MISSION1_CORE_TARGET_IDS.includes(id);
  const stripProgressionGates = exploration && !previouslyOptional;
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
    size: options.size || 1.15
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
      m1Target("gate", "OUVRIR LA PORTE DE VALMIRE", 0, 6.4, "door", {
        action: "flag", flag: "gateOpen", required: true,
        pages: [
          m1Page("Femme derrière la porte", "Éteins ta lumière... il verrait..."),
          m1Page("Seuil de Valmire", "[ elle referme brutalement la porte. Une cloche sonne au loin, alors que sa corde est immobile ]")
        ]
      }),
      m1Target("first-corpse", "EXAMINER LE CORPS AU SEUIL", 1.8, 5.0, "clue", {
        flag: "firstCorpse", required: true, requires: ["gateOpen"], y: 0.35,
        pages: [m1Page("Corps au seuil", "[ sous la peau, les veines du corps sont strictement noires. Les incendies brillent entre les maisons délabrées ]")]
      }),
      m1Target("house1-door", "ENTRER DANS LA PREMIÈRE MAISON", -3.0, 3.8, "door", {
        action: "transition", to: "house1", required: true,
        requires: ["gateOpen", "firstCorpse"], spawn: { x: -80, z: 9.5, yaw: 0 },
        lockedMessage: "Examine d’abord la porte de Valmire et le corps au seuil."
      }),
      m1Target("house2-door", "ENTRER DANS LA DEUXIÈME MAISON", 3.0, 1.8, "door", {
        action: "transition", to: "house2", required: true,
        requires: ["house1Complete"], spawn: { x: -120, z: 10.5, yaw: 0 },
        lockedMessage: "La première maison n’a pas encore été traversée."
      }),
      m1Target("house3-door", "ENTRER DANS LA TROISIÈME MAISON", -3.0, -3.4, "door", {
        action: "transition", to: "house3", required: true,
        requires: ["house2Complete"], spawn: { x: -160, z: 9.5, yaw: 0 },
        lockedMessage: "Les deux premières maisons gardent encore des traces à examiner."
      }),
      m1Target("door-man", "ÉCOUTER L’HOMME DERRIÈRE LA PORTE", 3.0, -6.2, "door", {
        flag: "doorMan", required: true, visibleIf: ["house3Complete"],
        pages: [m1Page("Homme derrière la porte", "Nous attendions le chevalier du roi. Pas toi.")]
      }),
      m1Target("door-shadow", "ÉCOUTER LA PORTE SANS LUMIÈRE", -3.0, -11.0, "door", {
        flag: "doorShadow", required: true, visibleIf: ["house3Complete"],
        pages: [m1Page("Derrière la porte", "[ une femme retient sa respiration. Elle ne prononce aucun nom et ne donne aucune direction ]")]
      }),
      m1Target("door-blood", "EXAMINER LA PORTE MARQUÉE DE SANG NOIR", 3.0, -14.2, "door", {
        flag: "doorBlood", required: true, visibleIf: ["house3Complete"],
        pages: [m1Page("Porte marquée", "[ trois entailles noires traversent le bois. Derrière la porte, une main frappe trois fois puis se tait ]")]
      }),
      m1Target("place-tracks", "SUIVRE LES TRACES VERS LA CHAPELLE", 2.0, -18.5, "clue", {
        flag: "placeTracks", required: true, visibleIf: ["doorMan", "doorShadow", "doorBlood"], y: 0.30,
        pages: [m1Page("Traces dans les cendres", "[ des pas d’habitants transformés mènent vers la chapelle. D’autres traces, plus larges, reviennent vers le moulin ]")]
      }),
      m1Target("place-corpse", "EXAMINER LE CORPS PRÈS DU CHARIOT", -1.8, -17.5, "clue", {
        flag: "placeCorpse", required: true, visibleIf: ["doorMan", "doorShadow", "doorBlood"], y: 0.30,
        pages: [m1Page("Corps près du chariot", "[ la victime porte des veines noires. Une roue fumante a écrasé les traces autour d’elle ]")]
      }),
      m1Target("chapel-door", "ENTRER DANS LA CHAPELLE", -2.4, -25.8, "door", {
        action: "transition", to: "chapel", required: true,
        requires: ["doorMan", "doorShadow", "doorBlood", "brokenBell", "placeTracks", "placeCorpse"],
        spawn: { x: -200, z: 12.5, yaw: 0 },
        lockedMessage: "La place doit être examinée : les portes, la cloche brisée, les traces et le corps."
      }),
      m1Target("well", "EXAMINER LE PUITS", 2.8, -22.0, "well", {
        action: "well", required: true, radius: 2.0, y: 0.85
      }),
      m1Target("mill-door", "PRENDRE LE CHEMIN DU MOULIN", 6.2, -27.0, "door", {
        action: "transition", to: "millPath", required: true,
        spawn: { x: 40, z: 130, yaw: 0 },
        lockedMessage: "Le chemin du moulin est directement accessible."
      }),
      m1Target("exit-path", "REJOINDRE LE CHEMIN DE SORTIE", 0, 6.4, "exit", {
        action: "transition", to: "exit", required: true, visibleIf: ["riteDone"],
        spawn: { x: 200, z: 18, yaw: 0 }
      })
    ]),
    enemies: Object.freeze([
      m1Enemy("rodeur-street", "village", -1.5, -8.5, { phase: 1 }),
      m1Enemy("rodeur-place", "village", -2.0, -15.5, { phase: 2 })
    ])
  }),

  house1: Object.freeze({
    id: "house1", title: "Première maison", center: Object.freeze([-80, 0]), width: 20, depth: 24,
    spawn: Object.freeze({ x: -80, z: 9.5, yaw: 0 }),
    rects: Object.freeze([
      Object.freeze({ x: -85, z: -8.5, w: 5, d: 1.0 }),
      Object.freeze({ x: -75, z: -8.5, w: 5, d: 1.0 })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: -85, z: -6, r: 0.95, targetId: "house1-hearth" }),
      Object.freeze({ x: -75, z: -6, r: 0.65, targetId: "house1-lamp" }),
      Object.freeze({ x: -85, z: 3, r: 0.70, targetId: "house1-letter" }),
      Object.freeze({ x: -75, z: 4, r: 1.05, targetId: "house1-hide" }),
      Object.freeze({ x: -80, z: 3, r: 0.65, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -87.8, z: 7.5, r: 0.55, kind: "crate", yaw: 0.18 }),
      Object.freeze({ x: -72.2, z: 7.5, r: 0.45, kind: "barrel" }),
      Object.freeze({ x: -87.8, z: -1, r: 0.50, kind: "shelf", yaw: Math.PI / 2 }),
      Object.freeze({ x: -82, z: 6.5, r: 0.42, kind: "chair", yaw: -0.35 })
    ]),
    targets: Object.freeze([
      m1Target("house1-hearth", "EXAMINER LE FOYER FROID", -85, -6, "clue", {
        flag: "house1Hearth", required: true,
        pages: [
          m1Page("Foyer froid", "[ la soupe a brûlé bien après le départ des habitants. Une cuillère est encore plantée dans la croûte ]"),
          m1Page("Trace sur le mur", "[ une trainée noire monte contre la pente du mur, puis s’arrête net au niveau d’une botte ]")
        ]
      }),
      m1Target("house1-lamp", "EXAMINER LA LAMPE GRÉSILLANTE", -75, -6, "lamp", {
        flag: "house1Lamp", required: true,
        pages: [
          m1Page("Lampe grésillante", "[ le verre est chaud. La flamme se couche lorsque tu approches, comme si elle attendait ton souffle ]"),
          m1Page("Apprentissage", "Approche du Rôdeur et touche-le avec l’épée [Clic]. Il n’est pas nécessaire de le tuer. Éteins ensuite ta lanterne avec [F].")
        ]
      }),
      m1Target("house1-letter", "LIRE LA LETTRE OPTIONNELLE", -85, 3, "letter", {
        flag: "letter", optional: true, y: 0.45,
        pages: [m1Page("Lettre sans signature", "Les cloches sonnent seules depuis trois nuits. Je n’ose plus ouvrir après la deuxième. Le moulin n’était pas silencieux hier.")]
      }),
      m1Target("house1-hide", "SE CACHER SOUS LE LIT", -75, 4, "hatch", {
        action: "hide", required: true, requires: ["house1Hit", "lanternTutorial"],
        lockedMessage: "Touche le Rôdeur avec l’épée et éteins la lanterne avant d’utiliser ta cachette."
      }),
      m1Target("house1-exit", "SORTIR DE LA PREMIÈRE MAISON", -80, 10.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house1Complete",
        requires: ["house1Hearth", "house1Lamp", "house1Hit", "lanternTutorial", "house1Hidden"],
        spawn: { x: -3.0, z: 4.8, yaw: 0 },
        lockedMessage: "Examine le foyer et la lampe, touche le Rôdeur sans obligation de le tuer, éteins la lanterne et utilise la cachette."
      })
    ]),
    enemies: Object.freeze([m1Enemy("rodeur-house", "house1", -80, -1, { phase: 0 })])
  }),

  house2: Object.freeze({
    id: "house2", title: "Deuxième maison", center: Object.freeze([-120, 0]), width: 24, depth: 26,
    spawn: Object.freeze({ x: -120, z: 10.5, yaw: 0 }),
    rects: Object.freeze([
      Object.freeze({ x: -120, z: 0, w: 1.0, d: 7.0 }),
      Object.freeze({ x: -126, z: -9.5, w: 6.0, d: 1.0 }),
      Object.freeze({ x: -114, z: -9.5, w: 6.0, d: 1.0 })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: -126, z: -6.5, r: 1.00, targetId: "house2-table" }),
      Object.freeze({ x: -114, z: -6.5, r: 0.55, targetId: "house2-window" }),
      Object.freeze({ x: -126, z: 5, r: 0.45, targetId: "house2-inner-door" }),
      Object.freeze({ x: -114, z: 5, r: 0.40, targetId: "house2-doll" }),
      Object.freeze({ x: -126, z: -2, r: 0.60, targetId: "house2-doll-return" }),
      Object.freeze({ x: -120, z: -10.5, r: 0.85, targetId: "house2-barricade" }),
      Object.freeze({ x: -130.5, z: 7.5, r: 0.65, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -110, z: 7.5, r: 1.05, kind: "bed", yaw: Math.PI / 2 }),
      Object.freeze({ x: -128, z: 1, r: 0.42, kind: "chair", yaw: 0.40 }),
      Object.freeze({ x: -111, z: -1, r: 0.55, kind: "crate", yaw: -0.20 }),
      Object.freeze({ x: -130.5, z: -1, r: 0.50, kind: "shelf", yaw: Math.PI / 2 })
    ]),
    targets: Object.freeze([
      m1Target("house2-table", "EXAMINER LA TABLE BOULEVERSÉE", -126, -6.5, "clue", {
        flag: "house2Table", required: true,
        pages: [
          m1Page("Table bouleversée", "[ cinq bols sont alignés. Six personnes vivaient ici. Le sixième bol est brisé depuis l’intérieur ]"),
          m1Page("Inscription grattée", "[ sous la table, une phrase a été effacée avec soin. Il reste seulement : « nous attendions » ]")
        ]
      }),
      m1Target("house2-window", "OBSERVER LA FENÊTRE CONDAMNÉE", -114, -6.5, "clue", {
        flag: "house2Window", required: true,
        pages: [
          m1Page("Fenêtre condamnée", "[ les planches ont été clouées de l’intérieur. Les entailles sont tournées vers la pièce, pas vers la forêt ]"),
          m1Page("Empreinte", "[ une paume noire marque le montant. Elle est trop haute pour être celle d’un enfant ]")
        ]
      }),
      m1Target("house2-inner-door", "EXAMINER LA PORTE INTÉRIEURE", -126, 5, "door", {
        flag: "house2Door", required: true,
        pages: [m1Page("Porte intérieure", "[ le verrou est intact. Quelqu’un est sorti par la fenêtre après avoir barricadé cette porte ]")]
      }),
      m1Target("house2-barricade", "RENFORCER LA BARRICADE", -120, -10.5, "barricade", {
        flag: "house2Barricade", required: true,
        requires: ["house2Table", "house2Window", "house2Door"],
        lockedMessage: "Examine la table, la fenêtre et la porte intérieure avant de renforcer la barricade.",
        pages: [
          m1Page("Barricade", "[ tu replaces les planches et bloques le verrou. Derrière toi, la maison cesse de craquer ]"),
          m1Page("Trace découverte", "[ sous la dernière planche, une fresque minuscule montre une auréole brisée. Elle renvoie au symbole de la chapelle ]")
        ]
      }),
      m1Target("house2-doll", "RAMASSER LE JOUET OPTIONNEL", -114, 5, "clue", {
        flag: "dollPicked", optional: true, y: 0.35,
        pages: [m1Page("Jouet de chiffon", "[ un petit chevalier sans visage git sous la table. Le ramasser ne donne aucun pouvoir ]")]
      }),
      m1Target("house2-doll-return", "POSER LE JOUET SUR LA TABLE", -126, -2, "clue", {
        flag: "dollReturned", optional: true, visibleIf: ["dollPicked"], hiddenIf: ["dollReturned"], y: 0.45,
        pages: [m1Page("Jouet remplacé", "[ tu poses le chevalier près des cinq bols. Ce geste facultatif ne débloque ni clef ni capacité ]")]
      }),
      m1Target("house2-exit", "SORTIR DE LA DEUXIÈME MAISON", -120, 11.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house2Complete",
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
    rects: Object.freeze([Object.freeze({ x: -165, z: -8.5, w: 5, d: 1.0 })]),
    obstacles: Object.freeze([
      Object.freeze({ x: -165, z: -6, r: 1.05, targetId: "house3-bed" }),
      Object.freeze({ x: -155, z: 4, r: 0.55, targetId: "house3-names" }),
      Object.freeze({ x: -167, z: 5, r: 0.65, kind: "cabinet", yaw: Math.PI / 2 }),
      Object.freeze({ x: -157, z: 7, r: 0.85, kind: "table", yaw: 0.12 }),
      Object.freeze({ x: -162, z: 5, r: 0.42, kind: "chair", yaw: -0.45 }),
      Object.freeze({ x: -167, z: -1, r: 0.55, kind: "crate", yaw: 0.25 }),
      Object.freeze({ x: -153, z: -1, r: 0.50, kind: "shelf", yaw: -Math.PI / 2 })
    ]),
    hazards: Object.freeze([Object.freeze({ type: "blackPool", x: -160, z: -1, radius: 1.55, retreatRadius: 3.0 })]),
    targets: Object.freeze([
      m1Target("house3-bed", "EXAMINER LE LIT DÉFAIT", -165, -6, "clue", {
        flag: "house3Bed", required: true,
        pages: [m1Page("Lit défait", "[ les draps sont froids. Une botte a laissé une empreinte de cendre sur le bord, puis une seconde empreinte sur le sol ]")]
      }),
      m1Target("house3-mark", "SUIVRE LA TRACE APRÈS LA FLAQUE", -155, -6, "clue", {
        flag: "house3Mark", required: true, visibleIf: ["house3Pool"],
        pages: [
          m1Page("Trace après la flaque", "[ le Sang Noir s’est retiré vers la pente. La lampe grésille au même moment ]"),
          m1Page("Observation", "[ le phénomène semble lié à ta présence, mais rien ne prouve encore son origine ]")
        ]
      }),
      m1Target("house3-names", "LIRE LES NOMS OPTIONNELS", -155, 4, "clue", {
        flag: "house3Names", optional: true, y: 0.45,
        pages: [m1Page("Noms sur une poutre", "[ sept prénoms sont gravés. Le dernier a été recouvert de cendre. Cette trace facultative ne donne aucune direction ]")]
      }),
      m1Target("house3-exit", "SORTIR DE LA TROISIÈME MAISON", -160, 10.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "house3Complete",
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
      Object.freeze({ x: -206, z: 3, w: 5, d: 1.2, targetId: "chapel-pews" }),
      Object.freeze({ x: -194, z: 3, w: 5, d: 1.2, kind: "pew", overturned: true }),
      Object.freeze({ x: -206, z: -3, w: 5, d: 1.2, kind: "pew" }),
      Object.freeze({ x: -194, z: -3, w: 5, d: 1.2, kind: "pew", overturned: true })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: -200, z: -10, r: 1.00, kind: "altar" }),
      Object.freeze({ x: -206, z: -10, r: 0.65, targetId: "fresco" }),
      Object.freeze({ x: -194, z: -10, r: 0.70, targetId: "registry" }),
      Object.freeze({ x: -210, z: 10, r: 0.50, kind: "column" }),
      Object.freeze({ x: -190, z: 10, r: 0.50, kind: "column" }),
      Object.freeze({ x: -210, z: -12, r: 0.50, kind: "column" }),
      Object.freeze({ x: -190, z: -12, r: 0.50, kind: "column" }),
      Object.freeze({ x: -209, z: 7, r: 0.55, kind: "crate", yaw: 0.20 }),
      Object.freeze({ x: -191, z: 7, r: 0.45, kind: "candles" })
    ]),
    targets: Object.freeze([
      m1Target("fresco", "EXAMINER LA FRESQUE ABÎMÉE", -206, -10, "fresco", {
        flag: "frescoRead", required: true,
        pages: [
          m1Page("Fresque abîmée", "[ deux personnages. L’un porte une auréole brisée. L’autre possède une tache noire à la place du visage ]"),
          m1Page("Inscription", "L’un porte la lumière. L’autre porte le fléau.")
        ]
      }),
      m1Target("registry", "LIRE LE REGISTRE PAROISSIAL", -194, -10, "registry", {
        flag: "registryRead", required: true,
        pages: [
          m1Page("Registre paroissial", "L’œil voit. La main retient. Le cœur saigne. Que le sang ouvre la voie."),
          m1Page("Note de lecture", "[ les trois premières phrases décrivent un ordre. La dernière est une formule à prononcer après avoir récupéré une relique ]")
        ]
      }),
      m1Target("chapel-pews", "EXAMINER LES BANCS RENVERSÉS", -206, 3, "clue", {
        flag: "chapelPews", required: true,
        pages: [
          m1Page("Bancs renversés", "[ les fidèles se sont enfuis vers l’arrière. Une trace noire contourne l’autel sans le toucher ]"),
          m1Page("Corde immobile", "[ la corde de la cloche est arrachée. Pourtant, une vibration faible court encore dans le bois ]")
        ]
      }),
      m1Target("drawing", "RAMASSER LE DESSIN OPTIONNEL", -194, 4, "clue", {
        flag: "drawing", optional: true, y: 0.40,
        pages: [
          m1Page("Dessin à la craie", "[ deux silhouettes se tenaient devant une cloche brisée. L’une a été effacée par une main d’enfant ]"),
          m1Page("Phrase au dos", "Maman dit qu’il ne faut pas regarder ses yeux.")
        ]
      }),
      m1Target("chapel-exit", "REJOINDRE LE PUITS", -200, 13.5, "exit", {
        action: "transition", to: "village", required: true, completeFlag: "chapelComplete",
        requires: ["frescoRead", "registryRead", "chapelPews"],
        spawn: { x: -2.4, z: -24.8, yaw: 0 },
        lockedMessage: "La fresque, le registre et les bancs doivent être examinés."
      })
    ]),
    enemies: Object.freeze([])
  }),

  millPath: Object.freeze({
    id: "millPath", title: "Chemin des cendres", center: Object.freeze([40, -115]), width: 20, depth: 500,
    outdoor: true,
    spawn: Object.freeze({ x: 40, z: 130, yaw: 0 }),
    rects: Object.freeze([
      Object.freeze({ x: 36, z: 96, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: 72, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: 48, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: 24, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: 0, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: -28, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: -56, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: -84, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: -112, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: -136, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: -160, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: -184, w: 12, d: 1.0 }),
      Object.freeze({ x: 36, z: -208, w: 12, d: 1.0 }), Object.freeze({ x: 44, z: -232, w: 12, d: 1.0 }),
      Object.freeze({ x: 44, z: -276, w: 12, d: 1.0 }), Object.freeze({ x: 36, z: -300, w: 12, d: 1.0 }),
      Object.freeze({ x: 44, z: -324, w: 12, d: 1.0 })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: 43, z: 106, r: 0.55 }), Object.freeze({ x: 35, z: 82, r: 0.60 }),
      Object.freeze({ x: 45, z: 56, r: 0.55 }), Object.freeze({ x: 35, z: 32, r: 0.60 }),
      Object.freeze({ x: 45, z: 8, r: 0.55 }), Object.freeze({ x: 34, z: -18, r: 0.60 }),
      Object.freeze({ x: 45, z: -36, r: 0.50 }), Object.freeze({ x: 34, z: -74, r: 0.55 }),
      Object.freeze({ x: 46, z: -102, r: 0.60 }), Object.freeze({ x: 34, z: -120, r: 0.50 }),
      Object.freeze({ x: 35, z: -148, r: 0.55 }), Object.freeze({ x: 45, z: -172, r: 0.60 }),
      Object.freeze({ x: 35, z: -196, r: 0.50 }), Object.freeze({ x: 45, z: -224, r: 0.55 }),
      Object.freeze({ x: 35, z: -244, r: 0.50 }), Object.freeze({ x: 35, z: -288, r: 0.55 }),
      Object.freeze({ x: 45, z: -312, r: 0.60 }), Object.freeze({ x: 35, z: -336, r: 0.50 })
    ]),
    hazards: Object.freeze([
      Object.freeze({ type: "blackPool", x: 36, z: 14, radius: 1.55, retreatRadius: 3.0 }),
      Object.freeze({ type: "blackPool", x: 44, z: -208, radius: 1.55, retreatRadius: 3.0 })
    ]),
    targets: Object.freeze([
      m1Target("path-tracks", "SUIVRE LES TRACES VERS LE MOULIN", 34, 112, "clue", {
        flag: "pathTracks", required: true, y: 0.30,
        pages: [
          m1Page("Traces du moulin", "[ les pas convergent vers le moulin. Les plus larges reviennent vers Valmire ]"),
          m1Page("Cendre froide", "[ la cendre est froide sur les traces récentes. Quelqu’un est donc passé après l’incendie ]")
        ]
      }),
      m1Target("path-cart", "EXAMINER LE CHARIOT RENVERSÉ", 46, 88, "clue", {
        flag: "pathCart", required: true, requires: ["pathTracks"], y: 0.35,
        pages: [m1Page("Chariot renversé", "[ des planches de barricade sont encore attachées au chariot. Les habitants ont fui dans la même direction ]")]
      }),
      m1Target("path-door", "ÉCOUTER LA PORTE DES BOIS", 34, 64, "door", {
        flag: "pathDoor", required: true, requires: ["pathCart"],
        pages: [m1Page("Derrière les bois", "[ trois coups retardés répondent depuis l’autre côté. Personne ne prononce de mot ]")]
      }),
      m1Target("path-corpse", "EXAMINER LE CORPS DU CHEMIN", 46, 40, "clue", {
        flag: "pathCorpse", required: true, requires: ["pathDoor"], y: 0.30,
        pages: [m1Page("Corps du chemin", "[ les veines sont noires. Sa main pointe vers une flaque qui semble suivre la pente ]")]
      }),
      m1Target("path-pool-approach", "APPROCHER DE LA FLAQUE", 34, 16, "clue", {
        flag: "pathPoolApproach", required: true, requires: ["pathCorpse"], y: 0.30,
        pages: [m1Page("Flaque sur la pente", "[ le Sang Noir s’étire vers ta botte. Recule maintenant pour observer sa réaction ]")]
      }),
      m1Target("path-pool-retreat", "RECULER DEVANT LA FLAQUE", 38, 10, "clue", {
        flag: "pathPoolRetreat", required: true, requires: ["pathPoolApproach"], y: 0.30,
        pages: [
          m1Page("Réaction de la flaque", "[ le Sang Noir se retire vers le moulin. Une vibration répond sous les éclats métalliques plus loin ]"),
          m1Page("Ordre audible", "[ du plus grave au plus aigu : le grand éclat, l’éclat moyen, puis le petit ]")
        ]
      }),
      m1Target("path-listen", "ÉCOUTER LES ÉCLATS SUSPENDUS", 42, -16, "clue", {
        flag: "pathListen", required: true, requires: ["pathPoolRetreat"],
        pages: [m1Page("Trois éclats", "[ le grand, le moyen et le petit éclat sont suspendus au-dessus du passage. Reproduis l’ordre entendu, du plus grave au plus aigu ]")]
      }),
      m1Target("path-chime-large", "FRAPPER LE GRAND ÉCLAT", 32, -44, "clue", {
        action: "chime", chime: "large", flag: "pathChimeLarge", required: true, requires: ["pathListen"],
        pages: [m1Page("Grand éclat", "[ une note grave traverse le chemin ]")]
      }),
      m1Target("path-chime-medium", "FRAPPER L’ÉCLAT MOYEN", 48, -44, "clue", {
        action: "chime", chime: "medium", flag: "pathChimeMedium", required: true, requires: ["pathListen"],
        pages: [m1Page("Éclat moyen", "[ une note intermédiaire répond ]")]
      }),
      m1Target("path-chime-small", "FRAPPER LE PETIT ÉCLAT", 40, -68, "clue", {
        action: "chime", chime: "small", flag: "pathChimeSmall", required: true, requires: ["pathListen"],
        pages: [m1Page("Petit éclat", "[ une note aiguë achève la phrase ]")]
      }),
      m1Target("path-gate", "OUVRIR LE PASSAGE DES VANNES", 40, -96, "barricade", {
        flag: "pathGate", required: true, requires: ["pathChimeSolved"],
        lockedMessage: "Les trois éclats doivent répondre dans l’ordre entendu près de la flaque.",
        pages: [m1Page("Passage des vannes", "[ les éclats cessent de vibrer. La barricade s’efface devant le moulin, sans qu’aucune créature doive être tuée ]")]
      }),
      m1Target("path-ash-wall", "LIRE LES SYMBOLES SUR LE MUR DE CENDRE", 34, -136, "fresco", {
        flag: "pathAshWall", required: true, requires: ["pathGate"],
        pages: [
          m1Page("Mur de cendre", "[ un œil, une main et un cœur sont tracés dans la suie. L’ordre a été effacé ]"),
          m1Page("Empreinte", "[ une botte noire s’est arrêtée devant les symboles, puis est repartie vers le moulin ]")
        ]
      }),
      m1Target("path-collapsed-house", "EXAMINER LA MAISON EFFONDRÉE", 46, -160, "clue", {
        flag: "pathCollapsedHouse", required: true, requires: ["pathAshWall"], y: 0.35,
        pages: [m1Page("Maison effondrée", "[ le toit est tombé vers l’intérieur. Les habitants ont barricadé la porte avant de fuir par l’arrière ]")]
      }),
      m1Target("path-names", "LIRE LES PRÉNOMS EFFACÉS", 34, -184, "letter", {
        flag: "pathNames", required: true, requires: ["pathCollapsedHouse"], y: 0.45,
        pages: [
          m1Page("Prénoms effacés", "[ sept prénoms sont gravés sur une poutre. Le dernier a été gratté jusqu’au bois brut ]"),
          m1Page("Reconnaissance", "[ sous la cendre, une silhouette porte la même armure que la tienne. Le dessin est trop abîmé pour identifier son visage ]")
        ]
      }),
      m1Target("path-stream-approach", "APPROCHER DU RUISSEAU NOIR", 46, -208, "clue", {
        flag: "pathStreamApproach", required: true, requires: ["pathNames"], y: 0.30,
        pages: [m1Page("Ruisseau noir", "[ le Sang Noir remonte la pente vers ta botte. Recule pour vérifier sa réaction ]")]
      }),
      m1Target("path-stream-retreat", "RECULER DEVANT LE RUISSEAU", 42, -220, "clue", {
        flag: "pathStreamRetreat", required: true, requires: ["pathStreamApproach"], y: 0.30,
        pages: [m1Page("Même réaction", "[ le flux se retire vers le moulin. La lampe grésille au même moment ]")]
      }),
      m1Target("path-last-door", "LIRE LA NOTE DU MEUNIER", 34, -232, "letter", {
        flag: "pathLastDoor", required: true, requires: ["pathStreamRetreat"], y: 0.45,
        pages: [
          m1Page("Note du meunier", "La Mère dort sous la meule. Son Cœur brûle dans sa cage thoracique."),
          m1Page("Conseil raturé", "[ attends qu’elle s’arrête pour frapper. Les piliers arrêtent son étreinte et les lignes de feu ]")
        ]
      }),
      m1Target("path-bell-frame", "EXAMINER LE CLOCHER SANS CORDE", 34, -275, "clue", {
        flag: "pathBellFrame", required: true, requires: ["pathLastDoor"],
        pages: [m1Page("Clocher sans corde", "[ la cloche est immobile. Une vibration faible court pourtant dans le bois, comme au-dessus de la chapelle ]")]
      }),
      m1Target("path-refuge", "EXAMINER LE REFUGE DES FUYARDS", 46, -300, "door", {
        flag: "pathRefuge", required: true, requires: ["pathBellFrame"],
        pages: [
          m1Page("Refuge des fuyards", "[ des couvertures sont encore tièdes. Les survivants sont partis avant toi, vers le moulin ]"),
          m1Page("Marques de peur", "[ toutes les ouvertures sont tournées vers le chemin. Personne ne surveillait la forêt ]")
        ]
      }),
      m1Target("path-mill-sign", "LIRE L’ENSEIGNE DU MEUNIER", 34, -325, "letter", {
        flag: "pathMillSign", required: true, requires: ["pathRefuge"], y: 0.45,
        pages: [m1Page("Enseigne du meunier", "[ une meule, un œil, une main et un cœur. Une flèche indique les vannes souterraines ]")]
      }),
      m1Target("mill-path-exit", "REJOINDRE L’EXTÉRIEUR DU MOULIN", 40, -350, "exit", {
        action: "transition", to: "millExterior", required: true, completeFlag: "millPathComplete",
        spawn: { x: 80, z: 24, yaw: 0 },
        lockedMessage: "Le chemin reste ouvert, avec ou sans les lectures facultatives."
      }),
      m1Target("mill-path-shortcut", "PRENDRE LE RACCOURCI VERS LE MOULIN", 40, 130, "exit", {
        action: "transition", to: "millExterior", optional: true, visibleIf: ["millPathComplete"],
        spawn: { x: 80, z: 24, yaw: 0 }
      })
    ]),
    enemies: Object.freeze([])
  }),

  millExterior: Object.freeze({
    id: "millExterior", title: "Moulin, extérieur", center: Object.freeze([80, 0]), width: 14, depth: 54,
    spawn: Object.freeze({ x: 80, z: 24, yaw: 0 }),
    rects: Object.freeze([
      Object.freeze({ x: 74, z: 12, w: 8, d: 0.6 }),
      Object.freeze({ x: 86, z: 0, w: 8, d: 0.6 }),
      Object.freeze({ x: 74, z: -12, w: 8, d: 0.6 })
    ]),
    obstacles: Object.freeze([
      Object.freeze({ x: 84, z: 18, r: 0.70 }), Object.freeze({ x: 76, z: 6, r: 0.65 }),
      Object.freeze({ x: 84, z: -6, r: 0.65 }), Object.freeze({ x: 76, z: -18, r: 0.45 })
    ]),
    targets: Object.freeze([
      m1Target("mill-wheel", "EXAMINER LA ROUE DU MOULIN", 84, 18, "clue", {
        flag: "millWheel", required: true,
        pages: [
          m1Page("Roue du moulin", "[ la roue tourne par à-coups alors que le courant est faible. Des veines noires serrent son axe ]"),
          m1Page("Mécanisme", "[ deux barricades retiennent les vannes. Elles peuvent être déplacées sans tuer les créatures qui rôdent ]")
        ]
      }),
      m1Target("mill-barricade-1", "DÉPLACER LA PREMIÈRE BARRICADE", 76, 6, "barricade", {
        flag: "millBarricade1", required: true,
        lockedMessage: "La barricade peut être déplacée directement.",
        pages: [m1Page("Première barricade", "[ les planches cèdent. Un couloir s’ouvre, mais un Rôdeur a entendu le bois craquer ]")]
      }),
      m1Target("mill-barricade-2", "DÉPLACER LA SECONDE BARRICADE", 84, -6, "barricade", {
        flag: "millBarricade2", required: true, requires: ["millBarricade1"],
        lockedMessage: "La première barricade doit être déplacée.",
        pages: [m1Page("Seconde barricade", "[ le second passage s’ouvre. Les deux Rôdeurs restent évitables : aucun kill n’est compté pour ouvrir le moulin ]")]
      }),
      m1Target("mill-token", "RAMASSER LE JETON OPTIONNEL", 76, -18, "clue", {
        flag: "millToken", optional: true, y: 0.35,
        pages: [m1Page("Jeton de meunier", "[ un jeton porte une meule et trois gouttes. Il s’agit d’un repère de travail, pas d’une clef ]")]
      }),
      m1Target("mill-exterior-door", "ENTRER DANS LE MOULIN", 80, -24, "door", {
        action: "transition", to: "millInterior", required: true, completeFlag: "millExteriorComplete",
        requires: ["millBarricade1", "millBarricade2"],
        spawn: { x: 120, z: 12, yaw: 0 },
        lockedMessage: "Déplace les deux barricades. La roue et les Rôdeurs ne conditionnent pas la porte."
      })
    ]),
    enemies: Object.freeze([
      m1Enemy("rodeur-mill-1", "millExterior", 82, 9, { phase: 3 }),
      m1Enemy("rodeur-mill-2", "millExterior", 78, -9, { phase: 4 })
    ])
  }),

  millInterior: Object.freeze({
    id: "millInterior", title: "Moulin, intérieur", center: Object.freeze([120, 0]), width: 26, depth: 30,
    spawn: Object.freeze({ x: 120, z: 12, yaw: 0 }),
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: 114, z: 1, r: 0.55 }), Object.freeze({ x: 126, z: 1, r: 0.55 }),
      Object.freeze({ x: 114, z: -4, r: 0.55 }), Object.freeze({ x: 126, z: -4, r: 0.55 })
    ]),
    targets: Object.freeze([
      m1Target("valve-eye", "ACTIONNER LA VANNE DE L’ŒIL", 112, -9, "eye", {
        action: "valve", valve: "eye", required: true,
        pages: [m1Page("Vanne de l’œil", "L’œil voit.")]
      }),
      m1Target("valve-hand", "ACTIONNER LA VANNE DE LA MAIN", 120, -9, "hand", {
        action: "valve", valve: "hand", required: true,
        pages: [m1Page("Vanne de la main", "La main retient.")]
      }),
      m1Target("valve-heart", "ACTIONNER LA VANNE DU CŒUR", 128, -9, "heart", {
        action: "valve", valve: "heart", required: true,
        pages: [m1Page("Vanne du cœur", "Le cœur saigne.")]
      }),
      m1Target("mill-hide", "SE CACHER SOUS LE PLANCHER", 120, 9, "hatch", {
        action: "hide", required: true
      }),
      m1Target("mill-return", "REVENIR LIRE LE REGISTRE", 114, 12, "exit", {
        action: "transition", to: "village", spawn: { x: 6.2, z: -26.0, yaw: 0 }
      }),
      m1Target("arena-door", "ENTRER DANS L’ARÈNE", 120, -12, "door", {
        action: "transition", to: "arena", required: true, requires: ["puzzleSolved"],
        spawn: { x: 160, z: 10, yaw: 0 }, dialogueId: "boss-intro",
        lockedMessage: "Le bon enchaînement des vannes doit couper le Sang Noir et exposer le Cœur.",
        pages: [
          m1Page("Mère des Cendres", "[ la créature déplie ses bras calcinés. Son Cœur de cendre brûle dans sa cage thoracique ]"),
          m1Page("Signaux de combat", "[ bras lumineux : balayage. Anneaux : pluie de cendre. Inspiration : étreinte. Les piliers arrêtent certaines attaques ]")
        ]
      })
    ]),
    enemies: Object.freeze([])
  }),

  arena: Object.freeze({
    id: "arena", title: "Arène du moulin", center: Object.freeze([160, 0]), width: 24, depth: 24,
    spawn: Object.freeze({ x: 160, z: 10, yaw: 0 }), arenaRadius: 11.4,
    rects: Object.freeze([]),
    obstacles: Object.freeze([
      Object.freeze({ x: 155, z: -5, r: 0.62 }), Object.freeze({ x: 165, z: -5, r: 0.62 }),
      Object.freeze({ x: 155, z: 5, r: 0.62 }), Object.freeze({ x: 165, z: 5, r: 0.62 })
    ]),
    targets: Object.freeze([
      m1Target("heart-relic", "RÉCUPÉRER LE CŒUR DE CENDRE", 160, -2, "heart", {
        action: "heart", required: true, visibleIf: ["bossDefeated"], hiddenIf: ["heartCollected"], y: 0.75
      }),
      m1Target("arena-return", "RAPPORTER LE CŒUR AU PUITS", 160, 10.5, "exit", {
        action: "transition", to: "village", required: true, requires: ["heartCollected"],
        visibleIf: ["heartCollected"], spawn: { x: 2.8, z: -20.5, yaw: 0 },
        lockedMessage: "Récupère le Cœur de cendre avant de quitter l’arène."
      })
    ]),
    enemies: Object.freeze([])
  }),

  exit: Object.freeze({
    id: "exit", title: "Chemin de sortie", center: Object.freeze([200, 0]), width: 10, depth: 44,
    spawn: Object.freeze({ x: 200, z: 18, yaw: 0 }),
    rects: Object.freeze([]), obstacles: Object.freeze([]),
    hazards: Object.freeze([
      Object.freeze({ type: "hole", x: 200, z: -2.5, width: 10, depth: 5 }),
      Object.freeze({ type: "flames", x: 200, z: -10, width: 10, depth: 1.1 })
    ]),
    targets: Object.freeze([
      m1Target("exit-finish", "QUITTER VALMIRE", 200, -18, "exit", {
        action: "finish", required: true, requires: ["holeCrossed", "flameCrossed"],
        lockedMessage: "Franchis le trou de 5 mètres puis la ligne de flammes avec Pas de cendre [Maj gauche].",
        pages: [
          m1Page("Villageois 1", "Il est venu avant la cloche."),
          m1Page("Villageois 2", "Alors il était déjà ici."),
          m1Page("Dernière image", "[ dans une flaque, ton reflet semble brièvement porter des yeux rouges. Cut sec ]")
        ]
      })
    ]),
    enemies: Object.freeze([])
  })
});
