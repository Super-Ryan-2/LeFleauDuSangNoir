// LeFléauDuSangNoir : missions 3 et 4. Logique de jeu pure, sans DOM ni THREE.
// Les valeurs viennent de docs/bible-canonique.md (sections 14, 15, 16 et 17).
// Les choix de travail réversibles sont préfixés W3- ou W4- et listés dans le
// README de chaque mission : ils ne deviennent pas du canon par leur implémentation.

const GalliaLogic = (() => {
  const RULES = Object.freeze({
    maxHp: 125,
    walkSpeed: 2.4,
    runSpeed: 4.6,
    gravity: 12,
    jumpImpulse: 4.4,
    doubleJumpImpulse: 5.8,
    coyoteTime: 0.12,
    jumpBuffer: 0.15,
    playerRadius: 0.34,
    eyeHeight: 1.6,
    sword: { damage: 20, interval: 0.65, range: 2.2, arcDegrees: 100, impactTime: 0.18, duration: 0.42 },
    swordAfterCombo: { interval: 0.45 },
    heal: { fioles: 2, amount: 45, duration: 1 },
    dash: { distance: 7, duration: 0.22, iframes: 0.16, recovery: 0.75 },
    counter: { window: 0.18, windowAssist: 0.25, recovery: 0.5, failRecovery: 0.45, stunNormal: 1.2, stunBoss: 0.65, counterAttack: 40 },
    combo: { damages: [18, 18, 32], cadence: 0.38, buffer: 0.18, knockback: 2 },
    inputBuffer: 0.15,
    maxAttackers: 2,
    traqueurLeapSpacing: 0.8,
    choristeLockout: 3
  });

  const ENEMY_TYPES = Object.freeze({
    rodeur: { hp: 60, speed: 1.1, aggro: 8, range: 1.7, announce: 0.8, damage: 18, cooldown: 1.4, recover: 0.65, counterable: true, label: "Rôdeur" },
    traqueur: { hp: 45, speed: 2.6, aggro: 10, range: 2.0, announce: 0.45, damage: 14, cooldown: 1.1, recover: 0.5, counterable: true, leap: true, label: "Traqueur" },
    choriste: { hp: 55, speed: 1.4, aggro: 9, range: 7, announce: 1.0, damage: 0, cooldown: 2.2, recover: 0.6, counterable: true, support: true, heal: 25, label: "Choriste" },
    sentinelle: { hp: 120, speed: 1.0, aggro: 9, range: 2.1, announce: 0.7, damage: 22, cooldown: 1.6, recover: 0.8, counterable: true, shield: true, label: "Sentinelle" },
    veine: { hp: 70, speed: 1.8, aggro: 11, range: 6, announce: 0.55, damage: 16, cooldown: 1.5, recover: 0.7, counterable: false, ranged: true, label: "Veine rampante" },
    colosse: { hp: 220, speed: 0.9, aggro: 11, range: 3.2, announce: 1.2, damage: 30, cooldown: 2.0, recover: 1.0, counterable: false, aoe: true, label: "Colosse" }
  });

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function dist2d(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

  // Dash canonique de 7 m : la direction est normalisée, y compris pour une
  // entrée analogique partielle ou diagonale. La magnitude ne réduit pas la distance.
  function normalizeDash(inputX, inputZ, yaw, distance = RULES.dash.distance) {
    let x = Number(inputX) || 0;
    let z = Number(inputZ) || 0;
    let length = Math.hypot(x, z);
    if (length < 0.0001) {
      x = -Math.sin(yaw || 0);
      z = -Math.cos(yaw || 0);
      length = Math.hypot(x, z);
    }
    return { x: (x / length) * distance, z: (z / length) * distance, length: distance };
  }

  function createPlayer(capabilities = {}) {
    return {
      pos: { x: 0, y: 0, z: 0 },
      yaw: 0, pitch: 0,
      vel: { x: 0, y: 0, z: 0 },
      hp: RULES.maxHp, maxHp: RULES.maxHp,
      fioles: RULES.heal.fioles, maxFioles: RULES.heal.fioles,
      capabilities: Object.assign({ dash: true, run: true, doubleJump: true, counter: false, combo: false }, capabilities),
      grounded: true, jumpsUsed: 0, coyote: 0, jumpBuffer: 0,
      attackCooldown: 0, attackTime: -1, attackHitDone: false,
      comboStep: 0, comboTimer: 0, comboQueued: false,
      dashTime: 0, dashCooldown: 0, dashRemaining: 0, dashDir: { x: 0, z: -1 }, iframes: 0,
      healTime: 0,
      counterState: "idle", counterTimer: 0, counterWindow: 0,
      counterAttackReady: false, counterAttackTimer: 0,
      grabbed: false, grabHits: 0, grabTimer: 0,
      hurtTimer: 0, dead: false,
      tutorialProtect: false,
      options: { counterAssist: false, enemyDamageReduction: false }
    };
  }

  function pushEvent(events, type, data) { events.push(Object.assign({ type }, data)); }

  function applyDamageToPlayer(player, amount, events, source = {}) {
    if (player.dead || player.iframes > 0) return 0;
    let finalAmount = amount;
    if (player.options.enemyDamageReduction) finalAmount = Math.round(amount * 0.8);
    // Counter parfait : fenêtre active et attaque contrable.
    if (player.counterState === "window" && source.counterable) {
      player.counterState = "recovery";
      player.counterTimer = RULES.counter.recovery;
      // La contre-attaque reste disponible pendant tout l'étourdissement canonique,
      // pas seulement pendant la récupération de 0,50 s du joueur.
      player.counterAttackTimer = source.boss ? RULES.counter.stunBoss : RULES.counter.stunNormal;
      player.counterAttackReady = true;
      pushEvent(events, "counterSuccess", { sourceId: source.sourceId || null, boss: !!source.boss });
      return 0;
    }
    player.hp -= finalAmount;
    player.hurtTimer = 0.16;
    if (player.healTime > 0) {
      player.healTime = 0;
      pushEvent(events, "healInterrupted", {});
    }
    if (player.tutorialProtect && player.hp < 1) {
      player.hp = 1;
      pushEvent(events, "tutorialFloor", {});
    }
    if (player.hp <= 0) {
      player.hp = 0;
      player.dead = true;
      pushEvent(events, "playerDeath", {});
    }
    pushEvent(events, "playerHurt", { amount: finalAmount });
    return finalAmount;
  }

  // Mise à jour du joueur. world fournit groundHeightAt(x,z) et moveWithCollisions(pos, dx, dz, radius).
  function updatePlayer(player, input, dt, world, events) {
    if (player.dead) return;
    player.iframes = Math.max(0, player.iframes - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    player.coyote = Math.max(0, player.coyote - dt);
    if (input.jumpPressed) player.jumpBuffer = RULES.jumpBuffer;

    // Minuteur indépendant de la récupération : 1,20 s contre un ennemi normal,
    // 0,65 s contre un boss. Une seule contre-attaque de 40 dégâts est disponible.
    if (player.counterAttackTimer > 0) {
      player.counterAttackTimer = Math.max(0, player.counterAttackTimer - dt);
      if (player.counterAttackTimer <= 0 && player.counterAttackReady) {
        player.counterAttackReady = false;
        pushEvent(events, "counterWindowClosed", {});
      }
    }

    // Compteur : fenêtre puis récupération ; échec = récupération vulnérable.
    if (player.capabilities.counter && input.counterPressed && player.counterState === "idle" && player.dashTime <= 0) {
      player.counterState = "window";
      player.counterWindow = player.options.counterAssist ? RULES.counter.windowAssist : RULES.counter.window;
      player.counterTimer = player.counterWindow;
      player.counterAttackReady = false;
      player.counterAttackTimer = 0;
      pushEvent(events, "counterStart", {});
    }
    if (player.counterState === "window") {
      player.counterTimer -= dt;
      if (player.counterTimer <= 0) {
        player.counterState = "fail";
        player.counterTimer = RULES.counter.failRecovery;
        player.counterAttackReady = false;
        player.counterAttackTimer = 0;
        pushEvent(events, "counterFail", {});
      }
    } else if (player.counterState === "recovery" || player.counterState === "fail") {
      player.counterTimer -= dt;
      if (player.counterTimer <= 0) player.counterState = "idle";
    }

    // Emprise du Gardien : deux coups d'épée sur l'ancrage libèrent le joueur (W3-04).
    if (player.grabbed) {
      player.grabTimer -= dt;
      if (input.attackPressed) {
        player.grabHits += 1;
        pushEvent(events, "grabHit", { hits: player.grabHits });
        if (player.grabHits >= 2) {
          player.grabbed = false;
          player.grabHits = 0;
          pushEvent(events, "grabEscaped", {});
        }
      }
      if (player.grabTimer <= 0 && player.grabbed) {
        player.grabbed = false;
        player.grabHits = 0;
        pushEvent(events, "grabEscaped", { timeout: true });
      }
      return;
    }

    // Soin interruptible.
    if (input.healPressed && player.healTime <= 0 && player.fioles > 0 && player.hp < player.maxHp && player.dashTime <= 0) {
      player.healTime = RULES.heal.duration;
      pushEvent(events, "healStart", {});
    }
    if (player.healTime > 0) {
      player.healTime -= dt;
      if (player.healTime <= 0) {
        player.fioles -= 1;
        player.hp = Math.min(player.maxHp, player.hp + RULES.heal.amount);
        pushEvent(events, "healDone", { hp: player.hp, fioles: player.fioles });
      }
    }

    // Dash.
    if (input.dashPressed && player.capabilities.dash && player.dashCooldown <= 0 && player.dashTime <= 0 && player.healTime <= 0) {
      const direction = normalizeDash(input.moveX, input.moveZ, player.yaw, RULES.dash.distance);
      const length = Math.hypot(direction.x, direction.z);
      player.dashDir = { x: direction.x / length, z: direction.z / length };
      player.dashTime = RULES.dash.duration;
      player.dashRemaining = RULES.dash.distance;
      player.iframes = RULES.dash.iframes;
      // Le dash annule le combo après le deuxième coup, jamais pendant le
      // troisième : celui-ci doit aller jusqu'à son impact (canon mission 4).
      if (player.comboStep === 2) {
        player.comboStep = 0;
        player.comboTimer = 0;
        pushEvent(events, "comboCancelled", {});
      }
      pushEvent(events, "dashStart", {});
    }

    let dx = 0;
    let dz = 0;
    if (player.dashTime > 0) {
      player.dashTime -= dt;
      const speed = RULES.dash.distance / RULES.dash.duration;
      const stepLength = Math.min(speed * dt, player.dashRemaining === undefined ? speed * dt : player.dashRemaining);
      if (player.dashRemaining !== undefined) player.dashRemaining -= stepLength;
      dx = player.dashDir.x * stepLength;
      dz = player.dashDir.z * stepLength;
      if (player.dashTime <= 0 || (player.dashRemaining !== undefined && player.dashRemaining <= 0.0001)) {
        player.dashTime = 0;
        player.dashCooldown = RULES.dash.recovery;
      }
    } else if (player.healTime <= 0) {
      const length = Math.hypot(input.moveX || 0, input.moveZ || 0);
      if (length > 0.0001) {
        const speed = player.capabilities.run ? RULES.runSpeed : RULES.walkSpeed;
        const norm = Math.min(1, length);
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const forwardX = -sin;
        const forwardZ = -cos;
        const rightX = cos;
        const rightZ = -sin;
        const mx = ((input.moveZ || 0) * forwardX + (input.moveX || 0) * rightX) / length;
        const mz = ((input.moveZ || 0) * forwardZ + (input.moveX || 0) * rightZ) / length;
        dx = mx * speed * norm * dt;
        dz = mz * speed * norm * dt;
      }
    }

    // Attaque d'épée et Combo de Sang.
    const swordInterval = player.capabilities.combo ? RULES.swordAfterCombo.interval : RULES.sword.interval;
    const comboActive = player.capabilities.combo && player.comboStep >= 1 && player.comboStep < 3;
    if (input.attackPressed) {
      if (comboActive && (player.attackTime >= 0 || player.comboTimer > 0) && player.dashTime <= 0) {
        // Mémoire d'entrée de 0,18 s : l'appui en cours de coup est mémorisé,
        // l'appui pendant la fenêtre enchaîne immédiatement.
        if (player.attackTime < 0) {
          player.comboStep += 1;
          player.attackTime = 0;
          player.attackHitDone = false;
          player.comboQueued = false;
          player.attackCooldown = 0;
          pushEvent(events, "attackStart", { step: player.comboStep });
        } else {
          player.comboQueued = true;
        }
        player.comboTimer = RULES.combo.buffer;
      } else if (player.attackCooldown <= 0 && player.dashTime <= 0 && player.healTime <= 0 && player.counterState !== "window" && player.attackTime < 0) {
        player.attackTime = 0;
        player.attackHitDone = false;
        player.comboStep = player.capabilities.combo ? 1 : 0;
        player.comboTimer = 0;
        player.comboQueued = false;
        pushEvent(events, "attackStart", { step: player.comboStep });
      }
    }
    if (player.attackTime >= 0) {
      player.attackTime += dt;
      const step = player.comboStep;
      if (!player.attackHitDone && player.attackTime >= RULES.sword.impactTime) {
        player.attackHitDone = true;
        let damage = RULES.sword.damage;
        let counterAttack = false;
        if (player.counterAttackReady) {
          damage = RULES.counter.counterAttack;
          counterAttack = true;
          player.counterAttackReady = false;
          player.counterAttackTimer = 0;
          pushEvent(events, "counterAttack", { damage });
        } else if (player.capabilities.combo && step >= 1) {
          damage = RULES.combo.damages[step - 1];
        }
        pushEvent(events, "swordHit", {
          damage,
          counterAttack,
          range: RULES.sword.range,
          arcDegrees: RULES.sword.arcDegrees,
          knockback: player.capabilities.combo && step === 3 ? RULES.combo.knockback : 0,
          step
        });
      }
      const inCombo = player.capabilities.combo && step >= 1;
      const duration = inCombo ? RULES.combo.cadence : RULES.sword.duration;
      if (player.attackTime >= duration) {
        player.attackTime = -1;
        if (inCombo && step < 3) {
          player.attackCooldown = 0;
          if (player.comboQueued) {
            player.comboStep = step + 1;
            player.comboQueued = false;
            player.attackTime = 0;
            player.attackHitDone = false;
            pushEvent(events, "attackStart", { step: player.comboStep });
          }
          player.comboTimer = RULES.combo.buffer;
        } else {
          if (inCombo && step === 3) player.comboStep = 0;
          player.attackCooldown = swordInterval;
          player.comboQueued = false;
        }
      }
    }
    if (player.comboTimer > 0) {
      player.comboTimer -= dt;
      if (player.comboTimer <= 0 && player.attackTime < 0) {
        if (player.comboStep > 0) player.attackCooldown = Math.max(player.attackCooldown, swordInterval);
        player.comboStep = 0;
        player.comboQueued = false;
      }
    }

    // Déplacement horizontal avec collisions fournies par le monde.
    const moved = world.moveWithCollisions(player.pos, dx, dz, RULES.playerRadius);
    player.pos.x = moved.x;
    player.pos.z = moved.z;

    // Gravité, saut simple et double saut.
    const ground = world.groundHeightAt(player.pos.x, player.pos.z);
    if (player.grounded && ground < player.pos.y - 0.05) player.coyote = RULES.coyoteTime;
    if (player.jumpBuffer > 0 && player.dashTime <= 0) {
      if (player.grounded || player.coyote > 0) {
        player.vel.y = RULES.jumpImpulse;
        player.grounded = false;
        player.coyote = 0;
        player.jumpBuffer = 0;
        player.jumpsUsed = 1;
        pushEvent(events, "jump", { double: false });
      } else if (player.capabilities.doubleJump && player.jumpsUsed < 2) {
        player.vel.y = RULES.doubleJumpImpulse;
        player.jumpsUsed = 2;
        player.jumpBuffer = 0;
        pushEvent(events, "jump", { double: true });
      }
    }
    player.vel.y -= RULES.gravity * dt;
    player.pos.y += player.vel.y * dt;
    const newGround = world.groundHeightAt(player.pos.x, player.pos.z);
    if (player.pos.y <= newGround) {
      if (!player.grounded && player.vel.y < -6) pushEvent(events, "land", { speed: -player.vel.y });
      player.pos.y = newGround;
      player.vel.y = 0;
      player.grounded = true;
      player.jumpsUsed = 0;
    } else {
      player.grounded = false;
    }
    if (player.pos.y < (world.killHeight === undefined ? -12 : world.killHeight)) {
      pushEvent(events, "fallOut", {});
    }
  }

  // Coup d'épée : arc de 100 degrés sur 2,2 m par défaut.
  function swordHitsTarget(playerPos, yaw, targetPos, range = RULES.sword.range, arcDegrees = RULES.sword.arcDegrees) {
    const dx = targetPos.x - playerPos.x;
    const dz = targetPos.z - playerPos.z;
    const distance = Math.hypot(dx, dz);
    if (distance > range) return false;
    if (distance < 0.0001) return true;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const dot = (dx * forwardX + dz * forwardZ) / distance;
    const cosHalf = Math.cos((arcDegrees * Math.PI) / 360);
    return dot >= cosHalf;
  }

  function createEnemy(type, id, x, z, overrides = {}) {
    const def = ENEMY_TYPES[type];
    if (!def) throw new Error("Type d'ennemi inconnu : " + type);
    return Object.assign({
      id, type, def,
      pos: { x, y: 0, z },
      spawn: { x, z },
      hp: def.hp, maxHp: def.hp,
      state: "idle", timer: 0, cooldown: 0,
      stunTimer: 0, dead: false, deathTimer: 0,
      hasToken: false, attackCounterable: def.counterable,
      healLockout: 0, lastLeapEnd: -99,
      homeRadius: 6, yaw: 0,
      optional: false, tutorial: false
    }, overrides);
  }

  function releaseToken(enemy, ctx) {
    if (enemy.hasToken) {
      enemy.hasToken = false;
      ctx.attackTokens = Math.max(0, (ctx.attackTokens || 0) - 1);
      if (!enemy.attackCounterable) ctx.uncounterableActive = Math.max(0, (ctx.uncounterableActive || 0) - 1);
    }
  }

  // Machine à états ennemie : inactive, patrouille, alerte, annonce, attaque,
  // récupération, étourdissement et mort. Deux attaquants simultanés maximum.
  function updateEnemy(enemy, dt, ctx) {
    const events = ctx.events;
    if (enemy.dead) {
      enemy.deathTimer += dt;
      return;
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    enemy.healLockout = Math.max(0, enemy.healLockout - dt);
    if (enemy.stunTimer > 0) {
      enemy.stunTimer -= dt;
      enemy.state = "stunned";
      if (enemy.stunTimer <= 0) {
        enemy.state = "recover";
        enemy.timer = enemy.def.recover;
      }
      return;
    }
    const player = ctx.player;
    const distance = dist2d(enemy.pos, player.pos);
    const def = enemy.def;

    if (enemy.state === "idle" || enemy.state === "patrol") {
      if (distance <= def.aggro && !player.dead) {
        enemy.state = "alert";
        enemy.timer = 0.25;
        pushEvent(events, "enemyAlert", { id: enemy.id, enemyType: enemy.type });
      }
      return;
    }
    if (enemy.state === "alert") {
      enemy.timer -= dt;
      if (enemy.timer > 0) return;
      if (def.support) {
        // Le Choriste soigne l'allié le plus blessé à portée, interruptible.
        const target = (ctx.allies || []).filter((a) => a !== enemy && !a.dead && a.hp < a.maxHp && dist2d(a.pos, enemy.pos) <= def.range)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (target && enemy.healLockout <= 0 && enemy.cooldown <= 0 && requestToken(enemy, ctx, true)) {
          enemy.state = "announce";
          enemy.timer = def.announce;
          enemy.supportTarget = target.id;
          enemy.attackCounterable = true;
          pushEvent(events, "enemyAnnounce", { id: enemy.id, attack: "soin", counterable: true, duration: def.announce });
        } else {
          enemy.state = "chase";
        }
        return;
      }
      enemy.state = "chase";
      return;
    }
    if (enemy.state === "chase") {
      if (player.dead) { enemy.state = "idle"; releaseToken(enemy, ctx); return; }
      if (distance > def.aggro * 1.6) { enemy.state = "idle"; return; }
      if (distance > def.range * 0.85 && !def.ranged) {
        const step = def.speed * dt;
        const dx = (player.pos.x - enemy.pos.x) / (distance || 1);
        const dz = (player.pos.z - enemy.pos.z) / (distance || 1);
        const moved = ctx.world && ctx.world.moveWithCollisions
          ? ctx.world.moveWithCollisions(enemy.pos, dx * step, dz * step, enemy.radius || 0.34)
          : { x: enemy.pos.x + dx * step, z: enemy.pos.z + dz * step };
        enemy.pos.x = moved.x;
        enemy.pos.z = moved.z;
      }
      if (enemy.cooldown <= 0 && distance <= def.range && requestToken(enemy, ctx, def.counterable)) {
        enemy.state = "announce";
        enemy.timer = def.announce;
        enemy.attackCounterable = def.counterable;
        enemy.attackTarget = { x: player.pos.x, z: player.pos.z };
        pushEvent(events, "enemyAnnounce", { id: enemy.id, attack: def.aoe ? "zone" : def.ranged ? "veine" : "coup", counterable: def.counterable, duration: def.announce, x: enemy.attackTarget.x, z: enemy.attackTarget.z, radius: def.aoe ? 3 : def.ranged ? 1.6 : 0 });
      }
      return;
    }
    if (enemy.state === "announce") {
      enemy.timer -= dt;
      if (enemy.timer > 0) return;
      enemy.state = "attack";
      enemy.timer = 0.12;
      if (def.support) {
        const target = (ctx.allies || []).find((a) => a.id === enemy.supportTarget && !a.dead);
        if (target) {
          target.hp = Math.min(target.maxHp, target.hp + def.heal);
          pushEvent(events, "enemyHeal", { id: enemy.id, targetId: target.id, amount: def.heal });
        }
      } else {
        const target = enemy.attackTarget || player.pos;
        const inZone = def.aoe || def.ranged
          ? Math.hypot(player.pos.x - target.x, player.pos.z - target.z) <= (def.aoe ? 3 : 1.6)
          : distance <= def.range + 0.4;
        if (inZone && !player.dead) {
          const eventCount = events.length;
          applyDamageToPlayer(player, def.damage, events, { counterable: enemy.attackCounterable, sourceId: enemy.id });
          const countered = events.slice(eventCount).some((e) => e.type === "counterSuccess" && e.sourceId === enemy.id);
          if (countered) stunEnemy(enemy, RULES.counter.stunNormal, events);
        }
        pushEvent(events, "enemyAttack", { id: enemy.id, counterable: enemy.attackCounterable });
      }
      return;
    }
    if (enemy.state === "attack") {
      enemy.timer -= dt;
      if (enemy.timer > 0) return;
      enemy.state = "recover";
      enemy.timer = def.recover;
      if (def.leap) enemy.lastLeapEnd = ctx.time;
      return;
    }
    if (enemy.state === "recover") {
      enemy.timer -= dt;
      if (enemy.timer > 0) return;
      releaseToken(enemy, ctx);
      enemy.cooldown = def.cooldown;
      enemy.state = "chase";
    }
  }

  function requestToken(enemy, ctx, counterable) {
    if (enemy.hasToken) return true;
    if ((ctx.attackTokens || 0) >= RULES.maxAttackers) return false;
    // Jamais deux attaques impossibles à contrer simultanées.
    if (!counterable && (ctx.uncounterableActive || 0) > 0) return false;
    if (enemy.def.leap && ctx.time - enemy.lastLeapEnd < RULES.traqueurLeapSpacing) return false;
    if (enemy.def.leap && (ctx.allies || []).some((a) => a !== enemy && a.def && a.def.leap && ctx.time - a.lastLeapEnd < RULES.traqueurLeapSpacing)) return false;
    enemy.hasToken = true;
    ctx.attackTokens = (ctx.attackTokens || 0) + 1;
    if (!counterable) ctx.uncounterableActive = (ctx.uncounterableActive || 0) + 1;
    return true;
  }

  function damageEnemy(enemy, amount, events, options = {}) {
    if (enemy.dead) return 0;
    // Une attaque légère interrompt le soin du Choriste, qui ne peut plus soigner
    // pendant les 3 secondes suivantes (règle de groupe canonique).
    if (enemy.def.support && enemy.state === "announce") {
      enemy.state = "recover";
      enemy.timer = enemy.def.recover;
      enemy.healLockout = RULES.choristeLockout;
      releaseToken(enemy, options.ctx || { attackTokens: 0 });
      pushEvent(events, "enemyInterrupted", { id: enemy.id, lockout: RULES.choristeLockout });
    }
    enemy.hp -= amount;
    pushEvent(events, "enemyHurt", { id: enemy.id, amount, hp: enemy.hp });
    if (options.knockback && enemy.pos && options.fromPos) {
      const dx = enemy.pos.x - options.fromPos.x;
      const dz = enemy.pos.z - options.fromPos.z;
      const length = Math.hypot(dx, dz) || 1;
      const moveX = (dx / length) * options.knockback;
      const moveZ = (dz / length) * options.knockback;
      const ctx = options.ctx || {};
      const world = ctx.world || ctx;
      const knocked = world && typeof world.moveWithCollisions === "function"
        ? world.moveWithCollisions(enemy.pos, moveX, moveZ, enemy.radius || 0.34)
        : { x: enemy.pos.x + moveX, z: enemy.pos.z + moveZ };
      enemy.pos.x = knocked.x;
      enemy.pos.z = knocked.z;
    }
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.dead = true;
      enemy.state = "dead";
      enemy.deathTimer = 0;
      releaseToken(enemy, options.ctx || { attackTokens: 0, uncounterableActive: 0 });
      pushEvent(events, "enemyDeath", { id: enemy.id });
    }
    return amount;
  }

  function stunEnemy(enemy, duration, events) {
    if (enemy.dead) return;
    enemy.stunTimer = duration;
    enemy.state = "stunned";
    pushEvent(events, "enemyStunned", { id: enemy.id, duration });
  }

  // ------------------------------------------------------------------ Boss 3
  // Gardien aux Deux Visages, 950 PV. Le contre n'est pas disponible pendant ce boss.
  function createBoss3() {
    return {
      id: "gardien-deux-visages", name: "Gardien aux Deux Visages",
      hp: 950, maxHp: 950, pos: { x: 0, y: 0, z: 0 },
      phase: 1, face: "red", state: "intro", timer: 1.6,
      queue: [], cooldown: 1.2, dead: false, deathTimer: 0,
      chains: [
        { id: "chain-ouest", hp: 100, maxHp: 100, broken: false },
        { id: "chain-est", hp: 100, maxHp: 100, broken: false }
      ],
      eyeExposed: false, doubleDamageTimer: 0,
      stunTimer: 0, activeAttack: null
    };
  }

  function boss3Phase(boss) {
    const ratio = boss.hp / boss.maxHp;
    if (ratio <= 0.3) return 3;
    if (ratio <= 0.65) return 2;
    return 1;
  }

  function damageChain(boss, chainId, amount, events) {
    const chain = boss.chains.find((c) => c.id === chainId);
    if (!chain || chain.broken) return 0;
    chain.hp -= amount;
    pushEvent(events, "chainHurt", { id: chainId, hp: chain.hp });
    if (chain.hp <= 0) {
      chain.hp = 0;
      chain.broken = true;
      pushEvent(events, "chainBroken", { id: chainId });
      if (boss.chains.every((c) => c.broken)) {
        boss.eyeExposed = true;
        boss.doubleDamageTimer = 6;
        pushEvent(events, "eyeExposed", { duration: 6 });
      }
    }
    return amount;
  }

  function damageBoss3(boss, amount, events) {
    if (boss.dead) return 0;
    if (!boss.eyeExposed) {
      pushEvent(events, "bossProtected", { boss: boss.id, reason: "chaînes" });
      return 0;
    }
    const finalAmount = boss.doubleDamageTimer > 0 ? amount * 2 : amount;
    boss.hp -= finalAmount;
    pushEvent(events, "bossHurt", { id: boss.id, amount: finalAmount, hp: boss.hp });
    const phase = boss3Phase(boss);
    if (phase !== boss.phase && boss.hp > 0) {
      boss.phase = phase;
      pushEvent(events, "bossPhase", { id: boss.id, phase });
    }
    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.dead = true;
      boss.state = "dead";
      pushEvent(events, "bossDeath", { id: boss.id });
    }
    return finalAmount;
  }

  const BOSS3_ATTACKS = Object.freeze({
    marteau: { face: "red", announce: 1.1, damage: 25, counterable: false, kind: "ring", radius: 3.2, label: "Marteau lent" },
    emprise: { face: "red", announce: 0.8, damage: 15, counterable: false, kind: "line", width: 0.9, label: "Emprise" },
    balayage: { face: "metal", announce: 0.55, damage: 18, counterable: false, kind: "arc", radius: 3.6, label: "Balayage rapide" },
    feinte: { face: "metal", announce: 0.55, damage: 18, counterable: false, kind: "arc", radius: 3.6, label: "Feinte", fakeCueAt: 0.25 }
  });

  function updateBoss3(boss, dt, ctx) {
    const events = ctx.events;
    if (boss.dead) { boss.deathTimer += dt; return; }
    const currentPhase = boss3Phase(boss);
    if (currentPhase !== boss.phase && boss.hp > 0) {
      boss.phase = currentPhase;
      pushEvent(events, "bossPhase", { id: boss.id, phase: currentPhase });
    }
    boss.doubleDamageTimer = Math.max(0, boss.doubleDamageTimer - dt);
    if (boss.stunTimer > 0) { boss.stunTimer -= dt; return; }
    if (boss.state === "intro") {
      boss.timer -= dt;
      if (boss.timer <= 0) { boss.state = "idle"; boss.cooldown = 0.8; }
      return;
    }
    if (boss.state === "idle") {
      boss.cooldown -= dt;
      if (boss.cooldown > 0) return;
      const attacks = boss.phase === 1
        ? (boss.face === "red" ? ["marteau", "emprise"] : ["balayage", "feinte"])
        : ["marteau", "emprise", "balayage", "feinte"];
      const name = attacks[Math.floor(ctx.random() * attacks.length)];
      const count = boss.phase === 3 ? 2 : 1;
      boss.queue = [];
      for (let i = 0; i < count; i += 1) boss.queue.push(i === 0 ? name : attacks[Math.floor(ctx.random() * attacks.length)]);
      boss.state = "announce";
      startBoss3Attack(boss, boss.queue.shift(), ctx);
      return;
    }
    if (boss.state === "announce") {
      boss.timer -= dt;
      const attack = boss.activeAttack;
      if (attack.fakeCueAt && !boss.fakeCueDone && boss.timer <= attack.announce - attack.fakeCueAt) {
        boss.fakeCueDone = true;
        pushEvent(events, "bossFeintCue", { id: boss.id });
      }
      if (boss.timer > 0) return;
      resolveBoss3Attack(boss, ctx);
      boss.state = "recover";
      boss.timer = boss.phase === 3 ? 1.0 : 0.9;
      return;
    }
    if (boss.state === "recover") {
      boss.timer -= dt;
      if (boss.timer > 0) return;
      if (boss.queue.length > 0) {
        boss.state = "announce";
        startBoss3Attack(boss, boss.queue.shift(), ctx);
      } else {
        if (boss.phase >= 2) boss.face = boss.face === "red" ? "metal" : "red";
        else if (ctx.random() > 0.5) boss.face = boss.face === "red" ? "metal" : "red";
        boss.state = "idle";
        boss.cooldown = boss.phase === 3 ? 0.7 : 1.2;
      }
    }
  }

  function startBoss3Attack(boss, name, ctx) {
    const attack = BOSS3_ATTACKS[name];
    boss.activeAttack = Object.assign({ name }, attack);
    boss.face = attack.face;
    boss.timer = attack.announce;
    boss.fakeCueDone = false;
    const player = ctx.player;
    boss.attackTarget = { x: player.pos.x, z: player.pos.z };
    pushEvent(ctx.events, "bossAnnounce", {
      id: boss.id, attack: name, label: attack.label, face: attack.face,
      counterable: attack.counterable, duration: attack.announce,
      kind: attack.kind, x: boss.attackTarget.x, z: boss.attackTarget.z,
      radius: attack.radius || 0, width: attack.width || 0
    });
  }

  function resolveBoss3Attack(boss, ctx) {
    const attack = boss.activeAttack;
    const player = ctx.player;
    const events = ctx.events;
    let hit = false;
    if (attack.kind === "ring") {
      hit = Math.hypot(player.pos.x - boss.attackTarget.x, player.pos.z - boss.attackTarget.z) <= attack.radius;
    } else if (attack.kind === "arc") {
      hit = dist2d(player.pos, boss.pos) <= attack.radius && player.pos.y < 1.2;
    } else if (attack.kind === "line") {
      hit = distanceToSegment(player.pos, boss.pos, boss.attackTarget) <= attack.width;
    }
    pushEvent(events, "bossAttack", { id: boss.id, attack: attack.name });
    if (hit && !player.dead) {
      const before = player.hp;
      applyDamageToPlayer(player, attack.damage, events, { counterable: false, sourceId: boss.id, boss: true });
      if (attack.name === "emprise" && player.hp < before && !player.dead) {
        player.grabbed = true;
        player.grabHits = 0;
        player.grabTimer = 4;
        pushEvent(events, "playerGrabbed", { id: boss.id });
      }
    }
  }

  function distanceToSegment(p, a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lengthSq = dx * dx + dz * dz;
    if (lengthSq < 0.0001) return dist2d(p, a);
    let t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSq;
    t = clamp(t, 0, 1);
    return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz));
  }

  // ------------------------------------------------------------------ Boss 4
  // Boucher de la Cité-Noire, 1250 PV. Le contre parfait est disponible.
  function createBoss4() {
    return {
      id: "boucher-cite-noire", name: "Boucher de la Cité-Noire",
      hp: 1250, maxHp: 1250, pos: { x: 0, y: 0, z: 0 },
      phase: 1, state: "intro", timer: 1.6, queue: [], cooldown: 1.2,
      dead: false, deathTimer: 0,
      nodeExposed: false, nodeTimer: 0, countersSucceeded: 0, counterResetTimer: 0,
      fireZones: 3, hooksAvailable: true, hookCooldown: 0,
      stunTimer: 0, activeAttack: null, lastAttackName: null
    };
  }

  const BOSS4_ATTACKS = Object.freeze({
    chaine: { announce: 0.6, damage: 18, counterable: true, kind: "arc", radius: 3.4, label: "Balayage de chaîne" },
    hachoir: { announce: 1.1, damage: 30, counterable: false, kind: "ring", radius: 3.0, label: "Hachoir vertical" },
    charge: { announce: 0.8, damage: 25, counterable: false, kind: "line", width: 1.2, label: "Charge" },
    crochet: { announce: 0.7, damage: 15, counterable: false, kind: "hook", width: 1.0, label: "Crochet" }
  });

  function exposeNode(boss, events, reason) {
    boss.nodeExposed = true;
    boss.nodeTimer = 6;
    boss.countersSucceeded = 0;
    boss.counterResetTimer = 0;
    pushEvent(events, "nodeExposed", { id: boss.id, duration: 6, reason });
  }

  function damageBoss4(boss, amount, events) {
    if (boss.dead) return 0;
    if (!boss.nodeExposed) {
      pushEvent(events, "bossProtected", { boss: boss.id, reason: "nœud" });
      return 0;
    }
    const finalAmount = boss.nodeTimer > 0 ? amount * 2 : amount;
    boss.hp -= finalAmount;
    pushEvent(events, "bossHurt", { id: boss.id, amount: finalAmount, hp: boss.hp });
    const ratio = boss.hp / boss.maxHp;
    const phase = ratio <= 0.3 ? 3 : ratio <= 0.6 ? 2 : 1;
    if (phase !== boss.phase && boss.hp > 0) {
      boss.phase = phase;
      if (phase >= 2) boss.fireZones = 5;
      pushEvent(events, "bossPhase", { id: boss.id, phase, fireZones: boss.fireZones });
    }
    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.dead = true;
      boss.state = "dead";
      pushEvent(events, "bossDeath", { id: boss.id });
    }
    return finalAmount;
  }

  // Un contre parfait réussi sur le balayage de chaîne étourdit le boss ;
  // deux contres en moins de 12 s ouvrent la fenêtre du Nœud. Chaque nouvelle
  // ouverture et chaque expiration du délai remettent le compteur à zéro.
  function registerBoss4Counter(boss, events) {
    if (boss.dead) return;
    boss.stunTimer = RULES.counter.stunBoss;
    boss.countersSucceeded += 1;
    boss.counterResetTimer = 12;
    pushEvent(events, "enemyStunned", { id: boss.id, duration: RULES.counter.stunBoss });
    if (boss.countersSucceeded >= 2 && !boss.nodeExposed) exposeNode(boss, events, "contres");
  }

  // Utilisation d'un croc suspendu contre le boss (W4-05) : 60 dégâts et fenêtre du Nœud.
  function dropHookOnBoss(boss, events) {
    if (boss.dead || boss.hookCooldown > 0) return false;
    boss.hookCooldown = 12;
    boss.hp -= 60;
    pushEvent(events, "bossHurt", { id: boss.id, amount: 60, hp: boss.hp, source: "croc" });
    exposeNode(boss, events, "croc");
    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.dead = true;
      boss.state = "dead";
      pushEvent(events, "bossDeath", { id: boss.id });
    }
    return true;
  }

  function updateBoss4(boss, dt, ctx) {
    const events = ctx.events;
    if (boss.dead) { boss.deathTimer += dt; return; }
    const ratioNow = boss.hp / boss.maxHp;
    const phaseNow = ratioNow <= 0.3 ? 3 : ratioNow <= 0.6 ? 2 : 1;
    if (phaseNow !== boss.phase && boss.hp > 0) {
      boss.phase = phaseNow;
      if (phaseNow >= 2) boss.fireZones = 5;
      pushEvent(events, "bossPhase", { id: boss.id, phase: phaseNow, fireZones: boss.fireZones });
    }
    boss.nodeTimer = Math.max(0, boss.nodeTimer - dt);
    if (boss.nodeTimer <= 0) boss.nodeExposed = false;
    boss.hookCooldown = Math.max(0, boss.hookCooldown - dt);
    if (boss.countersSucceeded > 0) {
      boss.counterResetTimer = Math.max(0, boss.counterResetTimer - dt);
      if (boss.counterResetTimer <= 0) boss.countersSucceeded = 0;
    }
    if (boss.stunTimer > 0) { boss.stunTimer -= dt; return; }
    if (boss.state === "intro") {
      boss.timer -= dt;
      if (boss.timer <= 0) { boss.state = "idle"; boss.cooldown = 0.8; }
      return;
    }
    if (boss.state === "idle") {
      boss.cooldown -= dt;
      if (boss.cooldown > 0) return;
      const pool = boss.phase === 1 ? ["chaine", "hachoir", "charge", "crochet"] : ["chaine", "hachoir", "charge", "crochet", "chaine"];
      const count = boss.phase === 3 ? 3 : 1;
      boss.queue = [];
      for (let i = 0; i < count; i += 1) boss.queue.push(pool[Math.floor(ctx.random() * pool.length)]);
      // En phase 3, la dernière attaque de la série peut toujours être contrée.
      if (boss.phase === 3) boss.queue[boss.queue.length - 1] = "chaine";
      boss.state = "announce";
      startBoss4Attack(boss, boss.queue.shift(), ctx);
      return;
    }
    if (boss.state === "announce") {
      boss.timer -= dt;
      if (boss.timer > 0) return;
      resolveBoss4Attack(boss, ctx);
      boss.state = "recover";
      boss.timer = boss.phase === 3 ? 0.8 : 1.0;
      return;
    }
    if (boss.state === "recover") {
      boss.timer -= dt;
      if (boss.timer > 0) return;
      if (boss.queue.length > 0) {
        boss.state = "announce";
        startBoss4Attack(boss, boss.queue.shift(), ctx);
      } else {
        boss.state = "idle";
        boss.cooldown = boss.phase === 3 ? 0.6 : boss.phase === 2 ? 0.9 : 1.2;
      }
    }
  }

  function startBoss4Attack(boss, name, ctx) {
    const attack = BOSS4_ATTACKS[name];
    boss.activeAttack = Object.assign({ name }, attack);
    boss.lastAttackName = name;
    boss.timer = attack.announce;
    const player = ctx.player;
    boss.attackTarget = { x: player.pos.x, z: player.pos.z };
    pushEvent(ctx.events, "bossAnnounce", {
      id: boss.id, attack: name, label: attack.label, counterable: attack.counterable,
      duration: attack.announce, kind: attack.kind,
      x: boss.attackTarget.x, z: boss.attackTarget.z,
      radius: attack.radius || 0, width: attack.width || 0
    });
  }

  function resolveBoss4Attack(boss, ctx) {
    const attack = boss.activeAttack;
    const player = ctx.player;
    const events = ctx.events;
    let hit = false;
    let blockedByCover = false;
    if (attack.kind === "ring") {
      hit = Math.hypot(player.pos.x - boss.attackTarget.x, player.pos.z - boss.attackTarget.z) <= attack.radius;
    } else if (attack.kind === "arc") {
      hit = dist2d(player.pos, boss.pos) <= attack.radius;
    } else if (attack.kind === "line" || attack.kind === "hook") {
      hit = distanceToSegment(player.pos, boss.pos, boss.attackTarget) <= attack.width;
      if (attack.kind === "hook" && ctx.world && ctx.world.hasCover && ctx.world.hasCover(player.pos, boss.pos)) {
        blockedByCover = true;
        hit = false;
      }
    }
    pushEvent(events, "bossAttack", { id: boss.id, attack: attack.name, blockedByCover });
    if (!hit || player.dead) return;
    const counterable = attack.counterable;
    const previousState = player.counterState;
    applyDamageToPlayer(player, attack.damage, events, { counterable, sourceId: boss.id, boss: true });
    if (counterable && previousState === "window" && player.counterState === "recovery") {
      registerBoss4Counter(boss, events);
    }
    if (attack.kind === "hook" && player.hp > 0 && !player.dead) {
      const dx = boss.pos.x - player.pos.x;
      const dz = boss.pos.z - player.pos.z;
      const length = Math.hypot(dx, dz) || 1;
      const pull = Math.min(2.5, length - 1.4);
      if (pull > 0 && ctx.world && ctx.world.moveWithCollisions) {
        const moved = ctx.world.moveWithCollisions(player.pos, (dx / length) * pull, (dz / length) * pull, RULES.playerRadius);
        player.pos.x = moved.x;
        player.pos.z = moved.z;
      }
      pushEvent(events, "playerPulled", { id: boss.id });
    }
  }

  // ------------------------------------------------------------- Progression
  function createProgress(missionId, capabilities) {
    return {
      missionId, version: 1,
      checkpoint: "entree", position: null,
      capabilities: Object.assign({ dash: true, run: true, doubleJump: true, counter: false, combo: false }, capabilities),
      relics: [], objectives: {}, readings: [], dialogues: [], shortcuts: [],
      playTime: 0, deaths: 0, completed: false
    };
  }

  // Un dépôt visuel dans un reliquaire ne retire jamais une relique de l'inventaire.
  function addRelic(progress, relicId) {
    if (!progress.relics.includes(relicId)) progress.relics.push(relicId);
  }

  function completeObjective(progress, objectiveId, events = []) {
    if (progress.objectives[objectiveId]) return false;
    progress.objectives[objectiveId] = true;
    pushEvent(events, "objectiveComplete", { id: objectiveId });
    return true;
  }

  function serializeProgress(progress) { return JSON.stringify(progress); }

  // Une donnée invalide est refusée sans écraser la sauvegarde existante.
  function deserializeProgress(raw, missionId, validCheckpoints) {
    if (typeof raw !== "string" || raw.length === 0) return null;
    let data;
    try { data = JSON.parse(raw); } catch (e) { return null; }
    if (!data || data.missionId !== missionId) return null;
    if (data.version !== 1) return null;
    if (typeof data.checkpoint !== "string" || (validCheckpoints && !validCheckpoints.includes(data.checkpoint))) return null;
    if (!data.capabilities || typeof data.capabilities !== "object") return null;
    if (!Array.isArray(data.relics) || !Array.isArray(data.shortcuts)) return null;
    if (typeof data.objectives !== "object" || data.objectives === null) return null;
    return Object.assign(createProgress(missionId, data.capabilities), data);
  }

  return {
    RULES, ENEMY_TYPES, BOSS3_ATTACKS, BOSS4_ATTACKS,
    clamp, dist2d, distanceToSegment, normalizeDash,
    createPlayer, updatePlayer, applyDamageToPlayer, swordHitsTarget,
    createEnemy, updateEnemy, damageEnemy, stunEnemy,
    createBoss3, updateBoss3, damageBoss3, damageChain, boss3Phase,
    createBoss4, updateBoss4, damageBoss4, registerBoss4Counter, dropHookOnBoss,
    createProgress, addRelic, completeObjective, serializeProgress, deserializeProgress
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = GalliaLogic;
