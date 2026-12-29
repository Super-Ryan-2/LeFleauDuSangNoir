// Simulation déterministe des ennemis et du Chœur Écorché. Aucun dégât ne
// valide un objectif de mission : seuls les événements narratifs du runtime le font.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./mission-2-content.js"), require("./mission-2-core.js"));
  } else {
    root.GalliaMission2Simulation = factory(root.GalliaMission2Content, root.GalliaMission2Core);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT, CORE) {
  "use strict";

  const EPSILON = 0.000001;
  const ENEMY_PRESENTATION = Object.freeze({
    charred: Object.freeze({ radius: 0.38, height: 1.8, aggroRange: 8 }),
    stalker: Object.freeze({ radius: 0.34, height: 1.55, aggroRange: 10 }),
    chorister: Object.freeze({ radius: 0.36, height: 1.75, aggroRange: 9 }),
    vein: Object.freeze({ radius: 0.42, height: 0.85, aggroRange: 7 })
  });

  function getEnemyDefinition(type) {
    const base = CONTENT.enemies[type];
    if (!base) throw new Error("Type d’ennemi inconnu : " + type);
    return Object.assign({}, ENEMY_PRESENTATION[type], base, {
      hp: base.maxHp,
      attackCooldown: base.cooldown,
      castTime: base.healCastSeconds || base.telegraph
    });
  }

  function getBossAttack(type, phase) {
    const boss = CONTENT.boss;
    if (type === "wave") return {
      damage: boss.waveDamage,
      windup: boss.waveWindup,
      recovery: phase === 2 ? boss.waveRecoveryPhase2 : boss.waveRecoveryPhase1,
      range: boss.waveRadius
    };
    if (type === "lance") return {
      damage: boss.lanceDamage,
      windup: boss.lanceWindup,
      recovery: phase === 2 ? boss.lanceRecoveryPhase2 : boss.lanceRecoveryPhase1,
      width: boss.lanceWidth,
      range: boss.lanceRange
    };
    if (type === "bell") return {
      damage: boss.bellDamage,
      windup: boss.bellWindup,
      recovery: 0.75,
      radius: boss.bellRadius
    };
    throw new Error("Attaque de boss inconnue : " + type);
  }

  function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function validDelta(delta) {
    if (!finite(delta) || delta < 0 || delta > 0.25) throw new RangeError("Delta de simulation invalide.");
  }

  function distance2D(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function createEnemyInstance(spawn) {
    const definition = getEnemyDefinition(spawn.type);
    if (!definition) throw new Error("Type d’ennemi inconnu : " + spawn.type);
    return {
      id: spawn.id,
      type: spawn.type,
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      groundY: spawn.y,
      spawn: { x: spawn.x, y: spawn.y, z: spawn.z },
      yaw: spawn.yaw || 0,
      radius: definition.radius,
      height: definition.height,
      hp: definition.hp,
      maxHp: definition.hp,
      state: spawn.state || "idle",
      stateRemaining: 0,
      cooldown: spawn.cooldown || 0,
      aggro: Boolean(spawn.aggro),
      attackCount: 0,
      interruptRemaining: 0,
      healCooldown: spawn.healCooldown === undefined ? definition.healInterval || 0 : spawn.healCooldown,
      healTargetId: null,
      distanceMoved: 0,
      hurtFlash: 0,
      dead: false,
      deathTimer: 0,
      bossAdd: Boolean(spawn.bossAdd)
    };
  }

  function createEnemies(zone) {
    return (zone.enemies || []).map(createEnemyInstance);
  }

  function getBlackBloodStage(enemy) {
    if (enemy.dead || enemy.hp <= 0) return 3;
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio <= 0.34) return 2;
    if (ratio <= 0.67) return 1;
    return 0;
  }

  function countAttackers(enemies) {
    return enemies.reduce((count, enemy) => count + (!enemy.dead && (enemy.state === "telegraph" || enemy.state === "leap" || enemy.state === "attack") ? 1 : 0), 0);
  }

  function createGroupClock() {
    return { time: 0, lastStalkerLeapEndedAt: -Infinity };
  }

  function getGroupClock(enemies, context) {
    if (context.groupClock) return context.groupClock;
    if (!enemies.__galliaGroupClock) {
      Object.defineProperty(enemies, "__galliaGroupClock", {
        value: createGroupClock(), writable: true, configurable: true, enumerable: false
      });
    }
    return enemies.__galliaGroupClock;
  }

  function stalkerLeapAllowed(clock) {
    return !finite(clock.lastStalkerLeapEndedAt) || clock.time - clock.lastStalkerLeapEndedAt >= CONTENT.rules.stalkerJumpSpacing - EPSILON;
  }

  function findHealTarget(enemy, enemies, additionalAllies) {
    const allies = enemies.concat(additionalAllies || []);
    let best = null;
    allies.forEach((ally) => {
      if (ally === enemy || ally.dead || ally.hp <= 0 || ally.hp >= ally.maxHp) return;
      if (ally.id === enemy.id) return;
      const distance = distance2D(enemy, ally);
      if (distance > 8 || Math.abs((ally.y || 0) - enemy.y) > 3) return;
      const missing = ally.maxHp - ally.hp;
      if (!best || missing > best.missing || (missing === best.missing && distance < best.distance)) {
        best = { ally, missing, distance };
      }
    });
    if (!best && enemy.hp < enemy.maxHp && !enemy.dead) best = { ally: enemy, missing: enemy.maxHp - enemy.hp, distance: 0 };
    return best ? best.ally : null;
  }

  function moveEnemy(enemy, target, speed, delta, context) {
    const dx = target.x - enemy.x;
    const dz = target.z - enemy.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= EPSILON || speed <= 0) return 0;
    const step = Math.min(speed * delta, distance);
    const zone = context.zone;
    let movementZone = zone;
    if (enemy.type === "stalker" && (zone.walls || []).some((wall) => wall.low)) {
      movementZone = Object.assign({}, zone, { walls: zone.walls.filter((wall) => !wall.low) });
    }
    const resolved = CORE.resolveHorizontal(
      movementZone,
      enemy,
      dx / distance * step,
      dz / distance * step,
      enemy.radius,
      context.progression
    );
    const support = CORE.getFloorHeight(zone, resolved.x, resolved.z, context.progression, enemy.groundY + 0.58);
    if (!support || Math.abs(support.height - enemy.groundY) > 0.62) return 0;
    const actual = Math.hypot(resolved.x - enemy.x, resolved.z - enemy.z);
    enemy.x = resolved.x;
    enemy.z = resolved.z;
    enemy.groundY = support.height;
    enemy.distanceMoved += actual;
    enemy.yaw = Math.atan2(-dx, -dz);
    enemy.y = enemy.groundY;
    return actual;
  }

  function beginStalkerLeap(enemy, player, clock, events) {
    if (!stalkerLeapAllowed(clock)) return false;
    const definition = getEnemyDefinition(enemy.type);
    const dx = player.x - enemy.x;
    const dz = player.z - enemy.z;
    const distance = Math.hypot(dx, dz);
    const travel = Math.min(distance, definition.attackRange);
    const duration = travel / definition.speed;
    enemy.state = "leap";
    enemy.leapElapsed = 0;
    enemy.leapDuration = duration;
    enemy.stateRemaining = duration;
    enemy.leapStart = { x: enemy.x, y: enemy.groundY, z: enemy.z };
    enemy.leapTarget = {
      x: enemy.x + (distance > EPSILON ? dx / distance * travel : 0),
      y: enemy.groundY,
      z: enemy.z + (distance > EPSILON ? dz / distance * travel : 0)
    };
    events.push({
      type: "enemyLeapStart", enemyId: enemy.id, enemyType: enemy.type,
      duration, x: enemy.x, y: enemy.y, z: enemy.z,
      targetX: enemy.leapTarget.x, targetY: enemy.leapTarget.y, targetZ: enemy.leapTarget.z,
      signal: { kind: "stalker-leap", notes: 1 }
    });
    return true;
  }

  function updateStalkerLeap(enemy, delta, context, clock, events) {
    const definition = getEnemyDefinition(enemy.type);
    const player = context.player;
    enemy.leapElapsed += delta;
    const t = enemy.leapDuration <= EPSILON ? 1 : Math.min(1, enemy.leapElapsed / enemy.leapDuration);
    const desiredX = enemy.leapStart.x + (enemy.leapTarget.x - enemy.leapStart.x) * t;
    const desiredZ = enemy.leapStart.z + (enemy.leapTarget.z - enemy.leapStart.z) * t;
    const resolved = CORE.resolveHorizontal(
      context.zone, enemy, desiredX - enemy.x, desiredZ - enemy.z, enemy.radius, context.progression
    );
    const support = CORE.getFloorHeight(context.zone, resolved.x, resolved.z, context.progression, enemy.groundY + 0.58);
    if (support && Math.abs(support.height - enemy.groundY) <= 0.62) {
      enemy.distanceMoved += Math.hypot(resolved.x - enemy.x, resolved.z - enemy.z);
      enemy.x = resolved.x;
      enemy.z = resolved.z;
      enemy.groundY = support.height;
    }
    // Hauteur purement visuelle, reprise de l’ancienne présentation ; portée et dégâts restent ceux du Traqueur.
    enemy.y = enemy.groundY + Math.sin(t * Math.PI) * 0.45;
    enemy.stateRemaining = Math.max(0, enemy.leapDuration - enemy.leapElapsed);
    if (t < 1) return;
    enemy.y = enemy.groundY;
    clock.lastStalkerLeapEndedAt = clock.time;
    const hit = distance2D(enemy, player) <= definition.attackRange + 0.45 && Math.abs((player.y || 0) - enemy.groundY) <= 1.5;
    enemy.attackCount += 1;
    enemy.state = "recovery";
    enemy.stateRemaining = definition.recovery;
    enemy.cooldown = definition.attackCooldown;
    events.push({
      type: "enemyLeapLand", enemyId: enemy.id, enemyType: enemy.type,
      x: enemy.x, y: enemy.y, z: enemy.z, groupTime: clock.time
    });
    events.push({
      type: "enemyAttack", enemyId: enemy.id, enemyType: enemy.type, attackType: "leap", leap: true,
      hit, amount: hit ? definition.damage : 0, x: enemy.x, y: enemy.y, z: enemy.z,
      signal: { kind: "melee-impact", notes: 1 }
    });
  }

  function beginTelegraph(enemy, attackType, events) {
    const definition = getEnemyDefinition(enemy.type);
    const duration = attackType === "heal" ? definition.castTime : definition.telegraph;
    enemy.state = "telegraph";
    enemy.stateRemaining = duration;
    enemy.attackType = attackType || "melee";
    events.push({
      type: "enemyTelegraph",
      enemyId: enemy.id,
      enemyType: enemy.type,
      attackType: enemy.attackType,
      duration,
      x: enemy.x,
      y: enemy.y,
      z: enemy.z,
      signal: enemy.type === "chorister" ? { kind: attackType === "heal" ? "heal" : "held-note", notes: 1 } : null
    });
  }

  function updateEnemies(enemies, delta, context) {
    validDelta(delta);
    const events = [];
    const player = context.player;
    const additionalAllies = context.additionalAllies || [];
    const maximumAttackers = context.maxSimultaneousAttackers === undefined ? CONTENT.rules.maxSimultaneousAttackers : context.maxSimultaneousAttackers;
    const groupClock = getGroupClock(enemies, context);
    groupClock.time += delta;

    enemies.forEach((enemy) => {
      if (enemy.dead) {
        enemy.deathTimer += delta;
        return;
      }
      enemy.hurtFlash = Math.max(0, enemy.hurtFlash - delta);
      enemy.interruptRemaining = Math.max(0, enemy.interruptRemaining - delta);
      if (enemy.interruptRemaining <= EPSILON) enemy.interruptRemaining = 0;
      enemy.cooldown = Math.max(0, enemy.cooldown - delta);
      if (enemy.cooldown <= EPSILON) enemy.cooldown = 0;
      const definition = getEnemyDefinition(enemy.type);
      const distance = distance2D(enemy, player);
      const verticalDistance = Math.abs((player.y || 0) - enemy.groundY);

      if (!enemy.aggro && distance <= definition.aggroRange && verticalDistance <= 3) {
        enemy.aggro = true;
        if (enemy.state === "idle") enemy.state = "chase";
        events.push({ type: "enemyAlert", enemyId: enemy.id, enemyType: enemy.type, x: enemy.x, y: enemy.y, z: enemy.z });
      }
      if (!enemy.aggro) return;

      if (enemy.state === "leap") {
        updateStalkerLeap(enemy, delta, context, groupClock, events);
        return;
      }

      if (enemy.state === "telegraph") {
        enemy.stateRemaining -= delta;
        if (enemy.stateRemaining > EPSILON) return;
        if (enemy.type === "stalker") {
          if (!stalkerLeapAllowed(groupClock)) {
            enemy.stateRemaining = 0;
            return;
          }
          beginStalkerLeap(enemy, player, groupClock, events);
          return;
        }
        if (enemy.attackType === "heal") {
          if (enemy.interruptRemaining > EPSILON) {
            enemy.healTargetId = null;
            enemy.healCooldown = Math.max(enemy.healCooldown, enemy.interruptRemaining);
            enemy.state = "chase";
            events.push({ type: "enemyHealFizzle", reason: "interrupted", enemyId: enemy.id, x: enemy.x, y: enemy.y, z: enemy.z });
            return;
          }
          const allies = enemies.concat(additionalAllies);
          const target = allies.find((ally) => ally.id === enemy.healTargetId) || null;
          if (target && !target.dead && target.hp > 0 && target.hp < target.maxHp && distance2D(enemy, target) <= 8) {
            const healed = Math.min(CONTENT.enemies.chorister.healAmount, target.maxHp - target.hp);
            target.hp += healed;
            events.push({
              type: "enemyHeal", enemyId: enemy.id, targetId: target.id, amount: healed,
              hp: target.hp, x: target.x, y: target.y, z: target.z,
              signal: { kind: "heal-complete", notes: 2 }
            });
          } else {
            events.push({ type: "enemyHealFizzle", enemyId: enemy.id, x: enemy.x, y: enemy.y, z: enemy.z });
          }
          enemy.healTargetId = null;
          enemy.healCooldown = definition.healInterval;
          enemy.state = "chase";
          enemy.cooldown = 0.8;
          return;
        }
        const hit = distance <= definition.attackRange + 0.45 && Math.abs((player.y || 0) - enemy.groundY) <= 1.5;
        enemy.attackCount += 1;
        enemy.state = "recovery";
        enemy.stateRemaining = definition.recovery;
        enemy.cooldown = definition.attackCooldown;
        events.push({
          type: "enemyAttack", enemyId: enemy.id, enemyType: enemy.type, attackType: enemy.attackType || "melee",
          hit, amount: hit ? definition.damage : 0, x: enemy.x, y: enemy.y, z: enemy.z,
          signal: { kind: enemy.type === "chorister" ? "note-impact" : "melee-impact", notes: 1 }
        });
        return;
      }

      if (enemy.state === "recovery") {
        enemy.stateRemaining -= delta;
        if (enemy.stateRemaining <= EPSILON) enemy.state = "chase";
        return;
      }

      if (enemy.type === "chorister") {
        enemy.healCooldown = Math.max(0, enemy.healCooldown - delta);
        if (enemy.healCooldown <= EPSILON) enemy.healCooldown = 0;
        if (enemy.healCooldown <= 0 && enemy.interruptRemaining <= 0) {
          const healTarget = findHealTarget(enemy, enemies, additionalAllies);
          if (healTarget) {
            enemy.healTargetId = healTarget.id;
            beginTelegraph(enemy, "heal", events);
            return;
          }
          enemy.healCooldown = 0.5;
        }
      }

      const inAttackRange = distance <= definition.attackRange && verticalDistance <= 1.5;
      const stalkerWait = enemy.type === "stalker" && !stalkerLeapAllowed(groupClock);
      if (inAttackRange && !stalkerWait && enemy.cooldown <= 0 && countAttackers(enemies) < maximumAttackers) {
        beginTelegraph(enemy, enemy.type === "chorister" ? "held-note" : enemy.type === "stalker" ? "leap" : "melee", events);
        return;
      }

      enemy.state = "chase";
      let movementTarget = player;
      let speed = definition.speed;
      if (enemy.type === "chorister") {
        if (distance < 3.2) {
          movementTarget = { x: enemy.x * 2 - player.x, z: enemy.z * 2 - player.z };
          speed *= 0.85;
        } else if (distance <= 5.8) {
          speed = 0;
        }
      } else if (distance < definition.attackRange * 0.82 || (enemy.type === "stalker" && inAttackRange)) {
        speed = 0;
      }
      if (speed > 0) moveEnemy(enemy, movementTarget, speed, delta, context);
    });
    return events;
  }

  function damageEnemy(enemy, amount = CONTENT.player.swordDamage) {
    if (!finite(amount) || amount <= 0) throw new TypeError("Dégât ennemi invalide.");
    if (enemy.dead) return [];
    const events = [];
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hurtFlash = 0.14;
    enemy.aggro = true;
    events.push({
      type: "enemyHit", enemyId: enemy.id, enemyType: enemy.type, amount,
      hp: enemy.hp, blackBloodStage: getBlackBloodStage(enemy), confirmed: true,
      x: enemy.x, y: enemy.y, z: enemy.z
    });
    if (enemy.type === "chorister" && (enemy.state === "telegraph" || enemy.state === "heal")) {
      const interruptedAttack = enemy.attackType;
      enemy.state = "chase";
      enemy.stateRemaining = 0;
      enemy.healTargetId = null;
      enemy.interruptRemaining = CONTENT.rules.choristerInterruptSeconds;
      enemy.healCooldown = Math.max(enemy.healCooldown, CONTENT.rules.choristerInterruptSeconds);
      enemy.cooldown = Math.max(enemy.cooldown, 0.35);
      events.push({
        type: "enemyInterrupt", enemyId: enemy.id, interruptedAttack,
        duration: CONTENT.rules.choristerInterruptSeconds, x: enemy.x, y: enemy.y, z: enemy.z
      });
    }
    if (enemy.hp <= 0) {
      enemy.dead = true;
      enemy.state = "dead";
      enemy.deathTimer = 0;
      events.push({ type: "enemyDeath", enemyId: enemy.id, enemyType: enemy.type, x: enemy.x, y: enemy.y, z: enemy.z });
    }
    return events;
  }

  function segmentIntersectsCircle(ax, az, bx, bz, cx, cz, radius) {
    const dx = bx - ax;
    const dz = bz - az;
    const lengthSquared = dx * dx + dz * dz;
    if (lengthSquared <= EPSILON) return Math.hypot(cx - ax, cz - az) <= radius;
    const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / lengthSquared));
    const px = ax + dx * t;
    const pz = az + dz * t;
    return Math.hypot(cx - px, cz - pz) <= radius + EPSILON;
  }

  function pointSegmentDistance(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lengthSquared = dx * dx + dz * dz;
    if (lengthSquared <= EPSILON) return { distance: Math.hypot(px - ax, pz - az), t: 0 };
    const t = ((px - ax) * dx + (pz - az) * dz) / lengthSquared;
    const clamped = Math.max(0, Math.min(1, t));
    const x = ax + dx * clamped;
    const z = az + dz * clamped;
    return { distance: Math.hypot(px - x, pz - z), t };
  }

  function createBossState(arena) {
    if (!arena || !arena.bossSpawn || !Array.isArray(arena.resonators) || arena.resonators.length !== 3) {
      throw new Error("Arène du boss incomplète.");
    }
    const spawn = arena.bossSpawn;
    const definition = CONTENT.boss;
    return {
      id: "choeur-ecorche",
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      height: spawn.height,
      radius: spawn.radius,
      hp: definition.maxHp,
      maxHp: definition.maxHp,
      phase: 1,
      state: "dormant",
      stateRemaining: 0,
      cooldown: 1.5,
      attackIndex: 0,
      currentAttack: null,
      resonators: arena.resonators.map((resonator) => ({
        id: resonator.id,
        kind: "resonator",
        x: resonator.x,
        y: resonator.y,
        z: resonator.z,
        height: resonator.height,
        radius: resonator.radius,
        hp: definition.resonatorHp,
        maxHp: definition.resonatorHp,
        active: true,
        respawnRemaining: null
      })),
      exposureRemaining: 0,
      adds: [],
      phasesWithAdds: [],
      bridgeCollapsed: false,
      dead: false,
      arena
    };
  }

  function spawnBossAdds(state, phase, events) {
    if (state.phasesWithAdds.includes(phase)) return;
    state.phasesWithAdds.push(phase);
    const spawns = state.arena.addSpawns.slice((phase - 1) * 2, phase * 2);
    spawns.forEach((spawn, index) => {
      const add = createEnemyInstance({
        id: "boss-phase-" + phase + "-add-" + index,
        type: "chorister",
        x: spawn.x,
        y: spawn.y,
        z: spawn.z,
        aggro: true,
        state: "chase",
        bossAdd: true,
        healCooldown: 4.5 + index * 1.5
      });
      state.adds.push(add);
      events.push({
        type: "bossAddsSpawn", phase, enemyId: add.id, x: add.x, y: add.y, z: add.z,
        signal: { kind: "choir", notes: 3 }
      });
    });
  }

  function startBoss(state) {
    const events = [];
    if (state.state !== "dormant" || state.dead) return events;
    state.state = "idle";
    state.cooldown = 1.5;
    spawnBossAdds(state, 1, events);
    events.push({ type: "bossStart", x: state.x, y: state.y, z: state.z, signal: { kind: "boss-start", notes: 3 } });
    return events;
  }

  function enterPhase2(state, events) {
    if (state.phase !== 1 || state.dead || state.hp > CONTENT.boss.phase2Hp) return;
    state.phase = 2;
    state.bridgeCollapsed = true;
    spawnBossAdds(state, 2, events);
    events.push({ type: "bossPhase2", phase: 2, hp: state.hp, x: state.x, y: state.y, z: state.z, signal: { kind: "phase-2", notes: 4 } });
    events.push({ type: "bridgeCollapse", optional: true, criticalPath: false, x: 13, y: state.y, z: 0, signal: { kind: "collapse", notes: 2 } });
  }

  function getBossTargets(state) {
    const targets = state.resonators.map((resonator) => Object.assign({}, resonator, { disabled: !resonator.active || state.dead }));
    targets.push({
      id: state.id,
      kind: "boss",
      x: state.x,
      y: state.y,
      z: state.z,
      height: state.height,
      radius: state.radius,
      hp: state.hp,
      disabled: state.dead || state.state === "dormant",
      immune: state.exposureRemaining <= 0
    });
    return targets;
  }

  function damageBoss(state, hit) {
    const events = [];
    if (state.dead || state.state === "dormant") return events;
    if (hit.kind === "resonator") {
      const resonator = state.resonators.find((item) => item.id === hit.id);
      if (!resonator || !resonator.active) return events;
      const amount = finite(hit.amount) ? hit.amount : CONTENT.player.swordDamage;
      resonator.hp = Math.max(0, resonator.hp - amount);
      events.push({
        type: "resonatorHit", resonatorId: resonator.id, amount, hp: resonator.hp,
        confirmed: true, x: resonator.x, y: resonator.y, z: resonator.z,
        signal: { kind: "resonator-hit", notes: 1 }
      });
      if (resonator.hp <= 0) {
        resonator.active = false;
        resonator.respawnRemaining = null;
        events.push({
          type: "resonatorBroken", resonatorId: resonator.id, x: resonator.x, y: resonator.y, z: resonator.z,
          signal: { kind: "resonator-break", notes: 2 }
        });
        if (state.resonators.every((item) => !item.active) && state.exposureRemaining <= 0) {
          state.exposureRemaining = CONTENT.boss.exposureSeconds;
          state.state = "exposed";
          state.stateRemaining = 0;
          state.currentAttack = null;
          events.push({
            type: "bossExposureStart", duration: CONTENT.boss.exposureSeconds,
            x: state.x, y: state.y, z: state.z, signal: { kind: "exposure", notes: 3 }
          });
        }
      }
      return events;
    }
    if (hit.kind !== "boss" || hit.id !== state.id) return events;
    if (state.exposureRemaining <= 0) {
      events.push({ type: "bossImmune", confirmed: false, x: state.x, y: state.y, z: state.z, signal: { kind: "immune", notes: 1 } });
      return events;
    }
    const baseDamage = finite(hit.amount) ? hit.amount : CONTENT.player.swordDamage;
    const amount = baseDamage * CONTENT.boss.exposureMultiplier;
    state.hp = Math.max(0, state.hp - amount);
    events.push({
      type: "bossHit", amount, baseDamage, multiplier: CONTENT.boss.exposureMultiplier,
      hp: state.hp, confirmed: true, x: state.x, y: state.y + 1.2, z: state.z,
      signal: { kind: "boss-hit", notes: 1 }
    });
    if (state.hp <= 0) {
      state.dead = true;
      state.state = "dead";
      state.exposureRemaining = 0;
      state.currentAttack = null;
      events.push({ type: "bossDefeated", x: state.x, y: state.y, z: state.z, signal: { kind: "boss-death", notes: 4 } });
    } else {
      enterPhase2(state, events);
    }
    return events;
  }

  function executeBossAttack(state, player) {
    const attack = state.currentAttack;
    const definition = getBossAttack(attack.type, state.phase);
    let hit = false;
    let blockedByResonator = null;
    if (attack.type === "wave") {
      hit = distance2D(state, player) <= definition.range && Math.abs(player.y - state.y) <= 2;
      if (hit) {
        const blocker = state.resonators.find((resonator) => resonator.active && segmentIntersectsCircle(
          state.x, state.z, player.x, player.z, resonator.x, resonator.z, resonator.radius + 0.2
        ));
        if (blocker) {
          hit = false;
          blockedByResonator = blocker.id;
        }
      }
    } else if (attack.type === "lance") {
      const endX = attack.originX + attack.directionX * definition.range;
      const endZ = attack.originZ + attack.directionZ * definition.range;
      const projection = pointSegmentDistance(player.x, player.z, attack.originX, attack.originZ, endX, endZ);
      hit = projection.t >= 0 && projection.t <= 1 && projection.distance <= definition.width / 2 + CONTENT.player.radius && Math.abs(player.y - state.y) <= 1.6;
    } else if (attack.type === "bell") {
      hit = Math.hypot(player.x - attack.targetX, player.z - attack.targetZ) <= definition.radius && Math.abs(player.y - attack.targetY) <= 1.4;
    }
    return {
      type: "bossAttack",
      attackType: attack.type,
      hit,
      blockedByResonator,
      amount: hit ? definition.damage : 0,
      x: state.x,
      y: state.y,
      z: state.z,
      targetX: attack.targetX,
      targetY: attack.targetY,
      targetZ: attack.targetZ,
      directionX: attack.directionX,
      directionZ: attack.directionZ,
      signal: { kind: "impact-" + attack.type, notes: attack.type === "wave" ? 3 : attack.type === "bell" ? 2 : 1 }
    };
  }

  function beginBossAttack(state, player, events) {
    const pattern = state.phase === 1 ? ["wave", "lance"] : ["wave", "bell", "lance", "bell"];
    const attackType = pattern[state.attackIndex % pattern.length];
    state.attackIndex += 1;
    const definition = getBossAttack(attackType, state.phase);
    const dx = player.x - state.x;
    const dz = player.z - state.z;
    const length = Math.hypot(dx, dz);
    const directionX = length > EPSILON ? dx / length : 0;
    const directionZ = length > EPSILON ? dz / length : -1;
    state.currentAttack = {
      type: attackType,
      originX: state.x,
      originZ: state.z,
      targetX: player.x,
      targetY: player.y,
      targetZ: player.z,
      directionX,
      directionZ
    };
    state.state = "windup";
    state.stateRemaining = definition.windup;
    events.push({
      type: "bossInspiration", attackType, duration: definition.windup,
      x: state.x, y: state.y, z: state.z, targetX: player.x, targetY: player.y, targetZ: player.z,
      directionX, directionZ,
      signal: { kind: attackType, notes: attackType === "wave" ? 3 : attackType === "bell" ? 2 : 1 }
    });
  }

  function updateBoss(state, delta, context) {
    validDelta(delta);
    const events = [];
    const player = context.player;
    const addContext = Object.assign({}, context, {
      additionalAllies: (context.additionalAllies || []).concat([{
        id: state.id, x: state.x, y: state.y, z: state.z, hp: state.hp, maxHp: state.maxHp, dead: state.dead
      }])
    });
    const addEvents = updateEnemies(state.adds, delta, addContext);
    events.push(...addEvents);
    addEvents.forEach((event) => {
      if (event.type === "enemyHeal" && event.targetId === state.id) state.hp = event.hp;
    });
    if (state.state === "dormant") return events;

    state.resonators.forEach((resonator) => {
      if (resonator.active || state.exposureRemaining > 0 || !finite(resonator.respawnRemaining)) return;
      resonator.respawnRemaining -= delta;
      if (resonator.respawnRemaining <= EPSILON) {
        resonator.active = true;
        resonator.hp = resonator.maxHp;
        resonator.respawnRemaining = null;
        events.push({
          type: "resonatorRespawn", resonatorId: resonator.id, delay: CONTENT.boss.resonatorRespawnSeconds,
          x: resonator.x, y: resonator.y, z: resonator.z, signal: { kind: "resonator-respawn", notes: 2 }
        });
      }
    });

    if (state.dead) return events;

    if (state.exposureRemaining > 0) {
      state.exposureRemaining = Math.max(0, state.exposureRemaining - delta);
      state.state = "exposed";
      if (state.exposureRemaining <= EPSILON) {
        state.exposureRemaining = 0;
        state.resonators.forEach((resonator) => {
          if (!resonator.active) resonator.respawnRemaining = CONTENT.boss.resonatorRespawnSeconds;
        });
        state.state = "idle";
        state.cooldown = 0.8;
        events.push({ type: "bossExposureEnd", x: state.x, y: state.y, z: state.z, signal: { kind: "exposure-end", notes: 2 } });
      }
      return events;
    }

    if (state.state === "windup") {
      state.stateRemaining -= delta;
      if (state.stateRemaining <= EPSILON) {
        const attack = executeBossAttack(state, player);
        events.push(attack);
        const definition = getBossAttack(attack.attackType, state.phase);
        state.currentAttack = null;
        state.state = "recovery";
        state.stateRemaining = definition.recovery;
      }
      return events;
    }

    if (state.state === "recovery") {
      state.stateRemaining -= delta;
      if (state.stateRemaining <= EPSILON) {
        state.state = "idle";
        state.cooldown = state.phase === 2 ? 0.2 : 0.4;
      }
      return events;
    }

    state.cooldown = Math.max(0, state.cooldown - delta);
    if (state.cooldown <= 0) beginBossAttack(state, player, events);
    return events;
  }

  return Object.freeze({
    createEnemyInstance,
    createEnemies,
    createGroupClock,
    stalkerLeapAllowed,
    getBlackBloodStage,
    countAttackers,
    updateEnemies,
    damageEnemy,
    segmentIntersectsCircle,
    pointSegmentDistance,
    createBossState,
    startBoss,
    getBossTargets,
    damageBoss,
    updateBoss
  });
});
