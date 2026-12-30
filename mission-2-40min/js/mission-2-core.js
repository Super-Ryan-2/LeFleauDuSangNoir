// Noyau déterministe de la mission 2 : progression, sauvegarde, déplacement,
// gravité, collisions, dash, sauts, soin et frappes. Le rendu reste séparé.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    const contentPath = process.env.MISSION2_CONTENT_PATH || "./mission-2-content.js";
    module.exports = factory(require(contentPath));
  } else {
    root.GalliaMission2Core = factory(root.GalliaMission2Content);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT) {
  "use strict";

  if (!CONTENT || CONTENT.id !== "mission-2") throw new Error("Contenu mission 2 absent ou invalide.");
  const EPSILON = 1e-9;
  const SAVE_KEYS = [
    "version", "missionId", "entrySource", "checkpoint", "position", "ritualStep",
    "capabilities", "recoveredRelics", "completedRites", "flags", "world",
    "playTimeSeconds", "deaths"
  ];
  const RELICS = ["coeur-de-cendre", "poumon-de-cire"];
  const RITES = ["sang", "souffle"];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isPlainObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function validDelta(value, allowZero = true) {
    if (!finite(value) || value < 0 || (!allowZero && value === 0)) {
      throw new TypeError("Le pas de temps doit être fini et positif.");
    }
    return value;
  }

  function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function normalizeMoveInput(x, z) {
    const safeX = finite(x) ? x : 0;
    const safeZ = finite(z) ? z : 0;
    const rawLength = Math.hypot(safeX, safeZ);
    const length = Math.min(1, rawLength);
    if (rawLength <= EPSILON) return { x: 0, z: 0, length: 0, rawLength, active: false };
    const scale = length / rawLength;
    return { x: safeX * scale, z: safeZ * scale, length, rawLength, active: true };
  }

  function normalizeDashDirection(x, z, yaw = 0) {
    const move = normalizeMoveInput(x, z);
    if (move.active) {
      const length = Math.hypot(move.x, move.z);
      return { x: move.x / length, z: move.z / length, inputLength: move.rawLength, usedFallback: false };
    }
    return { x: -Math.sin(yaw), z: -Math.cos(yaw), inputLength: 0, usedFallback: true };
  }

  function getMoveVelocity(capabilities, x, z, speedMultiplier = 1) {
    const move = normalizeMoveInput(x, z);
    if (!move.active) return { x: 0, z: 0, speed: 0, active: false };
    const baseSpeed = capabilities && capabilities.run ? CONTENT.player.runSpeed : CONTENT.player.walkSpeed;
    const multiplier = finite(speedMultiplier) && speedMultiplier >= 0 ? speedMultiplier : 1;
    const speed = baseSpeed * move.length * multiplier;
    const scale = speed / move.rawLength;
    return {
      x: (finite(x) ? x : 0) * scale,
      z: (finite(z) ? z : 0) * scale,
      speed,
      active: true
    };
  }

  function defaultBooleanDictionary(keys) {
    const result = {};
    keys.forEach((key) => { result[key] = false; });
    return result;
  }

  function createDefaultWorld() {
    const world = {
      doors: defaultBooleanDictionary(CONTENT.worldKeys.doors),
      lore: defaultBooleanDictionary(CONTENT.worldKeys.lore),
      dialoguesSeen: defaultBooleanDictionary(CONTENT.worldKeys.dialoguesSeen),
      shortcuts: defaultBooleanDictionary(CONTENT.worldKeys.shortcuts),
      world: defaultBooleanDictionary(CONTENT.worldKeys.world)
    };
    world.doors.monasteryGate = true;
    return world;
  }

  function createDefaultFlags() {
    return defaultBooleanDictionary(CONTENT.flags);
  }

  function copySpawn(spawn) {
    return { zone: spawn.zone, x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw || 0 };
  }

  function getDefaultPosition(checkpoint, zone) {
    const definition = CONTENT.checkpointDefinitions[checkpoint];
    if (!definition) throw new Error("Checkpoint inconnu : " + checkpoint);
    const selectedZone = zone || definition.zones[0];
    const spawn = definition.spawns[selectedZone];
    if (!spawn) throw new Error("Zone invalide pour le checkpoint " + checkpoint + " : " + selectedZone);
    return copySpawn(spawn);
  }

  function buildInitialProgression() {
    return {
      version: CONTENT.saveVersion,
      missionId: CONTENT.id,
      entrySource: "campaign",
      checkpoint: CONTENT.entry.checkpoint,
      position: getDefaultPosition(CONTENT.entry.checkpoint, CONTENT.entry.zone),
      ritualStep: CONTENT.entry.ritualStep,
      capabilities: clone(CONTENT.entry.capabilities),
      recoveredRelics: clone(CONTENT.entry.recoveredRelics),
      completedRites: clone(CONTENT.entry.completedRites),
      flags: createDefaultFlags(),
      world: createDefaultWorld(),
      playTimeSeconds: 0,
      deaths: 0
    };
  }

  function createInitialProgression(campaign) {
    return createCampaignHandoff(campaign);
  }

  function normalizeCampaignHandoff(campaign) {
    if (!isPlainObject(campaign)) throw new Error("Relais de campagne absent.");
    const enveloped = hasOwn(campaign, "progression") || hasOwn(campaign, "runtime");
    if (!enveloped) {
      return {
        progression: createFlatCampaignHandoff(campaign),
        runtime: defaultRuntimeSave()
      };
    }
    const allowed = ["progression", "runtime"];
    Object.keys(campaign).forEach((key) => {
      if (!allowed.includes(key)) throw new Error("Clé de relais enveloppé inconnue : " + key);
    });
    allowed.forEach((key) => {
      if (!hasOwn(campaign, key)) throw new Error("Relais enveloppé incomplet : " + key);
    });
    const runtimeErrors = validateRuntimeSave(campaign.runtime);
    if (runtimeErrors.length) throw new Error("Runtime de relais invalide : " + runtimeErrors.join(", "));
    return {
      progression: createFlatCampaignHandoff(campaign.progression),
      runtime: clone(campaign.runtime)
    };
  }

  function createCampaignHandoff(campaign) {
    return normalizeCampaignHandoff(campaign).progression;
  }

  function createFlatCampaignHandoff(campaign) {
    if (!isPlainObject(campaign)) throw new Error("Relais de campagne absent.");
    // waxKey et monasteryGateOpen restent lisibles dans les anciens relais,
    // mais ne conditionnent plus l’entrée : la porte du monastère est déjà ouverte.
    const allowed = ["version", "mission1Complete", "riteDone", "dashUnlocked", "waxKey", "maxHp", "recoveredRelics", "completedRites", "monasteryGateOpen"];
    Object.keys(campaign).forEach((key) => {
      if (!allowed.includes(key)) throw new Error("Clé de relais inconnue : " + key);
    });
    const requiredTrue = ["mission1Complete", "riteDone", "dashUnlocked"];
    requiredTrue.forEach((key) => {
      if (campaign[key] !== true) throw new Error("Relais de mission 1 incomplet : " + key);
    });
    if (campaign.version !== 2 || campaign.maxHp !== CONTENT.entry.maxHp) {
      throw new Error("Relais de mission 1 incompatible.");
    }
    if (!Array.isArray(campaign.recoveredRelics) || campaign.recoveredRelics.length !== 1 || campaign.recoveredRelics[0] !== "coeur-de-cendre") {
      throw new Error("Le Cœur de cendre manque dans le relais.");
    }
    if (!Array.isArray(campaign.completedRites) || campaign.completedRites.length !== 1 || campaign.completedRites[0] !== "sang") {
      throw new Error("Le rite du Sang manque dans le relais.");
    }
    if (hasOwn(campaign, "waxKey") && typeof campaign.waxKey !== "boolean") {
      throw new Error("Ancienne clef de cire invalide.");
    }
    if (campaign.monasteryGateOpen !== undefined && typeof campaign.monasteryGateOpen !== "boolean") {
      throw new Error("État de la porte du monastère invalide.");
    }
    return buildInitialProgression();
  }

  function validateStringArray(value, path, allowed, errors) {
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item)) {
      errors.push(path);
      return;
    }
    if (new Set(value).size !== value.length) errors.push(path + ".unique");
    value.forEach((item) => { if (!allowed.includes(item)) errors.push(path + ".unknown." + item); });
  }

  function validateBooleanDictionary(value, path, keys, errors) {
    if (!isPlainObject(value)) {
      errors.push(path);
      return;
    }
    Object.keys(value).forEach((key) => {
      if (!keys.includes(key)) errors.push(path + ".unknown." + key);
      else if (typeof value[key] !== "boolean") errors.push(path + "." + key);
    });
    keys.forEach((key) => {
      if (!hasOwn(value, key)) errors.push(path + ".missing." + key);
      else if (typeof value[key] !== "boolean") errors.push(path + "." + key);
    });
  }

  function validatePosition(position, errors) {
    if (!isPlainObject(position)) {
      errors.push("position");
      return;
    }
    const allowed = ["zone", "x", "y", "z", "yaw"];
    Object.keys(position).forEach((key) => { if (!allowed.includes(key)) errors.push("position.unknown." + key); });
    allowed.forEach((key) => { if (!hasOwn(position, key)) errors.push("position.missing." + key); });
    if (typeof position.zone !== "string" || !position.zone) errors.push("position.zone");
    ["x", "y", "z", "yaw"].forEach((key) => { if (!finite(position[key])) errors.push("position." + key); });
    if (Math.abs(position.x) > 500 || Math.abs(position.z) > 500 || Math.abs(position.y) > 500) {
      errors.push("position.bounds");
    }
  }

  function validateSaveData(data) {
    const errors = [];
    if (!isPlainObject(data)) return ["save"];
    Object.keys(data).forEach((key) => { if (!SAVE_KEYS.includes(key)) errors.push("unknown." + key); });
    SAVE_KEYS.forEach((key) => { if (!hasOwn(data, key)) errors.push("missing." + key); });
    if (errors.length) return errors;

    if (data.version !== CONTENT.saveVersion) errors.push("version");
    if (data.missionId !== CONTENT.id) errors.push("missionId");
    if (data.entrySource !== "campaign") errors.push("entrySource");
    if (!CONTENT.checkpoints.includes(data.checkpoint)) errors.push("checkpoint");
    validatePosition(data.position, errors);
    if (!Number.isInteger(data.ritualStep) || data.ritualStep < 1 || data.ritualStep > CONTENT.reward.ritualStep) {
      errors.push("ritualStep");
    }

    if (!isPlainObject(data.capabilities)) {
      errors.push("capabilities");
    } else {
      const capabilityKeys = ["dash", "run", "doubleJump"];
      Object.keys(data.capabilities).forEach((key) => {
        if (!capabilityKeys.includes(key)) errors.push("capabilities.unknown." + key);
      });
      capabilityKeys.forEach((key) => {
        if (typeof data.capabilities[key] !== "boolean") errors.push("capabilities." + key);
      });
      if (data.capabilities.dash !== true) errors.push("capabilities.dashRequired");
      if (data.capabilities.run !== data.capabilities.doubleJump) errors.push("capabilities.rewardPair");
    }

    validateStringArray(data.recoveredRelics, "recoveredRelics", RELICS, errors);
    validateStringArray(data.completedRites, "completedRites", RITES, errors);
    if (Array.isArray(data.recoveredRelics) && !data.recoveredRelics.includes("coeur-de-cendre")) {
      errors.push("recoveredRelics.entry");
    }
    if (Array.isArray(data.completedRites) && !data.completedRites.includes("sang")) errors.push("completedRites.entry");

    if (!isPlainObject(data.flags)) {
      errors.push("flags");
    } else {
      validateBooleanDictionary(data.flags, "flags", CONTENT.flags, errors);
    }

    if (!isPlainObject(data.world)) {
      errors.push("world");
    } else {
      const worldKeys = ["doors", "lore", "dialoguesSeen", "shortcuts", "world"];
      Object.keys(data.world).forEach((key) => { if (!worldKeys.includes(key)) errors.push("world.unknown." + key); });
      worldKeys.forEach((key) => {
        if (!hasOwn(data.world, key)) errors.push("world.missing." + key);
        else validateBooleanDictionary(data.world[key], "world." + key, CONTENT.worldKeys[key], errors);
      });
      if (isPlainObject(data.world.doors) && data.world.doors.monasteryGate !== true) {
        errors.push("world.monasteryGateClosed");
      }
    }

    if (!finite(data.playTimeSeconds) || data.playTimeSeconds < 0) errors.push("playTimeSeconds");
    if (!Number.isInteger(data.deaths) || data.deaths < 0) errors.push("deaths");
    if (errors.length) return errors;

    const flags = data.flags;
    const capabilities = data.capabilities;
    const relics = data.recoveredRelics;
    const rites = data.completedRites;
    const lung = relics.includes(CONTENT.reward.relicId);
    const souffle = rites.includes(CONTENT.reward.riteId);
    const requireFlag = (condition, flag, code) => { if (condition && !flags[flag]) errors.push(code || ("flags." + flag)); };

    requireFlag(flags.elianorMet, "bellsWarningSeen", "flags.warningBeforeElianor");
    requireFlag(flags.royalBookRead, "elianorMet", "flags.royalBookOrder");
    requireFlag(flags.originalBookRead, "royalBookRead", "flags.originalBookOrder");
    requireFlag(flags.archivesDialogueSeen, "originalBookRead", "flags.archivesDialogueOrder");
    requireFlag(flags.archivesSolved, "archivesDialogueSeen", "flags.archivesSolvedOrder");
    requireFlag(flags.catacombsCrossed || flags.catacombsExitOpen, "archivesSolved", "flags.catacombsOrder");
    requireFlag(flags.catacombsExitOpen, "catacombsCrossed", "flags.catacombsExitPair");
    requireFlag(flags.catacombsCrossed, "catacombsExitOpen", "flags.catacombsExitPair");
    requireFlag(flags.westTowerCrossed, "catacombsCrossed", "flags.westTowerOrder");
    requireFlag(flags.bossIntroSeen, "westTowerCrossed", "flags.bossIntroOrder");
    requireFlag(flags.bossDefeated, "bossIntroSeen", "flags.bossDefeatedOrder");
    requireFlag(flags.lungCarried, "bossDefeated", "flags.lungOrder");
    requireFlag(flags.chapelReliquaryActivated, "lungCarried", "flags.reliquaryOrder");
    requireFlag(flags.riteCompleted, "chapelReliquaryActivated", "flags.riteOrder");
    requireFlag(flags.rewardReceived, "riteCompleted", "flags.rewardOrder");
    requireFlag(flags.rewardTutorialComplete, "rewardReceived", "flags.tutorialOrder");
    requireFlag(flags.elianorFinalSeen, "rewardTutorialComplete", "flags.finalSceneOrder");
    requireFlag(flags.missionComplete, "elianorFinalSeen", "flags.missionCompleteOrder");
    if (flags.entranceCrossed && !data.world.doors.monasteryGate) errors.push("flags.gateBeforeCrossing");
    if (flags.bossIntroSeen && !data.world.dialoguesSeen["elianor-bell-door"]) errors.push("flags.bossBriefingRequired");
    requireFlag(flags.eastGalleryShortcut, "archivesSolved", "flags.shortcutOrder");
    requireFlag(flags.eastGalleryLetterRead, "archivesSolved", "flags.eastGalleryOrder");
    if (flags.secretFound && !capabilities.doubleJump) errors.push("flags.secretRequiresDoubleJump");

    if (flags.lungCarried && !lung) errors.push("recoveredRelics.poumonRequired");
    if (flags.chapelReliquaryActivated && !lung) errors.push("recoveredRelics.inventoryConservation");
    if (lung && !flags.lungCarried) errors.push("flags.lungCarriedRequired");
    if (data.ritualStep === 2 && !flags.riteCompleted) errors.push("flags.riteCompletedRequired");
    if (data.ritualStep === 1 && flags.riteCompleted) errors.push("ritualStep.order");
    if (data.ritualStep === 2 && !souffle) errors.push("completedRites.souffle");
    if (data.ritualStep === 1 && souffle) errors.push("completedRites.order");
    if (flags.riteCompleted !== souffle) errors.push("completedRites.riteFlagPair");
    if (capabilities.run !== flags.rewardReceived || capabilities.doubleJump !== flags.rewardReceived) {
      errors.push("capabilities.rewardFlagPair");
    }

    const checkpoint = data.checkpoint;
    if (checkpoint === "scriptorium" && !flags.elianorMet) errors.push("checkpoint.scriptoriumOrder");
    if (checkpoint === "catacombs-exit" && !flags.catacombsCrossed) errors.push("checkpoint.catacombsOrder");
    if (checkpoint === "bell-tower-base" && !flags.westTowerCrossed) errors.push("checkpoint.towerOrder");
    if (checkpoint === "arena-door" && !flags.bossIntroSeen) errors.push("checkpoint.arenaOrder");
    if (checkpoint === "after-rite" && !flags.riteCompleted) errors.push("checkpoint.riteOrder");
    if (checkpoint === "after-reward" && !flags.rewardReceived) errors.push("checkpoint.rewardOrder");
    const definition = CONTENT.checkpointDefinitions[checkpoint];
    if (definition && isPlainObject(data.position) && !definition.zones.includes(data.position.zone)) {
      errors.push("checkpoint.positionZone");
    }

    if (data.world.dialoguesSeen["elianor-intro"] !== flags.elianorMet) errors.push("world.elianorIntroPair");
    if (data.world.dialoguesSeen["elianor-choice-wound"] !== flags.elianorWoundChoice) errors.push("world.woundChoicePair");
    if (data.world.dialoguesSeen["elianor-choice-protect"] !== flags.elianorProtectChoice) errors.push("world.protectChoicePair");
    if (data.world.dialoguesSeen["elianor-archives"] !== flags.archivesDialogueSeen) errors.push("world.archivesDialoguePair");
    if (data.world.dialoguesSeen["elianor-after-rite"] !== flags.elianorFinalSeen) errors.push("world.finalScenePair");
    if (data.world.dialoguesSeen["bells-warning"] !== flags.bellsWarningSeen) errors.push("world.bellsWarningPair");
    if (data.world.lore.royalBook !== flags.royalBookRead) errors.push("world.royalBookPair");
    if (data.world.lore.originalBook !== flags.originalBookRead) errors.push("world.originalBookPair");
    if (data.world.lore.eastGalleryLetter !== flags.eastGalleryLetterRead) errors.push("world.eastGalleryLetterPair");
    if (data.world.shortcuts.eastGallery !== flags.eastGalleryShortcut) errors.push("world.eastGalleryShortcutPair");
    return errors;
  }

  function assertValidProgression(state) {
    const errors = validateSaveData(state);
    if (errors.length) throw new Error("Progression invalide : " + errors.join(", "));
    return true;
  }

  function mutateProgression(state, mutation) {
    assertValidProgression(state);
    const candidate = clone(state);
    const result = mutation(candidate) || { ok: true };
    if (result.ok === false) return result;
    const errors = validateSaveData(candidate);
    if (errors.length) return { ok: false, reason: "invalid-transition", errors };
    Object.keys(state).forEach((key) => { delete state[key]; });
    Object.assign(state, candidate);
    return result;
  }

  function setCheckpoint(state, checkpoint, position) {
    if (!CONTENT.checkpoints.includes(checkpoint)) return { ok: false, reason: "checkpoint" };
    let spawn;
    try {
      spawn = position ? copySpawn(position) : getDefaultPosition(checkpoint, position && position.zone);
    } catch (error) {
      return { ok: false, reason: "position" };
    }
    return mutateProgression(state, (candidate) => {
      candidate.checkpoint = checkpoint;
      candidate.position = spawn;
      return { ok: true, checkpoint, position: copySpawn(spawn) };
    });
  }

  function getRespawn(state) {
    assertValidProgression(state);
    return copySpawn(state.position);
  }

  function setDoor(state, doorId, open = true) {
    if (!CONTENT.worldKeys.doors.includes(doorId)) return { ok: false, reason: "door" };
    return mutateProgression(state, (candidate) => {
      candidate.world.doors[doorId] = Boolean(open);
      return { ok: true, doorId, open: Boolean(open) };
    });
  }

  function completeDialogue(state, dialogueId) {
    if (!CONTENT.worldKeys.dialoguesSeen.includes(dialogueId)) return { ok: false, reason: "dialogue" };
    return mutateProgression(state, (candidate) => {
      candidate.world.dialoguesSeen[dialogueId] = true;
      if (dialogueId === "bells-warning") candidate.flags.bellsWarningSeen = true;
      if (dialogueId === "elianor-intro") candidate.flags.elianorMet = true;
      if (dialogueId === "elianor-choice-wound") candidate.flags.elianorWoundChoice = true;
      if (dialogueId === "elianor-choice-protect") candidate.flags.elianorProtectChoice = true;
      if (dialogueId === "elianor-archives") {
        candidate.flags.archivesDialogueSeen = true;
        if (candidate.flags.royalBookRead && candidate.flags.originalBookRead) candidate.flags.archivesSolved = true;
      }
      if (dialogueId === "elianor-after-rite") candidate.flags.elianorFinalSeen = true;
      return { ok: true, dialogueId, repeatable: ["elianor-choice-wound", "elianor-choice-protect", "elianor-bell-door"].includes(dialogueId) };
    });
  }

  function readLore(state, loreId) {
    if (!CONTENT.worldKeys.lore.includes(loreId)) return { ok: false, reason: "lore" };
    return mutateProgression(state, (candidate) => {
      candidate.world.lore[loreId] = true;
      if (loreId === "royalBook") candidate.flags.royalBookRead = true;
      if (loreId === "originalBook") candidate.flags.originalBookRead = true;
      if (loreId === "eastGalleryLetter") candidate.flags.eastGalleryLetterRead = true;
      return { ok: true, loreId };
    });
  }

  function openEastGalleryShortcut(state) {
    return mutateProgression(state, (candidate) => {
      candidate.flags.eastGalleryShortcut = true;
      candidate.world.shortcuts.eastGallery = true;
      candidate.world.doors.eastGalleryShortcut = true;
      return { ok: true };
    });
  }

  function setStoryFlag(state, flag, value = true) {
    if (!CONTENT.flags.includes(flag)) return { ok: false, reason: "flag" };
    return mutateProgression(state, (candidate) => {
      candidate.flags[flag] = Boolean(value);
      return { ok: true, flag, value: Boolean(value) };
    });
  }

  function setStoryFlags(state, flags, value = true) {
    if (!Array.isArray(flags) || !flags.length || new Set(flags).size !== flags.length || flags.some((flag) => !CONTENT.flags.includes(flag))) {
      return { ok: false, reason: "flags" };
    }
    return mutateProgression(state, (candidate) => {
      flags.forEach((flag) => { candidate.flags[flag] = Boolean(value); });
      return { ok: true, flags: flags.slice(), value: Boolean(value) };
    });
  }

  function setWorldFlag(state, flag, value = true) {
    if (!CONTENT.worldKeys.world.includes(flag)) return { ok: false, reason: "world-flag" };
    return mutateProgression(state, (candidate) => {
      candidate.world.world[flag] = Boolean(value);
      return { ok: true, flag, value: Boolean(value) };
    });
  }

  function recoverRelic(state, relicId) {
    if (!RELICS.includes(relicId)) return { ok: false, reason: "relic-id" };
    return mutateProgression(state, (candidate) => {
      if (relicId === "poumon-de-cire") {
        if (!candidate.flags.bossDefeated) return { ok: false, reason: "boss-required" };
        candidate.flags.lungCarried = true;
      }
      if (!candidate.recoveredRelics.includes(relicId)) candidate.recoveredRelics.push(relicId);
      return { ok: true, added: true, relicId, conservedInInventory: true };
    });
  }

  function activateChapelReliquary(state) {
    return mutateProgression(state, (candidate) => {
      if (!candidate.recoveredRelics.includes(CONTENT.reward.relicId) || !candidate.flags.lungCarried) {
        return { ok: false, reason: "relic-required" };
      }
      candidate.flags.chapelReliquaryActivated = true;
      candidate.world.doors.chapelDoor = true;
      return { ok: true, removedFromInventory: false, relicId: CONTENT.reward.relicId };
    });
  }

  function completeSouffleRite(state) {
    return mutateProgression(state, (candidate) => {
      if (candidate.ritualStep !== 1 || candidate.completedRites.includes(CONTENT.reward.riteId)) {
        return { ok: false, reason: "rite-order" };
      }
      if (!candidate.flags.chapelReliquaryActivated) return { ok: false, reason: "reliquary-required" };
      candidate.completedRites.push(CONTENT.reward.riteId);
      candidate.ritualStep = CONTENT.reward.ritualStep;
      candidate.flags.riteCompleted = true;
      return { ok: true, formula: CONTENT.reward.formula, checkpoint: CONTENT.reward.riteCheckpoint };
    });
  }

  function unlockMission2Reward(state) {
    return mutateProgression(state, (candidate) => {
      if (!candidate.flags.riteCompleted || candidate.ritualStep !== CONTENT.reward.ritualStep) {
        return { ok: false, reason: "rite-required" };
      }
      CONTENT.reward.capabilities.forEach((key) => { candidate.capabilities[key] = true; });
      candidate.flags.rewardReceived = true;
      candidate.world.doors.galleryDoor = true;
      return { ok: true, capabilities: clone(CONTENT.reward.capabilities), checkpoint: CONTENT.reward.rewardCheckpoint };
    });
  }

  function completeMission(state) {
    return mutateProgression(state, (candidate) => {
      if (!candidate.flags.elianorFinalSeen) return { ok: false, reason: "final-scene-required" };
      candidate.flags.missionComplete = true;
      candidate.world.doors.ruinsRoad = false;
      return { ok: true, ending: "ruins-road", nextObjective: "MISSION 2 TERMINÉE · PROCHAINE ÉTAPE : LES RUINES ANCIENNES" };
    });
  }

  function addPlayTime(state, seconds) {
    validDelta(seconds);
    return mutateProgression(state, (candidate) => {
      candidate.playTimeSeconds += seconds;
      return { ok: true, playTimeSeconds: candidate.playTimeSeconds };
    });
  }

  function recordDeath(state) {
    return mutateProgression(state, (candidate) => {
      candidate.deaths += 1;
      return { ok: true, deaths: candidate.deaths };
    });
  }

  function toSaveData(state) {
    assertValidProgression(state);
    return clone(state);
  }

  function serializeProgression(state) {
    return JSON.stringify(toSaveData(state));
  }

  function defaultRuntimeSave() {
    return {
      version: 1,
      hp: CONTENT.entry.maxHp,
      maxHp: CONTENT.entry.maxHp,
      flasks: CONTENT.entry.flasks
    };
  }

  function validateRuntimeSave(data) {
    const errors = [];
    const keys = ["version", "hp", "maxHp", "flasks"];
    if (!isPlainObject(data)) return ["runtime"];
    Object.keys(data).forEach((key) => { if (!keys.includes(key)) errors.push("runtime.unknown." + key); });
    keys.forEach((key) => { if (!hasOwn(data, key)) errors.push("runtime.missing." + key); });
    if (errors.length) return errors;
    if (data.version !== 1) errors.push("runtime.version");
    if (data.maxHp !== CONTENT.entry.maxHp) errors.push("runtime.maxHp");
    if (!Number.isInteger(data.hp) || data.hp < 1 || data.hp > CONTENT.entry.maxHp) errors.push("runtime.hp");
    if (!Number.isInteger(data.flasks) || data.flasks < 0 || data.flasks > CONTENT.entry.flasks) errors.push("runtime.flasks");
    return errors;
  }

  function serializeSession(state, runtime) {
    const errors = validateRuntimeSave(runtime);
    if (errors.length) throw new TypeError("Runtime de sauvegarde invalide : " + errors.join(", "));
    return JSON.stringify({
      version: CONTENT.saveVersion,
      missionId: CONTENT.id,
      progression: toSaveData(state),
      runtime: clone(runtime)
    });
  }

  function deserializeSession(text, campaign) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      return { ok: false, errors: ["invalid-json"] };
    }
    const enveloped = isPlainObject(data) && (hasOwn(data, "progression") || hasOwn(data, "runtime"));
    if (!enveloped) {
      const legacy = deserializeProgression(text, campaign);
      if (!legacy.ok) return legacy;
      return Object.assign({}, legacy, {
        runtime: defaultRuntimeSave(),
        runtimeMigrated: true,
        runtimeMigration: "defaults-v1"
      });
    }

    const keys = ["version", "missionId", "progression", "runtime"];
    const errors = [];
    Object.keys(data).forEach((key) => { if (!keys.includes(key)) errors.push("unknown." + key); });
    keys.forEach((key) => { if (!hasOwn(data, key)) errors.push("missing." + key); });
    if (data.version !== CONTENT.saveVersion) errors.push("version");
    if (data.missionId !== CONTENT.id) errors.push("missionId");
    const runtimeErrors = validateRuntimeSave(data.runtime);
    errors.push(...runtimeErrors);
    if (errors.length) return { ok: false, errors };

    const progression = deserializeProgression(JSON.stringify(data.progression), campaign);
    if (!progression.ok) return progression;
    return Object.assign({}, progression, {
      runtime: clone(data.runtime),
      runtimeMigrated: false
    });
  }

  function validateLegacyV1(data) {
    const errors = [];
    if (!isPlainObject(data)) return ["save"];
    const allowed = ["version", "missionId", "checkpoint", "ritualStep", "capabilities", "recoveredRelics", "completedRites", "flags", "world", "playTimeSeconds", "deaths"];
    Object.keys(data).forEach((key) => { if (!allowed.includes(key)) errors.push("unknown." + key); });
    allowed.forEach((key) => { if (!hasOwn(data, key)) errors.push("missing." + key); });
    if (errors.length) return errors;
    if (data.version !== 1 || data.missionId !== CONTENT.id) errors.push("versionOrMission");
    if (!CONTENT.checkpoints.includes(data.checkpoint)) errors.push("checkpoint");
    if (![1, 2].includes(data.ritualStep)) errors.push("ritualStep");
    if (!isPlainObject(data.capabilities) || data.capabilities.dash !== true || typeof data.capabilities.run !== "boolean" || typeof data.capabilities.doubleJump !== "boolean") errors.push("capabilities");
    if (isPlainObject(data.capabilities) && data.capabilities.run !== data.capabilities.doubleJump) errors.push("capabilities.pair");
    validateStringArray(data.recoveredRelics, "recoveredRelics", RELICS, errors);
    validateStringArray(data.completedRites, "completedRites", RITES, errors);
    if (!isPlainObject(data.flags)) errors.push("flags");
    else {
      Object.keys(data.flags).forEach((key) => {
        if (!["waxKey", "chapelReliquaryActivated"].includes(key)) errors.push("flags.unknown." + key);
        else if (typeof data.flags[key] !== "boolean") errors.push("flags." + key);
      });
    }
    if (!isPlainObject(data.world)) errors.push("world");
    else {
      const keys = ["doors", "shortcuts", "lore", "dialoguesSeen"];
      Object.keys(data.world).forEach((key) => { if (!keys.includes(key)) errors.push("world.unknown." + key); });
      keys.forEach((key) => {
        const value = data.world[key];
        if (!isPlainObject(value)) errors.push("world." + key);
        else Object.keys(value).forEach((child) => {
          if (!CONTENT.worldKeys[key].includes(child)) errors.push("world." + key + ".unknown." + child);
          else if (typeof value[child] !== "boolean") errors.push("world." + key + "." + child);
        });
      });
    }
    if (!finite(data.playTimeSeconds) || data.playTimeSeconds < 0) errors.push("playTimeSeconds");
    if (!Number.isInteger(data.deaths) || data.deaths < 0) errors.push("deaths");
    if (errors.length) return errors;

    const lung = data.recoveredRelics.includes("poumon-de-cire");
    const souffle = data.completedRites.includes("souffle");
    const rewarded = data.capabilities.run || data.capabilities.doubleJump;
    if (!data.recoveredRelics.includes("coeur-de-cendre") || !data.completedRites.includes("sang")) errors.push("entryProgress");
    if (data.ritualStep === 2 && (!data.flags.chapelReliquaryActivated || !lung || !souffle)) errors.push("riteOrder");
    if (data.ritualStep === 1 && souffle) errors.push("riteOrder");
    if (rewarded && (data.ritualStep !== 2 || data.checkpoint !== "after-reward")) errors.push("rewardOrder");
    if (data.checkpoint === "after-rite" && data.ritualStep !== 2) errors.push("checkpoint.riteOrder");
    if (data.checkpoint === "after-reward" && (!rewarded || data.ritualStep !== 2)) errors.push("checkpoint.rewardOrder");
    if (lung && !(data.flags.chapelReliquaryActivated || data.ritualStep === 2 || ["after-rite", "after-reward"].includes(data.checkpoint))) {
      errors.push("legacy.poumonWithoutProgress");
    }
    return errors;
  }

  function migrateLegacyV1(data, campaign) {
    const errors = validateLegacyV1(data);
    if (errors.length) return { ok: false, errors };
    let state;
    try {
      state = createCampaignHandoff(campaign);
    } catch (error) {
      return { ok: false, errors: ["campaign-handoff-required"] };
    }
    state.checkpoint = data.checkpoint;
    state.position = getDefaultPosition(data.checkpoint);
    state.ritualStep = data.ritualStep;
    state.capabilities = clone(data.capabilities);
    state.recoveredRelics = clone(data.recoveredRelics);
    state.completedRites = clone(data.completedRites);
    state.playTimeSeconds = data.playTimeSeconds;
    state.deaths = data.deaths;
    state.flags.chapelReliquaryActivated = data.flags.chapelReliquaryActivated;
    ["doors", "shortcuts", "lore", "dialoguesSeen"].forEach((key) => {
      Object.keys(data.world[key]).forEach((child) => { state.world[key][child] = data.world[key][child]; });
    });
    state.world.doors.monasteryGate = true;

    const rank = {
      entrance: 0,
      scriptorium: 1,
      "catacombs-exit": 3,
      "bell-tower-base": 4,
      "arena-door": 5,
      "after-rite": 7,
      "after-reward": 8
    };
    const level = rank[data.checkpoint];
    const lung = state.recoveredRelics.includes("poumon-de-cire");
    const rewarded = state.capabilities.run;
    const set = (flag, value = true) => { state.flags[flag] = value; };
    const dialogue = (id, value = true) => { state.world.dialoguesSeen[id] = value; };
    const lore = (id, value = true) => { state.world.lore[id] = value; };
    if (level >= 1 || lung || state.ritualStep === 2) {
      set("bellsWarningSeen"); dialogue("bells-warning");
      set("elianorMet"); dialogue("elianor-intro");
    }
    if (level >= 3 || lung || state.ritualStep === 2) {
      set("royalBookRead"); set("originalBookRead"); set("archivesDialogueSeen"); set("archivesSolved");
      lore("royalBook"); lore("originalBook"); dialogue("elianor-archives");
      set("catacombsCrossed"); set("catacombsExitOpen");
    }
    if (level >= 4 || lung || state.ritualStep === 2) set("westTowerCrossed");
    if (level >= 5 || lung || state.ritualStep === 2) {
      set("bossIntroSeen"); dialogue("elianor-bell-door");
    }
    if (lung || state.ritualStep === 2 || state.flags.chapelReliquaryActivated) {
      set("bossDefeated"); set("lungCarried");
      if (!state.recoveredRelics.includes("poumon-de-cire")) state.recoveredRelics.push("poumon-de-cire");
    }
    if (state.ritualStep === 2 || rewarded) {
      set("chapelReliquaryActivated"); set("riteCompleted");
      if (!state.completedRites.includes("souffle")) state.completedRites.push("souffle");
      state.ritualStep = 2;
    }
    if (rewarded) set("rewardReceived");

    const migratedErrors = validateSaveData(state);
    if (migratedErrors.length) return { ok: false, errors: migratedErrors.map((error) => "migration." + error) };
    return { ok: true, state, migrated: true, requiresCampaign: true };
  }

  function migrateLegacyV2(data) {
    if (!isPlainObject(data) || data.version !== CONTENT.saveVersion) {
      return { ok: false, errors: validateSaveData(data) };
    }
    const state = clone(data);
    if (isPlainObject(state.flags)) {
      if (hasOwn(state.flags, "waxKey") && typeof state.flags.waxKey !== "boolean") {
        return { ok: false, errors: ["flags.waxKey"] };
      }
      delete state.flags.waxKey;
    }
    if (isPlainObject(state.world) && isPlainObject(state.world.doors)) {
      state.world.doors.monasteryGate = true;
    }
    const errors = validateSaveData(state);
    if (errors.length) return { ok: false, errors: errors.map((error) => "migration." + error) };
    return { ok: true, state, migrated: true, requiresCampaign: false, migration: "v2-sans-clef-porte-ouverte" };
  }

  function deserializeProgression(text, campaign) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      return { ok: false, errors: ["invalid-json"] };
    }
    if (isPlainObject(data) && data.version === 1) return migrateLegacyV1(data, campaign);
    const needsV2Migration = isPlainObject(data) && data.version === CONTENT.saveVersion && (
      (isPlainObject(data.flags) && hasOwn(data.flags, "waxKey")) ||
      (isPlainObject(data.world) && isPlainObject(data.world.doors) && data.world.doors.monasteryGate !== true)
    );
    if (needsV2Migration) return migrateLegacyV2(data);
    const errors = validateSaveData(data);
    if (errors.length) return { ok: false, errors };
    return { ok: true, state: clone(data), migrated: false };
  }

  function isActive(item, progression) {
    if (!item) return false;
    if (item.requiresFlag && !progression.flags[item.requiresFlag]) return false;
    if (item.hiddenIfFlag && progression.flags[item.hiddenIfFlag]) return false;
    if (item.requiresCapability && !progression.capabilities[item.requiresCapability]) return false;
    if (item.requiresDoor && !progression.world.doors[item.requiresDoor]) return false;
    if (item.hiddenIfDoor && progression.world.doors[item.hiddenIfDoor]) return false;
    if (item.optionalBridge && progression.world.world.optionalBridgeCollapsed) return false;
    return true;
  }

  function floorHeightAt(floor, x, z) {
    if (Math.abs(x - floor.x) > floor.w / 2 + EPSILON || Math.abs(z - floor.z) > floor.d / 2 + EPSILON) return null;
    if (!floor.ramp) return floor.y;
    const ramp = floor.ramp;
    const axis = ramp.axis || "z";
    const size = axis === "x" ? floor.w : floor.d;
    const center = axis === "x" ? floor.x : floor.z;
    const coordinate = axis === "x" ? x : z;
    const ratio = Math.max(0, Math.min(1, (coordinate - (center - size / 2)) / size));
    const fromY = finite(ramp.fromY) ? ramp.fromY : floor.y;
    const toY = finite(ramp.toY) ? ramp.toY : floor.y;
    const directed = ramp.reverse ? 1 - ratio : ratio;
    return fromY + (toY - fromY) * directed;
  }

  function getFloorHeight(zone, x, z, progression, maximumY = Infinity) {
    let best = null;
    (zone.floors || []).forEach((floor) => {
      if (!isActive(floor, progression)) return;
      const height = floorHeightAt(floor, x, z);
      if (height === null || height > maximumY + EPSILON) return;
      if (best === null || height > best.height) best = { height, floor };
    });
    return best;
  }

  function resolveCircleAgainstWall(position, wall, radius) {
    const minX = wall.x - wall.w / 2;
    const maxX = wall.x + wall.w / 2;
    const minZ = wall.z - wall.d / 2;
    const maxZ = wall.z + wall.d / 2;
    const closestX = Math.max(minX, Math.min(maxX, position.x));
    const closestZ = Math.max(minZ, Math.min(maxZ, position.z));
    let dx = position.x - closestX;
    let dz = position.z - closestZ;
    let distance = Math.hypot(dx, dz);
    if (distance >= radius - EPSILON) return false;
    if (distance <= EPSILON) {
      const pushes = [
        { axis: "x", value: minX - radius, cost: Math.abs(position.x - (minX - radius)) },
        { axis: "x", value: maxX + radius, cost: Math.abs(position.x - (maxX + radius)) },
        { axis: "z", value: minZ - radius, cost: Math.abs(position.z - (minZ - radius)) },
        { axis: "z", value: maxZ + radius, cost: Math.abs(position.z - (maxZ + radius)) }
      ].sort((a, b) => a.cost - b.cost);
      position[pushes[0].axis] = pushes[0].value;
      return true;
    }
    const push = radius - distance;
    position.x += (dx / distance) * push;
    position.z += (dz / distance) * push;
    return true;
  }

  function resolveHorizontal(zone, position, dx, dz, radius, progression) {
    const next = { x: position.x + dx, y: position.y, z: position.z + dz };
    let wallContact = false;
    for (let iteration = 0; iteration < 3; iteration += 1) {
      let collided = false;
      (zone.walls || []).forEach((wall) => {
        if (!isActive(wall, progression)) return;
        const baseY = finite(wall.y) ? wall.y : zone.levelY || 0;
        const height = finite(wall.h) ? wall.h : 4;
        if (next.y + CONTENT.player.height <= baseY + EPSILON || next.y >= baseY + height - EPSILON) return;
        if (resolveCircleAgainstWall(next, wall, radius)) {
          collided = true;
          wallContact = true;
        }
      });
      if (!collided) break;
    }
    return { x: next.x, z: next.z, wallContact };
  }

  function createPlayer(progression, spawn) {
    assertValidProgression(progression);
    const point = spawn ? copySpawn(spawn) : getRespawn(progression);
    return {
      position: { x: point.x, y: point.y, z: point.z },
      yaw: point.yaw || 0,
      verticalVelocity: 0,
      grounded: true,
      lastSupportFloorId: null,
      wallContact: false,
      coyoteRemaining: CONTENT.jump.coyoteTime,
      jumpBufferRemaining: 0,
      airJumpsUsed: 0,
      dash: {
        remaining: 0,
        cooldown: 0,
        invulnerabilityRemaining: 0,
        direction: { x: 0, z: -1 },
        distanceCompleted: 0
      },
      hp: CONTENT.entry.maxHp,
      maxHp: CONTENT.entry.maxHp,
      flasks: CONTENT.entry.flasks,
      healing: { active: false, elapsed: 0 },
      invulnerabilityRemaining: 0,
      stepDistance: 0,
      distanceMoved: 0,
      fallReported: false
    };
  }

  function pressJump(player) {
    player.jumpBufferRemaining = CONTENT.jump.inputBuffer;
  }

  function requestHeal(player) {
    if (player.hp >= player.maxHp) return { ok: false, reason: "full-hp", flaskConserved: true };
    if (player.flasks <= 0) return { ok: false, reason: "empty" };
    if (player.healing.active || player.dash.remaining > 0) return { ok: false, reason: "busy" };
    player.flasks -= 1;
    player.healing.active = true;
    player.healing.elapsed = 0;
    return { ok: true, duration: CONTENT.player.healDuration, flasks: player.flasks };
  }

  function applyDamage(player, amount, options = {}) {
    if (!finite(amount) || amount < 0) throw new TypeError("Dégâts invalides.");
    const dashingInvulnerable = player.dash.invulnerabilityRemaining > 0;
    if (player.invulnerabilityRemaining > 0 || dashingInvulnerable || player.hp <= 0 || options.ignoreInvulnerability !== true && options.invulnerable) {
      return { ok: false, accepted: false, reason: "invulnerable" };
    }
    const wasHealing = player.healing.active;
    player.healing.active = false;
    player.healing.elapsed = 0;
    player.hp = Math.max(0, player.hp - amount);
    player.invulnerabilityRemaining = CONTENT.player.hurtInvulnerability;
    const events = [{ type: "damage", amount, hp: player.hp }];
    if (wasHealing) events.push({ type: "healInterrupt", flaskLost: true });
    if (player.hp <= 0) events.push({ type: "death" });
    return { ok: true, accepted: true, amount, hp: player.hp, events };
  }

  function getSwordHits(origin, yaw, targets) {
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const minimumDot = Math.cos((CONTENT.player.swordArcDegrees * Math.PI / 180) / 2);
    return targets.filter((target) => {
      if (target.disabled || target.hp === 0) return false;
      const dx = target.x - origin.x;
      const dz = target.z - origin.z;
      const distance = Math.hypot(dx, dz);
      if (distance > CONTENT.player.swordRange + (target.radius || 0) || distance <= EPSILON) return distance <= EPSILON;
      const dot = (dx * forwardX + dz * forwardZ) / distance;
      const targetCenterY = target.y + (target.height || 1.7) / 2;
      const originCenterY = origin.y + 1;
      return dot >= minimumDot && Math.abs(targetCenterY - originCenterY) <= 1.8;
    }).sort((a, b) => {
      const da = Math.hypot(a.x - origin.x, a.z - origin.z);
      const db = Math.hypot(b.x - origin.x, b.z - origin.z);
      return da - db;
    });
  }

  function stepPlayerOnce(player, input, zone, progression, delta) {
    const events = [];
    const capabilities = progression.capabilities;
    const wasGrounded = player.grounded;
    if (player.grounded) {
      const currentSupport = getFloorHeight(zone, player.position.x, player.position.z, progression, player.position.y + CONTENT.player.stepHeight);
      if (currentSupport && Math.abs(currentSupport.height - player.position.y) <= CONTENT.player.stepHeight + EPSILON) {
        player.lastSupportFloorId = currentSupport.floor.id;
      }
    }
    player.dash.cooldown = Math.max(0, player.dash.cooldown - delta);
    player.dash.invulnerabilityRemaining = Math.max(0, player.dash.invulnerabilityRemaining - delta);
    player.invulnerabilityRemaining = Math.max(0, player.invulnerabilityRemaining - delta);
    player.jumpBufferRemaining = Math.max(0, player.jumpBufferRemaining - delta);
    if (input.jumpPressed) pressJump(player);

    if (input.healPressed) {
      const heal = requestHeal(player);
      if (heal.ok) events.push({ type: "healStart", duration: CONTENT.player.healDuration });
      else events.push({ type: "healRejected", reason: heal.reason, flaskConserved: heal.flaskConserved !== false });
    }

    if (player.healing.active) {
      player.healing.elapsed += delta;
      if (player.healing.elapsed + EPSILON >= CONTENT.player.healDuration) {
        player.healing.active = false;
        player.healing.elapsed = 0;
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + CONTENT.player.healAmount);
        events.push({ type: "healEnd", amount: player.hp - before, hp: player.hp });
      }
    }

    if (input.dashPressed && capabilities.dash && player.dash.cooldown <= 0 && player.dash.remaining <= 0 && !player.healing.active) {
      let moveX = input.moveX;
      let moveZ = input.moveZ;
      if (!finite(moveX) && !finite(moveZ)) {
        const forward = finite(input.forward) ? input.forward : 0;
        const right = finite(input.right) ? input.right : 0;
        const yaw = finite(input.yaw) ? input.yaw : player.yaw;
        moveX = -Math.sin(yaw) * forward + Math.cos(yaw) * right;
        moveZ = -Math.cos(yaw) * forward - Math.sin(yaw) * right;
      } else {
        moveX = finite(moveX) ? moveX : 0;
        moveZ = finite(moveZ) ? moveZ : 0;
      }
      const direction = normalizeDashDirection(moveX, moveZ, finite(input.yaw) ? input.yaw : player.yaw);
      player.dash.remaining = CONTENT.dash.duration;
      player.dash.cooldown = CONTENT.dash.totalCooldown;
      player.dash.invulnerabilityRemaining = CONTENT.dash.invulnerability;
      player.dash.direction = { x: direction.x, z: direction.z };
      player.dash.distanceCompleted = 0;
      player.invulnerabilityRemaining = Math.max(player.invulnerabilityRemaining, CONTENT.dash.invulnerability);
      events.push({ type: "dash", distance: CONTENT.dash.distance, duration: CONTENT.dash.duration, invulnerability: CONTENT.dash.invulnerability, inputLength: direction.inputLength });
    } else if (input.dashPressed) {
      events.push({ type: "dashRejected", reason: !capabilities.dash ? "locked" : player.healing.active ? "healing" : "cooldown" });
    }

    let jumpStarted = false;
    if (player.jumpBufferRemaining > 0 && player.dash.remaining <= 0) {
      if (player.grounded || player.coyoteRemaining > 0) {
        jumpStarted = true;
        player.verticalVelocity = CONTENT.jump.simpleImpulse;
        player.grounded = false;
        player.coyoteRemaining = 0;
        player.jumpBufferRemaining = 0;
        player.airJumpsUsed = 0;
        player.position.y += 0.001;
        events.push({ type: "jump", kind: "simple", impulse: CONTENT.jump.simpleImpulse, floorId: player.lastSupportFloorId });
      } else if (capabilities.doubleJump && player.airJumpsUsed < CONTENT.jump.maxAirJumps) {
        jumpStarted = true;
        player.verticalVelocity = CONTENT.jump.doubleImpulse;
        player.airJumpsUsed += 1;
        player.jumpBufferRemaining = 0;
        events.push({ type: "jump", kind: "double", impulse: CONTENT.jump.doubleImpulse, airJumpsUsed: player.airJumpsUsed });
      }
    }

    const oldX = player.position.x;
    const oldZ = player.position.z;
    const oldY = player.position.y;
    let dx = 0;
    let dz = 0;
    if (player.dash.remaining > 0) {
      const dashStep = Math.min(delta, player.dash.remaining);
      const distance = (CONTENT.dash.distance / CONTENT.dash.duration) * dashStep;
      dx = player.dash.direction.x * distance;
      dz = player.dash.direction.z * distance;
      player.dash.remaining = Math.max(0, player.dash.remaining - dashStep);
      player.dash.distanceCompleted += distance;
      player.verticalVelocity = 0;
    } else {
      let moveX = input.moveX;
      let moveZ = input.moveZ;
      if (!finite(moveX) && !finite(moveZ)) {
        const forward = finite(input.forward) ? input.forward : 0;
        const right = finite(input.right) ? input.right : 0;
        const yaw = finite(input.yaw) ? input.yaw : player.yaw;
        moveX = -Math.sin(yaw) * forward + Math.cos(yaw) * right;
        moveZ = -Math.cos(yaw) * forward - Math.sin(yaw) * right;
      } else {
        moveX = finite(moveX) ? moveX : 0;
        moveZ = finite(moveZ) ? moveZ : 0;
      }
      const velocity = getMoveVelocity(capabilities, moveX, moveZ, input.speedMultiplier);
      let multiplier = 1;
      if (player.healing.active) multiplier *= 0.35;
      if (input.attacking) multiplier *= 0.55;
      dx = velocity.x * multiplier * delta;
      dz = velocity.z * multiplier * delta;
    }

    const horizontal = resolveHorizontal(zone, player.position, dx, dz, CONTENT.player.radius, progression);
    player.position.x = horizontal.x;
    player.position.z = horizontal.z;
    player.wallContact = horizontal.wallContact;
    const actualDistance = Math.hypot(player.position.x - oldX, player.position.z - oldZ);
    player.distanceMoved += actualDistance;
    player.stepDistance += actualDistance;
    if (player.stepDistance >= 1.45) {
      player.stepDistance -= 1.45;
      events.push({ type: "step", surface: zone.surface || "stone", distance: 1.45 });
    }

    if (player.dash.remaining > 0) {
      player.grounded = false;
      player.coyoteRemaining = 0;
    } else {
      player.verticalVelocity -= CONTENT.physics.gravity * delta;
      let nextY = player.position.y + player.verticalVelocity * delta;
      const maximumSupportY = oldY + (wasGrounded ? CONTENT.player.stepHeight : 0.05);
      const support = getFloorHeight(zone, player.position.x, player.position.z, progression, maximumSupportY);
      if (support && player.verticalVelocity <= 0 && nextY <= support.height + EPSILON && support.height >= nextY - CONTENT.player.stepHeight - EPSILON) {
        player.position.y = support.height;
        player.verticalVelocity = 0;
        player.grounded = true;
        player.coyoteRemaining = CONTENT.jump.coyoteTime;
        player.airJumpsUsed = 0;
        player.lastSupportFloorId = support.floor.id;
        if (!wasGrounded) events.push({ type: "landed", y: support.height, floorId: support.floor.id });
      } else if (wasGrounded && player.verticalVelocity <= 0 && support && Math.abs(support.height - oldY) <= CONTENT.player.stepHeight + EPSILON) {
        player.position.y = support.height;
        player.verticalVelocity = 0;
        player.grounded = true;
        player.coyoteRemaining = CONTENT.jump.coyoteTime;
        player.airJumpsUsed = 0;
        player.lastSupportFloorId = support.floor.id;
      } else {
        player.position.y = nextY;
        player.grounded = false;
        if (wasGrounded && !jumpStarted) player.coyoteRemaining = CONTENT.jump.coyoteTime;
        else player.coyoteRemaining = Math.max(0, player.coyoteRemaining - delta);
      }
    }

    const killY = finite(zone.killY) ? zone.killY : (zone.levelY || 0) - CONTENT.physics.fallMargin;
    if (player.position.y < killY && !player.fallReported) {
      player.fallReported = true;
      events.push({ type: "fall", y: player.position.y, killY });
    }
    return events;
  }

  function stepPlayer(player, input, zone, progression, delta) {
    validDelta(delta);
    if (delta === 0) return [];
    const count = Math.max(1, Math.ceil(delta / CONTENT.player.maxStep));
    const step = delta / count;
    const events = [];
    for (let index = 0; index < count; index += 1) {
      const subInput = index === 0 ? input : Object.assign({}, input, { jumpPressed: false, dashPressed: false, healPressed: false });
      events.push(...stepPlayerOnce(player, subInput, zone, progression, step));
      if (events.some((event) => event.type === "fall" || event.type === "death")) break;
    }
    return events;
  }

  return Object.freeze({
    normalizeMoveInput,
    normalizeDashDirection,
    getMoveVelocity,
    createDefaultWorld,
    createDefaultFlags,
    getDefaultPosition,
    createInitialProgression,
    createCampaignHandoff,
    normalizeCampaignHandoff,
    validateSaveData,
    validateLegacyV1,
    assertValidProgression,
    migrateLegacyV1,
    setCheckpoint,
    getRespawn,
    setDoor,
    completeDialogue,
    readLore,
    openEastGalleryShortcut,
    setStoryFlag,
    setStoryFlags,
    setWorldFlag,
    recoverRelic,
    activateChapelReliquary,
    completeSouffleRite,
    unlockMission2Reward,
    completeMission,
    addPlayTime,
    recordDeath,
    toSaveData,
    serializeProgression,
    deserializeProgression,
    defaultRuntimeSave,
    validateRuntimeSave,
    serializeSession,
    deserializeSession,
    isActive,
    floorHeightAt,
    getFloorHeight,
    resolveHorizontal,
    createPlayer,
    pressJump,
    requestHeal,
    applyDamage,
    getSwordHits,
    stepPlayer
  });
});
