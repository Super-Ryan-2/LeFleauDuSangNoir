// Noyau logique de la mission 2, utilisable par un script classique Three.js
// ou par Node. Les collisions, la gravité, le saut simple, le rendu, les ennemis
// et le boss sont volontairement hors de ce premier socle.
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

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function validDelta(value) {
    if (!Number.isFinite(value) || value < 0) throw new TypeError("Le pas de temps doit être fini et positif.");
    return value;
  }

  function isPlainObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function normalizeMoveInput(x, z) {
    const safeX = Number.isFinite(x) ? x : 0;
    const safeZ = Number.isFinite(z) ? z : 0;
    const rawLength = Math.hypot(safeX, safeZ);
    const length = Math.min(1, rawLength);
    if (rawLength <= EPSILON) return { x: 0, z: 0, length: 0, rawLength, active: false };
    const scale = length / rawLength;
    return { x: safeX * scale, z: safeZ * scale, length, rawLength, active: true };
  }

  function getMoveVelocity(capabilities, x, z) {
    const move = normalizeMoveInput(x, z);
    if (!move.active) return { x: 0, z: 0, speed: 0, active: false };
    const baseSpeed = capabilities && capabilities.run ? CONTENT.player.runSpeed : CONTENT.player.walkSpeed;
    const speed = baseSpeed * move.length;
    const scale = speed / move.rawLength;
    return {
      x: (Number.isFinite(x) ? x : 0) * scale,
      z: (Number.isFinite(z) ? z : 0) * scale,
      speed,
      active: true
    };
  }

  function createJumpState() {
    return {
      grounded: true,
      wallContact: false,
      coyoteRemaining: CONTENT.jump.coyoteTime,
      jumpBufferRemaining: 0,
      airJumpsUsed: 0,
      verticalVelocity: 0
    };
  }

  function pressJump(state) {
    if (!state || typeof state !== "object") throw new TypeError("État de saut invalide.");
    state.jumpBufferRemaining = CONTENT.jump.inputBuffer;
  }

  function updateJumpState(state, capabilities, contact, delta) {
    const step = validDelta(delta);
    if (!state || typeof state !== "object") throw new TypeError("État de saut invalide.");
    const wasGrounded = Boolean(state.grounded);
    const grounded = Boolean(contact && contact.grounded);
    const events = [];
    state.wallContact = Boolean(contact && contact.wallContact);

    if (grounded) {
      if (!wasGrounded) events.push({ type: "landed" });
      state.grounded = true;
      state.airJumpsUsed = 0;
      state.coyoteRemaining = CONTENT.jump.coyoteTime;
      state.verticalVelocity = 0;
    } else {
      if (wasGrounded) state.coyoteRemaining = CONTENT.jump.coyoteTime;
      state.grounded = false;
    }

    let jumpConsumed = false;
    if (state.jumpBufferRemaining > 0) {
      if (grounded || state.coyoteRemaining > 0) {
        // L'impulsion du saut simple n'est pas arbitraire : l'adaptateur physique
        // devra la fournir après l'arbitrage M2-04.
        events.push({ type: "jump", kind: "simple", impulse: null, physicsValueRequired: true });
        state.grounded = false;
        state.coyoteRemaining = 0;
        state.jumpBufferRemaining = 0;
        state.airJumpsUsed = 0;
        jumpConsumed = true;
      } else if (capabilities && capabilities.doubleJump && state.airJumpsUsed < CONTENT.jump.maxAirJumps) {
        state.verticalVelocity = CONTENT.jump.doubleImpulse;
        state.airJumpsUsed += 1;
        state.jumpBufferRemaining = 0;
        events.push({ type: "jump", kind: "double", impulse: CONTENT.jump.doubleImpulse });
        jumpConsumed = true;
      }
    }

    if (!jumpConsumed) {
      if (!grounded) state.coyoteRemaining = Math.max(0, state.coyoteRemaining - step);
      state.jumpBufferRemaining = Math.max(0, state.jumpBufferRemaining - step);
    }
    return events;
  }

  function createDashState() {
    return {
      remaining: 0,
      cooldown: 0,
      invulnerabilityRemaining: 0,
      direction: { x: 0, z: -1 },
      distanceCompleted: 0
    };
  }

  function startDash(state, capabilities, x, z) {
    if (!state || typeof state !== "object") throw new TypeError("État de dash invalide.");
    if (!capabilities || !capabilities.dash) return { ok: false, reason: "locked" };
    if (state.remaining > 0) return { ok: false, reason: "active" };
    if (state.cooldown > 0) return { ok: false, reason: "cooldown" };
    const direction = normalizeMoveInput(x, z);
    if (!direction.active) return { ok: false, reason: "direction" };
    state.remaining = CONTENT.dash.duration;
    state.cooldown = CONTENT.dash.totalCooldown;
    state.invulnerabilityRemaining = CONTENT.dash.invulnerability;
    const directionLength = Math.hypot(direction.x, direction.z);
    state.direction = { x: direction.x / directionLength, z: direction.z / directionLength };
    state.distanceCompleted = 0;
    return { ok: true };
  }

  function updateDash(state, delta) {
    const step = validDelta(delta);
    if (!state || typeof state !== "object") throw new TypeError("État de dash invalide.");
    const dashStep = Math.min(step, state.remaining);
    const distance = dashStep > 0 ? (CONTENT.dash.distance / CONTENT.dash.duration) * dashStep : 0;
    const dx = state.direction.x * distance;
    const dz = state.direction.z * distance;
    state.remaining = Math.max(0, state.remaining - dashStep);
    state.distanceCompleted += distance;
    state.cooldown = Math.max(0, state.cooldown - step);
    state.invulnerabilityRemaining = Math.max(0, state.invulnerabilityRemaining - step);
    return {
      dx,
      dz,
      distance,
      distanceCompleted: state.distanceCompleted,
      dashing: state.remaining > EPSILON,
      invulnerable: state.invulnerabilityRemaining > EPSILON,
      cooldown: state.cooldown
    };
  }

  function createInitialProgression() {
    return {
      version: CONTENT.saveVersion,
      missionId: CONTENT.id,
      checkpoint: CONTENT.entry.checkpoint,
      ritualStep: CONTENT.entry.ritualStep,
      capabilities: clone(CONTENT.entry.capabilities),
      recoveredRelics: clone(CONTENT.entry.recoveredRelics),
      completedRites: clone(CONTENT.entry.completedRites),
      flags: { waxKey: CONTENT.entry.waxKey, chapelReliquaryActivated: false },
      world: { doors: {}, shortcuts: {}, lore: {}, dialoguesSeen: {} },
      playTimeSeconds: 0,
      deaths: 0
    };
  }

  function validateStringArray(value, path, errors) {
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item)) {
      errors.push(path);
      return;
    }
    if (new Set(value).size !== value.length) errors.push(path + ".unique");
  }

  function validateBooleanDictionary(value, path, errors) {
    if (!isPlainObject(value)) {
      errors.push(path);
      return;
    }
    Object.keys(value).forEach((key) => {
      if (typeof value[key] !== "boolean") errors.push(path + "." + key);
    });
  }

  function validateSaveData(data) {
    const errors = [];
    if (!isPlainObject(data)) return ["save"];
    const allowed = ["version", "missionId", "checkpoint", "ritualStep", "capabilities", "recoveredRelics", "completedRites", "flags", "world", "playTimeSeconds", "deaths"];
    Object.keys(data).forEach((key) => { if (!allowed.includes(key)) errors.push("unknown." + key); });
    allowed.forEach((key) => { if (!Object.prototype.hasOwnProperty.call(data, key)) errors.push("missing." + key); });
    if (errors.length) return errors;

    if (data.version !== CONTENT.saveVersion) errors.push("version");
    if (data.missionId !== CONTENT.id) errors.push("missionId");
    if (!CONTENT.checkpoints.includes(data.checkpoint)) errors.push("checkpoint");
    if (!Number.isInteger(data.ritualStep) || data.ritualStep < 1 || data.ritualStep > CONTENT.reward.ritualStep) errors.push("ritualStep");

    if (!isPlainObject(data.capabilities)) {
      errors.push("capabilities");
    } else {
      const capabilityKeys = Object.keys(data.capabilities);
      ["dash", "run", "doubleJump"].forEach((key) => {
        if (typeof data.capabilities[key] !== "boolean") errors.push("capabilities." + key);
      });
      capabilityKeys.forEach((key) => { if (!["dash", "run", "doubleJump"].includes(key)) errors.push("capabilities.unknown." + key); });
      if (data.capabilities.dash !== true) errors.push("capabilities.dashRequired");
      if (data.capabilities.run !== data.capabilities.doubleJump) errors.push("capabilities.rewardPair");
      if (data.capabilities.run === true && data.ritualStep !== CONTENT.reward.ritualStep) errors.push("capabilities.rewardOrder");
    }

    validateStringArray(data.recoveredRelics, "recoveredRelics", errors);
    validateStringArray(data.completedRites, "completedRites", errors);
    if (Array.isArray(data.recoveredRelics) && !data.recoveredRelics.includes("coeur-de-cendre")) errors.push("recoveredRelics.entry");
    if (Array.isArray(data.completedRites)) {
      if (!data.completedRites.includes("sang")) errors.push("completedRites.entry");
      if (data.ritualStep === 2 && !data.completedRites.includes(CONTENT.reward.riteId)) errors.push("completedRites.souffle");
      if (data.ritualStep === 1 && data.completedRites.includes(CONTENT.reward.riteId)) errors.push("completedRites.order");
    }

    if (!isPlainObject(data.flags)) {
      errors.push("flags");
    } else {
      ["waxKey", "chapelReliquaryActivated"].forEach((key) => {
        if (typeof data.flags[key] !== "boolean") errors.push("flags." + key);
      });
      Object.keys(data.flags).forEach((key) => {
        if (!["waxKey", "chapelReliquaryActivated"].includes(key)) errors.push("flags.unknown." + key);
      });
    }

    if (!isPlainObject(data.world)) {
      errors.push("world");
    } else {
      const worldKeys = ["doors", "shortcuts", "lore", "dialoguesSeen"];
      worldKeys.forEach((key) => validateBooleanDictionary(data.world[key], "world." + key, errors));
      Object.keys(data.world).forEach((key) => { if (!worldKeys.includes(key)) errors.push("world.unknown." + key); });
    }

    if (!Number.isFinite(data.playTimeSeconds) || data.playTimeSeconds < 0) errors.push("playTimeSeconds");
    if (!Number.isInteger(data.deaths) || data.deaths < 0) errors.push("deaths");

    const lungRecovered = Array.isArray(data.recoveredRelics) && data.recoveredRelics.includes(CONTENT.reward.relicId);
    const reliquaryActive = isPlainObject(data.flags) && data.flags.chapelReliquaryActivated === true;
    if ((reliquaryActive || data.ritualStep === 2) && !lungRecovered) errors.push("recoveredRelics.poumonRequired");
    if (data.ritualStep === 2 && !reliquaryActive) errors.push("flags.reliquaryRequired");
    if (data.checkpoint === "after-rite" && data.ritualStep !== 2) errors.push("checkpoint.riteOrder");
    if (data.checkpoint === "after-reward") {
      if (data.ritualStep !== 2) errors.push("checkpoint.rewardRiteOrder");
      if (!isPlainObject(data.capabilities) || !data.capabilities.run || !data.capabilities.doubleJump) errors.push("checkpoint.rewardCapabilities");
    }
    return errors;
  }

  function assertValidProgression(state) {
    const errors = validateSaveData(state);
    if (errors.length) throw new Error("Progression invalide : " + errors.join(", "));
  }

  function recoverRelic(state, relicId) {
    assertValidProgression(state);
    if (typeof relicId !== "string" || !relicId) return { ok: false, reason: "relic-id" };
    const added = !state.recoveredRelics.includes(relicId);
    if (added) state.recoveredRelics.push(relicId);
    return { ok: true, added };
  }

  function activateChapelReliquary(state) {
    assertValidProgression(state);
    if (!state.recoveredRelics.includes(CONTENT.reward.relicId)) return { ok: false, reason: "relic-required" };
    state.flags.chapelReliquaryActivated = true;
    return { ok: true };
  }

  function completeSouffleRite(state) {
    assertValidProgression(state);
    if (state.ritualStep !== 1 || state.completedRites.includes(CONTENT.reward.riteId)) return { ok: false, reason: "rite-order" };
    if (!state.recoveredRelics.includes(CONTENT.reward.relicId)) return { ok: false, reason: "relic-required" };
    if (!state.flags.chapelReliquaryActivated) return { ok: false, reason: "reliquary-required" };
    state.completedRites.push(CONTENT.reward.riteId);
    state.ritualStep = CONTENT.reward.ritualStep;
    state.checkpoint = CONTENT.reward.riteCheckpoint;
    return { ok: true, formula: CONTENT.reward.formula };
  }

  function unlockMission2Reward(state) {
    assertValidProgression(state);
    if (state.ritualStep !== CONTENT.reward.ritualStep || !state.completedRites.includes(CONTENT.reward.riteId)) {
      return { ok: false, reason: "rite-required" };
    }
    CONTENT.reward.capabilities.forEach((key) => { state.capabilities[key] = true; });
    state.checkpoint = CONTENT.reward.rewardCheckpoint;
    return { ok: true, capabilities: clone(CONTENT.reward.capabilities) };
  }

  function setCheckpoint(state, checkpoint) {
    assertValidProgression(state);
    if (!CONTENT.checkpoints.includes(checkpoint)) return { ok: false, reason: "checkpoint" };
    if (checkpoint === "after-rite" && state.ritualStep !== 2) return { ok: false, reason: "rite-order" };
    if (checkpoint === "after-reward" && (state.ritualStep !== 2 || !state.capabilities.run || !state.capabilities.doubleJump)) {
      return { ok: false, reason: "reward-required" };
    }
    state.checkpoint = checkpoint;
    return { ok: true };
  }

  function addPlayTime(state, seconds) {
    assertValidProgression(state);
    validDelta(seconds);
    state.playTimeSeconds += seconds;
    return state.playTimeSeconds;
  }

  function recordDeath(state) {
    assertValidProgression(state);
    state.deaths += 1;
    return state.deaths;
  }

  function toSaveData(state) {
    assertValidProgression(state);
    return clone(state);
  }

  function serializeProgression(state) {
    return JSON.stringify(toSaveData(state));
  }

  function deserializeProgression(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      return { ok: false, errors: ["invalid-json"] };
    }
    const errors = validateSaveData(data);
    if (errors.length) return { ok: false, errors };
    return { ok: true, state: clone(data) };
  }

  return Object.freeze({
    normalizeMoveInput,
    getMoveVelocity,
    createJumpState,
    pressJump,
    updateJumpState,
    createDashState,
    startDash,
    updateDash,
    createInitialProgression,
    validateSaveData,
    recoverRelic,
    activateChapelReliquary,
    completeSouffleRite,
    unlockMission2Reward,
    setCheckpoint,
    addPlayTime,
    recordDeath,
    toSaveData,
    serializeProgression,
    deserializeProgression
  });
});
