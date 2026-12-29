// Contenu canonique et choix de travail réversibles de la mission 2.
// Les dialogues sont reproduits sans réécriture depuis la bible canonique.
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GalliaMission2Content = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.freeze(value);
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
    return value;
  }

  function page(speaker, text) {
    return { speaker, text };
  }

  const DIALOGUES = {
    "bells-warning": [
      page("Elianor", "Ne sonne pas les cloches. Elles répondent à ce qui est caché dans ta poitrine."),
      page("Elianor", "Les frères ont écrit deux versions du rite. L’une doit sauver Gallia. L’autre a été grattée jusqu’au sang.")
    ],
    "elianor-intro": [
      page("Elianor", "N’avance pas. Les murs ont des veines et les cloches ont faim."),
      page("Joueur", "Je cherche la deuxième relique."),
      page("Elianor", "Alors écoute avant de prendre. Le Chœur Écorché garde le Poumon de cire dans sa poitrine."),
      page("Joueur", "Les autres frères sont-ils encore en vie ?"),
      page("Elianor", "Tu entends leurs voix ? Non. Tu entends ce qui reste d’eux.")
    ],
    "elianor-choice-wound": [
      page("Joueur", "Comment le blesser ?"),
      page("Elianor", "Brise les trois résonateurs. Sans eux, son Poumon sera exposé. Mais ne reste pas au centre quand il inspires.")
    ],
    "elianor-choice-protect": [
      page("Joueur", "Comment te protéger ?"),
      page("Elianor", "Accomplis le rite et peut-être que les murs m’oublieront. Je ne sais plus si c’est une promesse ou une menace.")
    ],
    "elianor-archives": [
      page("Elianor", "Le livre royal dit « purification ». L’ancien texte dit « couronnement ». Les deux utilisent le même sang."),
      page("Joueur", "Le second texte est corrompu."),
      page("Elianor", "C’est ce que le roi veut que tu croies.")
    ],
    "elianor-bell-door": [
      page("Elianor", "Trois notes signifient onde sonore. Une note courte signifie lances. Si tu entends tout le chœur, cours.")
    ],
    "elianor-after-rite": [
      page("Elianor", "Tu as ouvert les murs. Pas les yeux des frères."),
      page("Elianor", "Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.")
    ]
  };

  const CHECKPOINT_DEFINITIONS = {
    entrance: {
      zones: ["entrance"],
      spawns: { entrance: { zone: "entrance", x: 0, y: 0, z: 8, yaw: 0 } }
    },
    scriptorium: {
      zones: ["scriptorium"],
      spawns: { scriptorium: { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 } }
    },
    "catacombs-exit": {
      zones: ["westTower"],
      spawns: { westTower: { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 } }
    },
    "bell-tower-base": {
      zones: ["bellTower"],
      spawns: { bellTower: { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 } }
    },
    "arena-door": {
      zones: ["arena"],
      spawns: { arena: { zone: "arena", x: 0, y: 12, z: 10, yaw: 0 } }
    },
    "after-rite": {
      zones: ["chapel"],
      spawns: { chapel: { zone: "chapel", x: 0, y: 0, z: 6, yaw: 0 } }
    },
    "after-reward": {
      zones: ["chapel", "exitGallery"],
      spawns: {
        chapel: { zone: "chapel", x: 0, y: 0, z: 6, yaw: 0 },
        exitGallery: { zone: "exitGallery", x: 0, y: 0, z: 8, yaw: 0 }
      }
    }
  };

  const CONTENT = deepFreeze({
    id: "mission-2",
    title: "Le Monastère des Veines",
    durationTargetSeconds: 40 * 60,
    saveVersion: 2,
    storageKeys: Object.freeze({
      progression: "gallia.mission-2.progression.v2",
      settings: "gallia.mission-2.settings.v2",
      campaign: "gallia.campaign.progression.v2",
      legacyProgression: "gallia.mission-2.progression.v1",
      legacySettings: "gallia.mission-2.settings.v1"
    }),
    entry: Object.freeze({
      checkpoint: "entrance",
      zone: "entrance",
      ritualStep: 1,
      maxHp: 125,
      flasks: 2,
      waxKey: true,
      recoveredRelics: Object.freeze(["coeur-de-cendre"]),
      completedRites: Object.freeze(["sang"]),
      capabilities: Object.freeze({ dash: true, run: false, doubleJump: false })
    }),
    player: Object.freeze({
      walkSpeed: 2.4,
      runSpeed: 4.6,
      swordDamage: 20,
      swordInterval: 0.65,
      swordRange: 2.2,
      swordArcDegrees: 100,
      swordHitDelay: 0.2,
      healAmount: 45,
      healDuration: 1,
      maxFlasks: 2,
      eyeHeight: 1.6,
      radius: 0.32,
      height: 1.75,
      stepHeight: 0.45,
      maxStep: 0.05,
      interactionRange: 2.25,
      interactionAimCosine: Math.cos(Math.PI / 6),
      hurtInvulnerability: 0.45
    }),
    physics: Object.freeze({
      gravity: 12,
      simpleJumpImpulse: 4.4,
      simpleJumpHeight: 0.8066666667,
      doubleJumpImpulse: 5.8,
      doubleJumpAdditionalHeight: 1.4016666667,
      finalGap: 4.5,
      finalPlatformHeight: 1.8,
      finalPlatformWidth: 6,
      secretPlatformHeight: 1.8,
      fallMargin: 8
    }),
    dash: Object.freeze({
      distance: 7,
      duration: 0.22,
      invulnerability: 0.16,
      recovery: 0.75,
      totalCooldown: 0.97
    }),
    jump: Object.freeze({
      simpleImpulse: 4.4,
      doubleImpulse: 5.8,
      coyoteTime: 0.12,
      inputBuffer: 0.15,
      maxAirJumps: 1
    }),
    reward: Object.freeze({
      relicId: "poumon-de-cire",
      riteId: "souffle",
      ritualStep: 2,
      formula: "Que le souffle franchisse les murs.",
      capabilities: Object.freeze(["run", "doubleJump"]),
      riteCheckpoint: "after-rite",
      rewardCheckpoint: "after-reward"
    }),
    checkpoints: Object.freeze(Object.keys(CHECKPOINT_DEFINITIONS)),
    checkpointDefinitions: CHECKPOINT_DEFINITIONS,
    flags: Object.freeze([
      "waxKey",
      "entranceCrossed",
      "bellsWarningSeen",
      "elianorMet",
      "elianorWoundChoice",
      "elianorProtectChoice",
      "royalBookRead",
      "originalBookRead",
      "archivesDialogueSeen",
      "archivesSolved",
      "catacombsCrossed",
      "catacombsExitOpen",
      "westTowerCrossed",
      "bossIntroSeen",
      "bossDefeated",
      "lungCarried",
      "chapelReliquaryActivated",
      "riteCompleted",
      "rewardReceived",
      "rewardTutorialComplete",
      "elianorFinalSeen",
      "missionComplete",
      "secretFound",
      "eastGalleryLetterRead",
      "eastGalleryShortcut"
    ]),
    worldKeys: Object.freeze({
      doors: Object.freeze([
        "monasteryGate", "scriptoriumDoor", "archivesDoor", "catacombsDoor",
        "westTowerDoor", "bellDoor", "arenaDoor", "chapelDoor", "galleryDoor",
        "eastGalleryDoor", "eastGalleryShortcut", "ruinsRoad"
      ]),
      lore: Object.freeze(["registry", "royalBook", "originalBook", "eastGalleryLetter"]),
      dialoguesSeen: Object.freeze(Object.keys(DIALOGUES)),
      shortcuts: Object.freeze(["eastGallery"]),
      world: Object.freeze(["optionalBridgeCollapsed"])
    }),
    enemies: Object.freeze({
      charred: Object.freeze({ name: "Rôdeur calciné", maxHp: 60, damage: 18, speed: 1.55, attackRange: 1.65, telegraph: 0.8, recovery: 0.85, cooldown: 1.1 }),
      stalker: Object.freeze({ name: "Traqueur", maxHp: 45, damage: 16, speed: 1.9, attackRange: 2.1, telegraph: 0.45, recovery: 0.72, cooldown: 1, jumpSpacing: 0.8 }),
      chorister: Object.freeze({ name: "Choriste", maxHp: 55, damage: 12, speed: 1.15, attackRange: 5.5, telegraph: 1, noteSeconds: 1, recovery: 1.1, cooldown: 1.5, interruptSeconds: 3, healAmount: 25, healCastSeconds: 1, healInterval: 7 }),
      vein: Object.freeze({ name: "Veine rampante", maxHp: 70, damage: 20, speed: 1.3, attackRange: 1.8, telegraph: 0.55, recovery: 0.95, cooldown: 1.25 })
    }),
    rules: Object.freeze({
      maxSimultaneousAttackers: 2,
      stalkerJumpSpacing: 0.8,
      choristerInterruptSeconds: 3,
      normalKillsRequired: false
    }),
    boss: Object.freeze({
      id: "choeur-ecorche",
      name: "Chœur Écorché",
      maxHp: 700,
      phase2Threshold: 0.6,
      phase2Hp: 420,
      resonatorCount: 3,
      resonatorHp: 60,
      exposureSeconds: 8,
      exposureMultiplier: 2.5,
      resonatorRespawnSeconds: 2.5,
      waveDamage: 15,
      waveWindup: 1,
      waveRecoveryPhase1: 1.4,
      waveRecoveryPhase2: 1,
      waveRadius: 8,
      lanceDamage: 20,
      lanceWindup: 0.8,
      lanceRecoveryPhase1: 1.2,
      lanceRecoveryPhase2: 0.85,
      lanceWidth: 0.72,
      lanceRange: 15,
      bellDamage: 25,
      bellWindup: 1.1,
      bellRadius: 2.2,
      addsPerPhase: 2,
      addHealAmount: 25,
      addHealCastSeconds: 1,
      addHealInterval: 7,
      bridgeCollapseIsOptional: true
    }),
    audio: Object.freeze({
      bpm: 128,
      beatsPerLoop: 16,
      transitionSeconds: 1.8,
      duckSeconds: 0.8,
      voices: false,
      motif: Object.freeze([146.83, 220, 174.61, 261.63, 164.81, 220, 130.81, 196])
    }),
    dialogues: DIALOGUES,
    dialogueChoices: Object.freeze([
      Object.freeze({ id: "wound", flag: "elianorWoundChoice", label: "Comment le blesser ?", dialogueId: "elianor-choice-wound" }),
      Object.freeze({ id: "protect", flag: "elianorProtectChoice", label: "Comment te protéger ?", dialogueId: "elianor-choice-protect" })
    ]),
    workChoices: Object.freeze({
      status: "CHOIX DE TRAVAIL RÉVERSIBLES · VALIDATION ARTISTIQUE, AUDIO ET ÉQUILIBRAGE REQUISE",
      arbitrated: Object.freeze([
        "Mission 1 restaurée puis transition directe",
        "Clef de cire dans la chapelle près du registre",
        "Reliques conservées dans l'inventaire réel malgré le dépôt visuel",
        "Elianor essentielle et choix du scriptorium répétables"
      ]),
      reversible: Object.freeze(["gravité", "plateformes", "placements", "boucle du boss", "checkpoints", "assets procéduraux", "audio procédural"]),
      document: "mission-2-40min/README.md"
    })
  });

  return CONTENT;
});
