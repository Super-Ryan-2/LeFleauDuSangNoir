// Adaptateur de campagne : une seule boucle menu, deux runtimes. La mission 1
// reste autoritaire jusqu'au relais canonique explicite vers la mission 2.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./mission-2-content.js"),
      require("./mission-2-core.js"),
      require("./mission-2-runtime.js"),
      require("./mission-2-assets.js"),
      require("./mission-2-audio.js")
    );
  } else {
    root.GalliaMission2Campaign = factory(
      root.GalliaMission2Content,
      root.GalliaMission2Core,
      root.GalliaMission2Runtime,
      root.GalliaMission2Assets,
      root.GalliaMission2Audio
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT, CORE, RUNTIME, ASSETS, AUDIO) {
  "use strict";

  function createCampaignController(options) {
    const mission1 = options.mission1;
    const scene = options.scene;
    const camera = options.camera;
    const storageProvided = Object.prototype.hasOwnProperty.call(options, "storage");
    const storage = options.storage;
    let activeId = "mission1";
    let runtime = null;
    let assets = null;
    let audio = null;
    let retainedHandoff = null;

    function getStorage() {
      if (storageProvided) return storage;
      try {
        return typeof localStorage !== "undefined" ? localStorage : null;
      } catch (error) {
        return null;
      }
    }

    function ensureRuntime() {
      if (runtime) return runtime;
      const audioOptions = {
        legacyAudio: options.legacyAudio || null,
        getListener: options.getListener || null,
        context: options.audioContext || null,
        contextFactory: options.contextFactory || null,
        enabled: typeof options.soundEnabled === "function" ? options.soundEnabled() !== false : options.soundEnabled !== false
      };
      assets = typeof options.assetsFactory === "function"
        ? options.assetsFactory(scene, camera, options.assetOptions || {})
        : ASSETS.createMission2Assets(scene, camera, options.assetOptions || {});
      audio = typeof options.audioFactory === "function"
        ? options.audioFactory(audioOptions)
        : AUDIO.createMission2Audio(audioOptions);
      runtime = RUNTIME.createMission2Runtime(scene, camera, {
        storage: getStorage(),
        assets,
        audio,
        isAttacking: options.isAttacking || null,
        simulationEnabled: options.simulationEnabled !== false
      });
      runtime.setActive(false);
      return runtime;
    }

    function isMission2() {
      return activeId === "mission2";
    }

    function ensureAudio() {
      if (!isMission2()) return false;
      return ensureRuntime().ensureAudio();
    }

    function active() {
      return isMission2() ? ensureRuntime() : mission1;
    }

    function currentMission1Runtime() {
      const state = mission1 && typeof mission1.getState === "function" ? mission1.getState() : {};
      const player = state && state.player ? state.player : {};
      const maxHp = Number.isFinite(player.maxHp)
        ? player.maxHp
        : (typeof mission1.getMaxHp === "function" ? mission1.getMaxHp() : CONTENT.entry.maxHp);
      const hp = Number.isFinite(player.hp)
        ? player.hp
        : (typeof mission1.getMaxHp === "function" ? mission1.getMaxHp() : maxHp);
      const flasks = Number.isFinite(player.flasks)
        ? player.flasks
        : Number.isFinite(player.fioles)
          ? player.fioles
          : (typeof mission1.getFioles === "function" ? mission1.getFioles() : CONTENT.entry.flasks);
      return { version: 1, hp, maxHp, flasks };
    }

    function cloneHandoff(handoff) {
      CORE.normalizeCampaignHandoff(handoff);
      return JSON.parse(JSON.stringify(handoff));
    }

    function rememberHandoff(handoff) {
      const copy = cloneHandoff(handoff);
      retainedHandoff = copy;
      const target = getStorage();
      if (target) {
        try {
          target.setItem(CONTENT.storageKeys.campaign, JSON.stringify(copy));
        } catch (error) {
          // Le relais en mémoire reste utilisable si le stockage est indisponible.
        }
      }
      return cloneHandoff(copy);
    }

    function readRememberedHandoff() {
      if (retainedHandoff) return cloneHandoff(retainedHandoff);
      const target = getStorage();
      if (!target) return null;
      try {
        const text = target.getItem(CONTENT.storageKeys.campaign);
        if (!text) return null;
        retainedHandoff = cloneHandoff(JSON.parse(text));
        return cloneHandoff(retainedHandoff);
      } catch (error) {
        retainedHandoff = null;
        return null;
      }
    }

    function currentMission1Handoff() {
      if (!mission1 || typeof mission1.getCampaignHandoff !== "function") return null;
      try {
        return cloneHandoff(mission1.getCampaignHandoff(currentMission1Runtime()));
      } catch (error) {
        return null;
      }
    }

    function entryHandoff() {
      return cloneHandoff({
        progression: {
          version: 2,
          mission1Complete: true,
          riteDone: CONTENT.entry.completedRites.includes("sang"),
          dashUnlocked: CONTENT.entry.capabilities.dash === true,
          waxKey: CONTENT.entry.waxKey === true,
          maxHp: CONTENT.entry.maxHp,
          recoveredRelics: [...CONTENT.entry.recoveredRelics],
          completedRites: [...CONTENT.entry.completedRites],
          monasteryGateOpen: false
        },
        runtime: CORE.defaultRuntimeSave()
      });
    }

    function handoffForRestart(allowEntryFallback) {
      const remembered = readRememberedHandoff();
      if (remembered) return remembered;
      const current = currentMission1Handoff();
      if (current) {
        retainedHandoff = current;
        return cloneHandoff(current);
      }
      return allowEntryFallback ? entryHandoff() : null;
    }

    function restartEnvelope(handoff) {
      const enveloped = handoff && typeof handoff === "object" && (
        Object.prototype.hasOwnProperty.call(handoff, "progression") ||
        Object.prototype.hasOwnProperty.call(handoff, "runtime")
      );
      const progression = enveloped ? handoff.progression : handoff;
      const maxHp = progression.maxHp;
      return {
        progression: JSON.parse(JSON.stringify(progression)),
        runtime: { version: 1, hp: maxHp, maxHp, flasks: CONTENT.entry.flasks }
      };
    }

    function startMission2(runtimeSave = null) {
      const instance = ensureRuntime();
      if (typeof mission1.getCampaignHandoff !== "function") throw new Error("Le relais de la mission 1 n’est pas disponible.");
      const handoff = cloneHandoff(mission1.getCampaignHandoff(runtimeSave || currentMission1Runtime()));
      const spawn = instance.reset(handoff);
      rememberHandoff(handoff);
      if (typeof mission1.setActive === "function") mission1.setActive(false);
      activeId = "mission2";
      instance.setActive(true);
      instance.drainEvents();
      return spawn;
    }

    function restartMission2() {
      const instance = ensureRuntime();
      const handoff = handoffForRestart(isMission2());
      if (!handoff) throw new Error("Le relais de la mission 1 est requis avant le premier démarrage de la mission 2.");
      const spawn = instance.reset(restartEnvelope(handoff));
      rememberHandoff(handoff);
      if (typeof mission1.setActive === "function") mission1.setActive(false);
      activeId = "mission2";
      instance.setActive(true);
      instance.drainEvents();
      return spawn;
    }

    function hasSave() {
      const target = getStorage();
      if (!target) return false;
      try {
        const text = target.getItem(CONTENT.storageKeys.progression);
        return Boolean(text && CORE.deserializeSession(text, null).ok);
      } catch (error) {
        return false;
      }
    }

    function loadMission2() {
      const target = getStorage();
      if (!target) return { ok: false, errors: ["storage-unavailable"] };
      const text = target.getItem(CONTENT.storageKeys.progression);
      if (!text) return { ok: false, errors: ["save-missing"] };
      const instance = ensureRuntime();
      const result = instance.load(text, null);
      if (!result.ok) return result;
      rememberHandoff(handoffForRestart(true));
      if (typeof mission1.setActive === "function") mission1.setActive(false);
      activeId = "mission2";
      instance.setActive(true);
      instance.drainEvents();
      return result;
    }

    function reset() {
      if (runtime) runtime.setActive(false);
      activeId = "mission1";
      if (typeof mission1.setActive === "function") mission1.setActive(true);
      return mission1.reset();
    }

    function setActive(value) {
      const enabled = Boolean(value);
      if (runtime) runtime.setActive(isMission2() && enabled);
      if (mission1 && typeof mission1.setActive === "function") mission1.setActive(!isMission2() && enabled);
    }

    function mapEvent(event) {
      const position = {
        x: event.x,
        y: event.y,
        z: event.z
      };
      switch (event.type) {
        case "playerDamage":
          return Object.assign({ type: "mission2PlayerHit", damage: event.amount, hp: event.hp, maxHp: event.maxHp, source: event.source }, position);
        case "playerDeath":
          return { type: "mission2PlayerDeath", hp: 0, cause: event.cause || "damage" };
        case "fallRecovered":
          return Object.assign({}, event, { type: "mission2FallRecovered" });
        case "damageEvaded":
          return { type: "message", text: event.dashing ? "PAS DE CENDRE · ATTAQUE ÉVITÉE" : "ATTAQUE ÉVITÉE", duration: 0.65 };
        case "enemyAlert":
          return Object.assign({ type: "alert", id: event.enemyId }, position);
        case "enemyTelegraph":
        case "enemyLeapStart":
          return Object.assign({ type: "telegraph", id: event.enemyId, attackType: event.attackType }, position);
        case "enemyAttack":
          return Object.assign({ type: "attack", id: event.enemyId, attackType: event.attackType }, position);
        case "bossInspiration":
          return Object.assign({ type: "mission2BossSignal", attackType: event.attackType, signal: event.signal }, position);
        case "bossAttack":
          return Object.assign({ type: "bossStrike", attackType: event.attackType }, position);
        case "enemyHit":
          return Object.assign({ type: "hit", id: event.enemyId, damage: event.amount, hp: event.hp, bloodStage: event.blackBloodStage }, position);
        case "enemyDeath":
          return Object.assign({ type: "kill", id: event.enemyId }, position);
        case "enemyInterrupt":
          return { type: "message", text: "CHORISTE INTERROMPU", duration: 0.9 };
        case "resonatorHit":
          return Object.assign({ type: "hit", id: event.resonatorId, damage: event.amount, hp: event.hp }, position);
        case "resonatorBroken":
          return { type: "message", text: "RÉSONATEUR BRISÉ", duration: 0.9 };
        case "resonatorRespawn":
          return { type: "message", text: "RÉSONATEUR REFORGÉ", duration: 0.8 };
        case "bossExposureStart":
          return { type: "message", text: "POUMON EXPOSÉ · FENÊTRE DE 8 SECONDES", duration: 1.8 };
        case "bossExposureEnd":
          return { type: "message", text: "FENÊTRE FERMÉE · LES RÉSONATEURS VONT SE REFORGER", duration: 1.5 };
        case "bossHit":
          return Object.assign({ type: "bossHit", id: "choeur-ecorche", heart: true, relicName: "Poumon", damage: event.amount, hp: event.hp }, position);
        case "bossImmune":
          return { type: "message", text: "POUMON PROTÉGÉ · BRISE LES TROIS RÉSONATEURS", duration: 1.1 };
        case "bossDefeated":
          return Object.assign({ type: "bossDown", name: CONTENT.boss.name, activeTime: runtime ? runtime.getState().activeTime : 0 }, position);
        case "bossStart":
          return { type: "message", text: "CHŒUR ÉCORCHÉ · BRISE LES TROIS RÉSONATEURS", duration: 2.2 };
        case "bossPhase2":
          return { type: "message", text: "PHASE 2 · DEUX NOUVEAUX CHORISTES", duration: 1.8 };
        case "bridgeCollapse":
          return { type: "message", text: "PONT FACULTATIF EFFONDRÉ · ROUTE PRINCIPALE CONSERVÉE", duration: 1.8 };
        case "healStart":
        case "healInterrupt":
          return { type: event.type, flasks: event.flasks };
        case "healEnd":
          return { type: "healEnd", amount: event.amount, hp: event.hp };
        case "healRejected":
          return {
            type: "message",
            text: event.message || (event.reason === "full-hp" ? "VIE DÉJÀ MAXIMALE · FIOLE CONSERVÉE" : event.reason === "empty" ? "AUCUNE FIOLE DISPONIBLE" : "SOIN IMPOSSIBLE PENDANT CETTE ACTION"),
            duration: 1.1
          };
        case "dash":
          return { type: "dash" };
        case "dashRejected":
          return { type: "message", text: "PAS DE CENDRE INDISPONIBLE", duration: 0.75 };
        case "zone":
          return {
            type: "zone",
            zone: event.zone,
            title: event.title,
            x: event.x,
            y: event.y,
            z: event.z,
            yaw: event.yaw,
            pitch: event.pitch
          };
        case "checkpoint":
          return { type: "checkpoint", id: event.id, maxHp: event.maxHp, hp: event.hp, fiole: event.flasks };
        case "respawn":
          return Object.assign({ type: "respawn" }, event);
        case "reward":
          return Object.assign({ type: "reward" }, event);
        case "relic":
        case "relicDeposit":
          return Object.assign({ type: event.type }, event);
        case "riteCompleted":
          return { type: "message", text: "RITE DU SOUFFLE ACCOMPLI · RELIQUES CONSERVÉES", duration: 2.1, transition: true };
        case "tutorialComplete":
          return { type: "message", text: event.message, duration: 2, transition: true };
        case "gateOpen":
          return { type: "message", text: "PORTE DU MONASTÈRE OUVERTE", duration: 1.2 };
        case "puzzleSolved":
          return { type: "message", text: "RACCOURCI OUVERT · CHEMIN FACULTATIF", duration: 1.5, transition: true };
        case "dialogueRequest":
          return { type: "dialogue", value: event.value };
        case "message":
          return { type: "message", text: event.text, duration: event.duration || 1.2 };
        case "complete":
          return Object.assign({ type: "complete" }, event);
        case "positionRejected":
          return { type: "message", text: "POSITION EXTERNE REFUSÉE · DÉPLACEMENT AUTORITAIRE", duration: 1.2 };
        case "progressionRejected":
          return { type: "message", text: "TRANSITION DE PROGRESSION REFUSÉE", duration: 1.2 };
        case "saveError":
          return { type: "message", text: "SAUVEGARDE INDISPONIBLE", duration: 1.5 };
        default:
          return null;
      }
    }

    function mapEvents(events) {
      return events.map(mapEvent).filter(Boolean);
    }

    function update(step, time, context = {}) {
      if (!isMission2()) return mission1.update(step, time, context);
      const instance = ensureRuntime();
      const zone = instance.getState().zone;
      return mapEvents(instance.update(step, time, Object.assign({}, context, {
        outdoor: instance.isOutdoorZone(zone),
        dialogueOpen: Boolean(context.dialogueOpen)
      })));
    }

    function drainEvents() {
      return isMission2() ? mapEvents(ensureRuntime().drainEvents()) : mission1.drainEvents();
    }

    function forward(name, args, fallback) {
      const instance = active();
      return instance && typeof instance[name] === "function" ? instance[name](...args) : fallback;
    }

    const api = {
      reset,
      startMission2,
      restartMission2,
      loadMission2,
      hasSave,
      setActive,
      isMission2,
      getActiveId: () => activeId,
      getMission1: () => mission1,
      getMission2: () => runtime,
      update,
      drainEvents,
      movePlayer: (...args) => forward("movePlayer", args, args[0]),
      interact: (...args) => forward("interact", args, null),
      chooseDialogue: (...args) => isMission2() ? forward("chooseDialogue", args, null) : null,
      completeDialogue: (...args) => forward("completeDialogue", args, undefined),
      cancelDialogue: (...args) => forward("cancelDialogue", args, undefined),
      notifyVillageInteraction: (...args) => isMission2() ? undefined : forward("notifyVillageInteraction", args, undefined),
      playerAttack: (...args) => forward("playerAttack", args, { hit: false }),
      getNearestInteraction: (...args) => forward("getNearestInteraction", args, null),
      getTargetTransform: (target) => isMission2() ? {
        x: target.x,
        z: target.z,
        aimY: target.aimY,
        radius: target.radius || 0.35,
        accessX: target.x,
        accessZ: target.z,
        automatic: false
      } : mission1.getTargetTransform(target),
      getHudState: (...args) => forward("getHudState", args, null),
      getState: () => active().getState(),
      getStats: () => forward("getStats", [], {}),
      getMaxHp: () => forward("getMaxHp", [], CONTENT.entry.maxHp),
      getFioles: () => forward("getFioles", [], CONTENT.entry.flasks),
      queueDash: (...args) => forward("queueDash", args, { ok: false, reason: "unavailable", message: "PAS DE CENDRE INDISPONIBLE" }),
      requestHeal: (...args) => forward("requestHeal", args, { ok: false, reason: "unavailable", message: "SOIN INDISPONIBLE" }),
      clearRequestedActions: (...args) => forward("clearRequestedActions", args, undefined),
      notifyDamage: (...args) => isMission2() ? undefined : forward("notifyDamage", args, undefined),
      canTakeDamage: () => forward("canTakeDamage", [], false),
      isDashing: () => forward("isDashing", [], false),
      getNearestTelegraph: () => forward("getNearestTelegraph", [], null),
      getThreatLevel: () => forward("getThreatLevel", [], 0),
      getAudioSurface: (...args) => forward("getAudioSurface", args, "stone"),
      isOutdoorZone: (...args) => forward("isOutdoorZone", args, false),
      getFireSources: (...args) => isMission2() ? [] : forward("getFireSources", args, []),
      onLanternChanged: (...args) => forward("onLanternChanged", args, undefined),
      ensureAudio: () => ensureAudio(),
      setSoundEnabled: (...args) => runtime && typeof runtime.setSoundEnabled === "function" ? runtime.setSoundEnabled(...args) : undefined,
      getTargetViews: () => forward("getTargetViews", [], new Map()),
      getEnemyViews: () => forward("getEnemyViews", [], new Map()),
      getZoneGeometry: () => forward("getZoneGeometry", [], {}),
      getZoneGroups: () => isMission2() ? new Map() : mission1.getZoneGroups(),
      getBossMesh: () => isMission2() ? null : mission1.getBossMesh(),
      getBossHeart: () => isMission2() ? null : mission1.getBossHeart(),
      getBossHands: () => isMission2() ? null : mission1.getBossHands(),
      getMereFrames: () => isMission2() ? null : mission1.getMereFrames(),
      getMereBillboard: () => isMission2() ? null : mission1.getMereBillboard(),
      getTelegraphs: () => isMission2() ? null : mission1.getTelegraphs(),
      getDevSnapshot: () => isMission2() ? ensureRuntime().getDevSnapshot() : null,
      setHealth: (...args) => isMission2() ? forward("setHealth", args, false) : false,
      getEyeHeight: () => CONTENT.player.eyeHeight,
      getCampaignHandoff: (runtimeSave = null) => typeof mission1.getCampaignHandoff === "function" ? mission1.getCampaignHandoff(runtimeSave || currentMission1Runtime()) : null,
      respawn: (...args) => forward("respawn", args, { x: 0, y: CONTENT.player.eyeHeight, z: 0, yaw: 0 }),
      save: () => isMission2() ? forward("save", [], { ok: false }) : { ok: false, reason: "mission-1-session-only" }
    };
    return Object.freeze(api);
  }

  return Object.freeze({ createCampaignController });
});
