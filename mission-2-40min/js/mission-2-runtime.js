// Runtime jouable de la mission 2. La position aux pieds et la santé sont
// autoritaires ici ; le menu ne fait que convertir les positions aux yeux.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./mission-2-content.js"),
      require("./mission-2-core.js"),
      require("./mission-2-world.js"),
      require("./mission-2-simulation.js")
    );
  } else {
    root.GalliaMission2Runtime = factory(
      root.GalliaMission2Content,
      root.GalliaMission2Core,
      root.GalliaMission2World,
      root.GalliaMission2Simulation
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT, CORE, WORLD, SIM) {
  "use strict";

  const EYE_HEIGHT = CONTENT.player.eyeHeight;
  const TUTORIAL_RUN_DISTANCE = 3;
  const POSITION_REJECTION_DISTANCE = 0.75;
  const LORE_EXCERPTS = Object.freeze({
    royalBook: Object.freeze({
      title: "Version royale",
      text: "« purification »"
    }),
    originalBook: Object.freeze({
      title: "Version originale",
      text: "« couronnement »"
    })
  });

  function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function copyPoint(point) {
    return { x: point.x, y: point.y, z: point.z };
  }

  function page(title, text, speaker) {
    return { title, text, speaker: speaker || "" };
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(finite(seconds) ? seconds : 0));
    const minutes = Math.floor(safe / 60);
    return String(minutes).padStart(2, "0") + ":" + String(safe % 60).padStart(2, "0");
  }

  function createMission2Runtime(scene, camera, options = {}) {
    const storageProvided = Object.prototype.hasOwnProperty.call(options, "storage");
    const storage = options.storage === undefined ? null : options.storage;
    const assets = options.assets || null;
    const audio = options.audio || null;
    const isAttacking = typeof options.isAttacking === "function" ? options.isAttacking : () => false;
    const simulationEnabled = options.simulationEnabled !== false;
    let progression = null;
    let player = null;
    let zoneId = CONTENT.entry.zone;
    let enemiesByZone = {};
    let groupClocks = {};
    let boss = null;
    let events = [];
    let initialized = false;
    let active = false;
    let jumpLatch = false;
    let dashRequested = false;
    let attackCooldown = 0;
    let saveElapsed = 0;
    let finalTouchRemaining = 0;
    let pendingDialogues = new Set();
    let tutorial = freshTutorial();
    let lastPositionRejection = -Infinity;
    let elapsed = 0;

    function freshTutorial() {
      return {
        runDistance: 0,
        simpleJump: false,
        doubleJump: false,
        dashSinceSimple: false,
        landing: false
      };
    }

    function emit(type, data = {}) {
      const event = Object.assign({ type }, data);
      events.push(event);
      if (assets && typeof assets.handleEvent === "function") assets.handleEvent(event);
      if (audio && typeof audio.handleEvent === "function") audio.handleEvent(event);
      return event;
    }

    function withoutType(event) {
      const data = Object.assign({}, event);
      delete data.type;
      return data;
    }

    function drainEvents() {
      const drained = events;
      events = [];
      return drained;
    }

    function getZone() {
      return WORLD.getZone(zoneId);
    }

    function getEyePosition() {
      if (!player) return { x: 0, y: EYE_HEIGHT, z: 0 };
      return {
        x: player.position.x,
        y: player.position.y + EYE_HEIGHT,
        z: player.position.z
      };
    }

    function getSpawnValue(spawn) {
      return {
        x: spawn.x,
        y: spawn.y + EYE_HEIGHT,
        z: spawn.z,
        yaw: spawn.yaw || 0,
        pitch: 0,
        zone: spawn.zone || zoneId
      };
    }

    function rejectExternalPosition(position) {
      if (!player || !position || !finite(position.x) || !finite(position.y) || !finite(position.z)) return;
      const expected = getEyePosition();
      const distance = Math.hypot(position.x - expected.x, position.y - expected.y, position.z - expected.z);
      if (distance <= POSITION_REJECTION_DISTANCE || elapsed - lastPositionRejection < 0.5) return;
      lastPositionRejection = elapsed;
      emit("positionRejected", { distance, expected, received: copyPoint(position) });
    }

    function getStorage() {
      if (storageProvided) return storage;
      try {
        return typeof localStorage !== "undefined" ? localStorage : null;
      } catch (error) {
        return null;
      }
    }

    function save() {
      if (!progression || !player) return { ok: false, reason: "not-initialized", message: "MISSION 2 NON INITIALISÉE" };
      if (player.hp <= 0) return { ok: false, reason: "dead", message: "SAUVEGARDE IMPOSSIBLE PENDANT LA MORT" };
      try {
        const serialized = CORE.serializeSession(progression, {
          version: 1,
          hp: player.hp,
          maxHp: player.maxHp,
          flasks: player.flasks
        });
        const target = getStorage();
        if (target) target.setItem(CONTENT.storageKeys.progression, serialized);
        saveElapsed = 0;
        return { ok: true, serialized };
      } catch (error) {
        emit("saveError", { message: error.message });
        return { ok: false, reason: "save", message: error.message };
      }
    }

    function hasSave() {
      const target = getStorage();
      if (!target) return false;
      try {
        const text = target.getItem(CONTENT.storageKeys.progression);
        if (!text) return false;
        return CORE.deserializeSession(text, null).ok === true;
      } catch (error) {
        return false;
      }
    }

    function mutate(mutation, saveAfter = true) {
      if (!progression) return { ok: false, reason: "not-initialized" };
      const result = mutation(progression);
      if (!result || result.ok === false) {
        emit("progressionRejected", { result: result || { ok: false, reason: "unknown" } });
        return result || { ok: false, reason: "unknown" };
      }
      if (saveAfter) save();
      return result;
    }

    function createEncounterStates() {
      enemiesByZone = {};
      groupClocks = {};
      WORLD.ZONE_ORDER.forEach((id) => {
        enemiesByZone[id] = SIM.createEnemies(WORLD.getZone(id));
        groupClocks[id] = SIM.createGroupClock();
      });
      boss = SIM.createBossState(WORLD.getZone("arena"));
      if (progression.flags.bossDefeated) {
        boss.hp = 0;
        boss.dead = true;
        boss.state = "dead";
        boss.resonators.forEach((resonator) => {
          resonator.active = false;
          resonator.hp = 0;
        });
      }
    }

    function initialize(nextProgression, spawn, runtimeSave = null) {
      progression = nextProgression;
      CORE.assertValidProgression(progression);
      zoneId = progression.position.zone;
      player = CORE.createPlayer(progression, spawn || progression.position);
      if (runtimeSave) {
        const runtimeErrors = CORE.validateRuntimeSave(runtimeSave);
        if (runtimeErrors.length) throw new Error("Runtime de sauvegarde invalide : " + runtimeErrors.join(", "));
        player.hp = runtimeSave.hp;
        player.maxHp = runtimeSave.maxHp;
        player.flasks = runtimeSave.flasks;
      }
      createEncounterStates();
      initialized = true;
      jumpLatch = false;
      dashRequested = false;
      attackCooldown = 0;
      tutorial = freshTutorial();
      pendingDialogues = new Set();
      finalTouchRemaining = 0;
      elapsed = 0;
      saveElapsed = 0;
      events = [];
      if (zoneId === "arena" && progression.flags.bossIntroSeen && !progression.flags.bossDefeated) {
        handleSimulationEvents(SIM.startBoss(boss));
      }
      syncAssets(0, 0);
      return getSpawnValue(player.position);
    }

    function reset(campaign) {
      const handoff = CORE.normalizeCampaignHandoff(campaign);
      const next = handoff.progression;
      return initialize(next, next.position, handoff.runtime);
    }

    function load(text, campaign = null) {
      const result = CORE.deserializeSession(text, campaign);
      if (!result.ok) return result;
      if (result.migrated && !campaign) return { ok: false, errors: ["campaign-handoff-required"] };
      const spawn = CORE.getRespawn(result.state);
      result.state.position = Object.assign({}, spawn);
      initialize(result.state, spawn, result.runtime);
      return {
        ok: true,
        migrated: Boolean(result.migrated),
        runtimeMigrated: Boolean(result.runtimeMigrated),
        runtimeMigration: result.runtimeMigration || null,
        spawn: getSpawnValue(player.position),
        hp: player.hp,
        maxHp: player.maxHp,
        flasks: player.flasks
      };
    }

    function setActive(value) {
      active = Boolean(value);
      if (assets && typeof assets.setActive === "function") assets.setActive(active);
      if (audio && typeof audio.setActive === "function") audio.setActive(active);
      if (!active) clearRequestedActions();
    }

    function ensureAudio() {
      if (audio && typeof audio.ensure === "function") return audio.ensure();
      return false;
    }

    function setSoundEnabled(enabled) {
      if (audio && typeof audio.setEnabled === "function") audio.setEnabled(Boolean(enabled));
    }

    function currentEnemies() {
      return enemiesByZone[zoneId] || [];
    }

    function allTargets() {
      const targets = currentEnemies().filter((enemy) => !enemy.dead).map((enemy) => Object.assign({}, enemy, { kind: "enemy", ref: enemy }));
      if (zoneId === "arena" && boss && !boss.dead && boss.state !== "dormant") {
        SIM.getBossTargets(boss).forEach((target) => targets.push(target));
        boss.adds.filter((enemy) => !enemy.dead).forEach((enemy) => {
          targets.push(Object.assign({}, enemy, { kind: "enemy", ref: enemy }));
        });
      }
      return targets;
    }

    function findEnemy(id) {
      const normal = currentEnemies().find((enemy) => enemy.id === id);
      if (normal) return normal;
      return boss ? boss.adds.find((enemy) => enemy.id === id) : null;
    }

    function applyPlayerDamage(amount, source) {
      if (!player || player.hp <= 0) return null;
      const result = CORE.applyDamage(player, amount);
      if (!result.ok || !result.accepted) {
        if (result.reason === "invulnerable") emit("damageEvaded", { source: source || "damage", dashing: isDashing() });
        return result;
      }
      emit("playerDamage", {
        amount: result.amount,
        hp: result.hp,
        maxHp: player.maxHp,
        source: source || "damage"
      });
      result.events.forEach((event) => {
        if (event.type === "healInterrupt") emit("healInterrupt", event);
        if (event.type === "death") emit("playerDeath", { hp: 0 });
      });
      return result;
    }

    function handleSimulationEvents(simulationEvents) {
      simulationEvents.forEach((event) => {
        emit(event.type, withoutType(event));
        if ((event.type === "enemyAttack" || event.type === "bossAttack") && event.hit) {
          applyPlayerDamage(event.amount, event.type + ":" + (event.enemyId || event.attackType || "boss"));
        }
        if (event.type === "bossDefeated") {
          mutate((state) => CORE.setStoryFlag(state, "bossDefeated", true));
          emit("message", { text: "CHŒUR ÉCORCHÉ VAINCU · RÉCUPÈRE LE POUMON DE CIRE", duration: 2.4 });
        }
        if (event.type === "bridgeCollapse") {
          mutate((state) => CORE.setWorldFlag(state, "optionalBridgeCollapsed", true));
        }
      });
    }

    function supportFloorId() {
      if (!player) return null;
      const support = CORE.getFloorHeight(getZone(), player.position.x, player.position.z, progression, player.position.y + 0.55);
      return support ? support.floor.id : null;
    }

    function completeTutorialIfReady(floorId) {
      if (zoneId !== "exitGallery" || progression.flags.rewardTutorialComplete) return;
      if (floorId !== "exit-gallery-landing") return;
      if (tutorial.runDistance < TUTORIAL_RUN_DISTANCE || !tutorial.simpleJump || !tutorial.doubleJump || tutorial.dashSinceSimple) return;
      const result = mutate((state) => CORE.setStoryFlag(state, "rewardTutorialComplete", true));
      if (!result.ok) return;
      tutorial.landing = true;
      emit("tutorialComplete", {
        runDistance: tutorial.runDistance,
        simpleJump: true,
        doubleJump: true,
        dashUsed: false,
        message: "COURSE ET DOUBLE SAUT VALIDÉS · ELIANOR VOUS ATTEND"
      });
    }

    function emitZone(spawn) {
      const zone = WORLD.getZone(spawn.zone || zoneId);
      emit("zone", {
        zone: zone.id,
        title: zone.title,
        x: spawn.x,
        y: spawn.y + EYE_HEIGHT,
        z: spawn.z,
        yaw: spawn.yaw || 0,
        pitch: 0
      });
    }

    function recoverFromFall(fallEvent) {
      const spawn = CORE.getRespawn(progression);
      const carriedHp = player.hp;
      const carriedMaxHp = player.maxHp;
      const carriedFlasks = player.flasks;
      zoneId = spawn.zone;
      player = CORE.createPlayer(progression, spawn);
      player.hp = carriedHp;
      player.maxHp = carriedMaxHp;
      player.flasks = carriedFlasks;
      tutorial = freshTutorial();
      jumpLatch = false;
      dashRequested = false;
      attackCooldown = 0;
      finalTouchRemaining = 0;
      emitZone(spawn);
      emit("fallRecovered", {
        zone: zoneId,
        x: spawn.x,
        y: spawn.y + EYE_HEIGHT,
        z: spawn.z,
        yaw: spawn.yaw || 0,
        fromY: fallEvent.y,
        killY: fallEvent.killY,
        hp: player.hp,
        maxHp: player.maxHp,
        flasks: player.flasks,
        fiole: player.flasks,
        deaths: progression.deaths
      });
      save();
      syncAssets(0, elapsed);
    }

    function handleCoreEvents(coreEvents, moveContext) {
      let recoveredFall = false;
      coreEvents.forEach((event) => {
        if (recoveredFall) return;
        if (event.type === "fall") {
          recoveredFall = true;
          recoverFromFall(event);
          return;
        }
        emit(event.type, withoutType(event));
        if (event.type === "dash" && zoneId === "exitGallery" && !progression.flags.rewardTutorialComplete) {
          tutorial = freshTutorial();
          tutorial.dashSinceSimple = true;
        }
        if (event.type === "jump" && zoneId === "exitGallery" && !progression.flags.rewardTutorialComplete) {
          if (event.kind === "simple" && tutorial.runDistance >= TUTORIAL_RUN_DISTANCE && event.floorId === "exit-gallery-runway") {
            tutorial.simpleJump = true;
            tutorial.doubleJump = false;
            tutorial.dashSinceSimple = false;
          } else if (event.kind === "double" && tutorial.simpleJump && !tutorial.dashSinceSimple) {
            tutorial.doubleJump = true;
          }
        }
        if (event.type === "landed") {
          if (event.floorId === "exit-gallery-runway" && zoneId === "exitGallery" && !progression.flags.rewardTutorialComplete) {
            tutorial.simpleJump = false;
            tutorial.doubleJump = false;
            tutorial.dashSinceSimple = false;
          }
          completeTutorialIfReady(event.floorId);
        }
      });

      if (recoveredFall) return false;
      if (moveContext && zoneId === "exitGallery" && progression.flags.rewardReceived && !progression.flags.rewardTutorialComplete) {
        const actual = moveContext.actualDistance;
        const dashed = moveContext.dashed;
        const support = moveContext.supportFloorId;
        if (!dashed && actual > 0.00001 && moveContext.inputActive && player.grounded && support === "exit-gallery-runway" && moveContext.speedMultiplier === 1) {
          if (tutorial.dashSinceSimple) {
            tutorial.simpleJump = false;
            tutorial.doubleJump = false;
            tutorial.dashSinceSimple = false;
          }
          tutorial.runDistance = Math.min(TUTORIAL_RUN_DISTANCE, tutorial.runDistance + actual);
        }
      }
      return true;
    }

    function insideBounds(position, bounds) {
      return position.x >= bounds.minX && position.x <= bounds.maxX
        && position.y >= bounds.minY && position.y <= bounds.maxY
        && position.z >= bounds.minZ && position.z <= bounds.maxZ;
    }

    function getDialogue(id) {
      const lines = CONTENT.dialogues[id];
      if (!lines) return null;
      const pages = lines.map((line) => page(line.speaker, line.text, line.speaker));
      return { id, pages };
    }

    function processTriggers() {
      if (!player || player.hp <= 0) return;
      const zone = getZone();
      (zone.triggers || []).forEach((trigger) => {
        if (trigger.id === "reward-tutorial-complete") return;
        if (!insideBounds(player.position, trigger.bounds)) return;
        if (trigger.grounded && !player.grounded) return;
        if (trigger.requiresNotFlag && progression.flags[trigger.requiresNotFlag]) return;
        if (trigger.action === "dialogue") {
          if (pendingDialogues.has(trigger.dialogueId) || progression.world.dialoguesSeen[trigger.dialogueId]) return;
          const value = getDialogue(trigger.dialogueId);
          if (!value) return;
          pendingDialogues.add(trigger.dialogueId);
          emit("dialogueRequest", { value });
          return;
        }
        if (trigger.action === "setFlag") {
          const result = mutate((state) => CORE.setStoryFlag(state, trigger.flag, true));
          if (result.ok) emit("message", { text: trigger.message || trigger.flag, duration: 1.8, triggerId: trigger.id });
        } else if (trigger.action === "setFlags") {
          const result = mutate((state) => CORE.setStoryFlags(state, trigger.flags, true));
          if (result.ok) emit("message", { text: trigger.message || trigger.flags.join(" · "), duration: 1.8, triggerId: trigger.id });
        }
      });
    }

    function movePlayer(position, yaw, keys = {}, step = 0, dialogue = false, analog = null, speedMultiplier = 1) {
      if (!initialized || !player) return position;
      rejectExternalPosition(position);
      if (finite(yaw)) player.yaw = yaw;
      const safeStep = finite(step) && step > 0 ? Math.min(step, 0.25) : 0;
      const space = Boolean(keys.Space);
      const jumpPressed = space && !jumpLatch;
      jumpLatch = space;
      if (safeStep <= 0 || dialogue || player.hp <= 0 || active === false) {
        syncAssets(0, elapsed);
        return getEyePosition();
      }

      let moveX;
      let moveZ;
      let forward;
      let right;
      let inputActive = false;
      if (analog && finite(analog.x) && finite(analog.y) && Math.hypot(analog.x, analog.y) > 0.0001) {
        const forwardAnalog = -analog.y;
        const rightAnalog = analog.x;
        moveX = -Math.sin(player.yaw) * forwardAnalog + Math.cos(player.yaw) * rightAnalog;
        moveZ = -Math.cos(player.yaw) * forwardAnalog - Math.sin(player.yaw) * rightAnalog;
        inputActive = true;
      } else {
        forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        right = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        inputActive = forward !== 0 || right !== 0;
      }
      const multiplier = finite(speedMultiplier) && speedMultiplier >= 0 ? speedMultiplier : 1;
      const input = {
        yaw: player.yaw,
        forward,
        right,
        moveX,
        moveZ,
        jumpPressed,
        dashPressed: dashRequested,
        healPressed: false,
        attacking: Boolean(isAttacking()),
        speedMultiplier: multiplier
      };
      dashRequested = false;
      const old = copyPoint(player.position);
      const dashBefore = player.dash.remaining;
      const coreEvents = CORE.stepPlayer(player, input, getZone(), progression, safeStep);
      const dashed = dashBefore > 0 || player.dash.remaining > 0 || coreEvents.some((event) => event.type === "dash");
      const triggersAllowed = handleCoreEvents(coreEvents, {
        actualDistance: Math.hypot(player.position.x - old.x, player.position.z - old.z),
        dashed,
        inputActive,
        supportFloorId: supportFloorId(),
        speedMultiplier: multiplier
      });
      if (triggersAllowed) processTriggers();
      syncAssets(safeStep, elapsed);
      return getEyePosition();
    }

    function update(step, time, context = {}) {
      if (!initialized) return drainEvents();
      const safeStep = finite(step) && step > 0 ? Math.min(step, 0.25) : 0;
      elapsed = finite(time) ? time : elapsed + safeStep;
      if (finalTouchRemaining > 0 && context.active) finalTouchRemaining = Math.max(0, finalTouchRemaining - safeStep);
      if (safeStep > 0 && context.active !== false && active && player.hp > 0) {
        let remaining = safeStep;
        while (remaining > 0) {
          const delta = Math.min(0.05, remaining);
          remaining -= delta;
          attackCooldown = Math.max(0, attackCooldown - delta);
          mutate((state) => CORE.addPlayTime(state, delta), false);
          saveElapsed += delta;
          const simulationContext = {
            zone: getZone(),
            player: player.position,
            progression,
            groupClock: groupClocks[zoneId] || (groupClocks[zoneId] = SIM.createGroupClock())
          };
          if (simulationEnabled) {
            handleSimulationEvents(SIM.updateEnemies(currentEnemies(), delta, simulationContext));
            if (zoneId === "arena" && boss && !boss.dead && boss.state !== "dormant") {
              handleSimulationEvents(SIM.updateBoss(boss, delta, simulationContext));
            }
          }
          processTriggers();
          if (player.hp <= 0) break;
        }
        if (saveElapsed >= 5) save();
      }
      if (audio && typeof audio.update === "function") {
        audio.update(elapsed, context.mode || (context.active ? "playing" : "paused"), {
          zone: zoneId,
          active: context.active !== false && active,
          dialogue: Boolean(context.dialogueOpen),
          outdoor: context.outdoor === undefined ? Boolean(getZone().outdoor) : Boolean(context.outdoor),
          bossActive: Boolean(zoneId === "arena" && boss && !boss.dead && boss.state !== "dormant"),
          threat: getThreatLevel()
        });
      }
      syncAssets(safeStep, elapsed);
      return drainEvents();
    }

    function syncAssets(step, time) {
      if (!assets || typeof assets.sync !== "function" || !initialized) return;
      assets.sync({
        zoneId,
        progression,
        player,
        enemies: currentEnemies(),
        boss: zoneId === "arena" ? boss : null,
        camera,
        finalTouch: finalTouchRemaining > 0,
        tutorial
      }, step, time);
    }

    function getNearestInteraction(position, view = null, expectedId = null) {
      if (!initialized) return null;
      rejectExternalPosition(position);
      const yaw = view && finite(view.yaw) ? view.yaw : player.yaw;
      const pitch = view && finite(view.pitch) ? view.pitch : 0;
      let nearest = WORLD.getNearestInteraction(getZone(), progression, player.position, yaw, pitch);
      if (expectedId !== null && expectedId !== undefined) {
        const zone = getZone();
        const expected = (zone.targets || []).find((target) => target.id === expectedId);
        if (!expected || !WORLD.isTargetVisible(expected, progression)) return null;
        const dx = expected.x - player.position.x;
        const dz = expected.z - player.position.z;
        const dy = expected.aimY - (player.position.y + EYE_HEIGHT);
        const horizontalDistance = Math.hypot(dx, dz);
        const distance = Math.hypot(dx, dy, dz);
        const forwardX = -Math.sin(yaw) * Math.cos(pitch);
        const forwardY = Math.sin(pitch);
        const forwardZ = -Math.cos(yaw) * Math.cos(pitch);
        const dot = distance <= 0.0001 ? 1 : (dx * forwardX + dy * forwardY + dz * forwardZ) / distance;
        if (horizontalDistance > CONTENT.player.interactionRange + (expected.radius || 0) || dot < CONTENT.player.interactionAimCosine) return null;
        nearest = { target: expected, horizontalDistance, dot, lockedReason: WORLD.getTargetLockReason(expected, progression) };
      }
      if (!nearest) return null;
      const target = nearest.target;
      let lockedReason = nearest.lockedReason;
      if (target.action === "openGate" && !progression.flags.waxKey) lockedReason = "LA ROUTE DU MONASTÈRE RESTE FERMÉE";
      return {
        target,
        id: target.id,
        label: target.label,
        distance: nearest.horizontalDistance,
        horizontalDistance: nearest.horizontalDistance,
        aimDot: nearest.dot,
        radius: target.radius || 0.35,
        accessX: target.x,
        accessZ: target.z,
        position: [target.x, target.aimY, target.z],
        locked: Boolean(lockedReason),
        lockedReason,
        done: Boolean(target.hideAfterFlag && progression.flags[target.hideAfterFlag]),
        automatic: false
      };
    }

    function transition(target, arrival) {
      const zone = WORLD.getZone(target.zone);
      const spawn = Object.assign({}, zone.entrySpawn, arrival || target.arrival || {});
      const carriedHp = player ? player.hp : CONTENT.entry.maxHp;
      const carriedFlasks = player ? player.flasks : CONTENT.entry.flasks;
      spawn.zone = target.zone;
      zoneId = target.zone;
      player = CORE.createPlayer(progression, spawn);
      player.hp = carriedHp;
      player.flasks = carriedFlasks;
      tutorial = freshTutorial();
      jumpLatch = false;
      dashRequested = false;
      let arenaStarted = false;
      if (target.zone === "arena" && !progression.flags.bossDefeated) {
        boss = SIM.createBossState(WORLD.getZone("arena"));
        const intro = mutate((state) => CORE.setStoryFlag(state, "bossIntroSeen", true), false);
        arenaStarted = intro.ok;
      }
      emitZone(spawn);
      if (target.checkpoint) {
        const checkpointPosition = Object.assign({}, spawn);
        if (target.checkpointZone) checkpointPosition.zone = target.checkpointZone;
        const result = mutate((state) => CORE.setCheckpoint(state, target.checkpoint, checkpointPosition));
        if (result.ok) {
          player.hp = player.maxHp;
          player.flasks = CONTENT.entry.flasks;
          emit("checkpoint", checkpointEvent(result.checkpoint));
        }
      }
      if (arenaStarted) handleSimulationEvents(SIM.startBoss(boss));
      save();
      syncAssets(0, elapsed);
      return {
        id: target.dialogueId || null,
        pages: target.pages || [],
        teleport: true,
        x: spawn.x,
        y: spawn.y + EYE_HEIGHT,
        z: spawn.z,
        yaw: spawn.yaw || 0,
        pitch: 0,
        zone: target.zone
      };
    }

    function checkpointEvent(id) {
      return {
        id,
        maxHp: player ? player.maxHp : CONTENT.entry.maxHp,
        hp: player ? player.hp : CONTENT.entry.maxHp,
        fiole: player ? player.flasks : CONTENT.entry.flasks,
        flasks: player ? player.flasks : CONTENT.entry.flasks
      };
    }

    function setCheckpoint(id, position) {
      const point = position || Object.assign({ zone: zoneId }, player.position, { yaw: player.yaw });
      const result = mutate((state) => CORE.setCheckpoint(state, id, point));
      if (result.ok) {
        player.hp = player.maxHp;
        player.flasks = CONTENT.entry.flasks;
        emit("checkpoint", checkpointEvent(id));
        save();
      }
      return result;
    }

    function interact(position, view = null, expectedId = null) {
      const nearest = getNearestInteraction(position, view, expectedId);
      if (!nearest) return null;
      const target = nearest.target;
      if (nearest.locked) return { id: target.id, locked: true, message: nearest.lockedReason };

      if (target.action === "enterArena") {
        const door = mutate((state) => CORE.setDoor(state, "arenaDoor", true));
        if (!door.ok) return { id: target.id, locked: true, message: "LA PORTE DE L’ARÈNE RESTE FERMÉE" };
        emit("doorOpen", { id: "arenaDoor" });
        return transition({ zone: "arena", checkpoint: "arena-door" });
      }
      if (target.action === "transition") {
        if (target.door) {
          const door = mutate((state) => CORE.setDoor(state, target.door, true));
          if (!door.ok) return { id: target.id, locked: true, message: "LA PORTE RESTE FERMÉE" };
          emit("doorOpen", { id: target.door });
        }
        return transition(target);
      }
      if (target.action === "openGate") {
        const result = mutate((state) => CORE.setDoor(state, "monasteryGate", true));
        if (!result.ok) return { id: target.id, locked: true, message: "LA ROUTE DU MONASTÈRE RESTE FERMÉE" };
        emit("gateOpen", { id: target.id });
        return { id: "monastery-gate-message", pages: [page("Porte du monastère", "[ la clef de cire tourne. La porte s’ouvre ]")] };
      }
      if (target.action === "elianorScriptorium") {
        if (!progression.flags.elianorMet) return getDialogue("elianor-intro");
        return {
          id: "elianor-choices",
          title: "Elianor",
          text: "",
          choices: CONTENT.dialogueChoices.map((choice) => ({ id: choice.id, label: choice.label, dialogueId: choice.dialogueId }))
        };
      }
      if (target.action === "dialogue") {
        if (target.dialogueId === "elianor-after-rite") finalTouchRemaining = 8;
        return getDialogue(target.dialogueId);
      }
      if (target.action === "readLore") {
        const result = mutate((state) => CORE.readLore(state, target.loreId));
        if (!result.ok) return { id: target.id, locked: true, message: "LECTURE IMPOSSIBLE" };
        emit("loreRead", { id: target.loreId, excerptOnly: true });
        const excerpt = LORE_EXCERPTS[target.loreId];
        return { id: target.id + "-excerpt", pages: excerpt ? [page(excerpt.title, excerpt.text)] : [] };
      }
      if (target.action === "recoverLung") {
        const result = mutate((state) => CORE.recoverRelic(state, "poumon-de-cire"));
        if (!result.ok) return { id: target.id, locked: true, message: "LA RELIQUE RESTE HORS DE PORTÉE" };
        emit("relic", { relic: "Poumon de cire", conservedInInventory: true });
        return { id: "lung-recovered", pages: [page("Poumon de cire", "[ la relique rejoint le Cœur de cendre dans l’inventaire ]")] };
      }
      if (target.action === "reliquary") {
        const result = mutate((state) => CORE.activateChapelReliquary(state));
        if (!result.ok) return { id: target.id, locked: true, message: "LE RELIQUAIRE RESTE MUET" };
        emit("relicDeposit", { relic: "Poumon de cire", removedFromInventory: false, conservedInInventory: true });
        return {
          id: "rite-formula",
          pages: [
            page("Reliquaire", "[ le Poumon demeure dans l’inventaire. Son empreinte reste dans le reliquaire ]"),
            page("Formule du Souffle", CONTENT.reward.formula)
          ]
        };
      }
      if (target.action === "unlockReward") {
        const result = mutate((state) => CORE.unlockMission2Reward(state));
        if (!result.ok) return { id: target.id, locked: true, message: "LE COURANT D’AIR RESTE INSUFFISANT" };
        const checkpoint = setCheckpoint(CONTENT.reward.rewardCheckpoint, Object.assign({ zone: zoneId }, player.position, { yaw: player.yaw }));
        if (!checkpoint.ok) return { id: target.id, locked: true, message: "CHECKPOINT IMPOSSIBLE" };
        emit("reward", {
          ability: "Course et double saut",
          capabilities: CONTENT.reward.capabilities.slice(),
          message: "COURSE ET DOUBLE SAUT DÉBLOQUÉS",
          maxHp: player.maxHp,
          heal: 0,
          hp: player.hp
        });
        return { id: "mission-2-reward", pages: [page("Souffle acquis", "[ tu peux maintenant courir et effectuer un second saut en l’air ]")] };
      }
      if (target.action === "refill") {
        player.hp = player.maxHp;
        player.flasks = CONTENT.entry.flasks;
        emit("checkpoint", checkpointEvent(target.id));
        save();
        return { id: target.id + "-refill", pages: [page("Fioles", "[ les deux fioles sont remplies. La vie est restaurée ]")] };
      }
      if (target.action === "shortcut") {
        const result = mutate((state) => CORE.openEastGalleryShortcut(state));
        if (!result.ok) return { id: target.id, locked: true, message: "LE RACCOURCI RESTE FERMÉ" };
        emit("puzzleSolved", { id: target.id, optional: true });
        return transition({ zone: target.arrival.zone, arrival: target.arrival, checkpoint: null }, target.arrival);
      }
      if (target.action === "completeMission") {
        const result = mutate((state) => CORE.completeMission(state));
        if (!result.ok) return { id: target.id, locked: true, message: "LA ROUTE RESTE FERMÉE" };
        const message = result.nextObjective || WORLD.getObjective(progression, "exitGallery");
        emit("complete", Object.assign(getStats(), { message, ending: result.ending }));
        return { id: "mission-2-complete", pages: [page("Fin de la candidate", message)] };
      }
      return { id: target.id, locked: true, message: "ACTION NON DISPONIBLE" };
    }

    function chooseDialogue(choiceId) {
      if (!initialized || zoneId !== "scriptorium" || !progression.flags.elianorMet) return null;
      const choice = CONTENT.dialogueChoices.find((item) => item.id === choiceId);
      if (!choice) return null;
      return getDialogue(choice.dialogueId);
    }

    function completeDialogue(id) {
      if (!initialized || !id) return { ok: false, reason: "dialogue" };
      pendingDialogues.delete(id);
      if (id === "rite-formula") {
        if (progression.flags.riteCompleted) return { ok: true, repeatable: false };
        const result = mutate((state) => CORE.completeSouffleRite(state));
        if (!result.ok) return result;
        emit("riteCompleted", { formula: CONTENT.reward.formula, conservedRelics: progression.recoveredRelics.slice() });
        const checkpoint = setCheckpoint(CONTENT.reward.riteCheckpoint, Object.assign({ zone: zoneId }, player.position, { yaw: player.yaw }));
        if (!checkpoint.ok) return checkpoint;
        save();
        return result;
      }
      if (!CONTENT.worldKeys.dialoguesSeen.includes(id)) return { ok: true, ignored: true };
      const result = mutate((state) => CORE.completeDialogue(state, id));
      if (!result.ok) return result;
      if (id === "elianor-intro") {
        const checkpoint = setCheckpoint("scriptorium", Object.assign({ zone: zoneId }, player.position, { yaw: player.yaw }));
        if (!checkpoint.ok) return checkpoint;
      }
      if (id === "elianor-after-rite") finalTouchRemaining = 8;
      emit("dialogueComplete", { id, repeatable: Boolean(result.repeatable) });
      save();
      return result;
    }

    function cancelDialogue(id) {
      pendingDialogues.delete(id);
    }

    function playerAttack(position, yaw) {
      if (!initialized || player.hp <= 0 || attackCooldown > 0.000001 || player.dash.remaining > 0) return { hit: false, reason: "cooldown" };
      rejectExternalPosition(position);
      attackCooldown = CONTENT.player.swordInterval;
      const attackYaw = finite(yaw) ? yaw : player.yaw;
      player.yaw = attackYaw;
      emit("playerAttack", { yaw: attackYaw, damage: CONTENT.player.swordDamage });
      const hits = CORE.getSwordHits(player.position, attackYaw, allTargets());
      let confirmed = 0;
      hits.forEach((hit) => {
        if (hit.kind === "enemy") {
          const enemy = hit.ref || findEnemy(hit.id);
          if (!enemy) return;
          handleSimulationEvents(SIM.damageEnemy(enemy, CONTENT.player.swordDamage));
          confirmed += 1;
        } else {
          const before = events.length;
          handleSimulationEvents(SIM.damageBoss(boss, { id: hit.id, kind: hit.kind, amount: CONTENT.player.swordDamage }));
          if (events.slice(before).some((event) => event.confirmed === true)) confirmed += 1;
        }
      });
      return { hit: confirmed > 0, hits: hits.map((hit) => hit.id), confirmed };
    }

    function queueDash() {
      if (!initialized) return { ok: false, reason: "not-initialized", message: "MISSION 2 NON INITIALISÉE" };
      if (player.hp <= 0) return { ok: false, reason: "dead", message: "PAS DE CENDRE INDISPONIBLE PENDANT LA MORT" };
      dashRequested = true;
      return { ok: true, message: "PAS DE CENDRE DEMANDÉ" };
    }

    function requestHeal() {
      if (!initialized) return { ok: false, reason: "not-initialized", message: "MISSION 2 NON INITIALISÉE" };
      if (player.hp <= 0) return { ok: false, reason: "dead", message: "SOIN IMPOSSIBLE PENDANT LA MORT" };
      const result = CORE.requestHeal(player);
      const message = result.ok
        ? "SOIN EN COURS · TU RESTES VULNÉRABLE"
        : result.reason === "full-hp"
          ? "VIE DÉJÀ MAXIMALE · FIOLE CONSERVÉE"
          : result.reason === "empty"
            ? "AUCUNE FIOLE DISPONIBLE"
            : "SOIN IMPOSSIBLE PENDANT CETTE ACTION";
      const response = Object.assign({}, result, { message });
      if (result.ok) emit("healStart", { duration: result.duration, flasks: result.flasks, message });
      else emit("healRejected", { reason: result.reason, flaskConserved: result.flaskConserved !== false, message });
      return response;
    }

    function clearRequestedActions() {
      dashRequested = false;
      jumpLatch = false;
    }

    function respawn() {
      if (!initialized) return { x: 0, y: EYE_HEIGHT, z: 0, yaw: 0 };
      mutate((state) => CORE.recordDeath(state), false);
      const spawn = CORE.getRespawn(progression);
      zoneId = spawn.zone;
      player = CORE.createPlayer(progression, spawn);
      createEncounterStates();
      if (zoneId === "arena" && progression.flags.bossIntroSeen && !progression.flags.bossDefeated) {
        handleSimulationEvents(SIM.startBoss(boss));
      }
      tutorial = freshTutorial();
      jumpLatch = false;
      dashRequested = false;
      attackCooldown = 0;
      finalTouchRemaining = 0;
      emit("respawn", {
        zone: zoneId,
        x: spawn.x,
        y: spawn.y + EYE_HEIGHT,
        z: spawn.z,
        yaw: spawn.yaw || 0,
        maxHp: player.maxHp,
        hp: player.hp,
        fiole: player.flasks,
        flasks: player.flasks,
        deaths: progression.deaths
      });
      save();
      syncAssets(0, elapsed);
      return getSpawnValue(spawn);
    }

    function getMaxHp() {
      return player ? player.maxHp : CONTENT.entry.maxHp;
    }

    function getFioles() {
      return player ? player.flasks : CONTENT.entry.flasks;
    }

    function canTakeDamage() {
      return Boolean(player && player.hp > 0 && player.invulnerabilityRemaining <= 0 && player.dash.invulnerabilityRemaining <= 0);
    }

    function isDashing() {
      return Boolean(player && player.dash.remaining > 0);
    }

    function getThreatLevel() {
      if (!initialized) return 0;
      const enemies = currentEnemies().concat(zoneId === "arena" && boss ? boss.adds : []);
      const living = enemies.filter((enemy) => !enemy.dead);
      if (zoneId === "arena" && boss && !boss.dead && boss.state !== "dormant") return 1;
      if (!living.length) return 0;
      const nearest = living.reduce((best, enemy) => Math.min(best, Math.hypot(enemy.x - player.position.x, enemy.z - player.position.z)), Infinity);
      const aggro = living.some((enemy) => enemy.aggro);
      return Math.max(0, Math.min(1, (aggro ? 0.45 : 0.1) + (1 - Math.min(nearest, 12) / 12) * 0.55));
    }

    function getNearestTelegraph() {
      if (!initialized) return null;
      const candidates = currentEnemies().concat(zoneId === "arena" && boss ? boss.adds : []);
      let nearest = null;
      candidates.forEach((enemy) => {
        if (enemy.dead || enemy.state !== "telegraph") return;
        const distance = Math.hypot(enemy.x - player.position.x, enemy.z - player.position.z);
        if (!nearest || distance < nearest.distance) {
          nearest = {
            type: enemy.type === "chorister" ? "held-note" : enemy.type === "stalker" ? "stalker-leap" : "rodeur",
            label: enemy.attackType === "heal" ? "SOIN DU CHORISTE · INTERROMS-LE" : "ATTAQUE EN PRÉPARATION",
            distance,
            remaining: enemy.stateRemaining,
            x: enemy.x,
            y: enemy.y,
            z: enemy.z
          };
        }
      });
      if (zoneId === "arena" && boss && !boss.dead && boss.state === "windup") {
        const distance = Math.hypot(boss.x - player.position.x, boss.z - player.position.z);
        if (!nearest || distance < nearest.distance) {
          nearest = {
            type: boss.currentAttack ? boss.currentAttack.type : "wave",
            label: boss.currentAttack && boss.currentAttack.type === "wave" ? "TROIS NOTES · ONDE SONORE" : boss.currentAttack && boss.currentAttack.type === "lance" ? "NOTE COURTE · LANCES" : "CHŒUR · COURS",
            distance,
            remaining: boss.stateRemaining,
            x: boss.x,
            y: boss.y,
            z: boss.z
          };
        }
      }
      return nearest;
    }

    function getHudState(yaw = 0) {
      if (!initialized) return null;
      const requiredFlags = ["entranceCrossed", "elianorMet", "archivesSolved", "catacombsCrossed", "westTowerCrossed", "bossDefeated", "lungCarried", "riteCompleted", "rewardReceived", "rewardTutorialComplete", "elianorFinalSeen", "missionComplete"];
      // La lettre est conservée dans le format de sauvegarde pour compatibilité,
      // mais son texte canonique n’est pas fourni et sa prop n’est pas interactive.
      // Elle ne doit donc pas rendre le compteur HUD impossible à compléter.
      const optionalFlags = ["secretFound", "eastGalleryShortcut"];
      const required = requiredFlags.filter((flag) => progression.flags[flag]).length;
      const optional = optionalFlags.filter((flag) => progression.flags[flag]).length;
      const bossVisible = zoneId === "arena" && boss && !boss.dead && boss.state !== "dormant";
      const bossFightDuration = bossVisible || progression.flags.bossDefeated ? progression.playTimeSeconds : 0;
      const riteTime = progression.flags.riteCompleted ? progression.playTimeSeconds : 0;
      return {
        objective: WORLD.getObjective(progression, zoneId, boss),
        marker: CONTENT.title.toUpperCase() + " · " + getZone().title.toUpperCase(),
        activeTimeLabel: formatTime(progression.playTimeSeconds),
        bossFightDurationLabel: formatTime(bossFightDuration),
        riteTimeLabel: formatTime(riteTime),
        progress: { required, requiredTotal: requiredFlags.length, optional, optionalTotal: optionalFlags.length },
        fioles: player.flasks,
        healTimer: player.healing.active ? Math.max(0, CONTENT.player.healDuration - player.healing.elapsed) : 0,
        dashUnlocked: progression.capabilities.dash,
        dashCooldown: player.dash.cooldown,
        bossVisible: Boolean(bossVisible),
        bossPhase: boss ? boss.phase : 1,
        bossHp: boss ? boss.hp : 0,
        bossMaxHp: CONTENT.boss.maxHp,
        bossName: CONTENT.boss.name,
        stats: getStats().stats,
        yaw
      };
    }

    function getStats() {
      return {
        activeTime: progression ? progression.playTimeSeconds : 0,
        deaths: progression ? progression.deaths : 0,
        stats: {
          deaths: progression ? progression.deaths : 0,
          distance: player ? player.distanceMoved : 0,
          enemyKills: WORLD.ZONE_ORDER.reduce((count, id) => count + (enemiesByZone[id] || []).filter((enemy) => enemy.dead).length, 0) + (boss && boss.adds ? boss.adds.filter((enemy) => enemy.dead).length : 0),
          clues: progression ? Object.values(progression.world.lore).filter(Boolean).length : 0
        }
      };
    }

    function getState() {
      if (!initialized) return { zone: zoneId, flags: {}, player: { hidden: false }, boss: { state: "dormant" }, stats: { deaths: 0, distance: 0 } };
      return {
        missionId: CONTENT.id,
        zone: zoneId,
        zoneTitle: getZone().title,
        flags: progression.flags,
        world: progression.world,
        capabilities: progression.capabilities,
        recoveredRelics: progression.recoveredRelics,
        completedRites: progression.completedRites,
        checkpoint: progression.checkpoint,
        player: {
          position: copyPoint(player.position),
          eyePosition: getEyePosition(),
          yaw: player.yaw,
          hp: player.hp,
          maxHp: player.maxHp,
          flasks: player.flasks,
          hidden: false,
          grounded: player.grounded,
          verticalVelocity: player.verticalVelocity,
          airJumpsUsed: player.airJumpsUsed,
          dashing: isDashing()
        },
        boss: boss || { state: "dormant" },
        enemies: currentEnemies(),
        activeTime: progression.playTimeSeconds,
        stats: getStats().stats,
        tutorial: Object.assign({}, tutorial),
        finalTouch: finalTouchRemaining > 0
      };
    }

    function getTargetViews() {
      const views = new Map();
      if (!initialized) return views;
      (getZone().targets || []).forEach((target) => {
        views.set(target.id, {
          target,
          id: target.id,
          zone: zoneId,
          mesh: { visible: WORLD.isTargetVisible(target, progression), position: { x: target.x, y: target.aimY, z: target.z } }
        });
      });
      return views;
    }

    function getEnemyViews() {
      const views = new Map();
      if (!initialized) return views;
      const list = currentEnemies().concat(zoneId === "arena" && boss ? boss.adds : []);
      list.forEach((enemy) => {
        views.set(enemy.id, {
          id: enemy.id,
          zone: zoneId,
          state: enemy.state,
          hp: enemy.hp,
          maxHp: enemy.maxHp,
          radius: enemy.radius,
          width: enemy.radius * 2,
          height: enemy.height,
          forward: { x: -Math.sin(enemy.yaw || 0), z: -Math.cos(enemy.yaw || 0) },
          lockedForward: null,
          mesh: { visible: true, position: { x: enemy.x, y: enemy.y + enemy.height / 2, z: enemy.z } },
          definition: CONTENT.enemies[enemy.type],
          actor: enemy
        });
      });
      return views;
    }

    function getZoneGeometry() {
      const zone = getZone();
      return {
        rects: (zone.walls || []).map((wall) => ({ x: wall.x, z: wall.z, w: wall.w, d: wall.d, y: wall.y, h: wall.h, id: wall.id })),
        obstacles: [],
        walkableRects: (zone.floors || []).filter((floor) => !floor.ramp).map((floor) => ({ x: floor.x, z: floor.z, w: floor.w, d: floor.d, y: floor.y, id: floor.id })),
        floors: zone.floors || [],
        walls: zone.walls || []
      };
    }

    function getDevSnapshot() {
      return {
        state: getState(),
        zone: getZone(),
        targets: Array.from(getTargetViews().values()).filter((view) => view.mesh.visible).map((view) => ({
          id: view.id,
          label: view.target.label,
          x: view.target.x,
          y: view.target.aimY,
          z: view.target.z,
          radius: view.target.radius || 0.35,
          accessX: view.target.x,
          accessZ: view.target.z,
          automatic: false
        })),
        enemies: Array.from(getEnemyViews().values()).map((view) => ({
          id: view.id,
          living: view.hp > 0 && view.state !== "dead",
          x: view.actor.x,
          y: view.actor.y,
          z: view.actor.z,
          radius: view.radius,
          width: view.width,
          height: view.height,
          state: view.state,
          forward: view.forward,
          visible: true,
          actor: view.actor
        })),
        boss: boss,
        geometry: getZoneGeometry()
      };
    }

    function setHealth(value) {
      if (!player || !finite(value)) return false;
      player.hp = Math.max(0, Math.min(player.maxHp, value));
      if (player.hp <= 0) player.healing.active = false;
      return true;
    }

    function getAudioSurface() {
      return getZone().surface || "stone";
    }

    function isOutdoorZone(id) {
      return Boolean(WORLD.getZone(id || zoneId).outdoor);
    }

    function onLanternChanged(enabled) {
      if (assets && typeof assets.onLanternChanged === "function") assets.onLanternChanged(Boolean(enabled));
    }

    return Object.freeze({
      reset,
      load,
      hasSave,
      save,
      setActive,
      ensureAudio,
      setSoundEnabled,
      movePlayer,
      update,
      drainEvents,
      interact,
      chooseDialogue,
      completeDialogue,
      cancelDialogue,
      playerAttack,
      queueDash,
      requestHeal,
      clearRequestedActions,
      respawn,
      getNearestInteraction,
      getHudState,
      getState,
      getStats,
      getMaxHp,
      getFioles,
      canTakeDamage,
      isDashing,
      getThreatLevel,
      getNearestTelegraph,
      getTargetViews,
      getEnemyViews,
      getZoneGeometry,
      getDevSnapshot,
      setHealth,
      getAudioSurface,
      isOutdoorZone,
      onLanternChanged,
      getEyeHeight: () => EYE_HEIGHT,
      getEyePosition,
      getTutorial: () => Object.assign({}, tutorial),
      isInitialized: () => initialized
    });
  }

  return Object.freeze({
    createMission2Runtime,
    TUTORIAL_RUN_DISTANCE,
    LORE_EXCERPTS
  });
});
