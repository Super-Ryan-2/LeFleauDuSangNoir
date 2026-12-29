// Contenu canonique de la mission 2. Aucune gravité, hauteur de saut simple,
// dimension de plateforme, rencontre ou règle de boss n'est déduite ici.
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

  const CONTENT = deepFreeze({
    id: "mission-2",
    title: "Le Monastère des Veines",
    durationTargetSeconds: 40 * 60,
    saveVersion: 1,
    storageKeys: Object.freeze({
      progression: "gallia.mission-2.progression.v1",
      settings: "gallia.mission-2.settings.v1"
    }),
    entry: Object.freeze({
      checkpoint: "entrance",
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
      healAmount: 45,
      healDuration: 1,
      maxFlasks: 2
    }),
    dash: Object.freeze({
      distance: 7,
      duration: 0.22,
      invulnerability: 0.16,
      recovery: 0.75,
      totalCooldown: 0.97
    }),
    jump: Object.freeze({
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
    checkpoints: Object.freeze([
      "entrance",
      "scriptorium",
      "catacombs-exit",
      "bell-tower-base",
      "arena-door",
      "after-rite",
      "after-reward"
    ])
  });

  return CONTENT;
});
