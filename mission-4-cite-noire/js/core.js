/* LeFléauDuSangNoir — Mission 4 : noyau de progression et combat du Porteur.
 * Aucun rendu, aucun réseau. Les valeurs de combat restent des bases à playtester.
 */
(function attachMission4Core(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Mission4Core = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Core() {
  "use strict";

  const SCHEMA = 1;
  const MISSION_ID = "mission-4-cite-noire";
  const DISTRICTS = Object.freeze(["caserne", "aqueduc", "marche", "cathedrale"]);
  const PHASES = Object.freeze(["districts", "abattoir", "boss", "relic", "cistern", "reward", "exit", "complete"]);
  const RITUAL_WORDS = "Que la chair se souvienne.";
  const ROYAL_ORDER = "Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée.";
  const PLAYER = Object.freeze({
    maxHp: 125,
    speed: 4.6,
    flasks: 2,
    healAmount: 45,
    healDuration: 1,
    attackDamage: 20,
    attackRange: 2.2,
    attackArc: 100,
    attackCooldown: 0.65,
    comboDamage: Object.freeze([18, 18, 32]),
    comboInterval: 0.38,
    comboInputBuffer: 0.18,
    comboKnockback: 2,
    dashDistance: 7,
    dashDuration: 0.22,
    dashInvulnerability: 0.16,
    dashRecovery: 0.75,
    jumpImpulse: 6.2,
    doubleJumpImpulse: 5.8,
    coyoteTime: 0.12,
    jumpBuffer: 0.15,
    parryWindow: 0.18,
    parryWindowAssist: 0.25,
    parryRecovery: 0.5,
    parryFailureRecovery: 0.45,
    parryStun: 1.2,
    parryBossStun: 0.65,
    counterDamage: 40
  });

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function vec(x = 0, y = 0, z = 0) {
    return { x, y, z };
  }

  function copyVec(value) {
    return vec(Number(value && value.x) || 0, Number(value && value.y) || 0, Number(value && value.z) || 0);
  }

  function distance2D(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function distance3D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }

  function normalizeAngle(angle) {
    let result = angle;
    while (result > Math.PI) result -= Math.PI * 2;
    while (result < -Math.PI) result += Math.PI * 2;
    return result;
  }

  function flatDirection(yaw) {
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }

  function yawTo(from, to) {
    return Math.atan2(-(to.x - from.x), -(to.z - from.z));
  }

  function inMeleeArc(origin, yaw, target, range = PLAYER.attackRange, arcDegrees = PLAYER.attackArc) {
    const distance = distance2D(origin, target);
    if (distance > range || Math.abs(target.y - origin.y) > 2.2) return false;
    if (distance < 0.0001) return true;
    const direction = flatDirection(yaw);
    const dot = ((target.x - origin.x) * direction.x + (target.z - origin.z) * direction.z) / distance;
    return dot >= Math.cos((arcDegrees * Math.PI / 180) / 2);
  }

  function segmentIntersectsAABB(start, end, box, padding = 0) {
    const minX = Math.min(box.minX, box.maxX) - padding;
    const maxX = Math.max(box.minX, box.maxX) + padding;
    const minZ = Math.min(box.minZ, box.maxZ) - padding;
    const maxZ = Math.max(box.minZ, box.maxZ) + padding;
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    let t0 = 0;
    let t1 = 1;
    const axes = [
      [start.x, dx, minX, maxX],
      [start.z, dz, minZ, maxZ]
    ];
    for (const [origin, delta, minimum, maximum] of axes) {
      if (Math.abs(delta) < 0.000001) {
        if (origin < minimum || origin > maximum) return false;
        continue;
      }
      let near = (minimum - origin) / delta;
      let far = (maximum - origin) / delta;
      if (near > far) [near, far] = [far, near];
      t0 = Math.max(t0, near);
      t1 = Math.min(t1, far);
      if (t0 > t1) return false;
    }
    return true;
  }

  function lineBlockedByCover(start, end, covers) {
    return (covers || []).some((cover) => cover.enabled !== false && segmentIntersectsAABB(start, end, cover, cover.padding || 0));
  }

  function createBossState() {
    return {
      hp: 1250,
      maxHp: 1250,
      active: false,
      dead: false,
      phase: 1,
      counters: 0,
      lastCounterAt: -999,
      nodeUntil: 0,
      hooksLowered: false,
      fireZoneCount: 3,
      totalParries: 0,
      totalHookOpenings: 0
    };
  }

  function createInitialState() {
    return {
      schema: SCHEMA,
      missionId: MISSION_ID,
      phase: "districts",
      completed: [],
      bells: [false, false, false],
      valveOpen: false,
      riverCrossed: false,
      barricadeHp: 80,
      barricadeBroken: false,
      hasKey: false,
      royalOrderRead: false,
      rovanState: "waiting",
      rovanDistrict: null,
      rovanChoice: null,
      colosseDefeated: false,
      colosseLoreRead: false,
      colosseRefillUsed: false,
      lore: [],
      shortcuts: [],
      checkpoint: { id: "fontaine", position: vec(0, 0, 12), yaw: 0 },
      player: {
        hp: PLAYER.maxHp,
        flasks: PLAYER.flasks,
        position: vec(0, 0, 12),
        yaw: 0,
        pitch: 0
      },
      boss: createBossState(),
      relicRecovered: false,
      riteCompleted: false,
      blackBloodRetreated: false,
      comboUnlocked: false,
      dummiesHit: [0, 0, 0],
      exitUnlocked: false,
      seen: [],
      playTime: 0,
      deaths: 0,
      startedAt: 0,
      completedAt: null
    };
  }

  function hasDistrict(state, district) {
    return state.completed.includes(district);
  }

  function districtReady(state, district) {
    if (district === "caserne") return state.bells.length === 3 && state.bells.every(Boolean);
    if (district === "aqueduc") return state.valveOpen && state.riverCrossed;
    if (district === "marche") return state.barricadeBroken && state.barricadeHp <= 0;
    if (district === "cathedrale") return state.hasKey;
    return false;
  }

  function restoreAtCheckpoint(state, id, position, yaw = 0) {
    const safePosition = copyVec(position || state.player.position);
    state.checkpoint = { id, position: copyVec(safePosition), yaw: finite(yaw) ? yaw : 0 };
    state.player.hp = PLAYER.maxHp;
    state.player.flasks = PLAYER.flasks;
    state.player.position = copyVec(safePosition);
    state.player.yaw = finite(yaw) ? yaw : 0;
    state.player.pitch = 0;
  }

  function completeObjective(state, district, time = 0, checkpoint = null) {
    if (!DISTRICTS.includes(district)) return { ok: false, reason: "unknown-district" };
    if (hasDistrict(state, district)) return { ok: false, reason: "already-complete" };
    if (!districtReady(state, district)) return { ok: false, reason: "objective-incomplete" };
    state.completed.push(district);
    const shortcut = {
      caserne: "caserne-fontaine",
      aqueduc: "egout-aqueduc-marche",
      marche: "grande-rue-abattoir",
      cathedrale: "toits-cathedrale-citerne"
    }[district];
    if (!state.shortcuts.includes(shortcut)) state.shortcuts.push(shortcut);
    if (checkpoint) restoreAtCheckpoint(state, `${district}-termine`, checkpoint.position, checkpoint.yaw || 0);
    else {
      state.player.hp = PLAYER.maxHp;
      state.player.flasks = PLAYER.flasks;
    }
    if (state.completed.length >= 2 && state.rovanState === "waiting") state.rovanState = "available";
    if (state.completed.length === 4 && state.rovanState === "done") state.phase = "abattoir";
    return { ok: true, district, shortcut, rovanAvailable: state.rovanState === "available", completed: state.completed.slice() };
  }

  function prepareRovan(state, district) {
    if (state.completed.length < 2 || !["waiting", "available"].includes(state.rovanState)) {
      return { ok: false, reason: "rovan-not-available" };
    }
    if (!DISTRICTS.includes(district)) return { ok: false, reason: "unknown-district" };
    state.rovanState = "available";
    state.rovanDistrict = district;
    return { ok: true, district };
  }

  function startRovan(state, district = state.rovanDistrict) {
    if (state.completed.length < 2 || state.rovanState === "done" || state.rovanState === "active") {
      return { ok: false, reason: "rovan-unavailable" };
    }
    if (!DISTRICTS.includes(district)) return { ok: false, reason: "unknown-district" };
    state.rovanState = "active";
    state.rovanDistrict = district;
    return { ok: true };
  }

  function finishRovan(state, choice = "prove", time = 0) {
    if (state.rovanState !== "active") return { ok: false, reason: "rovan-not-active" };
    state.rovanState = "done";
    state.rovanChoice = choice === "king" ? "king" : "prove";
    if (!state.seen.includes("rovan")) state.seen.push("rovan");
    restoreAtCheckpoint(state, "rovan", state.player.position, state.player.yaw);
    if (state.completed.length === 4) state.phase = "abattoir";
    return { ok: true, choice: state.rovanChoice, fled: true, time };
  }

  function abattoirLockReasons(state) {
    const reasons = [];
    const missing = DISTRICTS.filter((district) => !hasDistrict(state, district));
    if (missing.length) reasons.push("districts");
    if (!state.hasKey) reasons.push("key");
    if (state.rovanState !== "done") reasons.push("rovan");
    if (state.boss.dead) reasons.push("boss-dead");
    return reasons;
  }

  function canEnterAbattoir(state) {
    return abattoirLockReasons(state).length === 0;
  }

  function enterAbattoir(state, checkpoint) {
    const reasons = abattoirLockReasons(state);
    if (reasons.length) return { ok: false, reasons };
    state.phase = "boss";
    state.boss.active = true;
    if (checkpoint) restoreAtCheckpoint(state, "entree-abattoir", checkpoint.position, checkpoint.yaw || 0);
    return { ok: true };
  }

  function updateBossPhase(state, time = 0) {
    const boss = state.boss;
    const ratio = boss.hp / boss.maxHp;
    const nextPhase = ratio <= 0.3 ? 3 : ratio <= 0.6 ? 2 : 1;
    const changed = nextPhase !== boss.phase;
    boss.phase = nextPhase;
    boss.hooksLowered = nextPhase >= 2;
    boss.fireZoneCount = nextPhase >= 2 ? 6 : 3;
    if (boss.dead) boss.active = false;
    if (time - boss.lastCounterAt > 12 && boss.nodeUntil <= time) boss.counters = 0;
    return { changed, phase: nextPhase, hooksLowered: boss.hooksLowered, fireZoneCount: boss.fireZoneCount };
  }

  function damageBoss(state, amount, time = 0, source = "sword") {
    const boss = state.boss;
    if (!boss.active || boss.dead || !finite(amount) || amount <= 0) return { ok: false, damage: 0 };
    const exposed = boss.nodeUntil > time;
    const dealt = Math.max(0, amount) * (exposed ? 2 : 1);
    boss.hp = Math.max(0, boss.hp - dealt);
    if (boss.hp <= 0) {
      boss.dead = true;
      boss.active = false;
      boss.nodeUntil = 0;
      state.phase = "relic";
    } else {
      updateBossPhase(state, time);
    }
    return { ok: true, damage: dealt, exposed, hp: boss.hp, dead: boss.dead, source, phase: boss.phase };
  }

  function registerBossParry(state, time = 0) {
    const boss = state.boss;
    if (!boss.active || boss.dead) return { ok: false, reason: "boss-inactive" };
    if (time - boss.lastCounterAt > 12) boss.counters = 0;
    boss.counters += 1;
    boss.lastCounterAt = time;
    boss.totalParries += 1;
    let opened = false;
    if (boss.counters >= 2) opened = openBossNode(state, time, "parries");
    return { ok: true, counters: boss.counters, stun: PLAYER.parryBossStun, opened, nodeUntil: boss.nodeUntil };
  }

  function openBossNode(state, time = 0, source = "hook") {
    const boss = state.boss;
    if (!boss.active || boss.dead) return false;
    boss.nodeUntil = Math.max(boss.nodeUntil, time + 6);
    boss.counters = 0;
    if (source === "hook") boss.totalHookOpenings += 1;
    return true;
  }

  function useArenaHook(state, time = 0) {
    const boss = state.boss;
    if (!boss.active || boss.dead || !boss.hooksLowered) return { ok: false, reason: "hooks-unavailable" };
    if (boss.nodeUntil > time) return { ok: false, reason: "node-already-open" };
    const opened = openBossNode(state, time, "hook");
    return { ok: opened, opened, nodeUntil: boss.nodeUntil, stun: 1.2 };
  }

  function recoverRelic(state) {
    if (!state.boss.dead || state.relicRecovered) return { ok: false, reason: "relic-unavailable" };
    state.relicRecovered = true;
    state.phase = "cistern";
    if (!state.lore.includes("noeud-de-chair")) state.lore.push("noeud-de-chair");
    return { ok: true, relic: "Nœud de chair" };
  }

  function completeRite(state, words, checkpoint = null) {
    if (!state.relicRecovered || state.riteCompleted) return { ok: false, reason: "rite-unavailable" };
    if (words !== RITUAL_WORDS) return { ok: false, reason: "wrong-words" };
    state.riteCompleted = true;
    state.blackBloodRetreated = true;
    state.comboUnlocked = true;
    state.phase = "reward";
    if (!state.seen.includes("rite-chair")) state.seen.push("rite-chair");
    restoreAtCheckpoint(state, "citerne-rituelle", checkpoint ? checkpoint.position : state.player.position, checkpoint ? checkpoint.yaw || 0 : state.player.yaw);
    return { ok: true, reward: "Combo de Sang", attackInterval: PLAYER.comboInterval, words: RITUAL_WORDS };
  }

  function registerDummyHit(state, index, comboStep, time = 0) {
    if (!state.comboUnlocked || !Number.isInteger(index) || index < 0 || index > 2) return { ok: false };
    if (!Number.isInteger(comboStep) || comboStep < 0 || comboStep > 2) return { ok: false };
    state.dummiesHit[index] += 1;
    state.player.position.y = Math.max(0, state.player.position.y);
    return { ok: true, index, damage: PLAYER.comboDamage[comboStep], knockback: comboStep === 2 ? PLAYER.comboKnockback : 0, safe: true, time };
  }

  function unlockExit(state, checkpoint = null) {
    if (!state.comboUnlocked || state.exitUnlocked) return { ok: false, reason: "exit-unavailable" };
    state.exitUnlocked = true;
    state.phase = "exit";
    if (checkpoint) restoreAtCheckpoint(state, "toits-sortie", checkpoint.position, checkpoint.yaw || 0);
    return { ok: true };
  }

  function completeMission(state, time = 0) {
    if (!state.exitUnlocked) return { ok: false, reason: "exit-locked" };
    state.phase = "complete";
    state.completedAt = time;
    return { ok: true, time, deaths: state.deaths, playTime: state.playTime };
  }

  function respawn(state, time = 0) {
    const inBoss = state.phase === "boss" || (state.boss.active && !state.boss.dead);
    state.deaths += 1;
    if (inBoss) {
      state.boss = createBossState();
      state.boss.active = true;
      state.phase = "boss";
      const entrance = state.checkpoint && state.checkpoint.id === "entree-abattoir" ? state.checkpoint : { id: "entree-abattoir", position: vec(0, 0, -31), yaw: 0 };
      restoreAtCheckpoint(state, "entree-abattoir", entrance.position, entrance.yaw);
    } else {
      restoreAtCheckpoint(state, state.checkpoint.id, state.checkpoint.position, state.checkpoint.yaw);
      if (state.boss.dead) state.phase = state.relicRecovered ? (state.riteCompleted ? state.phase : "cistern") : "relic";
      else if (state.completed.length === 4 && state.rovanState === "done") state.phase = "abattoir";
      else state.phase = "districts";
    }
    return { ok: true, inBoss, checkpoint: state.checkpoint.id, hp: state.player.hp, flasks: state.player.flasks, deaths: state.deaths, time };
  }

  function objectiveText(state) {
    if (state.phase === "complete") return "Départ vers le Palais de Gallia.";
    if (state.phase === "exit") return "Rejoindre la sortie vers le Palais de Gallia.";
    if (state.phase === "reward") return "Éprouver le Combo de Sang sur les toits.";
    if (state.phase === "cistern") return "Porter le Nœud à la citerne rituelle.";
    if (state.phase === "relic") return "Récupérer le Nœud de chair.";
    if (state.phase === "boss") return "Vaincre le Boucher de la Cité-Noire.";
    if (state.rovanState === "available" || state.rovanState === "active") return "Rencontrer le capitaine Rovan.";
    if (state.completed.length === 4) return "Entrer dans l’abattoir central.";
    const remaining = 4 - state.completed.length;
    return remaining === 4 ? "Explorer les quatre quartiers de la Cité-Noire." : `Ouvrir l’abattoir : ${remaining} quartier${remaining > 1 ? "s" : ""} restant${remaining > 1 ? "s" : ""}.`;
  }

  function validPosition(position) {
    return position && ["x", "y", "z"].every((axis) => finite(position[axis])) && Math.abs(position.x) < 1000 && Math.abs(position.y) < 1000 && Math.abs(position.z) < 1000;
  }

  function validateSave(state) {
    if (!state || state.schema !== SCHEMA || state.missionId !== MISSION_ID) return false;
    if (!PHASES.includes(state.phase) || !Array.isArray(state.completed)) return false;
    if (state.completed.some((district) => !DISTRICTS.includes(district)) || new Set(state.completed).size !== state.completed.length) return false;
    if (!Array.isArray(state.bells) || state.bells.length !== 3 || state.bells.some((value) => typeof value !== "boolean")) return false;
    if (hasDistrict(state, "caserne") && !state.bells.every(Boolean)) return false;
    if (hasDistrict(state, "aqueduc") && !(state.valveOpen && state.riverCrossed)) return false;
    if (hasDistrict(state, "marche") && !(state.barricadeBroken && state.barricadeHp <= 0)) return false;
    if (hasDistrict(state, "cathedrale") && !state.hasKey) return false;
    if (!["waiting", "available", "active", "done"].includes(state.rovanState)) return false;
    if (["available", "active", "done"].includes(state.rovanState) && state.completed.length < 2) return false;
    if (state.rovanState === "done" && !state.seen.includes("rovan")) return false;
    if (!state.player || !validPosition(state.player.position) || !validPosition(state.checkpoint && state.checkpoint.position)) return false;
    if (!finite(state.player.hp) || state.player.hp < 0 || state.player.hp > PLAYER.maxHp) return false;
    if (!Number.isInteger(state.player.flasks) || state.player.flasks < 0 || state.player.flasks > PLAYER.flasks) return false;
    if (!finite(state.player.yaw) || !finite(state.player.pitch) || !finite(state.playTime) || state.playTime < 0 || !Number.isInteger(state.deaths) || state.deaths < 0) return false;
    if (!state.boss || !finite(state.boss.hp) || state.boss.hp < 0 || state.boss.hp > 1250 || ![1, 2, 3].includes(state.boss.phase)) return false;
    if (state.boss.dead && state.boss.hp !== 0) return false;
    if ((state.boss.active || state.boss.dead) && (state.completed.length !== 4 || !state.hasKey || state.rovanState !== "done")) return false;
    if (state.relicRecovered && !state.boss.dead) return false;
    if ((state.riteCompleted || state.comboUnlocked || state.blackBloodRetreated) && !state.relicRecovered) return false;
    if (state.comboUnlocked !== state.riteCompleted || state.blackBloodRetreated !== state.riteCompleted) return false;
    if (state.exitUnlocked && !state.comboUnlocked) return false;
    if (state.phase === "complete" && !state.exitUnlocked) return false;
    if (!Array.isArray(state.dummiesHit) || state.dummiesHit.length !== 3 || state.dummiesHit.some((value) => !Number.isInteger(value) || value < 0)) return false;
    return true;
  }

  function serializeSave(state) {
    if (!validateSave(state)) throw new Error("Sauvegarde de mission 4 invalide");
    return JSON.stringify({ savedAt: Date.now(), state });
  }

  function deserializeSave(text) {
    try {
      const parsed = JSON.parse(String(text));
      const state = parsed && parsed.state ? parsed.state : parsed;
      return validateSave(state) ? state : null;
    } catch (_) {
      return null;
    }
  }

  class PlayerCombat {
    constructor(state, options = {}) {
      this.state = state;
      this.options = {
        parryAssist: Boolean(options.parryAssist),
        reduceDamage: Boolean(options.reduceDamage)
      };
      this.nextAttackAt = 0;
      this.attackBufferedUntil = -1;
      this.attackLockUntil = 0;
      this.thirdLockUntil = 0;
      this.comboStep = 0;
      this.comboResetAt = 0;
      this.lastAttackStep = -1;
      this.dash = null;
      this.dashReadyAt = 0;
      this.lastGroundedAt = -999;
      this.jumpBufferedUntil = -1;
      this.jumpsUsed = 0;
      this.parryStart = -999;
      this.parryUntil = -999;
      this.parryReadyAt = 0;
      this.counterUntil = -1;
      this.healing = null;
    }

    get player() {
      return this.state.player;
    }

    get dead() {
      return this.player.hp <= 0;
    }

    setOptions(options = {}) {
      this.options.parryAssist = Boolean(options.parryAssist);
      this.options.reduceDamage = Boolean(options.reduceDamage);
    }

    resetTimers() {
      this.nextAttackAt = 0;
      this.attackBufferedUntil = -1;
      this.attackLockUntil = 0;
      this.thirdLockUntil = 0;
      this.comboStep = 0;
      this.comboResetAt = 0;
      this.lastAttackStep = -1;
      this.dash = null;
      this.dashReadyAt = 0;
      this.jumpBufferedUntil = -1;
      this.jumpsUsed = 0;
      this.parryStart = -999;
      this.parryUntil = -999;
      this.parryReadyAt = 0;
      this.counterUntil = -1;
      this.healing = null;
    }

    restore() {
      this.player.hp = PLAYER.maxHp;
      this.player.flasks = PLAYER.flasks;
      this.resetTimers();
    }

    setGrounded(time) {
      this.lastGroundedAt = time;
      this.jumpsUsed = 0;
    }

    pressAttack(time) {
      if (this.dead) return [];
      if (this.counterUntil >= time) {
        this.counterUntil = -1;
        this.nextAttackAt = time + 0.5;
        this.attackLockUntil = time + 0.24;
        return [{ type: "attack", damage: PLAYER.counterDamage, range: PLAYER.attackRange, arc: PLAYER.attackArc, counter: true, knockback: 0, time }];
      }
      this.attackBufferedUntil = time + (this.state.comboUnlocked ? PLAYER.comboInputBuffer : 0.15);
      return this.update(time, false);
    }

    executeAttack(time) {
      if (this.state.comboUnlocked && this.comboStep !== 0 && time > this.comboResetAt) this.comboStep = 0;
      const step = this.state.comboUnlocked ? this.comboStep : -1;
      const damage = step >= 0 ? PLAYER.comboDamage[step] : PLAYER.attackDamage;
      const interval = this.state.comboUnlocked ? PLAYER.comboInterval : PLAYER.attackCooldown;
      const event = {
        type: "attack",
        damage,
        range: PLAYER.attackRange,
        arc: PLAYER.attackArc,
        comboStep: step,
        comboCount: step >= 0 ? step + 1 : 1,
        knockback: step === 2 ? PLAYER.comboKnockback : 0,
        counter: false,
        time
      };
      this.lastAttackStep = step;
      this.nextAttackAt = time + interval;
      this.attackLockUntil = time + (step === 2 ? 0.34 : 0.18);
      if (step === 2) {
        this.thirdLockUntil = time + 0.34;
        this.comboStep = 0;
        this.comboResetAt = time + 0.7;
      } else if (step >= 0) {
        this.comboStep = step + 1;
        this.comboResetAt = time + 0.76;
      }
      this.attackBufferedUntil = -1;
      return event;
    }

    update(time) {
      const events = [];
      if (this.healing && time >= this.healing.end) {
        const amount = Math.min(PLAYER.healAmount, PLAYER.maxHp - this.player.hp);
        this.player.hp += amount;
        this.player.flasks = Math.max(0, this.player.flasks - 1);
        events.push({ type: "healed", amount, hp: this.player.hp, flasks: this.player.flasks, time });
        this.healing = null;
      }
      if (!this.dead && this.attackBufferedUntil >= time && time >= this.nextAttackAt && time >= this.attackLockUntil) {
        events.push(this.executeAttack(time));
      }
      if (this.attackBufferedUntil < time) this.attackBufferedUntil = -1;
      if (this.comboStep !== 0 && time > this.comboResetAt) this.comboStep = 0;
      if (this.counterUntil >= 0 && time > this.counterUntil) this.counterUntil = -1;
      if (this.dash && time >= this.dash.until) this.dash = null;
      return events;
    }

    tryDash(time, direction) {
      if (this.dead || time < this.dashReadyAt || time < this.thirdLockUntil || this.healing) return null;
      let dx = finite(direction && direction.x) ? direction.x : 0;
      let dz = finite(direction && direction.z) ? direction.z : 0;
      if (Math.hypot(dx, dz) < 0.001) {
        const forward = flatDirection(this.player.yaw);
        dx = forward.x;
        dz = forward.z;
      }
      const length = Math.hypot(dx, dz);
      dx /= length;
      dz /= length;
      this.dash = {
        start: time,
        until: time + PLAYER.dashDuration,
        invulnerableUntil: time + PLAYER.dashInvulnerability,
        dx,
        dz,
        speed: PLAYER.dashDistance / PLAYER.dashDuration
      };
      this.dashReadyAt = time + PLAYER.dashRecovery;
      this.attackBufferedUntil = -1;
      if (this.lastAttackStep === 1) this.comboStep = 0;
      return { type: "dash", distance: PLAYER.dashDistance, duration: PLAYER.dashDuration, invulnerability: PLAYER.dashInvulnerability, recovery: PLAYER.dashRecovery, dx, dz, time };
    }

    dashVelocity(time) {
      if (!this.dash || time < this.dash.start || time >= this.dash.until) return null;
      return { x: this.dash.dx * this.dash.speed, z: this.dash.dz * this.dash.speed };
    }

    pressJump(time, grounded) {
      if (this.dead || this.healing) return null;
      if (grounded) this.setGrounded(time);
      this.jumpBufferedUntil = time + PLAYER.jumpBuffer;
      return this.consumeJump(time, grounded);
    }

    consumeJump(time, grounded) {
      if (this.jumpBufferedUntil < time) return null;
      const coyote = time - this.lastGroundedAt <= PLAYER.coyoteTime;
      let impulse = 0;
      if ((grounded || coyote) && this.jumpsUsed === 0) {
        impulse = PLAYER.jumpImpulse;
        this.jumpsUsed = 1;
      } else if (this.jumpsUsed > 0 && this.jumpsUsed < 2) {
        impulse = PLAYER.doubleJumpImpulse;
        this.jumpsUsed = 2;
      }
      if (!impulse) return null;
      this.jumpBufferedUntil = -1;
      return { type: "jump", impulse, double: this.jumpsUsed === 2, jumpsUsed: this.jumpsUsed, time };
    }

    tryParry(time) {
      if (this.dead || time < this.parryReadyAt || this.healing || time < this.thirdLockUntil) return null;
      const window = this.options.parryAssist ? PLAYER.parryWindowAssist : PLAYER.parryWindow;
      this.parryStart = time;
      this.parryUntil = time + window;
      this.parryReadyAt = time + PLAYER.parryFailureRecovery;
      return { type: "parry-start", window, recovery: PLAYER.parryFailureRecovery, time };
    }

    receiveAttack(time, attack) {
      if (this.dead) return { type: "ignored", damage: 0 };
      if (this.dash && time >= this.dash.start && time < this.dash.invulnerableUntil) {
        return { type: "dodged", damage: 0, attack: attack.id || attack.type || "attack" };
      }
      if (attack.parryable && time >= this.parryStart && time <= this.parryUntil) {
        const stun = attack.boss ? PLAYER.parryBossStun : PLAYER.parryStun;
        this.parryUntil = -999;
        this.parryReadyAt = time + PLAYER.parryRecovery;
        this.counterUntil = time + stun;
        return { type: "parry", damage: 0, stun, counterDamage: PLAYER.counterDamage, counterUntil: this.counterUntil, attack: attack.id || attack.type || "attack" };
      }
      const raw = Math.max(0, Number(attack.damage) || 0);
      const damage = Math.round(raw * (this.options.reduceDamage ? 0.8 : 1));
      this.player.hp = Math.max(0, this.player.hp - damage);
      const interrupted = Boolean(this.healing);
      this.healing = null;
      this.comboStep = 0;
      this.attackBufferedUntil = -1;
      this.counterUntil = -1;
      return { type: "hit", damage, hp: this.player.hp, dead: this.dead, interrupted, attack: attack.id || attack.type || "attack", time };
    }

    tryHeal(time) {
      if (this.dead || this.healing || this.player.flasks <= 0 || this.player.hp >= PLAYER.maxHp || time < this.thirdLockUntil) return null;
      this.healing = { start: time, end: time + PLAYER.healDuration };
      this.attackBufferedUntil = -1;
      return { type: "heal-start", duration: PLAYER.healDuration, amount: PLAYER.healAmount, time };
    }

    getCombatState(time = 0) {
      return {
        hp: this.player.hp,
        flasks: this.player.flasks,
        comboStep: this.comboStep,
        comboUnlocked: this.state.comboUnlocked,
        attackReady: time >= this.nextAttackAt,
        dashReady: time >= this.dashReadyAt && time >= this.thirdLockUntil,
        dashing: Boolean(this.dash && time < this.dash.until),
        invulnerable: Boolean(this.dash && time < this.dash.invulnerableUntil),
        parryActive: time >= this.parryStart && time <= this.parryUntil,
        parryReady: time >= this.parryReadyAt,
        counterReady: time <= this.counterUntil,
        healing: this.healing ? clamp((time - this.healing.start) / PLAYER.healDuration, 0, 1) : 0,
        jumpsUsed: this.jumpsUsed
      };
    }
  }

  return {
    SCHEMA,
    MISSION_ID,
    DISTRICTS,
    PHASES,
    PLAYER,
    RITUAL_WORDS,
    ROYAL_ORDER,
    clamp,
    finite,
    vec,
    copyVec,
    distance2D,
    distance3D,
    normalizeAngle,
    flatDirection,
    yawTo,
    inMeleeArc,
    segmentIntersectsAABB,
    lineBlockedByCover,
    createBossState,
    createInitialState,
    hasDistrict,
    districtReady,
    restoreAtCheckpoint,
    completeObjective,
    prepareRovan,
    startRovan,
    finishRovan,
    abattoirLockReasons,
    canEnterAbattoir,
    enterAbattoir,
    updateBossPhase,
    damageBoss,
    registerBossParry,
    openBossNode,
    useArenaHook,
    recoverRelic,
    completeRite,
    registerDummyHit,
    unlockExit,
    completeMission,
    respawn,
    objectiveText,
    validateSave,
    serializeSave,
    deserializeSave,
    PlayerCombat
  };
});
