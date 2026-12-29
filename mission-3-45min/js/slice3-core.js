/*
 * LeFléauDuSangNoir — Slice 3 « map ouverte, contre et combo ».
 * Noyau logique pur (Node et navigateur), missions 3 et 4.
 * Valeurs issues de docs/bible-canonique.md. Les choix de travail réversibles
 * sont signalés « choix de travail » et ne deviennent pas du canon.
 * Aucun FPS, aucune arme à feu, aucune voix. Sang Noir strictement #000000.
 */
(function (root) {
  'use strict';

  var C = {
    walkSpeed: 2.4,
    runSpeed: 4.6,
    gravity: 12,
    jumpImpulse: 4.4,
    doubleJumpImpulse: 5.8,
    coyoteTime: 0.12,
    jumpBuffer: 0.15,
    stepHeight: 0.45,
    playerRadius: 0.35,
    playerEye: 1.6,
    maxHp: 125,
    startingFioles: 2,
    healAmount: 45,
    healDuration: 1,
    dash: { distance: 7, duration: 0.22, invuln: 0.16, recovery: 0.75 },
    sword: { damage: 20, cooldown: 0.65, range: 2.2, arcDegrees: 100, memory: 0.15 },
    counter: {
      window: 0.18,
      assistWindow: 0.25,
      recovery: 0.5,
      failRecovery: 0.45,
      staggerEnemy: 1.2,
      staggerBoss: 0.65,
      damage: 40
    },
    combo: { damages: [18, 18, 32], interval: 0.38, memory: 0.18, knockback: 2 },
    maxAttackers: 2,
    traqueurLeapSpacing: 0.8,
    choristeHealLock: 3,
    bossCounterReset: 12,
    enemyTypes: {
      rodeur: { hp: 60, speed: 1.1, range: 1.6, aggro: 8, windup: 0.8, recover: 0.9, damage: 18, counterable: true },
      traqueur: { hp: 45, speed: 2.6, range: 2.4, aggro: 10, windup: 0.45, recover: 0.7, damage: 12, counterable: true },
      choriste: { hp: 55, speed: 1.4, range: 1.8, aggro: 9, windup: 0.9, recover: 1, damage: 10, counterable: true },
      sentinelle: { hp: 120, speed: 1.1, range: 1.9, aggro: 9, windup: 0.9, recover: 1, damage: 18, counterable: true },
      veine: { hp: 70, speed: 0, range: 12, aggro: 12, windup: 0.55, recover: 1.4, damage: 15, counterable: false }
    }
  };

  /* Couleurs reprises de docs/da-manifest.json (familles surface et fire) et des
   * corrections d'yeux preservées. Aucune nouvelle couleur n'est introduite. */
  var PALETTE = {
    surface: ['#000000', '#050811', '#090d12', '#11141b', '#171922', '#1c1d25', '#23232a', '#293039', '#303741', '#383d46', '#3d4148', '#454c52', '#565c60', '#646b6a', '#747875', '#90827e', '#afafb5', '#d2d0d0', '#1c1816', '#302822', '#44382e', '#58483a', '#6f5040', '#886a58', '#ac8368', '#d3bdae', '#1d2424', '#293330', '#38453d', '#4b5848', '#626b55', '#7b8063'],
    fire: ['#000000', '#1b1d24', '#2b1c15', '#4a2b1a', '#7e2d18', '#c84c1d', '#f07d28', '#ffb34d', '#ffe0a0', '#fff0b0', '#6b4a2c', '#d66a28'],
    signals: { counter: '#d2d0d0', dodge: '#b52a2d', dodgeOrbit: '#6f1518', black: '#000000' }
  };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function norm(x, z) {
    var l = Math.hypot(x, z);
    if (l <= 0.000001) return { x: 0, z: 0 };
    return { x: x / l, z: z / l };
  }
  function forward(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }

  function createPlayer(caps) {
    var c = caps || {};
    return {
      x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0,
      hp: C.maxHp, maxHp: C.maxHp, fioles: C.startingFioles,
      grounded: true, jumpsUsed: 0, coyote: 0, jumpBuffered: 0,
      dashTime: 0, dashRecovery: 0, dashInvuln: 0, dashX: 0, dashZ: 0,
      attackCooldown: 0, attackBuffer: 0, comboIndex: 0, comboTimer: 0, comboActive: false,
      counterTime: 0, counterRecovery: 0, counterConsumed: false, counterAttackTimer: 0,
      healTime: 0, dead: false, grabbed: 0, grabHits: 0,
      caps: {
        dash: c.dash !== false,
        run: c.run !== false,
        doubleJump: c.doubleJump !== false,
        counter: !!c.counter,
        combo: !!c.combo
      },
      relics: Array.isArray(c.relics) ? c.relics.slice() : [],
      rites: Array.isArray(c.rites) ? c.rites.slice() : []
    };
  }

  function groundHeight(world, x, z, feetY) {
    var best = 0;
    var plats = world.platforms || [];
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2) {
        var top = p.y;
        if (top <= feetY + C.stepHeight && top > best) best = top;
      }
    }
    return best;
  }

  function collides(world, x, z, y) {
    var cols = world.colliders || [];
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (c.disabledByFlag && world.flags && world.flags[c.disabledByFlag]) continue;
      if (c.enabledByFlag && world.flags && !world.flags[c.enabledByFlag]) continue;
      if (y + 1.7 < c.y0 || y > c.y1) continue;
      if (Math.abs(x - c.x) <= c.w / 2 + C.playerRadius && Math.abs(z - c.z) <= c.d / 2 + C.playerRadius) return c;
    }
    return null;
  }

  function moveWithCollisions(p, world, dx, dz) {
    var nx = p.x + dx;
    if (!collides(world, nx, p.z, p.y)) p.x = nx;
    var nz = p.z + dz;
    if (!collides(world, p.x, nz, p.y)) p.z = nz;
    if (world.bounds) {
      p.x = clamp(p.x, world.bounds.minX, world.bounds.maxX);
      p.z = clamp(p.z, world.bounds.minZ, world.bounds.maxZ);
    }
  }

  /* Déplacement, dash, sauts, soin. Les entrées analogiques partielles ou
   * diagonales sont normalisées : la magnitude ne réduit jamais les 7 m du dash. */
  function updatePlayer(p, input, dt, world, events) {
    if (p.dead) return;
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.attackBuffer = Math.max(0, p.attackBuffer - dt);
    p.dashRecovery = Math.max(0, p.dashRecovery - dt);
    p.dashInvuln = Math.max(0, p.dashInvuln - dt);
    p.counterRecovery = Math.max(0, p.counterRecovery - dt);
    p.counterAttackTimer = Math.max(0, p.counterAttackTimer - dt);
    p.comboTimer += dt;
    if (p.grabbed > 0) {
      p.grabbed -= dt;
      if (input.attackPressed) {
        p.grabHits += 1;
        events.push({ type: 'grabStruggle' });
        if (p.grabHits >= 2) { p.grabbed = 0; p.grabHits = 0; events.push({ type: 'grabEscaped' }); }
      }
      if (p.grabbed <= 0) { p.grabbed = 0; p.grabHits = 0; }
      return;
    }

    if (p.healTime > 0) {
      p.healTime -= dt;
      if (p.healTime <= 0) {
        p.hp = Math.min(p.maxHp, p.hp + C.healAmount);
        events.push({ type: 'healed' });
      }
    }
    if (input.healPressed && p.healTime <= 0 && p.fioles > 0 && p.hp < p.maxHp) {
      p.fioles -= 1;
      p.healTime = C.healDuration;
      events.push({ type: 'healStart' });
    }

    if (input.counterPressed && p.caps.counter && p.counterRecovery <= 0 && p.counterTime <= 0) {
      p.counterTime = input.assist ? C.counter.assistWindow : C.counter.window;
      p.counterConsumed = false;
      events.push({ type: 'counterStart' });
    }
    if (p.counterTime > 0) {
      p.counterTime -= dt;
      if (p.counterTime <= 0) {
        p.counterTime = 0;
        p.counterRecovery = p.counterConsumed ? C.counter.recovery : C.counter.failRecovery;
        if (!p.counterConsumed) events.push({ type: 'counterFail' });
      }
    }

    if (input.attackPressed) p.attackBuffer = C.sword.memory;
    if (input.dashPressed && p.caps.dash && p.dashRecovery <= 0 && p.dashTime <= 0) {
      var d = norm(input.moveX || 0, input.moveZ || 0);
      if (d.x === 0 && d.z === 0) d = forward(p.yaw);
      p.dashX = d.x; p.dashZ = d.z;
      p.dashTime = C.dash.duration;
      p.dashInvuln = C.dash.invuln;
      p.dashRecovery = C.dash.recovery;
      /* Le dash interrompt le Combo après le deuxième coup. Le troisième est déjà porté. */
      if (p.comboActive && p.comboIndex > 0 && p.comboIndex < 2) {
        p.comboActive = false; p.comboIndex = 0;
        events.push({ type: 'comboCancelled' });
      }
      events.push({ type: 'dash' });
    }

    var speed = p.caps.run ? C.runSpeed : C.walkSpeed;
    if (p.dashTime > 0) {
      /* La dernière frame ne parcourt que le temps de dash restant : les 7 m sont
       * exacts quelle que soit la cadence de frame. */
      var stepDt = Math.min(dt, p.dashTime);
      var step = C.dash.distance / C.dash.duration * stepDt;
      moveWithCollisions(p, world, p.dashX * step, p.dashZ * step);
      p.dashTime -= dt;
      if (p.dashTime <= 0) { p.dashTime = 0; }
    } else {
      var mv = norm(input.moveX || 0, input.moveZ || 0);
      var moving = (input.moveX || input.moveZ) ? speed : 0;
      if (moving > 0) moveWithCollisions(p, world, mv.x * moving * dt, mv.z * moving * dt);
    }

    if (input.jumpPressed) p.jumpBuffered = C.jumpBuffer;
    p.jumpBuffered = Math.max(0, p.jumpBuffered - dt);
    p.coyote = p.grounded ? C.coyoteTime : Math.max(0, p.coyote - dt);
    if (p.jumpBuffered > 0) {
      if (p.grounded || p.coyote > 0) {
        p.vy = C.jumpImpulse; p.grounded = false; p.jumpsUsed = 1; p.jumpBuffered = 0; p.coyote = 0;
        events.push({ type: 'jump' });
      } else if (p.caps.doubleJump && p.jumpsUsed < 2) {
        p.vy = C.doubleJumpImpulse; p.jumpsUsed = 2; p.jumpBuffered = 0;
        events.push({ type: 'doubleJump' });
      }
    }
    p.vy -= C.gravity * dt;
    p.y += p.vy * dt;
    var ground = groundHeight(world, p.x, p.z, p.y);
    if (p.y <= ground) {
      p.y = ground; p.vy = 0;
      if (!p.grounded) events.push({ type: 'land' });
      p.grounded = true; p.jumpsUsed = 0;
    } else {
      p.grounded = false;
    }
    if (p.y < (world.killY === undefined ? -12 : world.killY)) {
      events.push({ type: 'fall' });
      p.dead = true;
    }
  }

  function allTargets(g) {
    var list = [];
    g.enemies.forEach(function (e) { if (!e.dead) list.push(e); });
    g.bosses.forEach(function (b) {
      if (b.dead) return;
      list.push(b);
      (b.chains || []).forEach(function (ch) { if (!ch.broken) list.push(ch); });
    });
    (g.breakables || []).forEach(function (b) { if (!b.broken) list.push(b); });
    (g.pantins || []).forEach(function (t) { list.push(t); });
    return list;
  }

  function inSwordArc(p, t) {
    var d = dist(p.x, p.z, t.x, t.z);
    var range = t.swordRange || C.sword.range;
    if (d > range + (t.radius || 0.4)) return false;
    var f = forward(p.yaw);
    var to = norm(t.x - p.x, t.z - p.z);
    var dot = f.x * to.x + f.z * to.z;
    var cosHalf = Math.cos((C.sword.arcDegrees / 2) * Math.PI / 180);
    return dot >= cosHalf || d < 0.6;
  }

  /* Frappe du joueur : épée, contre-attaque de 40 dégâts pendant l'étourdissement,
   * ou Combo de Sang (18/18/32, 0,38 s, mémoire 0,18 s, projection de 2 m au 3e coup). */
  function playerStrike(g, events) {
    var p = g.player;
    if (p.dead || p.attackCooldown > 0 || p.grabbed > 0) return null;
    var damage = C.sword.damage;
    var kind = 'sword';
    var knockback = 0;
    if (p.counterAttackTimer > 0) {
      damage = C.counter.damage;
      kind = 'counterAttack';
      p.counterAttackTimer = 0;
      p.attackCooldown = C.sword.cooldown;
    } else if (p.caps.combo) {
      if (p.comboActive && p.comboTimer <= C.combo.interval + C.combo.memory && p.comboIndex < 2) {
        p.comboIndex += 1;
      } else {
        p.comboIndex = 0;
      }
      p.comboActive = true;
      p.comboTimer = 0;
      damage = C.combo.damages[p.comboIndex];
      kind = 'combo' + (p.comboIndex + 1);
      if (p.comboIndex === 2) knockback = C.combo.knockback;
      p.attackCooldown = C.combo.interval;
      if (p.comboIndex === 2) { p.comboActive = false; p.comboIndex = 0; }
    } else {
      p.attackCooldown = C.sword.cooldown;
    }
    var hits = [];
    allTargets(g).forEach(function (t) {
      if (!inSwordArc(p, t)) return;
      var frontal = true;
      if (t.yaw !== undefined) {
        var tf = forward(t.yaw);
        var toPlayer = norm(p.x - t.x, p.z - t.z);
        frontal = (tf.x * toPlayer.x + tf.z * toPlayer.z) > 0.2;
      }
      var dealt = damageTarget(g, t, damage, { kind: kind, frontal: frontal, events: events });
      if (dealt > 0 || t.isPantin) {
        hits.push({ id: t.id, damage: dealt, kind: kind });
        if (knockback > 0 && t.isEnemy && !t.dead) {
          var n = norm(t.x - p.x, t.z - p.z);
          t.x += n.x * knockback; t.z += n.z * knockback;
          events.push({ type: 'knockback', id: t.id });
        }
      }
    });
    events.push({ type: 'strike', kind: kind, hits: hits.length });
    return { kind: kind, damage: damage, hits: hits };
  }

  function damageTarget(g, t, amount, opts) {
    var events = opts.events || [];
    if (t.isChain) {
      t.hp -= amount;
      events.push({ type: 'chainHit', id: t.id, hp: t.hp });
      if (t.hp <= 0 && !t.broken) {
        t.broken = true;
        events.push({ type: 'chainBroken', id: t.id });
        var b = t.boss;
        if (b && b.chains.every(function (c) { return c.broken; }) && !b.eyeExposed) {
          b.eyeExposed = true;
          b.doubleTimer = 6;
          events.push({ type: 'eyeExposed', id: b.id });
        }
      }
      return amount;
    }
    if (t.isBreakable) {
      t.hp -= amount;
      if (t.hp <= 0) { t.broken = true; events.push({ type: 'breakableBroken', id: t.id }); }
      return amount;
    }
    if (t.isPantin) {
      t.hits = (t.hits || 0) + 1;
      t.lastKind = opts.kind;
      events.push({ type: 'pantinHit', id: t.id, kind: opts.kind });
      return amount;
    }
    if (t.isBoss) {
      var dmg = amount;
      if (t.doubleTimer > 0 || t.windowTimer > 0) dmg = amount * 2;
      t.hp -= dmg;
      events.push({ type: 'bossHit', id: t.id, damage: dmg, hp: t.hp });
      if (t.hp <= 0 && !t.dead) {
        t.hp = 0; t.dead = true;
        events.push({ type: 'bossDead', id: t.id });
      }
      return dmg;
    }
    if (t.isEnemy) {
      if (t.state === 'heal') {
        t.state = 'chase';
        t.interruptLock = C.choristeHealLock;
        events.push({ type: 'healInterrupted', id: t.id });
      }
      var finalDmg = amount;
      /* Choix de travail : le bouclier de la Sentinelle réduit les coups frontaux
       * de 80 % tant qu'elle n'est pas étourdie. Contourner ou contrer reste la solution. */
      if (t.type === 'sentinelle' && opts.frontal && t.stagger <= 0) finalDmg = Math.max(1, Math.round(amount * 0.2));
      t.hp -= finalDmg;
      events.push({ type: 'enemyHit', id: t.id, damage: finalDmg, hp: t.hp });
      if (t.hp <= 0 && !t.dead) {
        t.dead = true;
        events.push({ type: 'enemyDead', id: t.id });
      }
      return finalDmg;
    }
    return 0;
  }

  /* Réception d'une attaque ennemie. Gère les télégraphes, le contre parfait,
   * l'invulnérabilité du dash, les esquives par saut prévues par le canon,
   * le plancher de 1 PV du tutoriel et l'option d'accessibilité. */
  function receiveAttack(g, source, attack, events) {
    var p = g.player;
    if (p.dead) return 'dead';
    var d = dist(p.x, p.z, source.x, source.z);
    if (attack.shape === 'zone') {
      var pt = attack.point || { x: p.x, z: p.z };
      if (dist(p.x, p.z, pt.x, pt.z) > attack.radius) return 'miss';
    } else if (attack.shape === 'ring') {
      if (d > attack.radius) return 'miss';
      if (attack.avoidJump && p.y > 0.35) return 'dodged';
    } else if (attack.shape === 'line') {
      var f = attack.dir || norm(p.x - source.x, p.z - source.z);
      var rx = p.x - source.x, rz = p.z - source.z;
      var along = rx * f.x + rz * f.z;
      var perp = Math.abs(rx * f.z - rz * f.x);
      if (along < 0 || along > (attack.length || 8) || perp > (attack.width || 1)) return 'miss';
      if (attack.blockedByTables && (g.world.tables || []).some(function (t) {
        var tx = t.x - source.x, tz = t.z - source.z;
        var ta = tx * f.x + tz * f.z;
        var tp = Math.abs(tx * f.z - tz * f.x);
        return ta > 0 && ta < along && tp < (t.w || 2) / 2;
      })) return 'blocked';
      if (attack.avoidJump && p.y > 0.35) return 'dodged';
    } else {
      if (d > (attack.range || 2)) return 'miss';
      if (attack.avoidJump && p.y > 0.35) return 'dodged';
    }
    if (p.dashInvuln > 0) return 'dodged';
    if (attack.counterable && p.counterTime > 0) {
      p.counterTime = 0;
      p.counterConsumed = true;
      p.counterRecovery = C.counter.recovery;
      var stagger = source.isBoss ? C.counter.staggerBoss : C.counter.staggerEnemy;
      source.stagger = Math.max(source.stagger || 0, stagger);
      source.state = 'stagger';
      source.attack = null;
      p.counterAttackTimer = stagger;
      if (source.tutorial) {
        g.flags.counterTutorialDone = true;
        events.push({ type: 'tutorialCounterDone' });
      }
      if (source.isBoss && source.type === 'boucher') registerBoucherCounter(g, source, events);
      events.push({ type: 'counterSuccess', id: source.id });
      return 'countered';
    }
    var dmg = attack.damage || 0;
    if (g.options && g.options.assist) dmg = Math.round(dmg * 0.8);
    if (attack.grab) {
      p.grabbed = attack.grabDuration || 1.5;
      p.grabHits = 0;
      events.push({ type: 'grabbed', id: source.id });
      return 'grabbed';
    }
    if (attack.pull) {
      var n = norm(source.x - p.x, source.z - p.z);
      moveWithCollisions(p, g.world, n.x * 2, n.z * 2);
      events.push({ type: 'pulled', id: source.id });
    }
    p.hp -= dmg;
    if (source.tutorial && !g.flags.counterTutorialDone && p.hp < 1) p.hp = 1;
    events.push({ type: 'playerHit', damage: dmg, hp: p.hp, attack: attack.id });
    if (p.hp <= 0) {
      p.hp = 0; p.dead = true;
      events.push({ type: 'death' });
    }
    return 'hit';
  }

  var enemySeq = 0;
  function makeEnemy(type, x, z, opts) {
    var t = C.enemyTypes[type];
    if (!t) throw new Error('Type ennemi inconnu: ' + type);
    var o = opts || {};
    enemySeq += 1;
    return {
      id: o.id || (type + '-' + enemySeq),
      isEnemy: true, type: type,
      hp: o.hp || t.hp, maxHp: o.hp || t.hp,
      x: x, z: z, y: o.y || 0, homeX: x, homeZ: z, yaw: o.yaw || 0,
      speed: o.speed || t.speed, range: o.range || t.range, aggro: o.aggro || t.aggro,
      state: 'idle', stateTime: 0, attack: null, stagger: 0, dead: false,
      tutorial: !!o.tutorial, interruptLock: 0, healCooldown: 2,
      radius: o.radius || 0.45
    };
  }

  function enemyAttackTemplate(e, g) {
    var t = C.enemyTypes[e.type];
    if (e.type === 'veine') {
      return { id: 'veine-impact', shape: 'zone', windup: t.windup, damage: t.damage, radius: 1.4, counterable: false, point: { x: g.player.x, z: g.player.z }, signal: 'dodge' };
    }
    if (e.type === 'traqueur') {
      return { id: 'bond', shape: 'melee', windup: t.windup, damage: t.damage, range: 2.6, counterable: true, signal: 'counter', leap: true };
    }
    return {
      id: e.type + '-coup', shape: 'melee', windup: e.tutorial && !g.flags.counterTutorialDone ? 1.2 : t.windup,
      damage: t.damage, range: e.range + 0.4, counterable: t.counterable,
      signal: t.counterable ? 'counter' : 'dodge'
    };
  }

  function activeAttackerCount(g) {
    var n = 0;
    g.enemies.forEach(function (e) { if (!e.dead && (e.state === 'windup' || e.state === 'strike')) n += 1; });
    return n;
  }

  function updateEnemy(g, e, dt, events) {
    if (e.dead) return;
    e.stagger = Math.max(0, e.stagger - dt);
    e.interruptLock = Math.max(0, e.interruptLock - dt);
    e.healCooldown = Math.max(0, e.healCooldown - dt);
    if (e.stagger > 0) { e.state = 'stagger'; e.attack = null; return; }
    if (e.state === 'stagger') e.state = 'chase';
    var p = g.player;
    var d = dist(e.x, e.z, p.x, p.z);
    var t = C.enemyTypes[e.type];

    if (e.state === 'heal') {
      e.stateTime -= dt;
      if (e.stateTime <= 0) {
        var ally = g.enemies.filter(function (a) { return !a.dead && a.hp < a.maxHp; })[0];
        if (ally) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 25);
          events.push({ type: 'enemyHealed', id: e.id, target: ally.id });
        }
        e.healCooldown = 6;
        e.state = 'chase';
      }
      return;
    }
    if (e.state === 'windup') {
      e.stateTime -= dt;
      if (e.stateTime <= 0) {
        var atk = e.attack;
        if (atk.leap) {
          if (g.time - (g.lastTraqueurLeap === undefined ? -99 : g.lastTraqueurLeap) < C.traqueurLeapSpacing) {
            e.state = 'recover'; e.stateTime = 0.3; e.attack = null;
            return;
          }
          g.lastTraqueurLeap = g.time;
          var n = norm(p.x - e.x, p.z - e.z);
          if (d > 1.2 && d < 5) { e.x += n.x * Math.max(0, d - 1.4); e.z += n.z * Math.max(0, d - 1.4); }
        }
        e.state = 'strike';
        events.push({ type: 'enemyStrike', id: e.id, attack: atk.id, signal: atk.signal });
        receiveAttack(g, e, atk, events);
        e.attack = null;
        e.state = 'recover';
        e.stateTime = t.recover;
      }
      return;
    }
    if (e.state === 'recover') {
      e.stateTime -= dt;
      if (e.stateTime <= 0) e.state = 'chase';
      return;
    }
    if (e.state === 'idle') {
      if (d < e.aggro && !p.dead) {
        e.state = 'chase';
        events.push({ type: 'aggro', id: e.id });
      }
      return;
    }
    /* chase */
    if (p.dead) { e.state = 'idle'; return; }
    if (e.type === 'choriste' && e.healCooldown <= 0 && e.interruptLock <= 0 && d < 10) {
      var hurt = g.enemies.some(function (a) { return !a.dead && a.id !== e.id && a.hp < a.maxHp; });
      if (hurt) {
        e.state = 'heal'; e.stateTime = 1;
        events.push({ type: 'healStart', id: e.id });
        return;
      }
    }
    if (e.type === 'veine') {
      if (d < e.aggro && activeAttackerCount(g) < C.maxAttackers) {
        e.attack = enemyAttackTemplate(e, g);
        e.state = 'windup'; e.stateTime = e.attack.windup;
        events.push({ type: 'telegraph', id: e.id, attack: e.attack.id, signal: e.attack.signal, windup: e.attack.windup });
      }
      return;
    }
    if (d > e.range) {
      var n2 = norm(p.x - e.x, p.z - e.z);
      var nx = e.x + n2.x * e.speed * dt;
      var nz = e.z + n2.z * e.speed * dt;
      if (!collides(g.world, nx, e.z, e.y)) e.x = nx;
      if (!collides(g.world, e.x, nz, e.y)) e.z = nz;
      e.yaw = Math.atan2(-n2.x, -n2.z);
    } else if (activeAttackerCount(g) < C.maxAttackers) {
      if (e.type === 'traqueur' && g.time - (g.lastTraqueurLeap === undefined ? -99 : g.lastTraqueurLeap) < C.traqueurLeapSpacing) return;
      e.attack = enemyAttackTemplate(e, g);
      e.state = 'windup'; e.stateTime = e.attack.windup;
      events.push({ type: 'telegraph', id: e.id, attack: e.attack.id, signal: e.attack.signal, windup: e.attack.windup });
    }
  }

  /* Boss 3 : le Gardien aux Deux Visages. 950 PV, deux chaînes de 60 PV
   * (choix de travail réversible, le canon ne fixe pas leur santé). Le contre
   * n'est pas disponible pendant ce combat : toutes ses attaques sont à esquiver. */
  function makeGardien(x, z) {
    var b = {
      id: 'gardien', isBoss: true, type: 'gardien', name: 'GARDIEN AUX DEUX VISAGES',
      hp: 950, maxHp: 950, x: x, z: z, y: 0, yaw: 0, radius: 1.2,
      state: 'idle', stateTime: 0, cooldown: 2, attack: null, stagger: 0, dead: false,
      eyeExposed: false, doubleTimer: 0, attackIndex: 0, chained: 0, phase: 1
    };
    b.chains = [
      { id: 'chaine-ouest', isChain: true, boss: b, hp: 60, maxHp: 60, broken: false, x: x - 4, z: z, radius: 0.5, swordRange: 2.6 },
      { id: 'chaine-est', isChain: true, boss: b, hp: 60, maxHp: 60, broken: false, x: x + 4, z: z, radius: 0.5, swordRange: 2.6 }
    ];
    return b;
  }

  var GARDIEN_ATTACKS = {
    marteau: { id: 'marteau', face: 'red', shape: 'ring', windup: 1.1, damage: 25, radius: 3.2, counterable: false, avoidJump: false, signal: 'dodge' },
    emprise: { id: 'emprise', face: 'red', shape: 'line', windup: 0.8, damage: 0, length: 10, width: 0.8, counterable: false, grab: true, grabDuration: 1.5, signal: 'dodge' },
    balayage: { id: 'balayage', face: 'metal', shape: 'melee', windup: 0.55, damage: 18, range: 3.4, counterable: false, avoidJump: true, signal: 'dodge' },
    feinte: { id: 'feinte', face: 'metal', shape: 'melee', windup: 0.55, damage: 18, range: 3.4, counterable: false, avoidJump: true, signal: 'dodge', feint: true }
  };

  function gardienPhase(b) {
    var r = b.hp / b.maxHp;
    return r <= 0.3 ? 3 : (r <= 0.65 ? 2 : 1);
  }

  function updateGardien(g, b, dt, events) {
    if (b.dead) return;
    b.doubleTimer = Math.max(0, b.doubleTimer - dt);
    b.stagger = Math.max(0, b.stagger - dt);
    b.phase = gardienPhase(b);
    if (b.stagger > 0) return;
    if (b.state === 'windup') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) {
        var atk = b.attack;
        events.push({ type: 'bossStrike', id: b.id, attack: atk.id, signal: atk.signal });
        receiveAttack(g, b, atk, events);
        b.attack = null;
        b.state = 'recover';
        if (b.phase === 3 && b.chained > 0) {
          b.chained -= 1;
          b.stateTime = 0.35;
        } else {
          b.stateTime = b.phase === 3 ? 1 : 1.2;
        }
      }
      return;
    }
    if (b.state === 'recover') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) { b.state = 'idle'; b.cooldown = b.phase === 1 ? 1.6 : 1; }
      return;
    }
    b.cooldown -= dt;
    if (b.cooldown > 0 || g.player.dead) return;
    var seq = b.phase === 1 ? ['marteau', 'emprise'] : ['marteau', 'balayage', 'emprise', 'feinte'];
    var key = seq[b.attackIndex % seq.length];
    b.attackIndex += 1;
    var template = GARDIEN_ATTACKS[key];
    var atk = {};
    Object.keys(template).forEach(function (k) { atk[k] = template[k]; });
    if (atk.shape === 'line' || atk.shape === 'ring') {
      atk.dir = norm(g.player.x - b.x, g.player.z - b.z);
    }
    b.attack = atk;
    b.state = 'windup';
    b.stateTime = atk.windup;
    if (b.phase === 3 && b.chained === 0) b.chained = 1;
    events.push({ type: 'telegraph', id: b.id, attack: atk.id, signal: atk.signal, windup: atk.windup, face: atk.face, feint: !!atk.feint });
  }

  /* Boss 4 : le Boucher de la Cité-Noire. 1 250 PV. Deux contres réussis ou un
   * croc utilisé contre lui ouvrent une fenêtre de 6 s, Nœud exposé, dégâts doublés. */
  function makeBoucher(x, z) {
    return {
      id: 'boucher', isBoss: true, type: 'boucher', name: 'BOUCHER DE LA CITÉ-NOIRE',
      hp: 1250, maxHp: 1250, x: x, z: z, y: 0, yaw: 0, radius: 1.1,
      state: 'idle', stateTime: 0, cooldown: 2, attack: null, stagger: 0, dead: false,
      counterCount: 0, lastCounterTime: -99, windowTimer: 0, nodeExposed: false,
      attackIndex: 0, chained: 0, phase: 1, doubleTimer: 0
    };
  }

  var BOUCHER_ATTACKS = {
    chaine: { id: 'balayage-chaine', shape: 'melee', windup: 0.8, damage: 18, range: 3.4, counterable: true, signal: 'counter' },
    hachoir: { id: 'hachoir-vertical', shape: 'ring', windup: 1.1, damage: 30, radius: 2.8, counterable: false, signal: 'dodge' },
    charge: { id: 'charge', shape: 'line', windup: 0.8, damage: 25, length: 9, width: 1.1, counterable: false, signal: 'dodge', croc: true },
    crochet: { id: 'crochet', shape: 'line', windup: 0.7, damage: 15, length: 8, width: 0.8, counterable: false, signal: 'dodge', pull: true, blockedByTables: true }
  };

  function registerBoucherCounter(g, b, events) {
    b.counterCount += 1;
    b.lastCounterTime = g.time;
    events.push({ type: 'boucherCounter', count: b.counterCount });
    if (b.counterCount >= 2) openBoucherWindow(g, b, events, 'contres');
  }

  function openBoucherWindow(g, b, events, origin) {
    b.counterCount = 0;
    b.windowTimer = 6;
    b.nodeExposed = true;
    events.push({ type: 'nodeExposed', id: b.id, origin: origin });
  }

  function boucherPhase(b) {
    var r = b.hp / b.maxHp;
    return r <= 0.3 ? 3 : (r <= 0.6 ? 2 : 1);
  }

  function updateBoucher(g, b, dt, events) {
    if (b.dead) return;
    b.stagger = Math.max(0, b.stagger - dt);
    b.phase = boucherPhase(b);
    if (b.windowTimer > 0) {
      b.windowTimer = Math.max(0, b.windowTimer - dt);
      if (b.windowTimer === 0) {
        b.nodeExposed = false;
        events.push({ type: 'nodeClosed', id: b.id });
      }
    }
    if (b.counterCount > 0 && g.time - b.lastCounterTime > C.bossCounterReset) b.counterCount = 0;
    if (b.stagger > 0) return;
    if (b.state === 'windup') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) {
        var atk = b.attack;
        events.push({ type: 'bossStrike', id: b.id, attack: atk.id, signal: atk.signal });
        if (atk.croc) {
          var hitCroc = (g.world.crocs || []).some(function (c) {
            var rx = c.x - b.x, rz = c.z - b.z;
            var along = rx * atk.dir.x + rz * atk.dir.z;
            var perp = Math.abs(rx * atk.dir.z - rz * atk.dir.x);
            return along > 0 && along < atk.length && perp < 1.2;
          });
          if (hitCroc) {
            b.stagger = 1;
            openBoucherWindow(g, b, events, 'croc');
            events.push({ type: 'crocHit', id: b.id });
            b.attack = null; b.state = 'recover'; b.stateTime = 1;
            return;
          }
        }
        receiveAttack(g, b, atk, events);
        b.attack = null;
        b.state = 'recover';
        if (b.phase === 3 && b.chained > 0) { b.chained -= 1; b.stateTime = 0.3; }
        else b.stateTime = b.phase === 3 ? 0.9 : 1.1;
      }
      return;
    }
    if (b.state === 'recover') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) { b.state = 'idle'; b.cooldown = 0.9; }
      return;
    }
    b.cooldown -= dt;
    if (b.cooldown > 0 || g.player.dead) return;
    var seq = b.phase === 1 ? ['chaine', 'hachoir', 'charge', 'crochet']
      : (b.phase === 2 ? ['chaine', 'charge', 'hachoir', 'crochet', 'chaine'] : ['hachoir', 'charge', 'chaine']);
    var key = seq[b.attackIndex % seq.length];
    b.attackIndex += 1;
    var template = BOUCHER_ATTACKS[key];
    var atk = {};
    Object.keys(template).forEach(function (k) { atk[k] = template[k]; });
    if (atk.shape === 'line') atk.dir = norm(g.player.x - b.x, g.player.z - b.z);
    /* En phase 3, la dernière attaque de la série est toujours contrable. */
    if (b.phase === 3 && b.chained === 0) { b.chained = 2; atk.counterable = true; atk.signal = 'counter'; }
    b.attack = atk;
    b.state = 'windup';
    b.stateTime = atk.windup;
    events.push({ type: 'telegraph', id: b.id, attack: atk.id, signal: atk.signal, windup: atk.windup });
  }

  function createGame(missionId, world, options) {
    var g = {
      mission: missionId,
      world: world,
      options: options || { assist: false },
      player: createPlayer(world.startingCaps),
      enemies: [], bosses: [], breakables: [], pantins: [],
      objectives: (world.objectives || []).map(function (o) {
        return { id: o.id, label: o.label, done: false, required: o.required !== false };
      }),
      flags: {},
      relics: [], rites: [],
      checkpoint: world.checkpoints[0],
      time: 0, deaths: 0, lastTraqueurLeap: -99,
      rovan: { met: false, fled: false },
      log: []
    };
    /* Copie superficielle par partie : les drapeaux ne fuient jamais entre deux
     * parties ou entre une sauvegarde relue et la partie en cours. */
    g.world = Object.assign({}, world);
    g.world.flags = g.flags;
    g.player.x = world.spawn.x; g.player.y = world.spawn.y || 0; g.player.z = world.spawn.z;
    g.player.yaw = world.spawn.yaw || 0;
    resetEncounters(g);
    return g;
  }

  function resetEncounters(g) {
    var w = g.world;
    g.enemies = (w.enemySpawns || []).filter(function (s) {
      return !s.requiresFlag || g.flags[s.requiresFlag];
    }).map(function (s) { return makeEnemy(s.type, s.x, s.z, s.opts || {}); });
    g.bosses = [];
    if (w.bossSpawn && !g.flags[w.bossSpawn.defeatedFlag]) {
      var b = w.bossSpawn.type === 'gardien' ? makeGardien(w.bossSpawn.x, w.bossSpawn.z) : makeBoucher(w.bossSpawn.x, w.bossSpawn.z);
      if (w.bossSpawn.dormant !== false && !g.flags['awake_' + b.id]) b.dormant = true;
      g.bosses.push(b);
    }
    g.breakables = (w.breakables || []).map(function (b) {
      return { id: b.id, isBreakable: true, x: b.x, z: b.z, hp: b.hp || 60, maxHp: b.hp || 60, broken: !!g.flags[b.id + 'Broken'], radius: b.radius || 0.8 };
    });
    g.pantins = (w.pantins || []).filter(function (p) {
      return !p.requiresFlag || g.flags[p.requiresFlag];
    }).map(function (p) {
      return { id: p.id, isPantin: true, x: p.x, z: p.z, y: p.y || 0, radius: 0.5, hits: 0 };
    });
  }

  function respawn(g, events) {
    var p = g.player;
    g.deaths += 1;
    p.dead = false;
    p.hp = p.maxHp;
    p.fioles = C.startingFioles;
    p.grabbed = 0; p.healTime = 0; p.counterTime = 0; p.counterAttackTimer = 0;
    p.comboActive = false; p.comboIndex = 0;
    p.x = g.checkpoint.x; p.y = g.checkpoint.y || 0; p.z = g.checkpoint.z;
    p.vy = 0;
    resetEncounters(g);
    if (events) events.push({ type: 'respawn', checkpoint: g.checkpoint.id });
  }

  function setCheckpoint(g, cp) {
    g.checkpoint = { id: cp.id, x: cp.x, y: cp.y || 0, z: cp.z };
  }

  function completeObjective(g, id, events) {
    var o = g.objectives.filter(function (x) { return x.id === id; })[0];
    if (!o || o.done) return false;
    o.done = true;
    g.flags[id] = true;
    if (events) events.push({ type: 'objective', id: id, label: o.label });
    return true;
  }

  function doneCount(g) {
    return g.objectives.filter(function (o) { return o.done; }).length;
  }

  function sanctuaryUnlocked(g) {
    /* Slice 3 : deux approches. La mission complète en exigera trois. */
    var needed = g.world.requiredApproaches || 2;
    return (g.world.approachIds || []).filter(function (id) { return g.flags[id]; }).length >= needed;
  }

  function abattoirUnlocked(g) {
    var needed = g.world.requiredQuarters || 2;
    return (g.world.quarterIds || []).filter(function (id) { return g.flags[id]; }).length >= needed;
  }

  function rovanReady(g) {
    return !g.rovan.met && !g.rovan.fled && doneCount(g) >= 2;
  }

  /* La relique reste dans l'inventaire réel après son dépôt visuel (arbitrage du
   * 29 décembre 2026). Le rite débloque la capacité de la mission. */
  function applyRite(g, relicId, riteId, cap, events) {
    if (g.player.relics.indexOf(relicId) === -1) g.player.relics.push(relicId);
    if (g.player.rites.indexOf(riteId) === -1) g.player.rites.push(riteId);
    if (g.relics.indexOf(relicId) === -1) g.relics.push(relicId);
    if (g.rites.indexOf(riteId) === -1) g.rites.push(riteId);
    if (cap) g.player.caps[cap] = true;
    if (events) events.push({ type: 'rite', relic: relicId, rite: riteId, cap: cap || null });
  }

  function updateGame(g, input, dt, events) {
    events = events || [];
    g.time += dt;
    var p = g.player;
    updatePlayer(p, input, dt, g.world, events);
    if (input.attackPressed) playerStrike(g, events);
    g.enemies.forEach(function (e) { updateEnemy(g, e, dt, events); });
    g.bosses.forEach(function (b) {
      if (b.dormant) {
        var trigger = b.type === 'gardien' ? sanctuaryUnlocked(g) : abattoirUnlocked(g);
        if (trigger && dist(p.x, p.z, b.x, b.z) < (g.world.bossSpawn.aggro || 14)) {
          b.dormant = false;
          g.flags['awake_' + b.id] = true;
          events.push({ type: 'bossAwake', id: b.id });
        }
        return;
      }
      if (b.type === 'gardien') updateGardien(g, b, dt, events);
      else updateBoucher(g, b, dt, events);
    });
    events.forEach(function (ev) {
      if (ev.type === 'bossDead') { g.flags[ev.id] = true; g.flags[ev.id + 'Dead'] = true; }
      if (ev.type === 'breakableBroken') g.flags[ev.id + 'Broken'] = true;
    });
    /* Chute dans l'eau ou dans le vide : replacement au checkpoint sans dégât,
     * sans mort comptabilisée et sans réinitialiser les rencontres (choix de
     * travail aligné sur la mission 2). */
    (g.world.hazards || []).forEach(function (h) {
      if (p.dead) return;
      if (Math.abs(p.x - h.x) <= h.w / 2 && Math.abs(p.z - h.z) <= h.d / 2 && p.y <= (h.y || 0) + 0.05) {
        p.x = g.checkpoint.x; p.y = g.checkpoint.y || 0; p.z = g.checkpoint.z;
        p.vy = 0;
        events.push({ type: 'fallRecovered', hazard: h.type || 'water' });
      }
    });
    (g.world.rules || []).forEach(function (rule) { rule(g, events); });
    return events;
  }

  function nearestInteraction(g) {
    var p = g.player;
    var f = forward(p.yaw);
    var best = null;
    (g.world.interactions || []).forEach(function (it) {
      if (it.requiresFlag && !g.flags[it.requiresFlag]) return;
      if (it.hiddenByFlag && g.flags[it.hiddenByFlag]) return;
      var d = dist(p.x, p.z, it.x, it.z);
      if (d > (it.radius || 2.2)) return;
      if (Math.abs((it.y || 0) - p.y) > 2) return;
      var to = norm(it.x - p.x, it.z - p.z);
      var dot = f.x * to.x + f.z * to.z;
      if (dot < 0.35 && d > 0.8) return;
      if (!best || d < best.d) best = { interaction: it, d: d };
    });
    return best ? best.interaction : null;
  }

  function useInteraction(g, id, events) {
    events = events || [];
    var it = (g.world.interactions || []).filter(function (x) { return x.id === id; })[0];
    if (!it) return false;
    var h = (g.world.handlers || {})[id];
    if (h && h.available && !h.available(g)) {
      events.push({ type: 'interactionRefused', id: id });
      return false;
    }
    if (h && h.use) h.use(g, events);
    events.push({ type: 'interaction', id: id });
    return true;
  }

  var SAVE_VERSION = 1;
  function serialize(g) {
    return {
      version: SAVE_VERSION,
      mission: g.mission,
      time: g.time, deaths: g.deaths,
      player: {
        x: g.player.x, y: g.player.y, z: g.player.z, yaw: g.player.yaw,
        hp: g.player.hp, maxHp: g.player.maxHp, fioles: g.player.fioles,
        caps: g.player.caps, relics: g.player.relics, rites: g.player.rites
      },
      objectives: g.objectives.filter(function (o) { return o.done; }).map(function (o) { return o.id; }),
      flags: g.flags,
      relics: g.relics, rites: g.rites,
      checkpoint: g.checkpoint,
      rovan: g.rovan
    };
  }

  /* Une donnée invalide est refusée sans écraser la sauvegarde existante. */
  function deserialize(data, world, options) {
    if (!data || data.version !== SAVE_VERSION) return null;
    if (!data.player || typeof data.player.x !== 'number' || typeof data.player.z !== 'number') return null;
    if (!data.player.caps || typeof data.player.caps !== 'object' || Array.isArray(data.player.caps)) return null;
    if (!Array.isArray(data.player.relics) || !Array.isArray(data.player.rites)) return null;
    if (!Array.isArray(data.objectives) || !data.checkpoint || typeof data.checkpoint.id !== 'string') return null;
    var g = createGame(data.mission, world, options);
    var p = g.player;
    p.x = data.player.x; p.y = data.player.y || 0; p.z = data.player.z; p.yaw = data.player.yaw || 0;
    p.maxHp = data.player.maxHp || C.maxHp;
    p.hp = clamp(data.player.hp === undefined ? p.maxHp : data.player.hp, 0, p.maxHp);
    p.fioles = data.player.fioles === undefined ? C.startingFioles : data.player.fioles;
    ['dash', 'run', 'doubleJump', 'counter', 'combo'].forEach(function (k) {
      if (typeof data.player.caps[k] === 'boolean') p.caps[k] = data.player.caps[k];
    });
    p.relics = data.player.relics.slice();
    p.rites = data.player.rites.slice();
    g.objectives.forEach(function (o) {
      if (data.objectives.indexOf(o.id) !== -1) { o.done = true; g.flags[o.id] = true; }
    });
    if (data.flags && typeof data.flags === 'object') {
      Object.keys(data.flags).forEach(function (k) { g.flags[k] = data.flags[k]; });
    }
    g.relics = Array.isArray(data.relics) ? data.relics.slice() : p.relics.slice();
    g.rites = Array.isArray(data.rites) ? data.rites.slice() : p.rites.slice();
    g.checkpoint = data.checkpoint;
    g.time = data.time || 0;
    g.deaths = data.deaths || 0;
    if (data.rovan) g.rovan = { met: !!data.rovan.met, fled: !!data.rovan.fled };
    resetEncounters(g);
    return g;
  }

  /* Passage d'une page de mission à l'autre : les capacités, reliques et rites
   * sont conservés ; les objectifs propres à la mission d'arrivée repartent de
   * leur état initial. Une sauvegarde invalide est refusée. */
  function importCampaign(data, world, options) {
    if (!data || data.version !== SAVE_VERSION || !data.player || !data.player.caps) return null;
    if (typeof data.player.caps !== 'object' || Array.isArray(data.player.caps)) return null;
    if (!Array.isArray(data.player.relics) || !Array.isArray(data.player.rites)) return null;
    if (data.mission === world.mission) return deserialize(data, world, options);
    var g = createGame(world.mission, world, options);
    var p = g.player;
    ['dash', 'run', 'doubleJump', 'counter', 'combo'].forEach(function (k) {
      if (typeof data.player.caps[k] === 'boolean') p.caps[k] = data.player.caps[k];
    });
    p.relics = data.player.relics.slice();
    p.rites = data.player.rites.slice();
    p.maxHp = data.player.maxHp || C.maxHp;
    p.hp = p.maxHp;
    p.fioles = C.startingFioles;
    g.relics = p.relics.slice();
    g.rites = p.rites.slice();
    g.flags.campaignImported = true;
    return g;
  }

  var API = {
    C: C, PALETTE: PALETTE, SAVE_VERSION: SAVE_VERSION,
    clamp: clamp, dist: dist, norm: norm, forward: forward,
    createPlayer: createPlayer, updatePlayer: updatePlayer, groundHeight: groundHeight,
    collides: collides, moveWithCollisions: moveWithCollisions,
    playerStrike: playerStrike, damageTarget: damageTarget, receiveAttack: receiveAttack,
    inSwordArc: inSwordArc, allTargets: allTargets,
    makeEnemy: makeEnemy, updateEnemy: updateEnemy, activeAttackerCount: activeAttackerCount,
    makeGardien: makeGardien, updateGardien: updateGardien, gardienPhase: gardienPhase,
    makeBoucher: makeBoucher, updateBoucher: updateBoucher, boucherPhase: boucherPhase,
    openBoucherWindow: openBoucherWindow, registerBoucherCounter: registerBoucherCounter,
    createGame: createGame, updateGame: updateGame, resetEncounters: resetEncounters,
    respawn: respawn, setCheckpoint: setCheckpoint,
    completeObjective: completeObjective, doneCount: doneCount,
    sanctuaryUnlocked: sanctuaryUnlocked, abattoirUnlocked: abattoirUnlocked, rovanReady: rovanReady,
    applyRite: applyRite, serialize: serialize, deserialize: deserialize, importCampaign: importCampaign,
    nearestInteraction: nearestInteraction, useInteraction: useInteraction
  };

  root.GalliaSlice3 = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
