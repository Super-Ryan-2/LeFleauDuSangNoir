// Géométrie jouable et objectifs de la mission 2. Les implantations sont des
// choix de travail réversibles, pas une validation du level design définitif.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./mission-2-content.js"), require("./mission-2-core.js"));
  } else {
    root.GalliaMission2World = factory(root.GalliaMission2Content, root.GalliaMission2Core);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT, CORE) {
  "use strict";

  function floor(id, x, z, w, d, y, extra = {}) {
    return Object.assign({ id, x, z, w, d, y }, extra);
  }

  function wall(id, x, z, w, d, y, h = 4, extra = {}) {
    return Object.assign({ id, x, z, w, d, y, h }, extra);
  }

  function target(id, label, x, y, z, action, extra = {}) {
    return Object.assign({ id, label, x, y, z, action, aimY: y + 1, radius: 0.35 }, extra);
  }

  function enemy(id, type, x, y, z, extra = {}) {
    return Object.assign({ id, type, x, y, z }, extra);
  }

  function trigger(id, bounds, action, extra = {}) {
    return Object.assign({ id, type: "region", bounds, action }, extra);
  }

  function boundaryWalls(id, x, z, w, d, y, h = 4) {
    return [
      wall(id + "-west", x - w / 2 - 0.2, z, 0.4, d + 0.8, y, h),
      wall(id + "-east", x + w / 2 + 0.2, z, 0.4, d + 0.8, y, h),
      wall(id + "-north", x, z - d / 2 - 0.2, w + 0.8, 0.4, y, h),
      wall(id + "-south", x, z + d / 2 + 0.2, w + 0.8, 0.4, y, h)
    ];
  }

  const EXIT_LANDING_DEPTH = 6;
  const EXIT_LANDING_CENTER_Z = -CONTENT.physics.finalGap - EXIT_LANDING_DEPTH / 2;
  const EXIT_LANDING_NEAR_Z = EXIT_LANDING_CENTER_Z + EXIT_LANDING_DEPTH / 2;
  const EXIT_LANDING_FRONT_Z = EXIT_LANDING_CENTER_Z - EXIT_LANDING_DEPTH / 2;

  const ZONES = {
    entrance: {
      id: "entrance",
      title: "Porte et cloître",
      levelY: 0,
      killY: -8,
      surface: "stone",
      outdoor: true,
      entrySpawn: { zone: "entrance", x: 0, y: 0, z: 8, yaw: 0 },
      floors: [
        floor("entrance-near", 0, 5, 10, 10, 0),
        floor("entrance-far", 0, -8.5, 10, 7, 0),
        floor("entrance-shortcut-step", 4, 3, 2, 3, 0)
      ],
      walls: [
        wall("entrance-west-near", -5.2, 5, 0.4, 10.4, 0),
        wall("entrance-east-near", 5.2, 5, 0.4, 10.4, 0),
        wall("entrance-back", 0, 10.2, 10.8, 0.4, 0),
        wall("entrance-west-far", -5.2, -8.5, 0.4, 7.4, 0),
        wall("entrance-east-far", 5.2, -8.5, 0.4, 7.4, 0),
        wall("entrance-front", 0, -12.2, 10.8, 0.4, 0),
        wall("monastery-gate-collider", 0, 6, 10, 0.35, 0, 4, { hiddenIfDoor: "monasteryGate" })
      ],
      targets: [
        target("monastery-gate", "OUVRIR AVEC LA CLEF DE CIRE", 0, 0, 6.8, "openGate", { aimY: 1.2 }),
        target("scriptorium-door", "ENTRER DANS LE SCRIPTORIUM", 0, 0, -10.5, "transition", {
          zone: "scriptorium", requiresFlag: "entranceCrossed", door: "scriptoriumDoor", aimY: 1.2
        }),
        target("entrance-east-shortcut", "EMPRUNTER LE RACCOURCI DE LA GALERIE EST", 4, 0, 3.5, "transition", {
          zone: "eastGallery", requiresFlag: "eastGalleryShortcut", optional: true, hiddenIfFlag: "missionComplete"
        })
      ],
      enemies: [],
      triggers: [
        trigger("entrance-crossed", { minX: -4.7, maxX: 4.7, minZ: -11.5, maxZ: -5.2, minY: -0.2, maxY: 1.5 }, "setFlag", {
          flag: "entranceCrossed", requiresNotFlag: "entranceCrossed", message: "CLÔTRE ATTEINT · LE SCRIPTORIUM EST OUVERT"
        })
      ]
    },

    scriptorium: {
      id: "scriptorium",
      title: "Scriptorium",
      levelY: 0,
      killY: -8,
      surface: "wood",
      outdoor: false,
      entrySpawn: { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 },
      floors: [floor("scriptorium-floor", 0, 0, 16, 20, 0)],
      walls: boundaryWalls("scriptorium", 0, 0, 16, 20, 0),
      targets: [
        target("elianor-scriptorium", "PARLER À ELIANOR", 0, 0, 0, "elianorScriptorium", { aimY: 1.25, radius: 0.45 }),
        target("archives-door", "ENTRER DANS LES ARCHIVES", 0, 0, -8.7, "transition", {
          zone: "archives", requiresFlag: "elianorMet", door: "archivesDoor", aimY: 1.2
        })
      ],
      enemies: [],
      triggers: [
        trigger("elianor-warning", { minX: -6, maxX: 6, minZ: 2, maxZ: 6, minY: -0.2, maxY: 1.5 }, "dialogue", {
          dialogueId: "bells-warning", requiresNotFlag: "bellsWarningSeen"
        })
      ]
    },

    archives: {
      id: "archives",
      title: "Archives du Monastère",
      levelY: 0,
      killY: -8,
      surface: "wood",
      outdoor: false,
      entrySpawn: { zone: "archives", x: 0, y: 0, z: 7, yaw: 0 },
      floors: [floor("archives-floor", 0, 0, 18, 20, 0)],
      walls: boundaryWalls("archives", 0, 0, 18, 20, 0),
      targets: [
        target("royal-book", "LIRE LA VERSION ROYALE", -4, 0, -1, "readLore", {
          loreId: "royalBook", aimY: 1.05, hideAfterFlag: "royalBookRead"
        }),
        target("original-book", "LIRE LA VERSION ORIGINALE", 4, 0, -1, "readLore", {
          loreId: "originalBook", requiresFlag: "royalBookRead", lockedMessage: "LA VERSION ROYALE DOIT ÊTRE LUE EN PREMIER", aimY: 1.05,
          hideAfterFlag: "originalBookRead"
        }),
        target("elianor-archives", "PARLER À ELIANOR", 0, 0, -5, "dialogue", {
          dialogueId: "elianor-archives", requiresFlag: "originalBookRead", aimY: 1.25, radius: 0.45
        }),
        target("catacombs-door", "DESCENDRE DANS LES CATACOMBES", 0, 0, -8.7, "transition", {
          zone: "catacombs", requiresFlag: "archivesSolved", door: "catacombsDoor", aimY: 1.2
        })
      ],
      enemies: [],
      triggers: []
    },

    catacombs: {
      id: "catacombs",
      title: "Catacombes",
      levelY: -6,
      killY: -14,
      surface: "stone",
      outdoor: false,
      entrySpawn: { zone: "catacombs", x: 0, y: -6, z: 8, yaw: 0 },
      floors: [
        floor("catacombs-entry", 0, 6, 8, 8, -6),
        floor("catacombs-left-issue", -4, -2, 4, 12, -6),
        floor("catacombs-right-issue", 4, -2, 4, 12, -6),
        floor("catacombs-rejoin", 0, -10, 12, 4, -6),
        floor("catacombs-east-door-step", 5, 5, 4, 4, -6)
      ],
      walls: [
        wall("catacombs-central-ossuary", 0, -2, 4, 12, -6, 4),
        wall("catacombs-west", -6.2, -2, 0.4, 16, -6),
        wall("catacombs-east", 6.2, -2, 0.4, 16, -6),
        wall("catacombs-back", 0, 10.2, 8.8, 0.4, -6),
        wall("catacombs-front", 0, -12.2, 12.8, 0.4, -6)
      ],
      targets: [
        target("catacombs-exit", "MONTER VERS LA TOUR OUEST", 0, -6, -10.5, "transition", {
          zone: "westTower", requiresFlag: "catacombsExitOpen", door: "westTowerDoor", checkpoint: "catacombs-exit", aimY: -4.8
        }),
        target("east-gallery-door", "GALERIE EST · FACULTATIF", 5, -6, 5, "transition", {
          zone: "eastGallery", requiresFlag: "archivesSolved", door: "eastGalleryDoor", optional: true, aimY: -4.8
        })
      ],
      enemies: [
        enemy("catacombs-charred", "charred", -4, -6, 0),
        enemy("catacombs-stalker", "stalker", 4, -6, -1),
        enemy("catacombs-vein-left", "vein", -4, -6, -6),
        enemy("catacombs-chorister-right", "chorister", 4, -6, -6)
      ],
      triggers: [
        trigger("catacombs-crossed", { minX: -5.5, maxX: 5.5, minZ: -11.5, maxZ: -8.5, minY: -6.2, maxY: -4.5 }, "setFlags", {
          flags: ["catacombsCrossed", "catacombsExitOpen"], requiresNotFlag: "catacombsCrossed", message: "SORTIE DES CATACOMBES OUVERTE"
        })
      ]
    },

    westTower: {
      id: "westTower",
      title: "Tour ouest",
      levelY: 0,
      killY: -8,
      surface: "stone",
      outdoor: false,
      entrySpawn: { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 },
      floors: [
        floor("west-tower-base", 0, 6, 10, 8, 0),
        floor("west-tower-ramp-1", 0, -2, 4, 12, 0, { ramp: { axis: "z", fromY: 4, toY: 0 } }),
        floor("west-tower-mid", 0, -9, 10, 4, 4),
        floor("west-tower-ramp-2", 0, -14, 4, 8, 4, { ramp: { axis: "z", fromY: 8, toY: 4 } }),
        floor("west-tower-top", 0, -19, 10, 4, 8)
      ],
      walls: [
        wall("west-tower-west-base", -5.2, 6, 0.4, 8.4, 0),
        wall("west-tower-east-base", 5.2, 6, 0.4, 8.4, 0),
        wall("west-tower-back", 0, 10.2, 10.8, 0.4, 0),
        wall("west-tower-west-mid", -5.2, -9, 0.4, 4.4, 4),
        wall("west-tower-east-mid", 5.2, -9, 0.4, 4.4, 4),
        wall("west-tower-west-top", -5.2, -19, 0.4, 4.4, 8),
        wall("west-tower-east-top", 5.2, -19, 0.4, 4.4, 8),
        wall("west-tower-front", 0, -21.2, 10.8, 0.4, 8)
      ],
      targets: [
        target("west-tower-font", "SE RÉAPPROVISIONNER", -3, 0, 6, "refill", { aimY: 0.9 }),
        target("bell-tower-entrance", "ACCÉDER AU GRAND CLOCHER", 0, 8, -19.5, "transition", {
          zone: "bellTower", requiresFlag: "westTowerCrossed", door: "bellDoor", checkpoint: "bell-tower-base", aimY: 9.2
        })
      ],
      enemies: [
        enemy("west-tower-stalker", "stalker", 0, 0, 3),
        enemy("west-tower-vein", "vein", 3, 4, -9),
        enemy("west-tower-chorister", "chorister", -3, 8, -19)
      ],
      triggers: [
        trigger("west-tower-crossed", { minX: -4.5, maxX: 4.5, minZ: -20.5, maxZ: -17.5, minY: 7.7, maxY: 9.5 }, "setFlag", {
          flag: "westTowerCrossed", requiresNotFlag: "westTowerCrossed", grounded: true, message: "GRAND CLOCHER ATTEINT · 8 M"
        })
      ]
    },

    bellTower: {
      id: "bellTower",
      title: "Base du grand clocher",
      levelY: 12,
      killY: 4,
      surface: "wood",
      outdoor: false,
      entrySpawn: { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 },
      floors: [floor("bell-tower-base-floor", 0, 0, 14, 20, 12)],
      walls: boundaryWalls("bell-tower", 0, 0, 14, 20, 12, 6),
      targets: [
        target("elianor-bell-door", "ÉCOUTER ELIANOR", 0, 12, 2, "dialogue", {
          dialogueId: "elianor-bell-door", aimY: 13.25, radius: 0.45
        }),
        target("arena-door", "OUVRIR LA PORTE DE L’ARÈNE", 0, 12, -8.5, "enterArena", {
          requiresDialogue: "elianor-bell-door", lockedMessage: "ELIANOR DOIT EXPLIQUER LES SIGNAUX DES CLOCHES", aimY: 13.2
        })
      ],
      enemies: [],
      triggers: []
    },

    arena: {
      id: "arena",
      title: "Arène du Chœur Écorché",
      levelY: 12,
      killY: 4,
      surface: "stone",
      outdoor: false,
      entrySpawn: { zone: "arena", x: 0, y: 12, z: 10, yaw: 0 },
      floors: [
        floor("arena-main-level", 0, 0, 24, 24, 12),
        floor("arena-left-ramp", -6, 0, 4, 12, 12, { ramp: { axis: "x", fromY: 13, toY: 12 } }),
        floor("arena-right-ramp", 6, 0, 4, 12, 12, { ramp: { axis: "x", fromY: 12, toY: 13 } }),
        floor("arena-left-level", -9, 0, 4, 12, 13),
        floor("arena-right-level", 9, 0, 4, 12, 13),
        floor("arena-top-ramp", -5, -7, 6, 4, 13, { ramp: { axis: "x", fromY: 13, toY: 14 } }),
        floor("arena-top-level", 0, -9, 8, 4, 14),
        floor("arena-optional-bridge", 13, 0, 4, 2, 12, { optionalBridge: true }),
        floor("arena-optional-platform", 16, 0, 4, 8, 12)
      ],
      walls: [
        wall("arena-back", 0, 12.2, 24.8, 0.4, 12, 6),
        wall("arena-front", 0, -12.2, 24.8, 0.4, 12, 6),
        wall("arena-west", -12.2, 0, 0.4, 24.8, 12, 6),
        wall("arena-east-back", 12.2, 7, 0.4, 10, 12, 6),
        wall("arena-east-front", 12.2, -7, 0.4, 10, 12, 6)
      ],
      targets: [
        target("lung-relic", "RÉCUPÉRER LE POUMON DE CIRE", 0, 12, 0, "recoverLung", {
          requiresFlag: "bossDefeated", hiddenIfFlag: "lungCarried", aimY: 13, radius: 0.5
        }),
        target("chapel-door", "REJOINDRE LA CHAPELLE BASSE", 0, 12, -10.5, "transition", {
          zone: "chapel", requiresFlag: "lungCarried", door: "chapelDoor", aimY: 13.2
        }),
        target("arena-optional-cache", "FIOLES · CHEMIN FACULTATIF", 16, 12, 0, "refill", {
          optional: true, requiresNotWorldFlag: "optionalBridgeCollapsed", aimY: 12.9
        })
      ],
      enemies: [],
      resonators: [
        { id: "resonator-0", x: -6, y: 12, z: -5, height: 2.2, radius: 0.55 },
        { id: "resonator-1", x: 6, y: 12, z: -5, height: 2.2, radius: 0.55 },
        { id: "resonator-2", x: 0, y: 12, z: 6, height: 2.2, radius: 0.55 }
      ],
      bossSpawn: { x: 0, y: 12, z: 0, height: 3.5, radius: 1.1 },
      addSpawns: [
        { x: -3, y: 12, z: 5 },
        { x: 3, y: 12, z: 5 },
        { x: -9, y: 13, z: 1 },
        { x: 9, y: 13, z: 1 }
      ],
      triggers: []
    },

    chapel: {
      id: "chapel",
      title: "Chapelle basse",
      levelY: 0,
      killY: -8,
      surface: "stone",
      outdoor: false,
      entrySpawn: { zone: "chapel", x: 0, y: 0, z: 8, yaw: 0 },
      floors: [floor("chapel-floor", 0, 0, 16, 20, 0)],
      walls: boundaryWalls("chapel", 0, 0, 16, 20, 0, 5),
      targets: [
        target("chapel-reliquary", "PLACER LE POUMON DE CIRE", 0, 0, -2, "reliquary", {
          requiresFlag: "lungCarried", hiddenIfFlag: "riteCompleted", aimY: 1.1, radius: 0.5
        }),
        target("air-current", "RESPIRER LE COURANT D’AIR", 0, 0, -6.5, "unlockReward", {
          requiresFlag: "riteCompleted", hiddenIfFlag: "rewardReceived", aimY: 1.2
        }),
        target("gallery-door", "GAGNER LA GALERIE DE SORTIE", 0, 0, -8.7, "transition", {
          zone: "exitGallery", requiresFlag: "rewardReceived", door: "galleryDoor", checkpoint: "after-reward", checkpointZone: "exitGallery", aimY: 1.2
        })
      ],
      enemies: [],
      triggers: []
    },

    exitGallery: {
      id: "exitGallery",
      title: "Galerie de sortie",
      levelY: 0,
      killY: -8,
      surface: "stone",
      outdoor: true,
      entrySpawn: { zone: "exitGallery", x: 0, y: 0, z: 8, yaw: 0 },
      floors: [
        floor("exit-gallery-runway", 0, 5, 8, 10, 0),
        floor("exit-gallery-landing", 0, EXIT_LANDING_CENTER_Z, CONTENT.physics.finalPlatformWidth, EXIT_LANDING_DEPTH, CONTENT.physics.finalPlatformHeight),
        floor("exit-gallery-secret-platform", 6, -2, 4, 4, CONTENT.physics.secretPlatformHeight)
      ],
      walls: [
        wall("exit-gallery-west", -4.2, 5, 0.4, 10.4, 0),
        wall("exit-gallery-east", 4.2, 5.5, 0.4, 9, 0),
        wall("exit-gallery-back", 0, 10.2, 8.8, 0.4, 0),
        wall("exit-gallery-landing-front", 0, EXIT_LANDING_FRONT_Z - 0.2, 6.8, 0.4, CONTENT.physics.finalPlatformHeight)
      ],
      targets: [
        target("elianor-departure", "PARLER À ELIANOR", 0, CONTENT.physics.finalPlatformHeight, EXIT_LANDING_CENTER_Z - 0.2, "dialogue", {
          dialogueId: "elianor-after-rite", requiresFlag: "rewardTutorialComplete", aimY: CONTENT.physics.finalPlatformHeight + 1.25, radius: 0.45
        }),
        target("ruins-road", "ATTEINDRE LES RUINES ANCIENNES", 0, CONTENT.physics.finalPlatformHeight, EXIT_LANDING_FRONT_Z + 0.7, "completeMission", {
          requiresFlag: "elianorFinalSeen", hiddenIfFlag: "missionComplete", aimY: CONTENT.physics.finalPlatformHeight + 1.2
        })
      ],
      enemies: [],
      props: [
        { id: "cracked-bell-prop", type: "crackedBell", x: 6, y: CONTENT.physics.secretPlatformHeight, z: -2, interactive: false },
        { id: "coronation-page-prop", type: "page", x: 6.8, y: CONTENT.physics.secretPlatformHeight, z: -2.4, interactive: false,
          note: "Texte intégral de la page sur le couronnement non fourni ; prop non interactif." }
      ],
      triggers: [
        trigger("secret-found", { minX: 4.2, maxX: 7.8, minZ: -3.8, maxZ: -0.2, minY: CONTENT.physics.secretPlatformHeight - 0.2, maxY: CONTENT.physics.secretPlatformHeight + 0.8 }, "setFlag", {
          flag: "secretFound", requiresNotFlag: "secretFound", grounded: true, message: "SALLE SECRÈTE DÉCOUVERTE"
        }),
        trigger("reward-tutorial-complete", {
          minX: -2.8, maxX: 2.8,
          minZ: EXIT_LANDING_FRONT_Z + 0.5, maxZ: EXIT_LANDING_NEAR_Z - 0.2,
          minY: CONTENT.physics.finalPlatformHeight - 0.2, maxY: CONTENT.physics.finalPlatformHeight + 0.4
        }, "setFlag", {
          flag: "rewardTutorialComplete", requiresNotFlag: "rewardTutorialComplete", grounded: true, message: "DOUBLE SAUT MAÎTRISÉ · ELIANOR VOUS ATTEND"
        })
      ]
    },

    eastGallery: {
      id: "eastGallery",
      title: "Galerie est facultative",
      levelY: 4,
      killY: -14,
      surface: "wood",
      outdoor: false,
      entrySpawn: { zone: "eastGallery", x: 0, y: -6, z: 8, yaw: 0 },
      floors: [
        floor("east-gallery-lower-landing", 0, 7, 12, 6, -6),
        floor("east-gallery-stairs", 0, 3, 4, 10, 4, { ramp: { axis: "z", fromY: 4, toY: -6 } }),
        floor("east-gallery-upper", 0, -6, 12, 8, 4)
      ],
      walls: [
        wall("east-gallery-west", -6.2, 0, 0.4, 20.8, -6, 14),
        wall("east-gallery-east", 6.2, 0, 0.4, 20.8, -6, 14),
        wall("east-gallery-back", 0, 10.2, 12.8, 0.4, -6, 4),
        wall("east-gallery-front", 0, -10.2, 12.8, 0.4, 4, 4)
      ],
      targets: [
        target("east-gallery-return", "REDESCENDRE VERS LES CATACOMBES", 0, -6, 8.7, "transition", {
          zone: "catacombs", optional: true, aimY: -4.8,
          arrival: { zone: "catacombs", x: 5, y: -6, z: 5, yaw: Math.PI }
        }),
        target("east-gallery-shortcut", "OUVRIR ET EMPRUNTER LE RACCOURCI VERS LE CLOÎTRE", 0, 4, -8.5, "shortcut", {
          requiresFlag: "archivesSolved", optional: true, aimY: 5.2,
          arrival: { zone: "entrance", x: 4, y: 0, z: 4, yaw: Math.PI }
        })
      ],
      props: [
        { id: "east-gallery-letter-prop", type: "letter", x: -3, y: 4, z: -8, interactive: false,
          note: "Texte intégral de la lettre non fourni ; prop non interactif." }
      ],
      enemies: [
        enemy("east-gallery-vein", "vein", 3, 4, -5),
        enemy("east-gallery-chorister", "chorister", -3, 4, -7)
      ],
      triggers: []
    }

  };

  const ZONE_ORDER = ["entrance", "scriptorium", "archives", "catacombs", "westTower", "bellTower", "arena", "chapel", "exitGallery", "eastGallery"];

  function getZone(zoneId) {
    const zone = ZONES[zoneId];
    if (!zone) throw new Error("Zone mission 2 inconnue : " + zoneId);
    return zone;
  }

  function isTargetVisible(target, progression) {
    if (target.hiddenIfFlag && progression.flags[target.hiddenIfFlag]) return false;
    if (target.hideAfterFlag && progression.flags[target.hideAfterFlag]) return false;
    if (target.requiresNotWorldFlag && progression.world.world[target.requiresNotWorldFlag]) return false;
    return true;
  }

  function getTargetLockReason(target, progression) {
    if (target.requiresFlag && !progression.flags[target.requiresFlag]) {
      return target.lockedMessage || "CETTE VOIE N’EST PAS ENCORE OUVERTE";
    }
    if (target.requiresCapability && !progression.capabilities[target.requiresCapability]) {
      return target.lockedMessage || "CAPACITÉ REQUISE NON DÉBLOQUÉE";
    }
    if (target.requiresDialogue && !progression.world.dialoguesSeen[target.requiresDialogue]) {
      return target.lockedMessage || "PARLER À ELIANOR D’ABORD";
    }
    if (target.requiresNotWorldFlag && progression.world.world[target.requiresNotWorldFlag]) {
      return target.lockedMessage || "CE CHEMIN FACULTATIF S’EST EFFONDRÉ";
    }
    return null;
  }

  function getNearestInteraction(zone, progression, position, yaw, pitch = 0) {
    const forwardX = -Math.sin(yaw) * Math.cos(pitch);
    const forwardY = Math.sin(pitch);
    const forwardZ = -Math.cos(yaw) * Math.cos(pitch);
    const originY = position.y + CONTENT.player.eyeHeight;
    let best = null;
    (zone.targets || []).forEach((candidate) => {
      if (!isTargetVisible(candidate, progression)) return;
      const dx = candidate.x - position.x;
      const dz = candidate.z - position.z;
      const dy = candidate.aimY - originY;
      const horizontalDistance = Math.hypot(dx, dz);
      const distance = Math.hypot(dx, dy, dz);
      if (horizontalDistance > CONTENT.player.interactionRange + (candidate.radius || 0)) return;
      const dot = distance <= 0.0001 ? 1 : (dx * forwardX + dy * forwardY + dz * forwardZ) / distance;
      if (dot < CONTENT.player.interactionAimCosine) return;
      if (!best || horizontalDistance < best.horizontalDistance) {
        best = { target: candidate, horizontalDistance, dot, lockedReason: getTargetLockReason(candidate, progression) };
      }
    });
    return best;
  }

  function getObjective(progression, zoneId, bossState) {
    const flags = progression.flags;
    if (flags.missionComplete) return "MISSION 2 TERMINÉE · PROCHAINE ÉTAPE : LES RUINES ANCIENNES";
    if (zoneId === "entrance") {
      if (!progression.world.doors.monasteryGate) return "OUVRIR LA PORTE DU MONASTÈRE";
      if (!flags.entranceCrossed) return "FRANCHIR LA PASSERELLE EFFONDRÉE AVEC LE DASH";
      return "ATTEINDRE LE SCRIPTORIUM";
    }
    if (zoneId === "scriptorium") {
      if (!flags.bellsWarningSeen) return "ÉCOUTER ELIANOR";
      if (!flags.elianorMet) return "PARLER À ELIANOR";
      return "EXPLORER LES ARCHIVES";
    }
    if (zoneId === "archives") {
      if (!flags.royalBookRead) return "LIRE LA VERSION ROYALE DU RITE";
      if (!flags.originalBookRead) return "TROUVER LA VERSION ORIGINALE";
      if (!flags.archivesSolved) return "PARLER À ELIANOR DES DEUX VERSIONS"; 
      return "DESCENDRE DANS LES CATACOMBES";
    }
    if (zoneId === "catacombs") return flags.catacombsCrossed ? "MONTER VERS LA TOUR OUEST" : "TRAVERSER LES DEUX ISSUES DES CATACOMBES";
    if (zoneId === "westTower") return flags.westTowerCrossed ? "ACCÉDER AU GRAND CLOCHER" : "GRAVIR LA TOUR OUEST PAR LES ESCALIERS";
    if (zoneId === "bellTower") {
      if (!progression.world.dialoguesSeen["elianor-bell-door"]) return "ÉCOUTER LES SIGNAUX EXPLIQUÉS PAR ELIANOR";
      return "OUVRIR LA PORTE DE L’ARÈNE";
    }
    if (zoneId === "arena") {
      if (!flags.bossDefeated) {
        if (bossState && bossState.exposureRemaining > 0) return "FRAPPER LE POUMON DE CIRE · FENÊTRE OUVERTE";
        return "BRISER LES TROIS RÉSONATEURS";
      }
      if (!flags.lungCarried) return "RÉCUPÉRER LE POUMON DE CIRE";
      return "REJOINDRE LA CHAPELLE BASSE";
    }
    if (zoneId === "chapel") {
      if (!flags.chapelReliquaryActivated) return "PLACER LE POUMON DANS LE RELIQUAIRE";
      if (!flags.riteCompleted) return "PRONONCER : « QUE LE SOUFFLE FRANCHISSE LES MURS. »";
      if (!flags.rewardReceived) return "RESPIRER LE COURANT D’AIR";
      return "GAGNER LA GALERIE DE SORTIE";
    }
    if (zoneId === "exitGallery") {
      if (!flags.rewardTutorialComplete) return "COURIR PUIS EFFECTUER UN DOUBLE SAUT";
      if (!flags.elianorFinalSeen) return "PARLER À ELIANOR AVANT DE PARTIR";
      return "ATTEINDRE LES RUINES ANCIENNES";
    }
    if (zoneId === "eastGallery") {
      return "OUVRIR LE RACCOURCI VERS LE CLOÎTRE · FACULTATIF";
    }
    return "SUIVRE LE CHEMIN DU MONASTÈRE";
  }

  return Object.freeze({
    ZONES,
    ZONE_ORDER,
    getZone,
    isTargetVisible,
    getTargetLockReason,
    getNearestInteraction,
    getObjective
  });
});
