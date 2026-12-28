/* Bestiaire, director de groupe et Boucher de la mission 4 — logique sans rendu. */
(function attachMission4Combat(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const core = isNode ? require("./core.js") : root.Mission4Core;
  const content = isNode ? require("./content.js") : root.Mission4Content;
  const api = factory(core, content);
  if (isNode) module.exports = api;
  if (root) root.Mission4Combat = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Combat(Core, Content) {
  "use strict";

  const ENEMY_STATS = Object.freeze({
    traqueur: Object.freeze({ hp: 45, speed: 2.25, radius: 0.32, aggro: 11, range: 1.25, windup: 0.45, damage: 16, recovery: 0.55, cooldown: 1.25 }),
    choriste: Object.freeze({ hp: 55, speed: 1.25, radius: 0.35, aggro: 12, range: 1.55, windup: 0.7, damage: 12, recovery: 0.6, cooldown: 1.8, healAmount: 18, healDuration: 1, healCooldown: 5 }),
    veine: Object.freeze({ hp: 70, speed: 0, radius: 0.38, aggro: 10, range: 8, windup: 0.55, damage: 20, recovery: 0.85, cooldown: 2.4, zoneRadius: 1.5 }),
    sentinel: Object.freeze({ hp: 120, speed: 1.35, radius: 0.45, aggro: 12, range: 1.9, windup: 0.75, damage: 24, recovery: 0.65, cooldown: 1.4 }),
    colosse: Object.freeze({ hp: 220, speed: 0.85, radius: 0.75, aggro: 11, range: 3.2, windup: 1.2, damage: 32, recovery: 1, cooldown: 2.8, zoneRadius: 3 })
  });

  const BOSS_ATTACKS = Object.freeze({
    chain: Object.freeze({ id: "chain", name: "Balayage de chaîne", damage: 18, telegraph: 0.65, active: 0.22, recovery: 0.65, parryable: true, signal: "white-shield", shape: "arc", range: 3.6, arc: 140 }),
    cleaver: Object.freeze({ id: "cleaver", name: "Hachoir vertical", damage: 30, telegraph: 1.1, active: 0.18, recovery: 0.85, parryable: false, signal: "red-broken", shape: "ring", radius: 2.8, doubleJumpAvoid: true }),
    charge: Object.freeze({ id: "charge", name: "Charge", damage: 25, telegraph: 0.8, active: 0.42, recovery: 0.8, parryable: false, signal: "red-broken", shape: "line", length: 12, width: 1.5, doubleJumpAvoid: true }),
    hook: Object.freeze({ id: "hook", name: "Crochet", damage: 15, telegraph: 0.75, active: 0.2, recovery: 0.7, parryable: false, signal: "red-broken", shape: "line", length: 10, width: 0.7, cover: true, pull: true })
  });

  function copySpawn(spawn) {
    return {
      id: spawn.id,
      type: spawn.type,
      group: spawn.group,
      district: spawn.district,
      optional: Boolean(spawn.optional),
      elite: Boolean(spawn.elite),
      anchorY: spawn.anchorY
    };
  }

  function createEnemy(spawn) {
    const stats = ENEMY_STATS[spawn.type];
    if (!stats) throw new Error(`Type d’ennemi inconnu: ${spawn.type}`);
    const position = Core.copyVec(spawn.position);
    return {
      ...copySpawn(spawn),
      position,
      spawnPosition: Core.copyVec(position),
      facing: 0,
      hp: stats.hp,
      maxHp: stats.hp,
      dead: false,
      deathAt: null,
      state: "idle",
      stateUntil: 0,
      cooldownUntil: 0,
      stunUntil: 0,
      healLockUntil: 0,
      hasToken: false,
      aggro: false,
      targetPoint: null,
      attackType: null,
      attackShape: null,
      hitDone: false,
      lowered: spawn.type !== "veine",
      hitFlashUntil: 0,
      lastDamageAt: -999,
      lastAttackAt: -999,
      channelTarget: null,
      leapFrom: null,
      leapTo: null
    };
  }

  function pointSegmentDistance(point, start, end) {
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const lengthSquared = dx * dx + dz * dz;
    if (lengthSquared < 0.000001) return Core.distance2D(point, start);
    const t = Core.clamp(((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSquared, 0, 1);
    return Math.hypot(point.x - (start.x + dx * t), point.z - (start.z + dz * t));
  }

  function extendedLine(start, target, length) {
    const dx = target.x - start.x;
    const dz = target.z - start.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.001) return { start: Core.copyVec(start), end: { x: start.x, y: start.y, z: start.z - length } };
    return {
      start: Core.copyVec(start),
      end: { x: start.x + dx / distance * length, y: start.y, z: start.z + dz / distance * length }
    };
  }

  function doubleJumpAvoids(attack, playerPosition, playerState) {
    return Boolean(
      attack.doubleJumpAvoid &&
      playerPosition.y - attack.start.y > 1.1 &&
      playerState &&
      Number.isInteger(playerState.jumpsUsed) &&
      playerState.jumpsUsed >= 2
    );
  }

  function isFrontal(enemy, origin) {
    const forward = Core.flatDirection(enemy.facing);
    const distance = Core.distance2D(enemy.position, origin);
    if (distance < 0.001) return true;
    const dot = ((origin.x - enemy.position.x) * forward.x + (origin.z - enemy.position.z) * forward.z) / distance;
    return dot > 0.2;
  }

  class BossController {
    constructor(state) {
      this.state = state;
      this.position = Core.copyVec(Content.ARENA.bossSpawn);
      this.spawnPosition = Core.copyVec(Content.ARENA.bossSpawn);
      this.facing = 0;
      this.stateName = "idle";
      this.currentAttack = null;
      this.cooldownUntil = 1.5;
      this.stunUntil = 0;
      this.attackIndex = 0;
      this.comboQueue = [];
      this.comboRemaining = 0;
      this.lastPhase = state.boss.phase;
      this.wasExposed = false;
      this.lastFireTick = -999;
      this.hitFlashUntil = 0;
    }

    reset() {
      this.position = Core.copyVec(this.spawnPosition);
      this.facing = 0;
      this.stateName = "idle";
      this.currentAttack = null;
      this.cooldownUntil = 1.5;
      this.stunUntil = 0;
      this.attackIndex = 0;
      this.comboQueue = [];
      this.comboRemaining = 0;
      this.lastPhase = this.state.boss.phase;
      this.wasExposed = false;
      this.lastFireTick = -999;
      this.hitFlashUntil = 0;
    }

    startAttack(type, time, playerPosition) {
      const definition = BOSS_ATTACKS[type];
      if (!definition) throw new Error(`Attaque du Boucher inconnue: ${type}`);
      const start = Core.copyVec(this.position);
      const target = Core.copyVec(playerPosition);
      this.facing = Core.yawTo(start, target);
      const attack = {
        ...definition,
        boss: true,
        enemyId: "boucher",
        startTime: time,
        telegraphUntil: time + definition.telegraph,
        activeUntil: time + definition.telegraph + definition.active,
        recoverUntil: time + definition.telegraph + definition.active + definition.recovery,
        stage: "telegraph",
        start,
        target,
        hitDone: false,
        blockedByCover: false
      };
      if (definition.shape === "line") {
        const line = extendedLine(start, target, definition.length);
        attack.lineStart = line.start;
        attack.lineEnd = line.end;
      }
      if (definition.shape === "ring") attack.target = target;
      this.currentAttack = attack;
      this.stateName = "telegraph";
      return { type: "boss-telegraph", attack, position: Core.copyVec(this.position), time };
    }

    chooseNextAttack(time, playerPosition) {
      let type;
      if (this.state.boss.phase === 3 && this.comboRemaining > 0) {
        type = this.comboQueue.shift();
        this.comboRemaining -= 1;
      } else {
        if (this.state.boss.phase === 3) {
          const combos = [["cleaver", "charge", "chain"], ["hook", "cleaver", "chain"]];
          this.comboQueue = combos[this.attackIndex % combos.length].slice();
          this.comboRemaining = 3;
          type = this.comboQueue.shift();
          this.comboRemaining -= 1;
        } else {
          const cycle = ["chain", "cleaver", "charge", "hook"];
          type = cycle[this.attackIndex % cycle.length];
        }
        this.attackIndex += 1;
      }
      return this.startAttack(type, time, playerPosition);
    }

    impactEvent(attack, time, playerPosition, forcedHit = null, playerState = null) {
      let hit = false;
      let blockedByCover = false;
      if (forcedHit !== null) {
        hit = forcedHit;
      } else if (attack.shape === "ring") {
        const verticalAvoid = doubleJumpAvoids(attack, playerPosition, playerState);
        hit = !verticalAvoid && Core.distance2D(playerPosition, attack.target) <= attack.radius;
      } else if (attack.shape === "arc") {
        hit = Core.inMeleeArc(attack.start, Core.yawTo(attack.start, attack.target), playerPosition, attack.range, attack.arc);
      } else if (attack.shape === "line") {
        blockedByCover = attack.cover && Core.lineBlockedByCover(attack.lineStart, attack.lineEnd, Content.ARENA.tables);
        const verticalAvoid = doubleJumpAvoids(attack, playerPosition, playerState);
        hit = !blockedByCover && !verticalAvoid && pointSegmentDistance(playerPosition, attack.lineStart, attack.lineEnd) <= attack.width / 2 + 0.35;
      }
      attack.hitDone = true;
      attack.blockedByCover = blockedByCover;
      return {
        type: "boss-impact",
        attack,
        enemyId: "boucher",
        hit,
        blockedByCover,
        pull: hit && attack.pull ? Core.copyVec(this.position) : null,
        position: Core.copyVec(this.position),
        time
      };
    }

    update(time, dt, playerPosition, playerState = null) {
      const events = [];
      const boss = this.state.boss;
      if (!boss.active || boss.dead) return events;
      Core.updateBossPhase(this.state, time);
      if (this.lastPhase !== boss.phase) {
        events.push({ type: "boss-phase", phase: boss.phase, previous: this.lastPhase, hooksLowered: boss.hooksLowered, fireZoneCount: boss.fireZoneCount, time });
        this.lastPhase = boss.phase;
        this.cooldownUntil = Math.max(this.cooldownUntil, time + 0.8);
      }
      const exposed = boss.nodeUntil > time;
      if (this.wasExposed && !exposed) events.push({ type: "boss-node-closed", time });
      this.wasExposed = exposed;
      if (time < this.stunUntil) {
        this.stateName = "stunned";
        return events;
      }
      const attack = this.currentAttack;
      if (attack) {
        if (attack.stage === "telegraph" && time >= attack.telegraphUntil) {
          attack.stage = "active";
          this.stateName = "active";
          events.push({ type: "boss-active", attack, time });
          if (attack.shape !== "line" || !attack.doubleJumpAvoid) {
            events.push(this.impactEvent(attack, time, playerPosition, null, playerState));
          }
        }
        if (attack.stage === "active") {
          if (attack.id === "charge") {
            const total = Math.max(0.0001, attack.activeUntil - attack.telegraphUntil);
            const previousProgress = Core.clamp((time - dt - attack.telegraphUntil) / total, 0, 1);
            const progress = Core.clamp((time - attack.telegraphUntil) / total, 0, 1);
            const previous = {
              x: attack.lineStart.x + (attack.lineEnd.x - attack.lineStart.x) * previousProgress,
              y: attack.lineStart.y,
              z: attack.lineStart.z + (attack.lineEnd.z - attack.lineStart.z) * previousProgress
            };
            this.position.x = attack.lineStart.x + (attack.lineEnd.x - attack.lineStart.x) * progress;
            this.position.z = attack.lineStart.z + (attack.lineEnd.z - attack.lineStart.z) * progress;
            if (!attack.hitDone) {
              const verticalAvoid = doubleJumpAvoids(attack, playerPosition, playerState);
              const hit = !verticalAvoid && pointSegmentDistance(playerPosition, previous, this.position) <= attack.width / 2 + 0.35;
              if (hit) events.push(this.impactEvent(attack, time, playerPosition, true, playerState));
            }
          }
          if (time >= attack.activeUntil) {
            attack.stage = "recover";
            this.stateName = "recover";
          }
        }
        if (attack.stage === "recover" && time >= attack.recoverUntil) {
          this.currentAttack = null;
          this.stateName = "idle";
          this.cooldownUntil = time + (this.comboRemaining > 0 ? 0.12 : boss.phase === 3 ? 0.35 : 0.75);
          if (attack.id === "charge") this.position = Core.copyVec(attack.start);
        }
        return events;
      }
      if (time >= this.cooldownUntil) {
        events.push(this.chooseNextAttack(time, playerPosition));
        this.position = Core.copyVec(this.currentAttack.start);
      }
      return events;
    }

    registerParry(time) {
      const result = Core.registerBossParry(this.state, time);
      if (!result.ok) return result;
      this.stunUntil = time + Core.PLAYER.parryBossStun;
      this.currentAttack = null;
      this.comboQueue = [];
      this.comboRemaining = 0;
      this.stateName = "stunned";
      this.cooldownUntil = this.stunUntil + 0.35;
      return { ...result, controllerStunUntil: this.stunUntil };
    }

    registerHook(time, playerPosition = null, hookIndex = 0) {
      const hook = Content.ARENA.hooks[hookIndex];
      if (!hook) return { ok: false, reason: "unknown-hook" };
      if (playerPosition && Core.distance2D(playerPosition, hook.ground) > 2.5) return { ok: false, reason: "distance" };
      if (Core.distance2D(hook.ground, this.position) > 3.2) return { ok: false, reason: "boss-not-under-hook" };
      const result = Core.useArenaHook(this.state, time);
      if (result.ok) {
        this.stunUntil = time + 1.2;
        this.currentAttack = null;
        this.comboQueue = [];
        this.comboRemaining = 0;
        this.stateName = "stunned";
        this.cooldownUntil = this.stunUntil + 0.35;
      }
      return result;
    }

    notifyDamage(time) {
      this.hitFlashUntil = time + 0.16;
    }

    updateFire(time, playerPosition) {
      const boss = this.state.boss;
      if (!boss.active || boss.dead || time - this.lastFireTick < 1) return null;
      const zones = Content.ARENA.fires.slice(0, boss.fireZoneCount);
      const inside = zones.some((zone) => Core.distance2D(playerPosition, zone) <= 1.15 && Math.abs(playerPosition.y - zone.y) < 1.2);
      if (!inside) return null;
      this.lastFireTick = time;
      return {
        type: "fire-impact",
        enemyId: "feu-abattoir",
        hit: true,
        attack: { id: "fire", type: "fire", damage: 10, parryable: false, boss: false },
        position: Core.copyVec(playerPosition),
        time,
        provisional: true
      };
    }
  }

  class Mission4Combat {
    constructor(state, options = {}) {
      this.state = state;
      this.spawns = options.spawns || Content.ENEMY_SPAWNS;
      this.enemies = this.spawns.map((spawn) => createEnemy(spawn));
      this.boss = new BossController(state);
      this.lastTraqueurLeapEnd = -999;
      this.lastTraqueurLeapStart = -999;
      this.events = [];
      const colosse = this.enemies.find((enemy) => enemy.type === "colosse");
      if (colosse && state.colosseDefeated) {
        colosse.dead = true;
        colosse.hp = 0;
        colosse.state = "dead";
      }
    }

    getEnemy(id) {
      return this.enemies.find((enemy) => enemy.id === id) || null;
    }

    livingEnemies(group = null) {
      return this.enemies.filter((enemy) => !enemy.dead && (!group || enemy.group === group));
    }

    resetAfterDeath(inBoss) {
      this.enemies.forEach((enemy) => {
        const preserveColosse = enemy.type === "colosse" && this.state.colosseDefeated;
        const fresh = createEnemy(this.spawns.find((spawn) => spawn.id === enemy.id));
        Object.keys(enemy).forEach((key) => delete enemy[key]);
        Object.assign(enemy, fresh);
        if (preserveColosse) {
          enemy.dead = true;
          enemy.hp = 0;
          enemy.state = "dead";
        }
      });
      this.lastTraqueurLeapEnd = -999;
      this.lastTraqueurLeapStart = -999;
      if (inBoss) this.boss.reset();
    }

    requestToken(enemy, time) {
      if (enemy.hasToken) return true;
      if (enemy.type === "traqueur" && (time - this.lastTraqueurLeapEnd < 0.8 || time - this.lastTraqueurLeapStart < 0.8)) return false;
      const tokenHolders = this.livingEnemies(enemy.group).filter((other) => other.hasToken);
      if (tokenHolders.length >= 2) return false;
      const uncounterable = enemy.type === "veine" || enemy.type === "colosse";
      if (uncounterable && tokenHolders.some((other) => other.type === "veine" || other.type === "colosse")) return false;
      enemy.hasToken = true;
      return true;
    }

    releaseToken(enemy) {
      enemy.hasToken = false;
    }

    beginEnemyAttack(enemy, attackType, time, playerPosition, shape = null) {
      const stats = ENEMY_STATS[enemy.type];
      if (enemy.type === "traqueur" && attackType === "leap") this.lastTraqueurLeapStart = time;
      enemy.state = attackType === "channel" ? "channel" : attackType === "leap" ? "windup" : "windup";
      enemy.attackType = attackType;
      enemy.attackShape = shape;
      enemy.targetPoint = Core.copyVec(playerPosition);
      enemy.stateUntil = time + (attackType === "channel" ? stats.healDuration : stats.windup);
      enemy.hitDone = false;
      const parryable = enemy.type !== "veine" && enemy.type !== "colosse";
      this.events.push({
        type: "telegraph",
        enemyId: enemy.id,
        enemyType: enemy.type,
        attackType,
        parryable,
        shape,
        position: Core.copyVec(enemy.position),
        targetPoint: Core.copyVec(enemy.targetPoint),
        until: enemy.stateUntil,
        damage: stats.damage,
        time
      });
    }

    moveEnemy(enemy, dx, dz) {
      if (!dx && !dz) return null;
      const stats = ENEMY_STATS[enemy.type];
      const moved = Content.moveWithCollisions(enemy.position, dx, dz, stats.radius, Content.getSolids(this.state), enemy.type === "colosse" ? 2.8 : 1.7);
      enemy.position.x = moved.position.x;
      enemy.position.z = moved.position.z;
      if (enemy.type !== "veine") {
        const ground = Content.sampleGround(enemy.position.x, enemy.position.z, enemy.position.y, this.state);
        if (ground.y > -10 && Math.abs(ground.y - enemy.position.y) < 1.2) enemy.position.y = ground.y;
      }
      return moved.collided;
    }

    steer(enemy, target, speed, dt, strafe = 0) {
      const dx = target.x - enemy.position.x;
      const dz = target.z - enemy.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.001) return;
      let dirX = dx / distance;
      let dirZ = dz / distance;
      if (strafe) {
        const oldX = dirX;
        dirX = -dirZ * strafe;
        dirZ = oldX * strafe;
      }
      enemy.facing = Core.yawTo(enemy.position, target);
      const amount = speed * dt;
      const collision = this.moveEnemy(enemy, dirX * amount, dirZ * amount);
      if (collision && !strafe) {
        const side = enemy.id.length % 2 ? 1 : -1;
        this.moveEnemy(enemy, -dirZ * amount * side, dirX * amount * side);
      }
    }

    finishEnemyAttack(enemy, time, recovery, cooldown) {
      enemy.state = "recover";
      enemy.stateUntil = time + recovery;
      enemy.cooldownUntil = time + cooldown;
      enemy.attackType = null;
      enemy.attackShape = null;
      enemy.targetPoint = null;
      this.releaseToken(enemy);
    }

    updateEnemy(enemy, time, dt, playerPosition) {
      const stats = ENEMY_STATS[enemy.type];
      if (enemy.dead) return;
      if (enemy.hitFlashUntil && time > enemy.hitFlashUntil) enemy.hitFlashUntil = 0;
      if (time < enemy.stunUntil) {
        enemy.state = "stunned";
        this.releaseToken(enemy);
        return;
      }
      if (enemy.state === "stunned") enemy.state = "chase";
      const distance = Core.distance2D(enemy.position, playerPosition);
      const vertical = Math.abs(enemy.position.y - playerPosition.y);
      if (!enemy.aggro && distance <= stats.aggro && vertical < 4) enemy.aggro = true;
      if (enemy.aggro && distance > 20) {
        enemy.aggro = false;
        enemy.state = "idle";
        this.releaseToken(enemy);
      }
      if (!enemy.aggro) {
        if (Core.distance2D(enemy.position, enemy.spawnPosition) > 0.4) this.steer(enemy, enemy.spawnPosition, stats.speed * 0.65, dt);
        enemy.state = "idle";
        return;
      }
      if (enemy.state === "windup" || enemy.state === "channel") {
        if (time < enemy.stateUntil) return;
        if (enemy.state === "channel") {
          if (enemy.healLockUntil <= time) {
            const targets = this.livingEnemies(enemy.group)
              .filter((ally) => ally.id !== enemy.id && ally.hp < ally.maxHp && Core.distance2D(ally.position, enemy.position) <= 8)
              .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
            const target = targets[0];
            if (target) {
              const amount = Math.min(stats.healAmount, target.maxHp - target.hp);
              target.hp += amount;
              enemy.channelTarget = target.id;
              this.events.push({ type: "enemy-heal", enemyId: enemy.id, targetId: target.id, amount, position: Core.copyVec(target.position), time });
            }
          }
          this.finishEnemyAttack(enemy, time, 0.4, stats.healCooldown);
          return;
        }
        if (enemy.type === "traqueur") {
          enemy.state = "leap";
          enemy.leapFrom = Core.copyVec(enemy.position);
          enemy.leapTo = Core.copyVec(enemy.targetPoint || playerPosition);
          enemy.stateUntil = time + 0.32;
          enemy.hitDone = false;
          this.events.push({ type: "traqueur-leap-start", enemyId: enemy.id, from: Core.copyVec(enemy.leapFrom), to: Core.copyVec(enemy.leapTo), time });
          return;
        }
        let hit = false;
        let attack = null;
        if (enemy.type === "sentinel") {
          hit = distance <= stats.range + 0.45 && vertical < 1.8;
          attack = { id: `${enemy.id}-epée`, type: "sentinel", damage: stats.damage, parryable: true };
        } else if (enemy.type === "choriste") {
          hit = distance <= stats.range + 0.35 && vertical < 1.8;
          attack = { id: `${enemy.id}-note`, type: "choriste", damage: stats.damage, parryable: true };
        } else if (enemy.type === "veine") {
          const target = enemy.targetPoint || playerPosition;
          hit = Core.distance2D(playerPosition, target) <= stats.zoneRadius && Math.abs(playerPosition.y - target.y) < 2;
          attack = { id: `${enemy.id}-veine`, type: "veine", damage: stats.damage, parryable: false };
          enemy.lowered = true;
          const ground = Content.sampleGround(enemy.position.x, enemy.position.z, enemy.position.y, this.state);
          enemy.position.y = ground.y > -10 ? ground.y : enemy.spawnPosition.y;
          enemy.state = "lowered";
          enemy.stateUntil = time + 0.85;
          enemy.cooldownUntil = time + stats.cooldown;
          this.releaseToken(enemy);
        } else if (enemy.type === "colosse") {
          const shape = enemy.attackShape;
          if (shape && shape.type === "ring") {
            hit = Core.distance2D(playerPosition, shape.center) <= shape.radius;
          } else if (shape && shape.type === "line") {
            hit = pointSegmentDistance(playerPosition, shape.start, shape.end) <= shape.width / 2 + 0.35;
          }
          attack = { id: `${enemy.id}-zone`, type: "colosse", damage: stats.damage, parryable: false };
        }
        enemy.lastAttackAt = time;
        this.events.push({ type: "enemy-impact", enemyId: enemy.id, enemyType: enemy.type, hit, attack, position: Core.copyVec(enemy.position), time });
        if (enemy.type !== "veine") this.finishEnemyAttack(enemy, time, stats.recovery, stats.cooldown);
        return;
      }
      if (enemy.state === "leap") {
        const total = 0.32;
        const remaining = Math.max(0, enemy.stateUntil - time);
        const progress = Core.clamp(1 - remaining / total, 0, 1);
        const previous = Core.copyVec(enemy.position);
        const dx = enemy.leapTo.x - enemy.leapFrom.x;
        const dz = enemy.leapTo.z - enemy.leapFrom.z;
        const length = Math.hypot(dx, dz);
        const travel = Math.min(length, 7 * dt);
        if (length > 0.001) this.moveEnemy(enemy, dx / length * travel, dz / length * travel);
        enemy.position.y = enemy.leapFrom.y + Math.sin(progress * Math.PI) * 1.1;
        if (!enemy.hitDone && Core.distance2D(enemy.position, playerPosition) <= 1.05 && Math.abs(enemy.position.y - playerPosition.y) < 1.5) {
          enemy.hitDone = true;
          enemy.lastAttackAt = time;
          this.events.push({
            type: "enemy-impact",
            enemyId: enemy.id,
            enemyType: enemy.type,
            hit: true,
            attack: { id: `${enemy.id}-bond`, type: "traqueur", damage: stats.damage, parryable: true },
            position: Core.copyVec(enemy.position),
            time
          });
        }
        if (time >= enemy.stateUntil || enemy.hitDone || Core.distance2D(previous, enemy.position) < 0.0001) {
          this.lastTraqueurLeapEnd = time;
          this.finishEnemyAttack(enemy, time, stats.recovery, stats.cooldown);
        }
        return;
      }
      if (enemy.state === "lowered") {
        if (time >= enemy.stateUntil) {
          enemy.lowered = false;
          enemy.position.y = enemy.spawnPosition.y;
          enemy.state = "recover";
          enemy.stateUntil = time + stats.recovery;
          enemy.attackType = null;
          enemy.attackShape = null;
          enemy.targetPoint = null;
        }
        return;
      }
      if (enemy.state === "recover") {
        if (time >= enemy.stateUntil) enemy.state = "chase";
        else return;
      }
      if (time < enemy.cooldownUntil) {
        if (enemy.type === "traqueur" && distance < 7) this.steer(enemy, playerPosition, stats.speed * 0.55, dt, enemy.id.length % 2 ? 1 : -1);
        else if (distance > stats.range * 0.8 && enemy.type !== "veine") this.steer(enemy, playerPosition, stats.speed * 0.65, dt);
        return;
      }
      if (enemy.type === "choriste") {
        const injured = this.livingEnemies(enemy.group).some((ally) => ally.id !== enemy.id && ally.hp < ally.maxHp && Core.distance2D(ally.position, enemy.position) <= 8);
        if (injured && enemy.healLockUntil <= time && distance > 2.2) {
          if (this.requestToken(enemy, time)) this.beginEnemyAttack(enemy, "channel", time, playerPosition);
          return;
        }
      }
      const inRange = enemy.type === "veine" ? distance <= stats.range && vertical < 6 : distance <= stats.range + (enemy.type === "traqueur" ? 4.5 : 0.35);
      if (inRange && vertical < 6) {
        if (!this.requestToken(enemy, time)) {
          if (enemy.type === "traqueur") this.steer(enemy, playerPosition, stats.speed * 0.55, dt, 1);
          return;
        }
        if (enemy.type === "colosse") {
          const shape = distance <= 3.5
            ? { type: "ring", center: Core.copyVec(playerPosition), radius: stats.zoneRadius }
            : (() => { const line = extendedLine(enemy.position, playerPosition, 9); return { type: "line", start: line.start, end: line.end, width: 1.8 }; })();
          this.beginEnemyAttack(enemy, "zone", time, playerPosition, shape);
        } else {
          this.beginEnemyAttack(enemy, enemy.type === "traqueur" ? "leap" : "attack", time, playerPosition, enemy.type === "veine" ? { type: "ring", center: Core.copyVec(playerPosition), radius: stats.zoneRadius } : null);
        }
        return;
      }
      if (enemy.type === "choriste" && distance < 4) {
        const away = { x: enemy.position.x * 2 - playerPosition.x, y: enemy.position.y, z: enemy.position.z * 2 - playerPosition.z };
        this.steer(enemy, away, stats.speed, dt);
      } else if (enemy.type !== "veine") {
        this.steer(enemy, playerPosition, stats.speed, dt, enemy.type === "traqueur" && distance < 7 ? 1 : 0);
      }
      enemy.state = "chase";
    }

    updateEnemies(time, dt, playerPosition) {
      this.events = [];
      this.enemies.forEach((enemy) => this.updateEnemy(enemy, time, dt, playerPosition));
      const events = this.events;
      this.events = [];
      return events;
    }

    update(time, dt, playerPosition, playerState = null) {
      const events = this.updateEnemies(time, dt, playerPosition);
      events.push(...this.boss.update(time, dt, playerPosition, playerState));
      const fire = this.boss.updateFire(time, playerPosition);
      if (fire) events.push(fire);
      return events;
    }

    damageEnemy(enemy, amount, time, attack = {}, origin = null) {
      if (!enemy || enemy.dead || amount <= 0) return { hit: false, damage: 0 };
      const stats = ENEMY_STATS[enemy.type];
      let dealt = amount;
      let blocked = false;
      if (enemy.type === "sentinel" && !attack.counter && time >= enemy.stunUntil && origin && origin.y <= enemy.position.y + 0.8 && isFrontal(enemy, origin)) {
        dealt *= 0.25;
        blocked = true;
      }
      dealt = Math.max(1, Math.round(dealt));
      enemy.hp = Math.max(0, enemy.hp - dealt);
      enemy.aggro = true;
      enemy.lastDamageAt = time;
      enemy.hitFlashUntil = time + 0.16;
      let interrupted = false;
      if (enemy.type === "choriste") {
        interrupted = enemy.state === "channel";
        if (interrupted) {
          enemy.healLockUntil = time + 3;
          enemy.state = "chase";
          enemy.stateUntil = 0;
          enemy.attackType = null;
          enemy.channelTarget = null;
          this.releaseToken(enemy);
        }
      }
      if (attack.knockback && origin) {
        const dx = enemy.position.x - origin.x;
        const dz = enemy.position.z - origin.z;
        const length = Math.hypot(dx, dz) || 1;
        const before = Core.copyVec(enemy.position);
        this.moveEnemy(enemy, dx / length * attack.knockback, dz / length * attack.knockback);
        attack.wallImpact = Core.distance2D(before, enemy.position) < attack.knockback - 0.15;
      }
      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.deathAt = time;
        enemy.state = "dead";
        enemy.lowered = false;
        this.releaseToken(enemy);
        if (enemy.type === "colosse") this.state.colosseDefeated = true;
      }
      return {
        hit: true,
        damage: dealt,
        blocked,
        interrupted,
        dead: enemy.dead,
        enemyId: enemy.id,
        enemyType: enemy.type,
        position: Core.copyVec(enemy.position),
        feedback: enemy.type === "sentinel" ? "neutral" : "blood",
        wallImpact: Boolean(attack.wallImpact),
        hp: enemy.hp,
        maxHp: enemy.maxHp,
        radius: stats.radius,
        time
      };
    }

    performPlayerAttack(attack, origin, yaw, time) {
      const events = [];
      let confirmed = false;
      this.enemies.forEach((enemy) => {
        if (enemy.dead) return;
        if (enemy.type === "veine" && !enemy.lowered && enemy.position.y - origin.y > 1.4) return;
        if (!Core.inMeleeArc(origin, yaw, enemy.position, attack.range + (enemy.type === "colosse" ? 0.65 : 0), attack.arc)) return;
        const result = this.damageEnemy(enemy, attack.damage, time, { ...attack }, origin);
        if (result.hit) {
          confirmed = true;
          events.push({ type: "enemy-hit", ...result, comboStep: attack.comboStep, counter: attack.counter });
        }
      });
      if (!this.state.barricadeBroken && Core.inMeleeArc(origin, yaw, Content.INTERACTION_POINTS.barricade, attack.range + 0.7, attack.arc)) {
        const result = Content.damageBarricade(this.state, attack.damage, time);
        if (result.ok) {
          confirmed = true;
          events.push({ type: "barricade-hit", damage: attack.damage, hp: result.hp, broken: result.broken, objective: result.objective, position: Core.copyVec(Content.INTERACTION_POINTS.barricade), time });
        }
      }
      if (this.state.boss.active && !this.state.boss.dead) {
        const bossPosition = this.boss.position;
        if (Core.inMeleeArc(origin, yaw, bossPosition, attack.range + 1.1, attack.arc)) {
          const result = Core.damageBoss(this.state, attack.damage, time, attack.counter ? "counter" : "sword");
          if (result.ok) {
            confirmed = true;
            this.boss.notifyDamage(time);
            events.push({ type: "boss-hit", ...result, position: Core.copyVec(bossPosition), comboStep: attack.comboStep, counter: attack.counter, time });
          }
        }
      }
      if (this.state.comboUnlocked) {
        Content.DUMMIES.forEach((dummy, index) => {
          if (!Core.inMeleeArc(origin, yaw, dummy.position, attack.range, attack.arc)) return;
          const step = Number.isInteger(attack.comboStep) && attack.comboStep >= 0 ? attack.comboStep : 0;
          const result = Core.registerDummyHit(this.state, index, step, time);
          if (result.ok) {
            confirmed = true;
            events.push({ type: "dummy-hit", ...result, position: Core.copyVec(dummy.position), time });
          }
        });
      }
      if (!confirmed) events.push({ type: "attack-miss", time });
      return { confirmed, events };
    }

    applyHookPull(event, playerPosition, maxDistance = 4) {
      if (!event || !event.pull) return { ok: false, reason: "no-pull" };
      const from = Core.copyVec(playerPosition);
      const dx = event.pull.x - from.x;
      const dz = event.pull.z - from.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 1.4) return { ok: false, reason: "already-close", position: from };
      const travel = Math.min(maxDistance, distance - 1.4);
      const moved = Content.moveWithCollisions(from, dx / distance * travel, dz / distance * travel, 0.35, Content.getSolids(this.state), 1.7);
      playerPosition.x = moved.position.x;
      playerPosition.z = moved.position.z;
      const ground = Content.sampleGround(playerPosition.x, playerPosition.z, playerPosition.y, this.state);
      if (ground.y > -10) playerPosition.y = ground.y;
      return { ok: true, from, position: Core.copyVec(playerPosition), distance: Core.distance2D(from, playerPosition), collided: moved.collided };
    }

    resolvePlayerDefense(event, defense, time) {
      if (!event || !defense) return null;
      if (event.type === "boss-impact" || event.type === "fire-impact") {
        if (defense.type === "parry" && event.type === "boss-impact") {
          const parry = this.boss.registerParry(time);
          return { type: "boss-parried", ...parry, time };
        }
        return null;
      }
      if (event.type === "enemy-impact" && defense.type === "parry") {
        const enemy = this.getEnemy(event.enemyId);
        if (enemy) {
          const interruptedChannel = enemy.type === "choriste" && (enemy.state === "channel" || enemy.attackType === "channel");
          if (interruptedChannel) enemy.healLockUntil = time + 3;
          enemy.stunUntil = time + defense.stun;
          enemy.state = "stunned";
          enemy.stateUntil = enemy.stunUntil;
          enemy.attackType = null;
          enemy.targetPoint = null;
          this.releaseToken(enemy);
          return { type: "enemy-parried", enemyId: enemy.id, stunUntil: enemy.stunUntil, counterDamage: defense.counterDamage, time };
        }
      }
      return null;
    }
  }

  return {
    ENEMY_STATS,
    BOSS_ATTACKS,
    createEnemy,
    pointSegmentDistance,
    extendedLine,
    doubleJumpAvoids,
    isFrontal,
    BossController,
    Mission4Combat
  };
});
