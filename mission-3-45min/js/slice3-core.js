/*
 * LeFléauDuSangNoir : slice 3 « map ouverte, contre et combo ».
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
    /* Choix de travail réversible : dégagement minimal de 0,35 m. Les attaques
     * marquées avoidJump='double' exigent aussi la deuxième impulsion canonique. */
    jumpAvoidHeight: 0.35,
    attackVerticalRange: 2.2,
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
    /* Choix de travail réversible : la récompense M4 réduit de 15 % les
     * cooldowns hors Combo. La cadence canonique du Combo reste de 0,38 s. */
    attackSpeedMultiplier: 0.85,
    maxAttackers: 2,
    traqueurLeapSpacing: 0.8,
    choristeHealLock: 3,
    enemyTypes: {
      rodeur: { hp: 60, speed: 1.1, range: 1.6, aggro: 8, windup: 0.8, recover: 0.9, damage: 18, counterable: true },
      traqueur: { hp: 45, speed: 2.6, range: 2.4, aggro: 10, windup: 0.45, recover: 0.7, damage: 12, counterable: true },
      choriste: { hp: 55, speed: 1.4, range: 1.8, aggro: 9, windup: 0.9, recover: 1, damage: 10, counterable: true },
      sentinelle: { hp: 120, speed: 1.1, range: 1.9, aggro: 9, windup: 0.9, recover: 1, damage: 18, counterable: true },
      veine: { hp: 70, speed: 0, range: 12, aggro: 12, windup: 0.55, recover: 1.4, damage: 15, counterable: false },
      colosse: { hp: 220, speed: 0.8, range: 2.8, aggro: 10, windup: 1.2, recover: 1.2, damage: 28, counterable: false }
    }
  };

  /* Couleurs reprises de docs/da-manifest.json (familles surface et fire) et des
   * corrections d'yeux preservées. Aucune nouvelle couleur n'est introduite. */
  var PALETTE = {
    surface: ['#000000', '#050811', '#090d12', '#11141b', '#171922', '#1c1d25', '#23232a', '#293039', '#303741', '#383d46', '#3d4148', '#454c52', '#565c60', '#646b6a', '#747875', '#90827e', '#afafb5', '#d2d0d0', '#1c1816', '#302822', '#44382e', '#58483a', '#6f5040', '#886a58', '#ac8368', '#d3bdae', '#1d2424', '#293330', '#38453d', '#4b5848', '#626b55', '#7b8063'],
    fire: ['#000000', '#1b1d24', '#2b1c15', '#4a2b1a', '#7e2d18', '#c84c1d', '#f07d28', '#ffb34d', '#ffe0a0', '#fff0b0', '#6b4a2c', '#d66a28'],
    signals: { counter: '#d2d0d0', dodge: '#c84c1d', dodgeOrbit: '#7e2d18', black: '#000000' }
  };

  /* Les appels logiciels et les frames navigateur sont découpés en pas bornés.
   * Les pressions ne sont transmises qu'au premier pas pour ne pas répéter un
   * saut, un dash, un soin, une attaque ou un contre pendant une frame longue. */
  var MAX_PHYSICS_STEP = 0.05;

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
      hp: C.maxHp, maxHp: C.maxHp, fioles: C.startingFioles, maxFioles: C.startingFioles,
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
        combo: !!c.combo,
        attackSpeed: !!c.attackSpeed
      },
      relics: Array.isArray(c.relics) ? c.relics.slice() : [],
      rites: Array.isArray(c.rites) ? c.rites.slice() : []
    };
  }

  function insideRect(x, z, r) {
    return Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2;
  }

  function flagAllows(world, def) {
    var flags = world.flags || {};
    if (def.disabledByFlag && flags[def.disabledByFlag]) return false;
    if (def.enabledByFlag && !flags[def.enabledByFlag]) return false;
    if (def.requiresFlag && !flags[def.requiresFlag]) return false;
    if (def.hiddenByFlag && flags[def.hiddenByFlag]) return false;
    return true;
  }

  function zoneHeight(r, x, z) {
    if (r.rampAxis !== 'x' && r.rampAxis !== 'z') return r.y;
    var t = r.rampAxis === 'x' ? (x - (r.x - r.w / 2)) / r.w : (z - (r.z - r.d / 2)) / r.d;
    t = clamp(t, 0, 1);
    if (r.rampReverse) t = 1 - t;
    return r.y + ((r.y2 === undefined ? r.y : r.y2) - r.y) * t;
  }

  function groundHeight(world, x, z, feetY) {
    var killY = world.killY === undefined ? -12 : world.killY;
    var defaultY = world.defaultGroundY === undefined ? 0 : world.defaultGroundY;
    var best = defaultY <= feetY + C.stepHeight ? defaultY : -Infinity;
    var zoneBest = -Infinity;
    var suppressDefault = false;
    /* Une rampe peut masquer le sol de surface pour permettre une descente
     * continue. Une salle souterraine, elle, ne le masque pas : son plafond de
     * gameplay reste donc praticable au niveau 0. Une rivière ne masque le sol
     * qu'après l'ouverture de la vanne ; le pont redevient alors le candidat
     * le plus haut, tandis que le lit drainé reste praticable hors du pont. */
    (world.groundZones || []).forEach(function (r) {
      if (!flagAllows(world, r) || !insideRect(x, z, r)) return;
      var y = zoneHeight(r, x, z);
      if (y > feetY + C.stepHeight) return;
      if (y > zoneBest) zoneBest = y;
      if (r.suppressDefault || (r.suppressDefaultByFlag && world.flags && world.flags[r.suppressDefaultByFlag])) {
        suppressDefault = true;
      }
    });
    if (suppressDefault) best = -Infinity;
    if (zoneBest > best) best = zoneBest;
    (world.platforms || []).forEach(function (p) {
      if (!flagAllows(world, p) || !insideRect(x, z, p)) return;
      if (p.y <= feetY + C.stepHeight && p.y > best) best = p.y;
    });
    (world.colliders || []).forEach(function (c) {
      if (!c.walkable || !flagAllows(world, c) || !insideRect(x, z, c)) return;
      if (c.y1 <= feetY + C.stepHeight && c.y1 > best) best = c.y1;
    });
    return best === -Infinity ? killY : best;
  }

  function surfaceAt(g) {
    /* La matière sonore suit le support logique réellement visible sous les
     * pieds. À défaut de déclaration, les sols greybox sont de la pierre. */
    var world = g.world, p = g.player;
    var ground = groundHeight(world, p.x, p.z, p.y);
    var bestY = -Infinity;
    var bestSurface = world.defaultSurface || 'stone';
    function consider(y, surface) {
      if (!surface || Math.abs(y - ground) > 0.051 || y < bestY) return;
      bestY = y; bestSurface = surface;
    }
    (world.groundZones || []).forEach(function (r) {
      if (flagAllows(world, r) && insideRect(p.x, p.z, r)) consider(zoneHeight(r, p.x, p.z), r.surface);
    });
    (world.platforms || []).forEach(function (r) {
      if (flagAllows(world, r) && insideRect(p.x, p.z, r)) consider(r.y, r.surface);
    });
    (world.colliders || []).forEach(function (r) {
      if (r.walkable && flagAllows(world, r) && insideRect(p.x, p.z, r)) consider(r.y1, r.surface);
    });
    return bestSurface;
  }

  function collides(world, x, z, y, radius) {
    var cols = world.colliders || [];
    var r = radius === undefined ? C.playerRadius : radius;
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (!flagAllows(world, c)) continue;
      if (y + 1.7 <= (c.y0 || 0) || y >= c.y1) continue;
      if (Math.abs(x - c.x) <= c.w / 2 + r && Math.abs(z - c.z) <= c.d / 2 + r) return c;
    }
    return null;
  }

  function segmentIntersectsCollider(a, b, c) {
    var axes = [
      [a.x, b.x, c.x - c.w / 2, c.x + c.w / 2],
      [a.y, b.y, c.y0 || 0, c.y1],
      [a.z, b.z, c.z - c.d / 2, c.z + c.d / 2]
    ];
    var near = 0, far = 1;
    for (var i = 0; i < axes.length; i++) {
      var start = axes[i][0], delta = axes[i][1] - start;
      var min = axes[i][2], max = axes[i][3];
      if (Math.abs(delta) < 0.0000001) {
        if (start < min || start > max) return false;
        continue;
      }
      var t0 = (min - start) / delta, t1 = (max - start) / delta;
      if (t0 > t1) { var swap = t0; t0 = t1; t1 = swap; }
      near = Math.max(near, t0);
      far = Math.min(far, t1);
      if (near > far) return false;
    }
    return true;
  }

  function hasLineOfSight(world, source, target, ignoreCollider) {
    /* Les points visibles sont les torses, pas les pieds. Les Veines restent
     * traitées séparément : leur attaque de zone canonique vient des murs et
     * des plafonds et ne doit pas hériter d'une règle générique de mêlée. */
    var a = { x: source.x, y: (source.y || 0) + 1, z: source.z };
    var b = { x: target.x, y: (target.y || 0) + 1, z: target.z };
    return !(world.colliders || []).some(function (c) {
      return flagAllows(world, c) && !(ignoreCollider && ignoreCollider(c)) && segmentIntersectsCollider(a, b, c);
    });
  }

  function moveWithCollisions(p, world, dx, dz, radius) {
    /* Des sous-pas bornés empêchent le dash, les bonds et les projections de
     * traverser un mur mince entre deux frames. Sans obstacle, la distance
     * demandée reste exactement conservée. */
    var steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    var sx = dx / steps, sz = dz / steps;
    for (var i = 0; i < steps; i++) {
      var nx = p.x + sx;
      if (!collides(world, nx, p.z, p.y, radius)) p.x = nx;
      var nz = p.z + sz;
      if (!collides(world, p.x, nz, p.y, radius)) p.z = nz;
      if (world.bounds) {
        p.x = clamp(p.x, world.bounds.minX, world.bounds.maxX);
        p.z = clamp(p.z, world.bounds.minZ, world.bounds.maxZ);
      }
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
    if (input.attackPressed) p.attackBuffer = p.caps.combo ? C.combo.memory : C.sword.memory;
    if (p.grabbed > 0) {
      /* L'emprise ne se brise pas par deux appuis dans le vide : updateGame
       * transmet la frappe à l'ancre tant que le joueur est maintenu. */
      p.grabbed -= dt;
      if (p.grabbed <= 0) {
        p.grabbed = 0; p.grabHits = 0;
        events.push({ type: 'grabReleased' });
      }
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
    var wasGrounded = p.grounded;
    var previousY = p.y;
    p.vy -= C.gravity * dt;
    p.y += p.vy * dt;
    /* Les plateformes sont unidirectionnelles. Le sol est évalué depuis la
     * hauteur précédente pour ne pas traverser une plateforme pendant une
     * frame longue, mais une remontée ou une descente sous son niveau ne doit
     * jamais téléporter le joueur dessus. Seul un marcheur au sol franchit un
     * ressaut de stepHeight ; un saut doit réellement passer au-dessus. */
    var ground = groundHeight(world, p.x, p.z, previousY);
    var killY = world.killY === undefined ? -12 : world.killY;
    var hasGround = ground > killY;
    var crossing = hasGround && p.vy <= 0 && previousY >= ground - 0.000001 && p.y <= ground;
    var stepUp = hasGround && wasGrounded && p.vy <= 0 && ground >= previousY &&
      ground - previousY <= C.stepHeight + 0.000001 && p.y <= ground;
    /* Suit les descentes de rampe sans coller le joueur à une plateforme dont
     * il vient de sortir : le raccrochage descendant est limité à stepHeight.
     * killY n'est jamais un sol : sans cela, une chute dans le vide pouvait
     * se terminer immobile à killY sans mort ni retour au checkpoint. */
    var snapDown = hasGround && wasGrounded && p.vy <= 0 && p.y >= ground && p.y - ground <= C.stepHeight;
    if (crossing || stepUp || snapDown) {
      p.y = ground; p.vy = 0;
      if (!p.grounded) events.push({ type: 'land' });
      p.grounded = true; p.jumpsUsed = 0;
    } else {
      p.grounded = false;
    }
    if (p.y <= killY) {
      p.y = killY;
      p.dead = true;
      events.push({ type: 'fall' });
      events.push({ type: 'death', cause: 'fall' });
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
    (g.anchors || []).forEach(function (a) { if (!a.broken) list.push(a); });
    return list;
  }

  function inSwordArc(p, t) {
    if (Math.abs((p.y || 0) - (t.y || 0)) > 2.2) return false;
    var d = dist(p.x, p.z, t.x, t.z);
    var range = t.swordRange || C.sword.range;
    if (d > range + (t.radius || 0.4)) return false;
    var f = forward(p.yaw);
    var to = norm(t.x - p.x, t.z - p.z);
    var dot = f.x * to.x + f.z * to.z;
    var cosHalf = Math.cos((C.sword.arcDegrees / 2) * Math.PI / 180);
    return dot >= cosHalf || d < 0.6;
  }

  function baseAttackCooldown(p, base) {
    return base * (p.caps.attackSpeed ? C.attackSpeedMultiplier : 1);
  }

  /* Frappe du joueur : épée, contre-attaque de 40 dégâts pendant l'étourdissement,
   * ou Combo de Sang (18/18/32, 0,38 s, mémoire 0,18 s, projection de 2 m au 3e coup). */
  function playerStrike(g, events) {
    var p = g.player;
    if (p.dead || p.dashTime > 0 || p.attackCooldown > 0) return null;
    var damage = C.sword.damage;
    var kind = 'sword';
    var knockback = 0;
    if (p.grabbed > 0) {
      /* Pendant une emprise, seule l'ancre est une cible et seuls deux coups
       * légers la brisent. Le Combo n'existe de toute façon pas encore en M3. */
      p.attackCooldown = baseAttackCooldown(p, C.sword.cooldown);
    } else if (p.counterAttackTimer > 0) {
      damage = C.counter.damage;
      kind = 'counterAttack';
      p.counterAttackTimer = 0;
      p.attackCooldown = baseAttackCooldown(p, C.sword.cooldown);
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
      p.attackCooldown = baseAttackCooldown(p, C.sword.cooldown);
    }
    p.attackBuffer = 0;
    var hits = [];
    var targets = p.grabbed > 0 ? (g.anchors || []) : allTargets(g);
    targets.forEach(function (t) {
      if (!inSwordArc(p, t)) return;
      var ignoreCollider = null;
      if (t.isBreakable) {
        /* Le collider de la barricade est sa propre cible, pas un mur entre
         * le joueur et elle. Les autres colliders bloquent toujours le coup. */
        ignoreCollider = function (c) {
          return Math.abs(c.x - t.x) < 0.0001 && Math.abs(c.z - t.z) < 0.0001 &&
            Math.abs(c.w - t.w) < 0.0001 && Math.abs(c.d - t.d) < 0.0001;
        };
      }
      if (!hasLineOfSight(g.world, p, t, ignoreCollider)) return;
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
          var ox = t.x, oz = t.z;
          moveWithCollisions(t, g.world, n.x * knockback, n.z * knockback, t.radius);
          var moved = dist(ox, oz, t.x, t.z);
          events.push({ type: 'knockback', id: t.id, distance: moved, blocked: moved < knockback - 0.001 });
        }
      }
    });
    events.push({ type: 'strike', kind: kind, hits: hits.length });
    return { kind: kind, damage: damage, hits: hits };
  }

  function damageTarget(g, t, amount, opts) {
    opts = opts || {};
    var events = opts.events || [];
    if (!finite(amount) || amount <= 0 || !t) return 0;
    if (t.isAnchor) {
      if (t.broken || g.player.grabbed <= 0 || opts.kind !== 'sword') return 0;
      t.hp -= 1;
      events.push({ type: 'anchorHit', id: t.id, hp: t.hp });
      if (t.hp <= 0) {
        t.broken = true;
        g.player.grabbed = 0; g.player.grabHits = 0;
        events.push({ type: 'grabEscaped', id: t.id });
      }
      return amount;
    }
    if (t.isChain) {
      if (t.broken || !t.boss || t.boss.dead || t.boss.dormant) return 0;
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
      if (t.broken) return 0;
      t.hp -= amount;
      if (t.hp <= 0) { t.broken = true; events.push({ type: 'breakableBroken', id: t.id }); }
      return amount;
    }
    if (t.isPantin) {
      t.hits = (t.hits || 0) + 1;
      t.lastKind = opts.kind;
      t.kinds = (t.kinds || []).concat([opts.kind]).slice(-12);
      g.pantinProgress[t.id] = { hits: t.hits, kinds: t.kinds.slice(), lastKind: t.lastKind };
      events.push({ type: 'pantinHit', id: t.id, kind: opts.kind });
      return amount;
    }
    if (t.isBoss) {
      if (t.dead || t.dormant) return 0;
      /* Les points faibles canoniques conditionnent les dégâts du boss. Impossible
       * de terminer le Gardien sans ses chaînes ou le Boucher sans une ouverture. */
      var protectedBoss = (t.type === 'gardien' && !t.eyeExposed) || (t.type === 'boucher' && !t.nodeExposed);
      if (protectedBoss) {
        events.push({ type: 'bossProtected', id: t.id });
        return 0;
      }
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
      if (t.dead) return 0;
      if (t.state === 'heal' && (opts.kind === 'sword' || opts.kind === 'combo1' || opts.kind === 'combo2')) {
        t.state = 'chase';
        t.interruptLock = C.choristeHealLock;
        events.push({ type: 'healInterrupted', id: t.id });
      }
      var finalDmg = amount;
      /* Choix de travail : le bouclier de la Sentinelle réduit les coups frontaux
       * de 80 % tant qu'elle n'est pas étourdie. Contourner ou contrer reste la solution. */
      if (t.type === 'sentinelle' && opts.frontal && t.stagger <= 0) finalDmg = Math.max(1, Math.round(amount * 0.2));
      if (t.tutorial && !g.flags.counterTutorialDone) {
        t.hp = Math.max(1, t.hp - finalDmg);
        events.push({ type: 'enemyHit', id: t.id, damage: finalDmg, hp: t.hp });
        events.push({ type: 'tutorialProtected', id: t.id });
        return finalDmg;
      }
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
    var sx = attack.originX === undefined ? source.x : attack.originX;
    var sy = attack.originY === undefined ? (source.y || 0) : attack.originY;
    var sz = attack.originZ === undefined ? source.z : attack.originZ;
    var d = dist(p.x, p.z, sx, sz);
    var vertical = (p.y || 0) - sy;
    if (attack.shape !== 'rect' && attack.shape !== 'zone' && Math.abs(vertical) > C.attackVerticalRange) return 'miss';
    function jumpDodges() {
      if (!attack.avoidJump || vertical <= C.jumpAvoidHeight) return false;
      return attack.avoidJump === 'double' ? p.jumpsUsed >= 2 : true;
    }
    if (attack.shape === 'rect') {
      if (!attack.rect || !insideRect(p.x, p.z, attack.rect)) return 'miss';
    } else if (attack.shape === 'zone') {
      var pt = attack.point || { x: p.x, z: p.z };
      if (dist(p.x, p.z, pt.x, pt.z) > attack.radius) return 'miss';
    } else if (attack.shape === 'ring') {
      if (d > attack.radius) return 'miss';
      if (jumpDodges()) return 'dodged';
    } else if (attack.shape === 'line') {
      var f = attack.dir || norm(p.x - sx, p.z - sz);
      var rx = p.x - sx, rz = p.z - sz;
      var along = rx * f.x + rz * f.z;
      var perp = Math.abs(rx * f.z - rz * f.x);
      if (along < 0 || along > (attack.length || 8) || perp > (attack.width || 1)) return 'miss';
      if (attack.blockedByTables && (g.world.tables || []).some(function (t) {
        var tx = t.x - sx, tz = t.z - sz;
        var ta = tx * f.x + tz * f.z;
        var tp = Math.abs(tx * f.z - tz * f.x);
        return ta > 0 && ta < along && tp < (t.w || 2) / 2;
      })) return 'blocked';
      if (jumpDodges()) return 'dodged';
    } else {
      if (d > (attack.range || 2)) return 'miss';
      if (!hasLineOfSight(g.world, { x: sx, y: sy, z: sz }, p)) return 'blocked';
      if (jumpDodges()) return 'dodged';
    }
    if (p.dashInvuln > 0) return 'dodged';
    if (attack.counterable && p.counterTime > 0) {
      p.counterTime = 0;
      p.counterConsumed = true;
      p.counterRecovery = C.counter.recovery;
      var stagger = source.isBoss ? C.counter.staggerBoss : C.counter.staggerEnemy;
      source.stagger = Math.max(source.stagger || 0, stagger);
      source.state = 'stagger';
      source.stateTime = stagger;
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
    if (p.healTime > 0) {
      p.healTime = 0;
      events.push({ type: 'healInterrupted', id: 'joueur' });
    }
    if (attack.grab) {
      /* Une emprise acceptée pendant la fin vulnérable du dash l'interrompt.
       * Sinon dashTime resterait figé et empêcherait les deux coups sur l'ancre. */
      p.dashTime = 0;
      var pullNorm = norm(sx - p.x, sz - p.z);
      var pullDistance = Math.max(0, d - 1.8);
      moveWithCollisions(p, g.world, pullNorm.x * pullDistance, pullNorm.z * pullDistance);
      p.grabbed = attack.grabDuration || 1.5;
      p.grabHits = 0;
      g.anchors = [{
        id: 'ancre-' + source.id, isAnchor: true, x: sx, z: sz, y: sy,
        hp: 2, maxHp: 2, broken: false, radius: 0.55, swordRange: 2.6
      }];
      events.push({ type: 'grabbed', id: source.id, anchor: g.anchors[0].id });
      return 'grabbed';
    }
    if (attack.pull) {
      var n = norm(sx - p.x, sz - p.z);
      moveWithCollisions(p, g.world, n.x * 2, n.z * 2);
      events.push({ type: 'pulled', id: source.id });
    }
    p.hp -= dmg;
    if (source.tutorial && !g.flags.counterTutorialDone && p.hp < 1) p.hp = 1;
    events.push({ type: 'playerHit', damage: dmg, hp: p.hp, attack: attack.id,
      originX: sx, originY: sy, originZ: sz });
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
      x: x, z: z, y: o.y || 0, vy: 0, grounded: true, homeX: x, homeZ: z, yaw: o.yaw || 0,
      speed: o.speed || t.speed, range: o.range || t.range, aggro: o.aggro || t.aggro,
      state: 'idle', stateTime: 0, attack: null, stagger: 0, dead: false,
      tutorial: !!o.tutorial, interruptLock: 0, healCooldown: 2, attackIndex: 0,
      radius: o.radius || (type === 'colosse' ? 1.1 : 0.45)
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
    if (e.type === 'colosse') {
      e.attackIndex += 1;
      if (e.attackIndex % 2 === 0) {
        return { id: 'colosse-ligne', shape: 'line', windup: t.windup, damage: t.damage,
          length: 8, width: 1.4, dir: norm(g.player.x - e.x, g.player.z - e.z), counterable: false, signal: 'dodge' };
      }
      return { id: 'colosse-anneau', shape: 'ring', windup: t.windup, damage: t.damage,
        radius: 3.2, counterable: false, avoidJump: false, signal: 'dodge' };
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

  function uncounterableAttackerCount(g, except) {
    var n = 0;
    g.enemies.forEach(function (e) {
      if (e !== except && !e.dead && e.attack && !e.attack.counterable && (e.state === 'windup' || e.state === 'strike')) n += 1;
    });
    return n;
  }

  function updateEnemyGround(g, e, dt, events) {
    var wasGrounded = e.grounded;
    var previousY = e.y || 0;
    e.vy = (e.vy || 0) - C.gravity * dt;
    e.y = previousY + e.vy * dt;
    /* Mêmes franchissements bornés que le joueur : une plateforme ne téléporte
     * jamais un ennemi qui passe dessous, mais une chute depuis dessus aboutit. */
    var ground = groundHeight(g.world, e.x, e.z, previousY);
    var killY = g.world.killY === undefined ? -12 : g.world.killY;
    var hasGround = ground > killY;
    var crossing = hasGround && e.vy <= 0 && previousY >= ground - 0.000001 && e.y <= ground;
    var stepUp = hasGround && wasGrounded && e.vy <= 0 && ground >= previousY &&
      ground - previousY <= C.stepHeight + 0.000001 && e.y <= ground;
    var snapDown = hasGround && wasGrounded && e.vy <= 0 && e.y >= ground && e.y - ground <= C.stepHeight;
    if (crossing || stepUp || snapDown) {
      e.y = ground; e.vy = 0; e.grounded = true;
    } else e.grounded = false;
    if (e.y <= killY) {
      e.y = killY;
      e.dead = true;
      events.push({ type: 'enemyDead', id: e.id, cause: 'fall' });
      return false;
    }
    return true;
  }

  function prepareEnemyAttack(e, attack, g) {
    attack.originX = e.x; attack.originY = e.y || 0; attack.originZ = e.z;
    if (attack.shape === 'line' && !attack.dir) attack.dir = norm(g.player.x - e.x, g.player.z - e.z);
    return attack;
  }

  function updateEnemy(g, e, dt, events) {
    if (e.dead || !updateEnemyGround(g, e, dt, events)) return;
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
        var ally = g.enemies.filter(function (a) { return !a.dead && a.id !== e.id && a.hp < a.maxHp; })[0];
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
          if (d > 1.2 && d < 5) moveWithCollisions(e, g.world, n.x * Math.max(0, d - 1.4), n.z * Math.max(0, d - 1.4), e.radius);
        }
        if (atk.leap) { atk.originX = e.x; atk.originY = e.y || 0; atk.originZ = e.z; }
        e.state = 'strike';
        events.push({ type: 'enemyStrike', id: e.id, attack: atk.id, signal: atk.signal });
        var outcome = receiveAttack(g, e, atk, events);
        e.attack = null;
        if (outcome === 'countered' || e.stagger > 0) {
          e.state = 'stagger'; e.stateTime = e.stagger;
        } else {
          e.state = 'recover'; e.stateTime = t.recover;
        }
      }
      return;
    }
    if (e.state === 'recover') {
      e.stateTime -= dt;
      if (e.stateTime <= 0) e.state = 'chase';
      return;
    }
    if (e.state === 'idle') {
      var sight = e.type === 'veine' || hasLineOfSight(g.world, e, p);
      if (d < e.aggro && sight && !p.dead) {
        e.state = 'chase';
        events.push({ type: 'aggro', id: e.id });
      }
      return;
    }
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
        var veineAttack = prepareEnemyAttack(e, enemyAttackTemplate(e, g), g);
        if (!veineAttack.counterable && uncounterableAttackerCount(g, e) > 0) return;
        e.attack = veineAttack;
        e.state = 'windup'; e.stateTime = e.attack.windup;
        events.push({ type: 'telegraph', id: e.id, attack: e.attack.id, signal: e.attack.signal, windup: e.attack.windup, attackData: e.attack });
      }
      return;
    }
    if (d > e.range) {
      var n2 = norm(p.x - e.x, p.z - e.z);
      moveWithCollisions(e, g.world, n2.x * e.speed * dt, n2.z * e.speed * dt, e.radius);
      e.yaw = Math.atan2(-n2.x, -n2.z);
    } else if (activeAttackerCount(g) < C.maxAttackers) {
      if (e.type === 'traqueur' && g.time - (g.lastTraqueurLeap === undefined ? -99 : g.lastTraqueurLeap) < C.traqueurLeapSpacing) return;
      var nextAttack = prepareEnemyAttack(e, enemyAttackTemplate(e, g), g);
      if (!nextAttack.counterable && uncounterableAttackerCount(g, e) > 0) return;
      e.attack = nextAttack;
      e.state = 'windup'; e.stateTime = e.attack.windup;
      events.push({ type: 'telegraph', id: e.id, attack: e.attack.id, signal: e.attack.signal, windup: e.attack.windup, attackData: e.attack });
    }
  }

  /* Boss 3 : le Gardien aux Deux Visages. 950 PV, deux chaînes de 60 PV
   * (choix de travail réversible, le canon ne fixe pas leur santé). Le contre
   * n'est pas disponible pendant ce combat : toutes ses attaques sont à esquiver. */
  function moveBossToward(g, b, dt, speed, stopRange) {
    var p = g.player;
    var d = dist(b.x, b.z, p.x, p.z);
    if (d <= stopRange) return true;
    var n = norm(p.x - b.x, p.z - b.z);
    var step = Math.min(speed * dt, d - stopRange);
    var tx = b.x + n.x * step, tz = b.z + n.z * step;
    var spawn = g.world.bossSpawn || {};
    var leash = spawn.leash || b.leash || 12;
    var hx = b.homeX === undefined ? spawn.x : b.homeX;
    var hz = b.homeZ === undefined ? spawn.z : b.homeZ;
    if (dist(tx, tz, hx, hz) > leash) {
      var fromHome = norm(tx - hx, tz - hz);
      tx = hx + fromHome.x * leash;
      tz = hz + fromHome.z * leash;
    }
    moveWithCollisions(b, g.world, tx - b.x, tz - b.z, b.radius);
    b.yaw = Math.atan2(-n.x, -n.z);
    return dist(b.x, b.z, p.x, p.z) <= stopRange + 0.05;
  }

  function makeGardien(x, z) {
    var b = {
      id: 'gardien', isBoss: true, type: 'gardien', name: 'GARDIEN AUX DEUX VISAGES',
      hp: 950, maxHp: 950, x: x, z: z, y: 0, yaw: 0, radius: 1.2,
      homeX: x, homeZ: z, leash: 11, state: 'idle', stateTime: 0, cooldown: 2,
      attack: null, stagger: 0, dead: false, eyeExposed: false, doubleTimer: 0,
      attackIndex: 0, chained: 0, comboStep: 0, phase: 1
    };
    b.chains = [
      { id: 'chaine-ouest', isChain: true, boss: b, hp: 60, maxHp: 60, broken: false, x: x - 4, z: z, y: 0, radius: 0.5, swordRange: 2.6 },
      { id: 'chaine-est', isChain: true, boss: b, hp: 60, maxHp: 60, broken: false, x: x + 4, z: z, y: 0, radius: 0.5, swordRange: 2.6 }
    ];
    return b;
  }

  var GARDIEN_ATTACKS = {
    marteau: { id: 'marteau', face: 'red', shape: 'ring', windup: 1.1, damage: 25, radius: 3.2, counterable: false, avoidJump: false, signal: 'dodge' },
    emprise: { id: 'emprise', face: 'red', shape: 'line', windup: 0.8, damage: 0, length: 10, width: 0.8, counterable: false, grab: true, grabDuration: 1.5, signal: 'dodge' },
    balayage: { id: 'balayage', face: 'metal', shape: 'melee', windup: 0.55, damage: 18, range: 3.4, counterable: false, avoidJump: 'double', signal: 'dodge' },
    feinte: { id: 'feinte', face: 'metal', shape: 'melee', windup: 0.55, damage: 18, range: 3.4, counterable: false, avoidJump: 'double', signal: 'dodge', feint: true }
  };

  function gardienPhase(b) {
    var r = b.hp / b.maxHp;
    return r <= 0.3 ? 3 : (r <= 0.65 ? 2 : 1);
  }

  function updateGardien(g, b, dt, events) {
    if (b.dead || b.dormant) return;
    b.doubleTimer = Math.max(0, b.doubleTimer - dt);
    b.stagger = Math.max(0, b.stagger - dt);
    b.phase = gardienPhase(b);
    if (b.stagger > 0) { b.state = 'stagger'; b.attack = null; return; }
    if (b.state === 'stagger') b.state = 'idle';
    if (b.state === 'windup') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) {
        var atk = b.attack;
        events.push({ type: 'bossStrike', id: b.id, attack: atk.id, signal: atk.signal });
        receiveAttack(g, b, atk, events);
        b.attack = null;
        if (b.phase === 3 && b.chained > 0) {
          b.chained = 0;
          b.state = 'idle';
          b.cooldown = 0.2;
        } else {
          b.state = 'recover';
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
    var speed = b.phase === 1 ? 1 : (b.phase === 2 ? 1.25 : 1.5); /* choix de travail */
    if (!moveBossToward(g, b, dt, speed, 2.8)) return;
    var seq = b.phase === 1 ? ['marteau', 'emprise'] : ['marteau', 'balayage', 'emprise', 'feinte'];
    var key = seq[b.attackIndex % seq.length];
    b.attackIndex += 1;
    var template = GARDIEN_ATTACKS[key];
    var atk = {};
    Object.keys(template).forEach(function (k) { atk[k] = template[k]; });
    atk.originX = b.x; atk.originY = b.y || 0; atk.originZ = b.z;
    if (atk.shape === 'line') atk.dir = norm(g.player.x - b.x, g.player.z - b.z);
    if (b.phase === 3) {
      if (b.comboStep === 0) { b.chained = 1; b.comboStep = 1; }
      else { b.chained = 0; b.comboStep = 0; }
    } else { b.chained = 0; b.comboStep = 0; }
    b.attack = atk;
    b.state = 'windup';
    b.stateTime = atk.windup;
    events.push({ type: 'telegraph', id: b.id, attack: atk.id, signal: atk.signal, windup: atk.windup, face: atk.face, feint: !!atk.feint, attackData: atk });
  }

  /* Boss 4 : le Boucher de la Cité-Noire. 1 250 PV. Deux contres réussis ou un
   * croc abaissé en phase 2 utilisé contre lui ouvrent une fenêtre de 6 s,
   * Nœud exposé, dégâts doublés. Les déplacements sont des choix de travail. */
  function makeBoucher(x, z) {
    return {
      id: 'boucher', isBoss: true, type: 'boucher', name: 'BOUCHER DE LA CITÉ-NOIRE',
      hp: 1250, maxHp: 1250, x: x, z: z, y: 0, yaw: 0, radius: 1.1,
      homeX: x, homeZ: z, leash: 10, state: 'idle', stateTime: 0, cooldown: 2,
      attack: null, stagger: 0, dead: false, counterCount: 0, lastCounterTime: -99,
      windowTimer: 0, nodeExposed: false, attackIndex: 0, chained: 0,
      comboStep: 0, phase: 1, doubleTimer: 0
    };
  }

  var BOUCHER_ATTACKS = {
    chaine: { id: 'balayage-chaine', shape: 'melee', windup: 0.8, damage: 18, range: 3.4, counterable: true, signal: 'counter' },
    hachoir: { id: 'hachoir-vertical', shape: 'ring', windup: 1.1, damage: 30, radius: 2.8, counterable: false, avoidJump: 'double', signal: 'dodge' },
    charge: { id: 'charge', shape: 'line', windup: 0.8, damage: 25, length: 9, width: 1.1, counterable: false, avoidJump: 'double', signal: 'dodge', croc: true },
    crochet: { id: 'crochet', shape: 'line', windup: 0.7, damage: 15, length: 8, width: 0.8, counterable: false, signal: 'dodge', pull: true, blockedByTables: true }
  };

  function expireBoucherCounter(g, b, events) {
    /* Canon boss 4 : le comptage expire après 12 s sans contre et après chaque
     * ouverture. Le test est fait ici et dans updateBoucher pour qu'aucun appel
     * direct ne puisse contourner cette limite. */
    if (b.counterCount > 0 && b.windowTimer <= 0 && g.time - b.lastCounterTime >= 12) {
      b.counterCount = 0;
      events.push({ type: 'boucherCounterReset', id: b.id });
    }
  }

  function registerBoucherCounter(g, b, events) {
    if (b.dead || b.dormant || b.windowTimer > 0) return;
    expireBoucherCounter(g, b, events);
    b.counterCount += 1;
    b.lastCounterTime = g.time;
    events.push({ type: 'boucherCounter', count: b.counterCount });
    if (b.counterCount >= 2) openBoucherWindow(g, b, events, 'contres');
  }

  function openBoucherWindow(g, b, events, origin) {
    if (b.dead || b.dormant || b.windowTimer > 0) return false;
    b.counterCount = 0;
    b.windowTimer = 6;
    b.nodeExposed = true;
    events.push({ type: 'nodeExposed', id: b.id, origin: origin });
    return true;
  }

  function boucherPhase(b) {
    var r = b.hp / b.maxHp;
    return r <= 0.3 ? 3 : (r <= 0.6 ? 2 : 1);
  }

  function updateBoucher(g, b, dt, events) {
    if (b.dead || b.dormant) return;
    expireBoucherCounter(g, b, events);
    b.stagger = Math.max(0, b.stagger - dt);
    b.phase = boucherPhase(b);
    if (b.windowTimer > 0) {
      b.windowTimer = Math.max(0, b.windowTimer - dt);
      if (b.windowTimer === 0) {
        b.nodeExposed = false;
        events.push({ type: 'nodeClosed', id: b.id });
      }
    }
    if (b.stagger > 0) { b.state = 'stagger'; b.attack = null; return; }
    if (b.state === 'stagger') b.state = 'idle';
    if (b.state === 'windup') {
      b.stateTime -= dt;
      if (b.stateTime <= 0) {
        var atk = b.attack;
        events.push({ type: 'bossStrike', id: b.id, attack: atk.id, signal: atk.signal });
        var crocAlong = Infinity;
        var croc = null;
        if (atk.croc && b.phase >= 2) {
          (g.world.crocs || []).forEach(function (c) {
            if (!flagAllows(g.world, c)) return;
            var rx = c.x - atk.originX, rz = c.z - atk.originZ;
            var along = rx * atk.dir.x + rz * atk.dir.z;
            var perp = Math.abs(rx * atk.dir.z - rz * atk.dir.x);
            if (along > 0 && along < atk.length && perp < 1.2 && along < crocAlong) {
              crocAlong = along; croc = c;
            }
          });
        }
        var outcome = 'miss';
        if (atk.croc && b.phase >= 2) {
          var px = g.player.x - atk.originX, pz = g.player.z - atk.originZ;
          var playerAlong = px * atk.dir.x + pz * atk.dir.z;
          var playerPerp = Math.abs(px * atk.dir.z - pz * atk.dir.x);
          var playerInLine = playerAlong >= 0 && playerAlong <= atk.length && playerPerp <= atk.width;
          var playerBeforeCroc = playerInLine && playerAlong < crocAlong;
          var counterAttempt = atk.counterable && g.player.counterTime > 0 && playerInLine;
          if (playerBeforeCroc || !croc || counterAttempt) outcome = receiveAttack(g, b, atk, events);
          if (outcome === 'countered') {
            b.attack = null; b.state = 'stagger'; b.stateTime = b.stagger;
            b.chained = 0; b.comboStep = 0;
            return;
          }
          var chargeDistance = croc ? Math.max(0, crocAlong - 1.1) : 4;
          moveWithCollisions(b, g.world, atk.dir.x * chargeDistance, atk.dir.z * chargeDistance, b.radius);
          if (croc) {
            b.stagger = Math.max(b.stagger, 1);
            openBoucherWindow(g, b, events, 'croc');
            events.push({ type: 'crocHit', id: b.id, croc: croc.id || null });
          }
        } else {
          outcome = receiveAttack(g, b, atk, events);
          if (outcome === 'countered') {
            b.attack = null; b.state = 'stagger'; b.stateTime = b.stagger;
            b.chained = 0; b.comboStep = 0;
            return;
          }
        }
        b.attack = null;
        if (croc) { b.state = 'recover'; b.stateTime = 1; b.chained = 0; b.comboStep = 0; return; }
        if (b.phase === 3 && b.chained > 0) {
          b.state = 'idle'; b.cooldown = 0.18;
        } else {
          b.state = 'recover'; b.stateTime = b.phase === 3 ? 0.9 : 1.1;
          if (b.phase === 3) b.comboStep = 0;
        }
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
    var speed = b.phase === 1 ? 1.05 : (b.phase === 2 ? 1.3 : 1.55);
    if (!moveBossToward(g, b, dt, speed, 2.7)) return;
    var seq = b.phase === 1 ? ['chaine', 'hachoir', 'charge', 'crochet']
      : (b.phase === 2 ? ['chaine', 'charge', 'hachoir', 'crochet', 'chaine'] : ['hachoir', 'charge', 'chaine']);
    var key = seq[b.attackIndex % seq.length];
    b.attackIndex += 1;
    var template = BOUCHER_ATTACKS[key];
    var atk = {};
    Object.keys(template).forEach(function (k) { atk[k] = template[k]; });
    atk.originX = b.x; atk.originY = b.y || 0; atk.originZ = b.z;
    if (atk.shape === 'line') atk.dir = norm(g.player.x - b.x, g.player.z - b.z);
    if (b.phase === 3) {
      b.comboStep += 1;
      b.chained = 3 - b.comboStep;
      if (b.comboStep === 3) { atk.counterable = true; atk.signal = 'counter'; }
    } else { b.chained = 0; b.comboStep = 0; }
    b.attack = atk;
    b.state = 'windup';
    b.stateTime = atk.windup;
    events.push({ type: 'telegraph', id: b.id, attack: atk.id, signal: atk.signal, windup: atk.windup, attackData: atk });
  }

  function copyPoint(p) {
    return { x: p.x, y: p.y || 0, z: p.z };
  }

  function spawnId(s) {
    return (s.opts && s.opts.id) || (s.type + '-' + s.x + '-' + s.z);
  }

  function canonicalCheckpoint(world, cp) {
    if (!cp || typeof cp.id !== 'string') return null;
    var found = (world.checkpoints || []).filter(function (c) { return c.id === cp.id; })[0];
    return found ? { id: found.id, x: found.x, y: found.y || 0, z: found.z } : null;
  }

  function createGame(missionId, world, options) {
    if (!world || !world.spawn || !(world.checkpoints || []).length) throw new Error('Monde incomplet');
    var g = {
      mission: missionId,
      world: world,
      options: options || { assist: false },
      player: createPlayer(world.startingCaps),
      enemies: [], bosses: [], breakables: [], pantins: [], anchors: [], fireZones: [],
      objectives: (world.objectives || []).map(function (o) {
        return { id: o.id, label: o.label, done: false, required: o.required !== false, requiresFlag: o.requiresFlag || null };
      }),
      flags: {}, relics: [], rites: [], log: [], defeatedEnemies: [], pantinProgress: {},
      checkpoint: canonicalCheckpoint(world, world.checkpoints[0]), time: 0, deaths: 0, lastTraqueurLeap: -99,
      lastCompletedQuarter: null,
      rovan: { met: false, fled: false, available: false, x: world.spawn.x, z: world.spawn.z, y: world.spawn.y || 0, quarter: null }
    };
    /* Toutes les transitions durables ont une valeur booléenne explicite dès
     * la nouvelle partie. Les drapeaux de dialogue restent transitoires et ne
     * sont jamais initialisés ici. */
    (world.saveFlags || []).forEach(function (k) { g.flags[k] = false; });
    (world.objectives || []).forEach(function (o) { g.flags[o.id] = false; });
    (world.breakables || []).forEach(function (b) { g.flags[b.id + 'Broken'] = false; });
    if (world.bossSpawn) {
      g.flags['awake_' + world.bossSpawn.type] = false;
      if (world.bossSpawn.defeatedFlag) g.flags[world.bossSpawn.defeatedFlag] = false;
    }
    Object.keys(world.startingFlags || {}).forEach(function (k) {
      if (typeof world.startingFlags[k] === 'boolean') g.flags[k] = world.startingFlags[k];
    });
    g.world = Object.assign({}, world);
    g.world.flags = g.flags;
    g.relics = g.player.relics.slice();
    g.rites = g.player.rites.slice();
    g.player.x = world.spawn.x; g.player.y = world.spawn.y || 0; g.player.z = world.spawn.z;
    g.player.yaw = world.spawn.yaw || 0;
    resetEncounters(g);
    return g;
  }

  function resetFireZones(g) {
    g.fireZones = (g.world.fireZones || []).map(function (z, i) {
      return {
        id: z.id || ('feu-' + i), x: z.x, z: z.z, y: z.y || 0, w: z.w, d: z.d,
        minPhase: z.minPhase === undefined ? 2 : z.minPhase,
        windup: z.windup === undefined ? 1 : z.windup,
        active: z.active === undefined ? 0.8 : z.active,
        cooldown: z.cooldown === undefined ? 2.4 : z.cooldown,
        damage: z.damage === undefined ? 20 : z.damage,
        offset: z.offset || 0, requiresFlag: z.requiresFlag || null,
        disabledByFlag: z.disabledByFlag || null,
        state: 'idle', timer: z.offset || 0, hitDone: false
      };
    });
  }

  function encounterRemoved(g, id) {
    if (g.defeatedEnemies.indexOf(id) === -1) return false;
    return !(id === 'sentinelle-tutoriel' && !g.flags.counterTutorialDone);
  }

  function resetEncounters(g) {
    var w = g.world;
    g.enemies = (w.enemySpawns || []).filter(function (s) {
      return flagAllows(w, s) && !encounterRemoved(g, spawnId(s));
    }).map(function (s) {
      var opts = Object.assign({}, s.opts || {});
      opts.id = spawnId(s);
      if (opts.y === undefined && s.y !== undefined) opts.y = s.y;
      return makeEnemy(s.type, s.x, s.z, opts);
    });
    g.bosses = [];
    if (w.bossSpawn && flagAllows(w, w.bossSpawn) && !g.flags[w.bossSpawn.defeatedFlag]) {
      var b = w.bossSpawn.type === 'gardien' ? makeGardien(w.bossSpawn.x, w.bossSpawn.z) : makeBoucher(w.bossSpawn.x, w.bossSpawn.z);
      b.y = w.bossSpawn.y || 0;
      b.dormant = w.bossSpawn.dormant !== false ? !g.flags['awake_' + b.id] : false;
      g.bosses.push(b);
    }
    g.breakables = (w.breakables || []).filter(function (b) { return flagAllows(w, b); }).map(function (b) {
      return { id: b.id, isBreakable: true, x: b.x, z: b.z, y: b.y || 0,
        w: b.w || 2, d: b.d || 1, color: b.color || '#58483a',
        hp: b.hp || 60, maxHp: b.hp || 60, broken: !!g.flags[b.id + 'Broken'], radius: b.radius || 0.8 };
    });
    g.pantins = (w.pantins || []).filter(function (p) { return flagAllows(w, p); }).map(function (p) {
      var progress = g.pantinProgress[p.id] || {};
      return { id: p.id, isPantin: true, x: p.x, z: p.z, y: p.y || 0, radius: 0.5,
        hits: progress.hits || 0, kinds: (progress.kinds || []).slice(), lastKind: progress.lastKind || null };
    });
    g.anchors = [];
    resetFireZones(g);
  }

  function syncEncounterSpawns(g) {
    (g.world.enemySpawns || []).forEach(function (s) {
      if (!flagAllows(g.world, s)) return;
      var id = spawnId(s);
      if (encounterRemoved(g, id) || g.enemies.some(function (e) { return e.id === id; })) return;
      var opts = Object.assign({}, s.opts || {});
      opts.id = id;
      if (opts.y === undefined && s.y !== undefined) opts.y = s.y;
      g.enemies.push(makeEnemy(s.type, s.x, s.z, opts));
      g.eventsPendingSpawn = true;
    });
    (g.world.pantins || []).forEach(function (p) {
      if (!flagAllows(g.world, p) || g.pantins.some(function (x) { return x.id === p.id; })) return;
      var progress = g.pantinProgress[p.id] || {};
      g.pantins.push({ id: p.id, isPantin: true, x: p.x, z: p.z, y: p.y || 0, radius: 0.5,
        hits: progress.hits || 0, kinds: (progress.kinds || []).slice(), lastKind: progress.lastKind || null });
    });
  }

  function restorePlayer(p) {
    p.hp = p.maxHp;
    p.fioles = p.maxFioles;
    p.dead = false;
    p.healTime = 0; p.counterTime = 0; p.counterAttackTimer = 0; p.counterRecovery = 0;
    p.counterConsumed = false;
    p.attackCooldown = 0; p.attackBuffer = 0; p.comboActive = false; p.comboIndex = 0; p.comboTimer = 0;
    p.dashTime = 0; p.dashRecovery = 0; p.dashInvuln = 0;
    p.vy = 0; p.grabbed = 0; p.grabHits = 0;
    p.grounded = true; p.jumpsUsed = 0; p.coyote = 0; p.jumpBuffered = 0;
  }

  function clearGrab(g) {
    g.player.grabbed = 0;
    g.player.grabHits = 0;
    g.anchors = [];
  }

  function positionUsable(world, p) {
    if (!p || !finite(p.x) || !finite(p.y) || !finite(p.z)) return false;
    if (world.bounds && (p.x < world.bounds.minX || p.x > world.bounds.maxX || p.z < world.bounds.minZ || p.z > world.bounds.maxZ)) return false;
    var killY = world.killY === undefined ? -12 : world.killY;
    if (p.y < killY || p.y > (world.maxY === undefined ? 60 : world.maxY)) return false;
    if (collides(world, p.x, p.z, p.y)) return false;
    var ground = groundHeight(world, p.x, p.z, p.y);
    /* Une position en vol, sous le sol, dans le vide ou dans l'eau n'est pas
     * une reprise sûre : on retombe sur le checkpoint canonique. */
    if (!finite(ground) || ground <= killY || p.y < ground - 0.001 || p.y - ground > 0.3) return false;
    return !(world.hazards || []).some(function (h) {
      if (!flagAllows(world, h)) return false;
      if (h.minY !== undefined && p.y < h.minY) return false;
      return insideRect(p.x, p.z, h) && p.y <= (h.y || 0) + 0.05;
    });
  }

  function safeResumePosition(world, cp, preferred) {
    var canonical = canonicalCheckpoint(world, cp || (world.checkpoints || [])[0]);
    var spawn = { x: world.spawn.x, y: world.spawn.y || 0, z: world.spawn.z };
    var candidates = [preferred, canonical, spawn];
    for (var i = 0; i < candidates.length; i++) {
      if (positionUsable(world, candidates[i])) return copyPoint(candidates[i]);
    }
    return copyPoint(spawn);
  }

  function placeAtCheckpoint(g, preferred) {
    var pos = safeResumePosition(g.world, g.checkpoint, preferred);
    g.player.x = pos.x; g.player.y = pos.y; g.player.z = pos.z;
    g.player.vy = 0; g.player.dashTime = 0; g.player.dashInvuln = 0;
    clearGrab(g);
    return pos;
  }

  function respawn(g, events) {
    var p = g.player;
    g.deaths += 1;
    restorePlayer(p);
    placeAtCheckpoint(g, null);
    g.defeatedEnemies = [];
    g.pantinProgress = {};
    g.flags.rovanTalking = false;
    g.flags.rovanAvailable = false;
    g.rovan.available = false;
    /* Les ressources temporaires reviennent avec la rencontre. Les objets
     * narratifs et les objectifs, eux, restent acquis. */
    if (g.world.mission === 3) g.flags.catacombFioleTaken = false;
    if (g.world.mission === 4) g.flags.sewerFioleTaken = false;
    /* Une mort réinitialise le boss à pleine vie et le rend dormant jusqu'à
     * une nouvelle entrée physique dans son arène. */
    if (g.world.bossSpawn && !g.flags[g.world.bossSpawn.defeatedFlag]) {
      g.flags['awake_' + g.world.bossSpawn.type] = false;
    }
    resetEncounters(g);
    if (events) events.push({ type: 'respawn', checkpoint: g.checkpoint.id });
  }

  function recoverAtCheckpoint(g, events, reason) {
    placeAtCheckpoint(g, null);
    if (events) events.push({ type: 'fallRecovered', hazard: reason || 'water', checkpoint: g.checkpoint.id });
  }

  function setCheckpoint(g, cp, events) {
    var canonical = canonicalCheckpoint(g.world, cp);
    if (!canonical) return false;
    var requirement = (g.world.checkpointRequires || {})[canonical.id];
    if (requirement && g.flags[requirement] !== true) return false;
    var changed = !g.checkpoint || g.checkpoint.id !== canonical.id;
    g.checkpoint = canonical;
    if (changed) {
      restorePlayer(g.player);
      clearGrab(g);
      if (events) events.push({ type: 'checkpoint', id: canonical.id, x: canonical.x, y: canonical.y, z: canonical.z });
    }
    return true;
  }

  function completeObjective(g, id, events) {
    var o = g.objectives.filter(function (x) { return x.id === id; })[0];
    if (!o || o.done || (o.requiresFlag && !g.flags[o.requiresFlag])) return false;
    o.done = true;
    g.flags[id] = true;
    if ((g.world.quarterIds || []).indexOf(id) !== -1) g.lastCompletedQuarter = id;
    if (events) events.push({ type: 'objective', id: id, label: o.label, required: o.required });
    return true;
  }

  function doneCount(g) {
    return g.objectives.filter(function (o) { return o.done; }).length;
  }

  function requiredDoneCount(g) {
    return g.objectives.filter(function (o) { return o.done && o.required; }).length;
  }

  function objectiveDone(g, id) {
    return g.objectives.some(function (o) { return o.id === id && o.done; });
  }

  function sanctuaryUnlocked(g) {
    var needed = g.world.requiredApproaches === undefined ? 3 : g.world.requiredApproaches;
    return (g.world.approachIds || []).filter(function (id) { return objectiveDone(g, id); }).length >= needed;
  }

  function abattoirUnlocked(g) {
    var ids = g.world.quarterIds || [];
    var needed = g.world.requiredQuarters === undefined ? 4 : g.world.requiredQuarters;
    var quartersDone = ids.filter(function (id) { return objectiveDone(g, id); }).length >= needed;
    if (!quartersDone) return false;
    if (g.world.requiresAbattoirKey && !g.flags.cleAbattoir) return false;
    if (g.world.requiresRovanForAbattoir && !g.flags.rovanDone) return false;
    return true;
  }

  function rovanReady(g) {
    var needed = g.world.rovanAfterQuarters === undefined ? 2 : g.world.rovanAfterQuarters;
    var quarters = (g.world.quarterIds || []).filter(function (id) { return objectiveDone(g, id); }).length;
    return quarters >= needed && !g.rovan.met && !g.rovan.fled && !g.flags.rovanDone && !g.flags.rovanTalking;
  }

  function grantRelic(g, relicId, events) {
    if (RELIC_IDS.indexOf(relicId) === -1) return false;
    var added = g.player.relics.indexOf(relicId) === -1;
    if (added) g.player.relics.push(relicId);
    if (g.relics.indexOf(relicId) === -1) g.relics.push(relicId);
    if (added && events) events.push({ type: 'relic', id: relicId });
    return added;
  }

  function addJournal(g, id, events) {
    var entry = (g.world.journal || {})[id];
    if (!entry || g.log.some(function (e) { return e.id === id; })) return false;
    g.log.push({ id: id, text: entry, time: g.time });
    if (events) events.push({ type: 'journal', id: id, text: entry });
    return true;
  }

  /* La relique reste dans l'inventaire réel après son dépôt visuel. */
  function applyRite(g, relicId, riteId, cap, events) {
    if (RITE_IDS.indexOf(riteId) === -1 || (cap && CAP_KEYS.indexOf(cap) === -1)) return false;
    var changed = grantRelic(g, relicId, events);
    if (g.player.rites.indexOf(riteId) === -1) { g.player.rites.push(riteId); changed = true; }
    if (g.rites.indexOf(riteId) === -1) g.rites.push(riteId);
    if (cap && !g.player.caps[cap]) { g.player.caps[cap] = true; changed = true; }
    /* Choix de travail provisoire, sans valeur canonique : cooldown hors Combo × 0,85. */
    if (cap === 'combo' && !g.player.caps.attackSpeed) { g.player.caps.attackSpeed = true; changed = true; }
    if (changed && events) events.push({ type: 'rite', relic: relicId, rite: riteId, cap: cap || null });
    return changed;
  }

  function updateFireZones(g, dt, events) {
    var boss = g.bosses.filter(function (b) { return b.type === 'boucher'; })[0];
    g.fireZones.forEach(function (z) {
      if (!flagAllows(g.world, z) || !boss || boss.dead || boss.dormant || boss.phase < z.minPhase) {
        z.state = 'idle';
        return;
      }
      z.timer -= dt;
      if (z.state === 'idle' && z.timer <= 0) {
        z.state = 'windup'; z.timer = z.windup; z.hitDone = false;
        events.push({ type: 'fireTelegraph', id: z.id, x: z.x, z: z.z, y: z.y, w: z.w, d: z.d, windup: z.windup });
        return;
      }
      if (z.state === 'windup' && z.timer <= 0) {
        z.state = 'active'; z.timer = z.active; z.hitDone = false;
        events.push({ type: 'fireActive', id: z.id });
        return;
      }
      if (z.state === 'active') {
        if (!z.hitDone && Math.abs((g.player.y || 0) - z.y) <= 1.2 && insideRect(g.player.x, g.player.z, z)) {
          z.hitDone = true;
          receiveAttack(g, { id: z.id, x: z.x, y: z.y, z: z.z }, {
            id: 'feu-' + z.id, shape: 'rect', rect: { x: z.x, z: z.z, w: z.w, d: z.d },
            originX: z.x, originY: z.y, originZ: z.z,
            damage: z.damage, counterable: false, avoidJump: false, signal: 'dodge'
          }, events);
        }
        if (z.timer <= 0) {
          z.state = 'idle'; z.timer = z.cooldown; z.hitDone = false;
          events.push({ type: 'fireIdle', id: z.id });
        }
      }
    });
  }

  function updateGameStep(g, input, dt, events) {
    events = events || [];
    input = input || {};
    if (!finite(dt) || dt <= 0) return events;
    g.time += dt;
    var p = g.player;
    var wasGrabbed = p.grabbed > 0;
    updatePlayer(p, input, dt, g.world, events);
    if (wasGrabbed && p.grabbed <= 0) g.anchors = [];
    if (p.dead) return events;
    /* Une pression memorisée pendant le cooldown est consommée dès que la
     * frappe redevient possible, y compris sur l'ancre pendant une emprise. */
    if (p.attackBuffer > 0 && p.attackCooldown <= 0) playerStrike(g, events);
    if (p.grabbed <= 0 && g.anchors.length) g.anchors = [];
    for (var i = 0; i < g.enemies.length; i++) {
      updateEnemy(g, g.enemies[i], dt, events);
      if (p.dead) break;
    }
    if (!p.dead) {
      for (var j = 0; j < g.bosses.length; j++) {
        var b = g.bosses[j];
        if (b.dormant) {
          /* Le boss ne s'éveille pas à travers une porte fermée : les conditions
           * de progression et l'ouverture physique sont toutes deux requises. */
          var trigger = b.type === 'gardien'
            ? (sanctuaryUnlocked(g) && g.flags.sanctuaryOpen === true)
            : (abattoirUnlocked(g) && g.flags.abattoirOpen === true);
          if (g.world.bossSpawn.requiresFlag && !g.flags[g.world.bossSpawn.requiresFlag]) trigger = false;
          if (trigger && dist(p.x, p.z, b.x, b.z) < (g.world.bossSpawn.aggro || 14)) {
            b.dormant = false;
            g.flags['awake_' + b.id] = true;
            events.push({ type: 'bossAwake', id: b.id });
          }
        } else if (b.type === 'gardien') updateGardien(g, b, dt, events);
        else updateBoucher(g, b, dt, events);
        if (p.dead) break;
      }
    }
    if (!p.dead) updateFireZones(g, dt, events);
    events.forEach(function (ev) {
      if (ev.type === 'bossDead') {
        g.flags[ev.id] = true; g.flags[ev.id + 'Dead'] = true;
        g.flags['awake_' + ev.id] = false;
        if (ev.id === 'gardien') grantRelic(g, 'oeil-de-basalte', events);
        if (ev.id === 'boucher') grantRelic(g, 'noeud-de-chair', events);
      }
      if (ev.type === 'enemyDead' && g.defeatedEnemies.indexOf(ev.id) === -1) g.defeatedEnemies.push(ev.id);
      if (ev.type === 'breakableBroken') g.flags[ev.id + 'Broken'] = true;
    });
    (g.world.hazards || []).forEach(function (h) {
      if (p.dead || !flagAllows(g.world, h)) return;
      if (h.minY !== undefined && p.y < h.minY) return;
      if (Math.abs(p.x - h.x) <= h.w / 2 && Math.abs(p.z - h.z) <= h.d / 2 && p.y <= (h.y || 0) + 0.05) {
        recoverAtCheckpoint(g, events, h.type || 'water');
      }
    });
    (g.world.rules || []).forEach(function (rule) { rule(g, events); });
    syncEncounterSpawns(g);
    return events;
  }

  function updateGame(g, input, dt, events) {
    events = events || [];
    input = input || {};
    if (!finite(dt) || dt <= 0) return events;
    var steps = Math.max(1, Math.ceil(dt / MAX_PHYSICS_STEP));
    var stepDt = dt / steps;
    for (var i = 0; i < steps; i += 1) {
      var stepInput = input;
      if (i > 0) {
        stepInput = Object.assign({}, input);
        stepInput.attackPressed = false;
        stepInput.healPressed = false;
        stepInput.counterPressed = false;
        stepInput.dashPressed = false;
        stepInput.jumpPressed = false;
      }
      updateGameStep(g, stepInput, stepDt, events);
      if (g.player.dead) break;
    }
    return events;
  }

  function interactionPosition(g, it) {
    return typeof it.position === 'function' ? it.position(g) : it;
  }

  function nearestInteraction(g) {
    var p = g.player;
    var f = forward(p.yaw);
    var best = null;
    (g.world.interactions || []).forEach(function (it) {
      if (!flagAllows(g.world, it)) return;
      var pos = interactionPosition(g, it);
      var d = dist(p.x, p.z, pos.x, pos.z);
      if (d > (it.radius || 2.2)) return;
      if (Math.abs((pos.y || 0) - p.y) > 1.2) return;
      var to = norm(pos.x - p.x, pos.z - p.z);
      var dot = f.x * to.x + f.z * to.z;
      if (dot < 0.35 && d > 0.8) return;
      if (!best || d < best.d) best = { interaction: it, d: d };
    });
    return best ? best.interaction : null;
  }

  function dialogueCombatSafe(g) {
    var p = g.player;
    var enemyBusy = g.enemies.some(function (e) {
      return !e.dead && dist(p.x, p.z, e.x, e.z) <= 12 && (e.state === 'windup' || e.state === 'strike');
    });
    var bossBusy = g.bosses.some(function (b) {
      return !b.dead && !b.dormant && dist(p.x, p.z, b.x, b.z) <= 16 && (b.state === 'windup' || b.state === 'strike');
    });
    return !enemyBusy && !bossBusy;
  }

  function useInteraction(g, id, events) {
    events = events || [];
    var it = (g.world.interactions || []).filter(function (x) { return x.id === id; })[0];
    if (!it) return false;
    if (!flagAllows(g.world, it)) {
      events.push({ type: 'interactionRefused', id: id });
      return false;
    }
    var pos = interactionPosition(g, it);
    var d = dist(g.player.x, g.player.z, pos.x, pos.z);
    var f = forward(g.player.yaw);
    var to = norm(pos.x - g.player.x, pos.z - g.player.z);
    var dot = f.x * to.x + f.z * to.z;
    if (d > (it.radius || 2.2) || Math.abs((pos.y || 0) - g.player.y) > 1.2 || (dot < 0.35 && d > 0.8)) {
      events.push({ type: 'interactionRefused', id: id, reason: 'proximity' });
      return false;
    }
    var h = (g.world.handlers || {})[id];
    if (h && h.dialogueSafe && !dialogueCombatSafe(g)) {
      events.push({ type: 'interactionRefused', id: id, reason: 'combat' });
      return false;
    }
    if (h && h.available && !h.available(g)) {
      events.push({ type: 'interactionRefused', id: id });
      return false;
    }
    if (h && h.use && h.use(g, events) === false) {
      events.push({ type: 'interactionRefused', id: id });
      return false;
    }
    events.push({ type: 'interaction', id: id });
    return true;
  }

  function finishDialogue(g, id, events) {
    events = events || [];
    var h = (g.world.dialogueHandlers || {})[id];
    if (!h) return false;
    h(g, events);
    return true;
  }

  var SAVE_VERSION = 2;
  var CAP_KEYS = ['dash', 'run', 'doubleJump', 'counter', 'combo', 'attackSpeed'];
  var RELIC_IDS = ['coeur-de-cendre', 'poumon-de-cire', 'oeil-de-basalte', 'noeud-de-chair'];
  var RITE_IDS = ['sang', 'souffle', 'regard', 'chair'];
  var STRIKE_KINDS = ['sword', 'counterAttack', 'combo1', 'combo2', 'combo3'];

  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
  function plainObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
  function validStringArray(value, max, allowed) {
    if (!Array.isArray(value) || value.length > max) return false;
    var seen = {};
    return value.every(function (v) {
      if (typeof v !== 'string' || !v.length || v.length > 128 || seen[v]) return false;
      if (allowed && allowed.indexOf(v) === -1) return false;
      seen[v] = true;
      return true;
    });
  }
  function sameMembers(a, b) {
    return a.length === b.length && a.every(function (v) { return b.indexOf(v) !== -1; });
  }
  function validCaps(caps) {
    if (!plainObject(caps)) return false;
    if (!CAP_KEYS.every(function (k) { return typeof caps[k] === 'boolean'; })) return false;
    return Object.keys(caps).every(function (k) { return CAP_KEYS.indexOf(k) !== -1; });
  }
  function allowedRelics(world) {
    return world.relicIds || RELIC_IDS.slice(0, world.mission === 3 ? 3 : 4);
  }
  function allowedRites(world) {
    return world.riteIds || RITE_IDS.slice(0, world.mission === 3 ? 3 : 4);
  }
  function allowedFlag(world, key) {
    if ((world.saveFlags || []).indexOf(key) !== -1) return true;
    if ((world.objectives || []).some(function (o) { return o.id === key; })) return true;
    if (world.bossSpawn && key === 'awake_' + world.bossSpawn.type) return true;
    if (world.bossSpawn && key === world.bossSpawn.defeatedFlag) return true;
    return (world.breakables || []).some(function (b) { return key === b.id + 'Broken'; });
  }
  function validFlags(flags, world) {
    if (!plainObject(flags)) return false;
    for (var i = 0; i < (world.saveFlags || []).length; i++) {
      if (typeof flags[world.saveFlags[i]] !== 'boolean') return false;
    }
    return Object.keys(flags).every(function (k) {
      return k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof flags[k] === 'boolean' && allowedFlag(world, k);
    });
  }
  function validPantinProgress(value, world) {
    if (value === undefined) return true;
    if (!plainObject(value)) return false;
    return Object.keys(value).every(function (id) {
      if (!(world.pantins || []).some(function (p) { return p.id === id; })) return false;
      var p = value[id];
      if (!plainObject(p) || !Object.keys(p).every(function (k) { return ['hits', 'kinds', 'lastKind'].indexOf(k) !== -1; })) return false;
      if (!Number.isInteger(p.hits) || p.hits < 0 || p.hits > 100000 || !validStringArray(p.kinds, 12, STRIKE_KINDS)) return false;
      if (p.hits < p.kinds.length) return false;
      if (p.hits === 0) return p.kinds.length === 0 && p.lastKind === null;
      return p.kinds.length > 0 && p.lastKind === p.kinds[p.kinds.length - 1];
    });
  }

  function serialize(g) {
    var flags = {};
    Object.keys(g.flags).forEach(function (k) { if (typeof g.flags[k] === 'boolean') flags[k] = g.flags[k]; });
    /* Une rencontre ou un dialogue en cours n'est jamais figé comme validé. */
    delete flags.rovanTalking;
    delete flags.rovanAvailable;
    var pantinProgress = {};
    Object.keys(g.pantinProgress || {}).forEach(function (id) {
      var value = g.pantinProgress[id];
      pantinProgress[id] = { hits: value.hits, kinds: (value.kinds || []).slice(), lastKind: value.lastKind || null };
    });
    var rovanTalking = !!g.flags.rovanTalking;
    return {
      version: SAVE_VERSION, mission: g.mission, time: g.time, deaths: g.deaths,
      player: {
        x: g.player.x, y: g.player.y, z: g.player.z, yaw: g.player.yaw,
        hp: g.player.hp, maxHp: g.player.maxHp, fioles: g.player.fioles,
        caps: Object.assign({}, g.player.caps), relics: g.player.relics.slice(), rites: g.player.rites.slice()
      },
      objectives: g.objectives.filter(function (o) { return o.done; }).map(function (o) { return o.id; }),
      flags: flags, relics: g.relics.slice(), rites: g.rites.slice(),
      checkpoint: { id: g.checkpoint.id },
      rovan: {
        met: rovanTalking ? false : g.rovan.met,
        fled: rovanTalking ? false : g.rovan.fled,
        quarter: (!rovanTalking && g.rovan.met) ? (g.rovan.quarter || null) : null
      },
      defeatedEnemies: g.defeatedEnemies.slice(), log: g.log.map(function (e) { return e.id; }),
      pantinProgress: pantinProgress
    };
  }

  function validateSave(data, world) {
    if (!plainObject(data) || data.version !== SAVE_VERSION || data.mission !== world.mission) return false;
    var p = data.player;
    if (!plainObject(p) || !finite(p.x) || !finite(p.y) || !finite(p.z) || !finite(p.yaw)) return false;
    if (!finite(p.hp) || !finite(p.maxHp) || p.maxHp !== C.maxHp || p.hp <= 0 || p.hp > p.maxHp) return false;
    var maxSavedFioles = C.startingFioles + (world.mission === 3 ? 1 : 0);
    if (!Number.isInteger(p.fioles) || p.fioles < 0 || p.fioles > maxSavedFioles) return false;
    if (!validCaps(p.caps)) return false;
    var relicsAllowed = allowedRelics(world), ritesAllowed = allowedRites(world);
    if (!validStringArray(p.relics, 16, relicsAllowed) || !validStringArray(p.rites, 16, ritesAllowed)) return false;
    if (!validStringArray(data.relics, 16, relicsAllowed) || !validStringArray(data.rites, 16, ritesAllowed)) return false;
    if (!sameMembers(p.relics, data.relics) || !sameMembers(p.rites, data.rites)) return false;
    if (!validStringArray(data.objectives, 64) || data.objectives.some(function (id) {
      return !(world.objectives || []).some(function (o) { return o.id === id; });
    })) return false;
    if (!validFlags(data.flags, world) || data.flags.rovanTalking === true) return false;
    for (var i = 0; i < data.objectives.length; i++) {
      if (data.flags[data.objectives[i]] !== true) return false;
      var objectiveDef = (world.objectives || []).filter(function (o) { return o.id === data.objectives[i]; })[0];
      if (objectiveDef && objectiveDef.requiresFlag && data.flags[objectiveDef.requiresFlag] !== true) return false;
    }
    if (Object.keys(data.flags).some(function (k) {
      return (world.objectives || []).some(function (o) { return o.id === k; }) && data.flags[k] && data.objectives.indexOf(k) === -1;
    })) return false;
    if (!plainObject(data.checkpoint) || typeof data.checkpoint.id !== 'string') return false;
    var cp = canonicalCheckpoint(world, data.checkpoint);
    if (!cp) return false;
    var cpRequirement = (world.checkpointRequires || {})[cp.id];
    if (cpRequirement && data.flags[cpRequirement] !== true) return false;
    var knownEnemies = (world.enemySpawns || []).map(spawnId);
    if (!validStringArray(data.defeatedEnemies, 256, knownEnemies)) return false;
    if (data.defeatedEnemies.indexOf('sentinelle-tutoriel') !== -1 && data.flags.counterTutorialDone !== true) return false;
    if (!validStringArray(data.log, 128) || data.log.some(function (id) { return !(world.journal || {})[id]; })) return false;
    if (!finite(data.time) || data.time < 0 || data.time > 10000000 || !Number.isInteger(data.deaths) || data.deaths < 0) return false;
    if (!validPantinProgress(data.pantinProgress, world)) return false;
    if (!plainObject(data.rovan) || typeof data.rovan.met !== 'boolean' || typeof data.rovan.fled !== 'boolean') return false;
    if (data.rovan.met !== data.rovan.fled) return false;
    if (data.rovan.quarter !== null && (world.quarterIds || []).concat(['fontaine']).indexOf(data.rovan.quarter) === -1) return false;
    if (world.mission === 4) {
      if (data.rovan.met !== (data.flags.rovanDone === true)) return false;
      if ((data.objectives.indexOf('rovan') !== -1) !== data.rovan.met) return false;
      if (data.rovan.met && typeof data.rovan.quarter !== 'string') return false;
      if (!data.rovan.met && data.rovan.quarter !== null) return false;
    } else if (data.rovan.met || data.rovan.fled || data.rovan.quarter !== null) return false;

    function done(id) { return data.objectives.indexOf(id) !== -1; }
    function hasRelic(id) { return p.relics.indexOf(id) !== -1; }
    function hasRite(id) { return p.rites.indexOf(id) !== -1; }
    var previousRelics = world.mission === 3 ? RELIC_IDS.slice(0, 2) : RELIC_IDS.slice(0, 3);
    var previousRites = world.mission === 3 ? RITE_IDS.slice(0, 2) : RITE_IDS.slice(0, 3);
    if (!previousRelics.every(hasRelic) || !previousRites.every(hasRite)) return false;
    if (p.caps.dash !== true || p.caps.run !== true || p.caps.doubleJump !== true) return false;
    if (world.mission === 3) {
      if (p.caps.counter !== done('rite') || p.caps.combo !== false || p.caps.attackSpeed !== false) return false;
      if (hasRelic('oeil-de-basalte') !== (data.flags.gardienDead === true)) return false;
      if (hasRite('regard') !== done('rite')) return false;
      if (done('gardien') !== (data.flags.gardienDead === true)) return false;
      if (done('rite') !== (data.flags.riteRegard === true)) return false;
      if (done('tutoriel') !== (data.flags.counterTutorialDone === true)) return false;
      if (done('rite') && !data.flags.gardienDead) return false;
      if (data.flags.counterTutorialDone && !done('rite')) return false;
      if (p.fioles > C.startingFioles && data.flags.catacombFioleTaken !== true) return false;
      var approaches = (world.approachIds || []).filter(done).length;
      var approachesNeeded = world.requiredApproaches === undefined ? 3 : world.requiredApproaches;
      if (data.flags.sanctuaryOpen && approaches < approachesNeeded) return false;
      if (data.flags.gardienDead && (!data.flags.sanctuaryOpen || approaches < approachesNeeded)) return false;
      if (done('traverser-cite-noire') !== (data.flags.mission3Complete === true)) return false;
      if (data.flags.mission3Complete && !done('inscription')) return false;
    } else if (world.mission === 4) {
      if (p.caps.counter !== true || p.caps.combo !== done('rite') || p.caps.attackSpeed !== done('rite')) return false;
      if (hasRelic('noeud-de-chair') !== (data.flags.boucherDead === true)) return false;
      if (hasRite('chair') !== done('rite')) return false;
      if (done('boucher') !== (data.flags.boucherDead === true)) return false;
      if (done('rite') !== (data.flags.riteChair === true)) return false;
      if (done('caserne') !== (data.flags.cloche1 && data.flags.cloche2 && data.flags.cloche3)) return false;
      if (done('aqueduc') !== (data.flags.riverCrossed === true)) return false;
      if (done('marche') !== (data.flags.barricadeBroken === true)) return false;
      if (done('cathedrale') !== (data.flags.cleAbattoir === true)) return false;
      if (data.flags.riverCrossed && !data.flags.valveOpen) return false;
      if (data.flags.boucherDead && !data.flags.abattoirOpen) return false;
      if (done('rite') && !data.flags.boucherDead) return false;
      var quarters = (world.quarterIds || []).filter(done).length;
      var needed = world.requiredQuarters === undefined ? 4 : world.requiredQuarters;
      if (data.flags.abattoirOpen && (quarters < needed || (world.requiresAbattoirKey && data.flags.cleAbattoir !== true))) return false;
      if (data.flags.rovanDone && quarters < (world.rovanAfterQuarters === undefined ? 2 : world.rovanAfterQuarters)) return false;
      if (data.flags.palaceObjective && !data.flags.ordreLu && !data.flags.sortieCite) return false;
      if (done('entrer-palais') !== (data.flags.sortieCite === true)) return false;
      if (data.flags.mission4Complete !== data.flags.sortieCite) return false;
      if (data.flags.sortieCite && (!done('rite') || !done('entrer-palais'))) return false;
    }
    if (world.bossSpawn) {
      var awakeKey = 'awake_' + world.bossSpawn.type;
      if (data.flags[awakeKey] && data.flags[world.bossSpawn.defeatedFlag]) return false;
      if (data.flags[awakeKey] && world.mission === 3 && !data.flags.sanctuaryOpen) return false;
      if (data.flags[awakeKey] && world.mission === 4 && !data.flags.abattoirOpen) return false;
    }
    var completeFlag = world.mission === 3 ? 'mission3Complete' : 'mission4Complete';
    if (data.flags[completeFlag]) {
      var allRequired = (world.objectives || []).every(function (o) { return o.required === false || done(o.id); });
      if (!allRequired || !done('rite')) return false;
    }
    return true;
  }

  function deserialize(data, world, options) {
    if (!validateSave(data, world)) return null;
    var p = data.player;
    var g = createGame(world.mission, world, options);
    Object.keys(data.flags).forEach(function (k) { g.flags[k] = data.flags[k]; });
    g.objectives.forEach(function (o) {
      if (data.objectives.indexOf(o.id) !== -1) { o.done = true; g.flags[o.id] = true; }
    });
    g.checkpoint = canonicalCheckpoint(world, data.checkpoint);
    var resume = safeResumePosition(g.world, g.checkpoint, { x: p.x, y: p.y, z: p.z });
    g.player.x = resume.x; g.player.y = resume.y; g.player.z = resume.z; g.player.yaw = p.yaw;
    g.player.maxHp = p.maxHp; g.player.maxFioles = C.startingFioles;
    g.player.hp = p.hp; g.player.fioles = p.fioles;
    CAP_KEYS.forEach(function (k) { g.player.caps[k] = p.caps[k]; });
    g.player.relics = p.relics.slice(); g.player.rites = p.rites.slice();
    g.relics = data.relics.slice(); g.rites = data.rites.slice();
    g.defeatedEnemies = data.defeatedEnemies.slice();
    g.log = data.log.map(function (id) { return { id: id, text: world.journal[id], time: 0 }; });
    g.time = data.time; g.deaths = data.deaths;
    g.rovan.met = data.rovan.met; g.rovan.fled = data.rovan.fled;
    g.rovan.quarter = data.rovan.quarter;
    g.rovan.available = false;
    g.flags.rovanAvailable = false;
    delete g.flags.rovanTalking;
    Object.keys(data.pantinProgress || {}).forEach(function (id) {
      var value = data.pantinProgress[id];
      g.pantinProgress[id] = { hits: value.hits, kinds: value.kinds.slice(), lastKind: value.lastKind };
    });
    var lastQuarter = (world.quarterIds || []).filter(function (id) { return data.objectives.indexOf(id) !== -1; }).pop();
    g.lastCompletedQuarter = lastQuarter || null;
    resetEncounters(g);
    return g;
  }

  function importCampaign(data, world, options, sourceWorld) {
    if (data && data.mission === world.mission) return deserialize(data, world, options);
    if (!world || world.mission !== 4 || !data || data.mission !== 3 || !sourceWorld || sourceWorld.mission !== 3) return null;
    var source = deserialize(data, sourceWorld, options);
    if (!source || source.flags.mission3Complete !== true) return null;
    var g = createGame(4, world, options);
    var p = g.player;
    CAP_KEYS.forEach(function (k) { p.caps[k] = source.player.caps[k]; });
    p.caps.dash = true; p.caps.run = true; p.caps.doubleJump = true; p.caps.counter = true;
    p.caps.combo = false; p.caps.attackSpeed = false;
    p.relics = source.player.relics.slice(); p.rites = source.player.rites.slice();
    p.hp = p.maxHp; p.fioles = p.maxFioles;
    g.relics = p.relics.slice(); g.rites = p.rites.slice();
    g.flags.campaignImported = true;
    return g;
  }

  var API = {
    C: C, PALETTE: PALETTE, SAVE_VERSION: SAVE_VERSION, CAP_KEYS: CAP_KEYS, MAX_PHYSICS_STEP: MAX_PHYSICS_STEP,
    RELIC_IDS: RELIC_IDS, RITE_IDS: RITE_IDS, STRIKE_KINDS: STRIKE_KINDS,
    clamp: clamp, dist: dist, norm: norm, forward: forward, insideRect: insideRect, flagAllows: flagAllows,
    createPlayer: createPlayer, updatePlayer: updatePlayer, groundHeight: groundHeight, zoneHeight: zoneHeight, surfaceAt: surfaceAt,
    collides: collides, hasLineOfSight: hasLineOfSight, moveWithCollisions: moveWithCollisions,
    playerStrike: playerStrike, damageTarget: damageTarget, receiveAttack: receiveAttack,
    inSwordArc: inSwordArc, allTargets: allTargets, baseAttackCooldown: baseAttackCooldown,
    makeEnemy: makeEnemy, updateEnemy: updateEnemy, updateEnemyGround: updateEnemyGround, activeAttackerCount: activeAttackerCount,
    uncounterableAttackerCount: uncounterableAttackerCount,
    makeGardien: makeGardien, updateGardien: updateGardien, gardienPhase: gardienPhase, moveBossToward: moveBossToward,
    makeBoucher: makeBoucher, updateBoucher: updateBoucher, boucherPhase: boucherPhase,
    openBoucherWindow: openBoucherWindow, registerBoucherCounter: registerBoucherCounter,
    createGame: createGame, updateGame: updateGame, resetEncounters: resetEncounters, syncEncounterSpawns: syncEncounterSpawns,
    respawn: respawn, setCheckpoint: setCheckpoint, restorePlayer: restorePlayer,
    clearGrab: clearGrab, safeResumePosition: safeResumePosition, recoverAtCheckpoint: recoverAtCheckpoint,
    completeObjective: completeObjective, doneCount: doneCount, requiredDoneCount: requiredDoneCount, objectiveDone: objectiveDone,
    sanctuaryUnlocked: sanctuaryUnlocked, abattoirUnlocked: abattoirUnlocked, rovanReady: rovanReady,
    grantRelic: grantRelic, applyRite: applyRite, addJournal: addJournal,
    serialize: serialize, validateSave: validateSave, deserialize: deserialize, importCampaign: importCampaign,
    nearestInteraction: nearestInteraction, useInteraction: useInteraction, interactionPosition: interactionPosition,
    dialogueCombatSafe: dialogueCombatSafe, finishDialogue: finishDialogue, updateFireZones: updateFireZones, spawnId: spawnId
  };

  root.GalliaSlice3 = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
