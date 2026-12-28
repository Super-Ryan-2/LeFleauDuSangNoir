/* Runtime jouable de la mission 4. Logique à pas fixe, rendus et entrées injectés. */
(function attachMission4Game(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const core = isNode ? require("./core.js") : root.Mission4Core;
  const content = isNode ? require("./content.js") : root.Mission4Content;
  const combat = isNode ? require("./combat.js") : root.Mission4Combat;
  const api = factory(root, core, content, combat);
  if (isNode) module.exports = api;
  if (root) root.Mission4Game = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Game(root, Core, Content, Combat) {
  "use strict";

  const FIXED_DT = 1 / 60;
  const PLAYER_RADIUS = 0.35;
  const PLAYER_HEIGHT = 1.7;
  const EYE_HEIGHT = 1.62;
  const GRAVITY = 14;
  const GROUND_TOLERANCE = 0.56;
  const VOID_Y = -12;
  const SAVE_KEY = "lefleau.mission4.save.v1";
  const OPTIONS_KEY = "lefleau.mission4.options.v1";
  const ACTIONS = Object.freeze(["attack", "parry", "dash", "jump", "heal", "interact", "lantern", "pause"]);
  const DEFAULT_OPTIONS = Object.freeze({
    parryAssist: false,
    reduceDamage: false,
    reduceMotion: false,
    reducedViolence: false,
    lantern: true,
    mouseSensitivity: 0.0022,
    fov: 72,
    subtitleScale: 1
  });
  const ROAD_RECTS = Object.freeze([
    Object.freeze({ minX: -3, maxX: 3, minZ: -33, maxZ: 50 }),
    Object.freeze({ minX: -50, maxX: 50, minZ: -3, maxZ: 3 }),
    Object.freeze({ minX: -48, maxX: -3, minZ: -31, maxZ: -27 }),
    Object.freeze({ minX: 3, maxX: 48, minZ: -21, maxZ: -17 }),
    Object.freeze({ minX: -48, maxX: -3, minZ: 27, maxZ: 31 }),
    Object.freeze({ minX: 3, maxX: 48, minZ: 27, maxZ: 31 })
  ]);
  const LOCATION_NAMES = Object.freeze({
    fontaine: "Fontaine centrale",
    caserne: "Caserne",
    aqueduc: "Aqueduc",
    marche: "Marché",
    cathedrale: "Cathédrale",
    abattoir: "Abattoir central",
    egout: "Égouts",
    sortie: "Toits de la sortie"
  });

  function emptyActions() {
    return { attack: false, parry: false, dash: false, jump: false, heal: false, interact: false, lantern: false, pause: false };
  }

  function finiteOr(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function normalizeInput(input = {}) {
    const held = input.held && typeof input.held === "object" ? input.held : input;
    const supplied = input.actions && typeof input.actions === "object" ? input.actions : {};
    const pressed = new Set(Array.isArray(input.pressed) ? input.pressed : []);
    const actions = emptyActions();
    ACTIONS.forEach((name) => {
      const direct = name === "attack" ? input.attackPressed : input[`${name}Pressed`];
      actions[name] = Boolean(supplied[name] || pressed.has(name) || direct);
    });
    return {
      forward: Core.clamp(finiteOr(held.forward !== undefined ? held.forward : held.up, 0), -1, 1),
      right: Core.clamp(finiteOr(held.right, 0), -1, 1),
      lookDX: finiteOr(input.lookDX !== undefined ? input.lookDX : input.lookX, 0),
      lookDY: finiteOr(input.lookDY !== undefined ? input.lookDY : input.lookY, 0),
      actions
    };
  }

  function inside(position, rect, padding = 0) {
    return position.x >= rect.minX - padding && position.x <= rect.maxX + padding && position.z >= rect.minZ - padding && position.z <= rect.maxZ + padding;
  }

  function surfaceForGround(ground, position) {
    if (!ground) return "stone";
    if (ground.type === "riverbed") return "water";
    if (ground.type === "sewer") {
      if (Content.RAMPS.some((item) => item.id === ground.id)) return "stone";
      const rect = Content.SEWER_RECTS.find((item) => item.id === ground.id);
      if (rect && inside(position, { minX: rect.minX + 0.8, maxX: rect.maxX - 0.8, minZ: rect.minZ + 0.8, maxZ: rect.maxZ - 0.8 })) return "water";
      return "mud";
    }
    if (ground.type === "roof") {
      const platform = Content.PLATFORMS.find((item) => item.id === ground.id);
      return platform && platform.material === "wood" ? "wood" : "stone";
    }
    if (ground.type === "ramp") return "stone";
    if (ground.type === "street") {
      if (Content.districtAt(position) === "abattoir") return "mud";
      return ROAD_RECTS.some((rect) => inside(position, rect)) ? "mud" : "stone";
    }
    return "stone";
  }

  function copyOptions(options) {
    return {
      parryAssist: Boolean(options.parryAssist),
      reduceDamage: Boolean(options.reduceDamage),
      reduceMotion: Boolean(options.reduceMotion),
      reducedViolence: Boolean(options.reducedViolence),
      lantern: Boolean(options.lantern),
      mouseSensitivity: Core.clamp(finiteOr(options.mouseSensitivity, DEFAULT_OPTIONS.mouseSensitivity), 0.0005, 0.01),
      fov: Core.clamp(finiteOr(options.fov, DEFAULT_OPTIONS.fov), 60, 100),
      subtitleScale: Core.clamp(finiteOr(options.subtitleScale, 1), 0.8, 1.5)
    };
  }

  function abattoirLockText(reasons) {
    const labels = {
      districts: "Explorer les quatre quartiers.",
      key: "Récupérer la clef de l’abattoir.",
      rovan: "Rencontrer le capitaine Rovan.",
      "boss-dead": "Le Boucher est déjà vaincu."
    };
    return (reasons || []).map((reason) => labels[reason] || reason);
  }

  class Mission4Game {
    constructor(options = {}) {
      this.storage = options.storage !== undefined ? options.storage : this.defaultStorage();
      this.saveKey = options.saveKey || SAVE_KEY;
      this.optionsKey = options.optionsKey || OPTIONS_KEY;
      this.options = this.readOptions(options.options);
      this.spawnOverrides = Array.isArray(options.spawns) ? options.spawns : null;
      this.world = null;
      this.entities = null;
      this.camera = null;
      this.frameEvents = [];
      this.eventLog = [];
      this.currentStepEvents = null;
      this.pendingActions = emptyActions();
      this.progressFlags = new Set();
      this.saveAvailable = false;
      this.lastSaveAt = null;
      this.lastLoadError = null;
      this.visualStats = null;
      this.resetSession(options.state || Core.createInitialState(), options.mode || "menu", "construct", false);
      this.saveAvailable = this.hasSave();
      if (options.world || options.entities || options.camera) {
        this.attachViews({ world: options.world, entities: options.entities, camera: options.camera });
      }
    }

    defaultStorage() {
      try { return root && root.localStorage ? root.localStorage : null; } catch (_) { return null; }
    }

    readOptions(overrides = {}) {
      let stored = {};
      if (this.storage) {
        try { stored = JSON.parse(this.storage.getItem(this.optionsKey) || "{}") || {}; } catch (_) { stored = {}; }
      }
      return copyOptions({ ...DEFAULT_OPTIONS, ...stored, ...overrides });
    }

    resetSession(state, mode = "playing", reason = "reset", clearEvents = true) {
      if (!Core.validateSave(state)) throw new Error("État de mission 4 invalide");
      if (["available", "active"].includes(state.rovanState) && !Content.DISTRICTS[state.rovanDistrict]) {
        const district = Content.districtAt(state.player.position);
        state.rovanDistrict = Content.DISTRICTS[district] ? district : "caserne";
      }
      state.player.pitch = Core.clamp(finiteOr(state.player.pitch, 0), -1.35, 1.35);
      this.state = state;
      this.time = Math.max(0, finiteOr(state.playTime, 0));
      this.mode = mode;
      this.player = new Core.PlayerCombat(state, this.options);
      this.combat = new Combat.Mission4Combat(state, { spawns: this.spawnOverrides || Content.ENEMY_SPAWNS });
      this.dialogue = null;
      this.pendingInteraction = null;
      this.journalReturnMode = "playing";
      this.accumulator = 0;
      this.pendingActions = emptyActions();
      this.verticalVelocity = 0;
      this.grounded = true;
      this.ground = Content.sampleGround(state.player.position.x, state.player.position.z, state.player.position.y, state);
      this.currentSurface = surfaceForGround(this.ground, state.player.position);
      this.player.setGrounded(this.time);
      this.dashMotion = null;
      this.movementDistance = 0;
      this.moving = false;
      this.shake = 0;
      this.progressFlags = new Set();
      this.world = null;
      this.entities = null;
      this.camera = null;
      this.visualStats = null;
      if (clearEvents) {
        this.frameEvents = [];
        this.eventLog = [];
      }
      this.emit({ type: "session-reset", reason, mode, state: "ready" }, false);
      return this;
    }

    attachViews(views = {}) {
      this.world = views.world || null;
      this.entities = views.entities || null;
      this.camera = views.camera || null;
      this.syncVisuals(0, []);
      return this.visualStats;
    }

    newGame() {
      this.resetSession(Core.createInitialState(), "playing", "new-game");
      this.save();
      this.emit({ type: "new-game" }, false);
      return this.state;
    }

    hasSave() {
      if (!this.storage) return false;
      try { return Boolean(Core.deserializeSave(this.storage.getItem(this.saveKey) || "")); } catch (_) { return false; }
    }

    load() {
      if (!this.storage) {
        this.lastLoadError = "storage-unavailable";
        this.emit({ type: "load-error", reason: this.lastLoadError }, false);
        return false;
      }
      try {
        const state = Core.deserializeSave(this.storage.getItem(this.saveKey) || "");
        if (!state) {
          this.lastLoadError = "invalid-save";
          this.emit({ type: "load-error", reason: this.lastLoadError }, false);
          return false;
        }
        this.resetSession(state, state.phase === "complete" ? "complete" : "playing", "load");
        this.saveAvailable = true;
        this.lastLoadError = null;
        this.emit({ type: "loaded", checkpoint: state.checkpoint.id }, false);
        return true;
      } catch (_) {
        this.lastLoadError = "storage-error";
        this.emit({ type: "load-error", reason: this.lastLoadError }, false);
        return false;
      }
    }

    save() {
      if (!this.storage) {
        this.emit({ type: "save-error", reason: "storage-unavailable" }, false);
        return false;
      }
      try {
        const serialized = Core.serializeSave(this.state);
        this.storage.setItem(this.saveKey, serialized);
        this.saveAvailable = true;
        this.lastSaveAt = this.time;
        this.emit({ type: "save", checkpoint: this.state.checkpoint.id }, false);
        return true;
      } catch (error) {
        this.emit({ type: "save-error", reason: "storage-error", message: error.message }, false);
        return false;
      }
    }

    returnToMenu() {
      this.mode = "menu";
      this.dialogue = null;
      this.pendingInteraction = null;
      this.pendingActions = emptyActions();
      this.emit({ type: "menu" }, false);
    }

    pause() {
      if (this.mode !== "playing") return false;
      this.mode = "paused";
      this.pendingActions = emptyActions();
      this.emit({ type: "pause" }, false);
      return true;
    }

    resume() {
      if (this.mode !== "paused") return false;
      this.mode = "playing";
      this.accumulator = 0;
      this.pendingActions = emptyActions();
      this.emit({ type: "resume" }, false);
      return true;
    }

    togglePause() {
      if (this.mode === "journal") return this.closeJournal();
      if (this.mode === "playing") return this.pause();
      if (this.mode === "paused") return this.resume();
      return false;
    }

    setOptions(partial = {}) {
      this.options = copyOptions({ ...this.options, ...partial });
      this.player.setOptions(this.options);
      if (this.storage) {
        try { this.storage.setItem(this.optionsKey, JSON.stringify(this.options)); } catch (_) { /* les options restent actives pour la session */ }
      }
      this.emit({ type: "options-changed", options: this.getOptions() }, false);
      return this.getOptions();
    }

    getOptions() {
      return { ...this.options };
    }

    openJournal() {
      if (!["playing", "paused"].includes(this.mode)) return false;
      this.journalReturnMode = this.mode;
      this.mode = "journal";
      this.pendingActions = emptyActions();
      this.emit({ type: "journal-open" }, false);
      return true;
    }

    closeJournal() {
      if (this.mode !== "journal") return false;
      this.mode = this.journalReturnMode || "playing";
      this.accumulator = 0;
      this.pendingActions = emptyActions();
      this.emit({ type: "journal-close", mode: this.mode }, false);
      return true;
    }

    getJournal() {
      const entries = [];
      Core.DISTRICTS.forEach((district) => {
        if (!Core.hasDistrict(this.state, district)) return;
        const data = Content.DISTRICTS[district];
        entries.push({ id: `objectif-${district}`, kind: "objective", title: data.name, text: data.objective, detail: data.shortcut });
      });
      if (this.state.royalOrderRead) entries.push({ id: "ordre-royal", kind: "lore", title: "Ordre royal", text: Core.ROYAL_ORDER, lines: [{ speaker: "Ordre royal", text: Core.ROYAL_ORDER }] });
      if (this.state.relicRecovered) entries.push({ id: "noeud-de-chair", kind: "lore", title: "Nœud de chair", text: "Nœud de chair récupéré dans l’abattoir central." });
      if (this.state.colosseLoreRead) {
        const text = "L’un porte la lumière. L’autre porte le fléau.";
        entries.push({ id: "page-colosse", kind: "lore", title: "Page gardée par le Colosse", text, lines: [{ speaker: "Page ancienne", text }] });
      }
      if (this.state.rovanState === "done") {
        const district = Content.DISTRICTS[this.state.rovanDistrict] ? this.state.rovanDistrict : "caserne";
        const dialogue = Content.getRovanDialogue(this.state.rovanChoice || "prove", district);
        entries.push({ id: "conversation-rovan", kind: "dialogue", title: "Capitaine Rovan", text: dialogue.context, lines: [...dialogue.beforeChoice, ...dialogue.ending] });
      }
      if (this.state.riteCompleted) {
        const text = "Capacité débloquée : Combo de Sang. Trois attaques rapides peuvent être enchaînées. La vitesse d’attaque de base augmente également.";
        entries.push({ id: "rite-chair", kind: "rite", title: "Rite de la Chair", text, lines: [{ speaker: "Porteur", text: Core.RITUAL_WORDS }, { speaker: "Capacité", text }] });
      }
      return entries;
    }

    replayJournalEntry(id) {
      if (this.mode !== "journal") return false;
      const entry = this.getJournal().find((item) => item.id === id);
      if (!entry) return false;
      const lines = entry.lines && entry.lines.length ? entry.lines : [{ speaker: entry.title, text: entry.text }];
      this.openDialogue("journal", `Journal — ${entry.title}`, lines, { returnMode: "journal", journalEntryId: id });
      return true;
    }

    applyLook(input) {
      const player = this.state.player;
      player.yaw = Core.normalizeAngle(player.yaw - input.lookDX * this.options.mouseSensitivity);
      player.pitch = Core.clamp(player.pitch - input.lookDY * this.options.mouseSensitivity, -1.35, 1.35);
    }

    frame(dt, input = {}) {
      const sampled = normalizeInput(input);
      if (this.mode !== "playing" || sampled.actions.pause) {
        this.pendingActions = emptyActions();
        return this.update(0, sampled, true);
      }
      this.applyLook(sampled);
      ACTIONS.forEach((name) => { this.pendingActions[name] = this.pendingActions[name] || sampled.actions[name]; });
      this.accumulator += Core.clamp(finiteOr(dt, 0), 0, 0.1);
      const events = [];
      let steps = 0;
      while (this.accumulator + 0.0000001 >= FIXED_DT && steps < 6 && this.mode === "playing") {
        const stepInput = { forward: sampled.forward, right: sampled.right, lookDX: 0, lookDY: 0, actions: steps === 0 ? { ...this.pendingActions } : emptyActions() };
        if (steps === 0) this.pendingActions = emptyActions();
        events.push(...this.update(FIXED_DT, stepInput, true));
        this.accumulator -= FIXED_DT;
        steps += 1;
      }
      if (steps === 6 || this.mode !== "playing") this.accumulator = 0;
      return events;
    }

    update(dt, input = {}, skipLook = false) {
      const events = [];
      const previousCollector = this.currentStepEvents;
      this.currentStepEvents = events;
      let renderDt = 0;
      try {
        renderDt = this.updateInner(dt, input, skipLook);
      } finally {
        if (renderDt > 0) this.syncVisuals(renderDt, events);
        this.currentStepEvents = previousCollector;
      }
      return events;
    }

    updateInner(dt, input, skipLook) {
      const sampled = normalizeInput(input);
      if (sampled.actions.pause) {
        this.togglePause();
        return 0;
      }
      if (this.mode === "dialogue") {
        if (sampled.actions.interact) this.advanceDialogue();
        return 0;
      }
      if (this.mode === "journal") {
        if (sampled.actions.interact) this.closeJournal();
        return 0;
      }
      if (this.mode === "dead") {
        if (sampled.actions.interact || sampled.actions.attack || sampled.actions.jump) this.respawn();
        return 0;
      }
      if (this.mode !== "playing") return 0;
      const step = Core.clamp(finiteOr(dt, 0), 0, 0.05);
      if (step <= 0) return 0;
      if (!skipLook) this.applyLook(sampled);
      const previous = Core.copyVec(this.state.player.position);
      this.time += step;
      this.state.playTime = this.time;
      this.moving = false;

      this.processPlayerEvents(this.player.update(this.time));
      if (sampled.actions.lantern) {
        this.setOptions({ lantern: !this.options.lantern });
        this.emit({ type: "lantern", enabled: this.options.lantern }, false);
      }
      const direction = this.moveDirection(sampled);
      if (sampled.actions.heal) {
        const heal = this.player.tryHeal(this.time);
        if (heal) this.processPlayerEvents([heal]);
      }
      if (sampled.actions.parry) {
        const parry = this.player.tryParry(this.time);
        if (parry) this.emit(parry);
      }
      if (sampled.actions.dash) {
        const dash = this.player.tryDash(this.time, direction);
        if (dash) {
          this.dashMotion = { dx: dash.dx, dz: dash.dz, elapsed: 0, distance: 0, duration: dash.duration, total: dash.distance };
          this.emit(dash);
        }
      }
      if (sampled.actions.jump) {
        const jump = this.player.pressJump(this.time, this.grounded);
        if (jump) this.applyJump(jump);
      }
      const dashing = Boolean(this.dashMotion || this.player.dashVelocity(this.time));
      if (sampled.actions.attack && !dashing) this.processPlayerEvents(this.player.pressAttack(this.time));

      this.movePlayer(step, sampled, direction, previous);
      if (this.state.player.position.y < VOID_Y) {
        this.killPlayer("void");
        return step;
      }
      const triggers = Content.updateTriggers(this.state, previous, this.state.player.position, this.time);
      triggers.forEach((event) => this.emit({ position: Core.copyVec(this.state.player.position), ...event }));
      const bufferedJump = this.player.consumeJump(this.time, this.grounded);
      if (bufferedJump) this.applyJump(bufferedJump);

      const combatEvents = this.combat.update(this.time, step, this.state.player.position, this.player.getCombatState(this.time));
      this.resolveCombatEvents(combatEvents);
      if (this.mode === "dead") return step;
      if (sampled.actions.interact) this.interact();
      return step;
    }

    moveDirection(input) {
      const forward = Core.flatDirection(this.state.player.yaw);
      const right = { x: Math.cos(this.state.player.yaw), z: -Math.sin(this.state.player.yaw) };
      let x = forward.x * input.forward + right.x * input.right;
      let z = forward.z * input.forward + right.z * input.right;
      const length = Math.hypot(x, z);
      if (length > 1) { x /= length; z /= length; }
      return { x, z, length: Math.min(1, length) };
    }

    applyJump(jump) {
      this.verticalVelocity = jump.impulse;
      this.grounded = false;
      this.emit(jump);
    }

    movePlayer(dt, input, direction, previous) {
      const player = this.state.player;
      let dx = direction.x * Core.PLAYER.speed * dt;
      let dz = direction.z * Core.PLAYER.speed * dt;
      if (this.dashMotion) {
        const motion = this.dashMotion;
        motion.elapsed = Math.min(motion.duration, motion.elapsed + dt);
        const targetDistance = motion.total * (motion.elapsed / motion.duration);
        const travel = targetDistance - motion.distance;
        motion.distance = targetDistance;
        dx = motion.dx * travel;
        dz = motion.dz * travel;
      }
      const moved = Content.moveWithCollisions(player.position, dx, dz, PLAYER_RADIUS, Content.getSolids(this.state), PLAYER_HEIGHT);
      player.position.x = moved.position.x;
      player.position.z = moved.position.z;
      const actualDistance = Core.distance2D(previous, player.position);
      this.moving = actualDistance > 0.00001 && (direction.length > 0 || Boolean(this.dashMotion));
      if (this.grounded && !this.dashMotion) this.movementDistance += actualDistance;

      const wasGrounded = this.grounded;
      if (this.grounded) {
        const ground = Content.sampleGround(player.position.x, player.position.z, player.position.y, this.state);
        if (ground.y > -10 && Math.abs(ground.y - player.position.y) <= GROUND_TOLERANCE) {
          player.position.y = ground.y;
          this.verticalVelocity = 0;
          this.ground = ground;
          this.player.setGrounded(this.time);
        } else {
          this.grounded = false;
          this.verticalVelocity = 0;
        }
      }
      if (!this.grounded) {
        this.verticalVelocity -= GRAVITY * dt;
        const previousY = player.position.y;
        player.position.y += this.verticalVelocity * dt;
        const ground = Content.sampleGround(player.position.x, player.position.z, player.position.y, this.state);
        if (this.verticalVelocity <= 0 && ground.y > -10 && previousY >= ground.y - GROUND_TOLERANCE && player.position.y <= ground.y + 0.0001) {
          player.position.y = ground.y;
          this.verticalVelocity = 0;
          this.grounded = true;
          this.ground = ground;
          this.player.setGrounded(this.time);
          this.emit({ type: "land", position: Core.copyVec(player.position), ground: ground.id, wasGrounded });
        } else this.ground = ground;
      }
      if (this.dashMotion && (this.dashMotion.elapsed >= this.dashMotion.duration || moved.collided)) this.dashMotion = null;
      this.currentSurface = surfaceForGround(this.ground, player.position);
    }

    processPlayerEvents(events) {
      (events || []).filter(Boolean).forEach((event) => {
        this.emit(event);
        if (event.type !== "attack") return;
        const result = this.combat.performPlayerAttack(event, this.state.player.position, this.state.player.yaw, this.time);
        result.events.forEach((hit) => this.emit(hit));
      });
    }

    resolveCombatEvents(events) {
      (events || []).forEach((event) => {
        this.emit(event);
        if (!["enemy-impact", "boss-impact", "fire-impact"].includes(event.type) || !event.hit) return;
        const defense = this.player.receiveAttack(this.time, event.attack || { id: event.type, damage: 0, parryable: false });
        const special = this.combat.resolvePlayerDefense(event, defense, this.time);
        if (special) this.emit({ position: Core.copyVec(event.position || this.state.player.position), defense, ...special });
        else if (defense.type === "parry") this.emit({ ...defense, position: Core.copyVec(event.position || this.state.player.position) });
        else if (defense.type === "dodged") this.emit({ ...defense, position: Core.copyVec(this.state.player.position) });
        if (defense.type === "hit") {
          this.shake = this.options.reduceMotion ? 0 : Math.min(0.2, 0.055 + defense.damage * 0.003);
          this.emit({ ...defense, type: "player-hit", position: Core.copyVec(event.position || this.state.player.position) });
          if (event.pull && !defense.dead) {
            const pull = this.combat.applyHookPull(event, this.state.player.position);
            if (pull.ok) {
              this.verticalVelocity = 0;
              this.grounded = true;
              this.movementDistance = 0;
              this.player.setGrounded(this.time);
              this.emit({ type: "hook-pull", ...pull });
            }
          }
          if (defense.dead) this.killPlayer(event.attack && event.attack.id ? event.attack.id : event.type);
        }
      });
    }

    killPlayer(reason = "unknown") {
      if (this.mode !== "playing") return false;
      this.state.player.hp = 0;
      this.player.healing = null;
      this.dashMotion = null;
      this.verticalVelocity = 0;
      this.mode = "dead";
      this.pendingActions = emptyActions();
      this.emit({ type: "death", reason, position: Core.copyVec(this.state.player.position) });
      return true;
    }

    respawn() {
      if (this.mode !== "dead") return false;
      const result = Core.respawn(this.state, this.time);
      this.combat.resetAfterDeath(result.inBoss);
      this.player.restore();
      this.mode = "playing";
      this.accumulator = 0;
      this.pendingActions = emptyActions();
      this.resetPhysicsAfterTeleport();
      this.emit({ type: "respawn", ...result });
      return result;
    }

    resetPhysicsAfterTeleport() {
      this.verticalVelocity = 0;
      this.dashMotion = null;
      this.grounded = true;
      this.movementDistance = 0;
      this.player.resetTimers();
      this.player.setGrounded(this.time);
      this.ground = Content.sampleGround(this.state.player.position.x, this.state.player.position.z, this.state.player.position.y, this.state);
      this.currentSurface = surfaceForGround(this.ground, this.state.player.position);
    }

    nearestInteraction() {
      const player = this.state.player;
      const best = Content.nearestInteraction(this.state, player.position, player.yaw, 3, this.time);
      const rovan = this.rovanInteraction();
      if (!rovan) return best;
      if (!best) return rovan;
      return Core.distance2D(player.position, rovan.position) <= Core.distance2D(player.position, best.position) ? rovan : best;
    }

    rovanInteraction() {
      if (this.state.rovanState !== "available") return null;
      const district = Content.DISTRICTS[this.state.rovanDistrict] ? this.state.rovanDistrict : "caserne";
      const position = Content.DISTRICTS[district].rovan;
      const player = this.state.player;
      const distance = Core.distance2D(player.position, position);
      if (distance > 2.8 || Math.abs(player.position.y - position.y) > 2.4) return null;
      if (distance > 0.001) {
        const forward = Core.flatDirection(player.yaw);
        const dot = ((position.x - player.position.x) * forward.x + (position.z - player.position.z) * forward.z) / distance;
        if (dot < 0.35) return null;
      }
      return { id: "capitaine-rovan", type: "rovan", district, position, radius: 2.8, label: "Parler au capitaine Rovan", enabled: true };
    }

    interact() {
      if (this.mode !== "playing") return null;
      const interaction = this.nearestInteraction();
      if (!interaction) {
        this.emit({ type: "interaction-miss", position: Core.copyVec(this.state.player.position) }, false);
        return null;
      }
      if (interaction.type === "rovan") {
        const started = Core.startRovan(this.state, interaction.district);
        if (!started.ok) {
          this.emit({ type: "interaction-error", interactionId: interaction.id, reason: started.reason }, false);
          return null;
        }
        const data = Content.getRovanDialogue("prove", interaction.district);
        this.openDialogue("rovan", data.context, data.beforeChoice, {
          choices: data.choices,
          choicePrompt: data.choicePrompt,
          endings: { prove: data.ending, king: Content.getRovanDialogue("king", interaction.district).ending }
        });
        this.emit({ type: "rovan-start", district: interaction.district, position: Core.copyVec(interaction.position) }, false);
        return interaction;
      }
      if (interaction.type === "cistern") {
        this.pendingInteraction = interaction;
        this.openDialogue("rite", "Citerne rituelle — la Chair", [{ speaker: "Porteur", text: Core.RITUAL_WORDS }], { interaction });
        this.emit({ type: "rite-start", words: Core.RITUAL_WORDS, position: Core.copyVec(interaction.position) }, false);
        return interaction;
      }
      let result;
      if (interaction.type === "arena-hook") {
        const hook = this.combat.boss.registerHook(this.time, this.state.player.position, interaction.index);
        result = { ok: hook.ok, type: "arena-hook", reason: hook.reason, nodeUntil: hook.nodeUntil, stun: hook.stun, index: interaction.index };
      } else result = Content.applyInteraction(this.state, interaction, this.time, { bossPosition: this.combat.boss.position });
      const event = { ...result, interactionId: interaction.id, position: Core.copyVec(interaction.position) };
      this.emit(event);
      if (result.type === "dialogue" && result.ok) {
        this.openDialogue("lore", interaction.label, result.lines, { interaction });
      }
      return event;
    }

    openDialogue(kind, context, lines, extra = {}) {
      this.dialogue = {
        kind,
        context,
        lines: lines.map((line) => ({ ...line })),
        index: 0,
        choices: extra.choices ? extra.choices.map((choice) => ({ ...choice })) : [],
        choicePrompt: extra.choicePrompt || "Que réponds-tu ?",
        endings: extra.endings || null,
        awaitingChoice: false,
        pendingChoice: null,
        returnMode: extra.returnMode || "playing",
        interaction: extra.interaction || null,
        journalEntryId: extra.journalEntryId || null
      };
      if (kind === "rite") this.pendingInteraction = extra.interaction || this.pendingInteraction;
      this.mode = "dialogue";
      this.pendingActions = emptyActions();
      this.emit({ type: "dialogue-open", dialogue: this.getDialogue() }, false);
      return this.getDialogue();
    }

    getDialogue() {
      const dialogue = this.dialogue;
      if (!dialogue) return null;
      const line = dialogue.lines[dialogue.index] || { speaker: "", text: "" };
      return {
        kind: dialogue.kind,
        context: dialogue.context,
        speaker: line.speaker,
        text: line.text,
        index: dialogue.index,
        total: dialogue.lines.length,
        choices: dialogue.awaitingChoice ? dialogue.choices.map((choice) => ({ ...choice })) : [],
        choicePrompt: dialogue.choicePrompt,
        awaitingChoice: dialogue.awaitingChoice,
        canAdvance: !dialogue.awaitingChoice,
        journalEntryId: dialogue.journalEntryId
      };
    }

    advanceDialogue() {
      const dialogue = this.dialogue;
      if (!dialogue || dialogue.awaitingChoice) return false;
      if (dialogue.index < dialogue.lines.length - 1) {
        dialogue.index += 1;
        this.emit({ type: "dialogue-line", dialogue: this.getDialogue() }, false);
        return true;
      }
      if (dialogue.kind === "rovan" && !dialogue.pendingChoice && dialogue.choices.length) {
        dialogue.awaitingChoice = true;
        this.emit({ type: "dialogue-choice", dialogue: this.getDialogue() }, false);
        return true;
      }
      this.finishDialogue();
      return true;
    }

    chooseDialogue(choice) {
      const dialogue = this.dialogue;
      if (!dialogue || !dialogue.awaitingChoice) return false;
      const selected = dialogue.choices.find((item) => item.id === choice);
      if (!selected) return false;
      const ending = dialogue.endings && dialogue.endings[choice] ? dialogue.endings[choice] : [];
      dialogue.pendingChoice = choice;
      dialogue.awaitingChoice = false;
      dialogue.choices = [];
      dialogue.lines.push(...ending.map((line) => ({ ...line })));
      dialogue.index = Math.max(0, dialogue.lines.length - ending.length);
      this.emit({ type: "dialogue-choice-selected", choice }, false);
      this.emit({ type: "dialogue-line", dialogue: this.getDialogue() }, false);
      return true;
    }

    finishDialogue() {
      const dialogue = this.dialogue;
      if (!dialogue) return false;
      const kind = dialogue.kind;
      const choice = dialogue.pendingChoice;
      const interaction = dialogue.interaction || this.pendingInteraction;
      const returnMode = dialogue.returnMode;
      this.dialogue = null;
      this.pendingInteraction = null;
      this.mode = returnMode || "playing";
      if (kind === "rovan") {
        const result = Core.finishRovan(this.state, choice || "prove", this.time);
        this.emit({ type: "rovan-finished", ...result, position: Core.copyVec(this.state.player.position) });
      } else if (kind === "rite" && interaction) {
        const result = Content.applyInteraction(this.state, interaction, this.time, { bossPosition: this.combat.boss.position });
        this.emit({ ...result, interactionId: interaction.id, position: Core.copyVec(interaction.position) });
      }
      this.emit({ type: "dialogue-close", kind, mode: this.mode }, false);
      this.accumulator = 0;
      return true;
    }

    emit(event, trackProgress = true) {
      if (!event || !event.type) return null;
      const enriched = { ...event };
      if (!Core.finite(enriched.time)) enriched.time = this.time;
      this.frameEvents.push(enriched);
      if (this.frameEvents.length > 512) this.frameEvents.shift();
      this.eventLog.push(enriched);
      if (this.eventLog.length > 256) this.eventLog.shift();
      if (this.currentStepEvents) this.currentStepEvents.push(enriched);
      if (trackProgress) this.handleProgressEvent(enriched);
      return enriched;
    }

    handleProgressEvent(event) {
      const objective = event.objective && event.objective.ok ? event.objective : event.type === "objective" && event.objective ? event.objective : null;
      if (objective && objective.ok) this.completeObjectiveProgress(event.district || objective.district, objective);
      if (event.type === "boss-hit" && event.dead && !this.progressFlags.has("boss-dead")) {
        this.progressFlags.add("boss-dead");
        this.emit({ type: "boss-dead", position: Core.copyVec(event.position || this.combat.boss.position) }, false);
      }
      if (event.type === "enemy-hit" && event.dead && event.enemyType === "colosse" && !this.progressFlags.has("colosse-defeated")) {
        this.progressFlags.add("colosse-defeated");
        this.emit({ type: "colosse-defeated", position: Core.copyVec(event.position) }, false);
      }
      if (event.type === "abattoir-door") {
        if (event.ok) {
          this.resetPhysicsAfterTeleport();
          this.save();
          this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
        } else if (event.reasons && event.reasons.length) this.emit({ type: "abattoir-locked", reasons: event.reasons, texts: abattoirLockText(event.reasons) }, false);
      }
      if (event.type === "rovan-finished" && event.ok) {
        this.resetPhysicsAfterTeleport();
        this.save();
        this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
        this.emit({ type: "objective-changed", text: Core.objectiveText(this.state) }, false);
      }
      if (event.type === "relic" && event.ok) this.emit({ type: "objective-changed", text: Core.objectiveText(this.state) }, false);
      if (event.type === "rite" && event.ok) {
        this.resetPhysicsAfterTeleport();
        this.save();
        this.emit({ type: "reward", reward: event.reward || "Combo de Sang", words: event.words || Core.RITUAL_WORDS, text: "Capacité débloquée : Combo de Sang. Trois attaques rapides peuvent être enchaînées. La vitesse d’attaque de base augmente également." }, false);
        this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
      }
      if (event.type === "exit-unlocked" && event.exit && event.exit.ok) {
        this.resetPhysicsAfterTeleport();
        this.save();
        this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
        this.emit({ type: "objective-changed", text: Core.objectiveText(this.state) }, false);
      }
      if (event.type === "complete" && event.ok) {
        this.mode = "complete";
        this.pendingActions = emptyActions();
        this.save();
        this.emit({ type: "mission-complete", playTime: this.state.playTime, deaths: this.state.deaths }, false);
      }
      if (event.type === "respawn" && event.ok) {
        this.save();
        this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
      }
    }

    completeObjectiveProgress(district, objective) {
      if (!Content.DISTRICTS[district]) return;
      if (this.state.completed.length >= 2 && ["waiting", "available"].includes(this.state.rovanState)) Core.prepareRovan(this.state, district);
      this.resetPhysicsAfterTeleport();
      this.save();
      this.emit({ type: "objective-complete", district, objective, shortcut: objective.shortcut }, false);
      this.emit({ type: "checkpoint", id: this.state.checkpoint.id }, false);
      this.emit({ type: "objective-changed", text: Core.objectiveText(this.state) }, false);
    }

    syncVisuals(dt, events) {
      if (!this.world && !this.entities && !this.camera) return null;
      this.updateCamera(dt);
      let world = null;
      let entities = null;
      if (this.world) world = this.world.sync(this.state, this.time, dt);
      if (this.entities) {
        entities = this.entities.sync(this.state, this.combat, this.player, this.time, dt, events, {
          moving: this.moving,
          grounded: this.grounded,
          lantern: this.options.lantern,
          reduceMotion: this.options.reduceMotion,
          reducedViolence: this.options.reducedViolence
        });
      }
      this.visualStats = { world, entities, time: this.time, mode: this.mode };
      return this.visualStats;
    }

    updateCamera(dt) {
      const camera = this.camera;
      if (!camera) return;
      const comfort = this.options.reduceMotion ? 0 : 1;
      this.shake = Math.max(0, this.shake - dt * 1.9);
      const bob = this.moving && this.grounded ? Math.sin(this.time * 11) * 0.025 * comfort : 0;
      const shakeX = Math.sin(this.time * 47) * this.shake * 0.12 * comfort;
      const shakeY = Math.cos(this.time * 41) * this.shake * 0.09 * comfort;
      camera.position.set(this.state.player.position.x + shakeX, this.state.player.position.y + EYE_HEIGHT + bob + shakeY, this.state.player.position.z);
      camera.rotation.order = "YXZ";
      camera.rotation.y = this.state.player.yaw;
      camera.rotation.x = this.state.player.pitch + Math.sin(this.time * 39) * this.shake * 0.035 * comfort;
      camera.rotation.z = (this.moving ? Math.sin(this.time * 5.5) * 0.004 * comfort : 0) + Math.sin(this.time * 37) * this.shake * 0.08 * comfort;
      if (Core.finite(camera.fov) && Math.abs(camera.fov - this.options.fov) > 0.001) {
        camera.fov = this.options.fov;
        if (typeof camera.updateProjectionMatrix === "function") camera.updateProjectionMatrix();
      }
      if (typeof camera.updateMatrixWorld === "function") camera.updateMatrixWorld();
    }

    getMusicState() {
      if (this.state.boss.active && !this.state.boss.dead) return "boss";
      const combatActive = this.combat.enemies.some((enemy) => !enemy.dead && enemy.aggro && Core.distance2D(enemy.position, this.state.player.position) <= 20 && Math.abs(enemy.position.y - this.state.player.position.y) < 6);
      return combatActive ? "combat" : "exploration";
    }

    getEnvironment() {
      const position = this.state.player.position;
      const district = Content.districtAt(position);
      const room = Content.ROOMS.some((item) => Math.abs(position.x - item.x) <= item.w / 2 && Math.abs(position.z - item.z) <= item.d / 2 && position.y >= 0 && position.y <= item.h);
      const fires = [Core.vec(-31, 0, 32)];
      if (this.state.boss.active && !this.state.boss.dead) fires.push(...Content.ARENA.fires.slice(0, this.state.boss.fireZoneCount).map(Core.copyVec));
      return { district, indoors: district === "abattoir" || district === "egout" || room, fires };
    }

    getListener() {
      return {
        position: this.camera ? { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z } : { x: this.state.player.position.x, y: this.state.player.position.y + EYE_HEIGHT, z: this.state.player.position.z },
        yaw: this.state.player.yaw
      };
    }

    consumeMovement() {
      const movement = { distance: this.movementDistance, grounded: this.grounded, surface: this.currentSurface };
      this.movementDistance = 0;
      return movement;
    }

    getHUD() {
      const position = this.state.player.position;
      const district = Content.districtAt(position);
      const location = position.y >= 8.5 && position.z >= 16 && position.z <= 45 && Math.abs(position.x) <= 3 ? "sortie" : district;
      const interaction = this.mode === "playing" ? this.nearestInteraction() : null;
      const combat = this.player.getCombatState(this.time);
      return {
        mode: this.mode,
        hp: this.state.player.hp,
        maxHp: Core.PLAYER.maxHp,
        flasks: this.state.player.flasks,
        objective: Core.objectiveText(this.state),
        phase: this.state.phase,
        district,
        location: LOCATION_NAMES[location] || LOCATION_NAMES.fontaine,
        position: Core.copyVec(position),
        boss: {
          visible: this.state.boss.active && !this.state.boss.dead,
          hp: this.state.boss.hp,
          maxHp: this.state.boss.maxHp,
          phase: this.state.boss.phase,
          nodeOpen: this.state.boss.nodeUntil > this.time,
          nodeRemaining: Math.max(0, this.state.boss.nodeUntil - this.time),
          counters: this.state.boss.counters
        },
        combo: { ...combat, grounded: this.grounded },
        interaction: interaction ? { id: interaction.id, type: interaction.type, label: interaction.label } : null,
        playTime: this.state.playTime,
        deaths: this.state.deaths,
        saveAvailable: this.saveAvailable,
        options: this.getOptions(),
        musicState: this.getMusicState()
      };
    }

    consumeEvents() {
      const events = this.frameEvents.slice();
      this.frameEvents = [];
      return events;
    }
  }

  return {
    Mission4Game,
    Game: Mission4Game,
    FIXED_DT,
    PLAYER_RADIUS,
    PLAYER_HEIGHT,
    EYE_HEIGHT,
    GRAVITY,
    GROUND_TOLERANCE,
    VOID_Y,
    SAVE_KEY,
    OPTIONS_KEY,
    ACTIONS,
    DEFAULT_OPTIONS,
    ROAD_RECTS,
    normalizeInput,
    surfaceForGround,
    abattoirLockText
  };
});
