// Runtime de mission : boucle de jeu, événements, combat, checkpoints, sauvegarde.
// Dépend de GalliaEngine (monde), GalliaLogic (logique pure), GalliaAudio et GalliaUI.

const GalliaRuntime = (() => {
  function create(game) {
    const L = GalliaLogic;

    game.sound = (name) => { if (typeof GalliaAudio !== "undefined") GalliaAudio.play(name); };
    game.music = (state) => { if (typeof GalliaAudio !== "undefined") GalliaAudio.musicState(state); };
    game.message = (text, duration = 2.6) => {
      game.messageText = text;
      game.messageTimer = duration;
      if (game.ui) game.ui.showCombatMessage(text, duration);
    };
    game.setObjective = (text) => {
      game.objectiveText = text;
      if (game.ui) game.ui.setObjective(text);
    };
    game.setProgressText = (text) => { if (game.ui) game.ui.setProgress(text); };
    game.setZone = (name) => {
      if (game.currentZone === name) return;
      game.currentZone = name;
      if (game.ui) game.ui.showZoneBanner(name);
    };
    game.flag = (name, value) => {
      // La lecture retourne la valeur stockée (objet, nombre ou booléen), pas un
      // booléen de présence : les contenus y conservent sprites et positions.
      if (value === undefined) return game.flags[name];
      game.flags[name] = value;
      return value;
    };
    game.completeObjective = (id) => {
      if (!game.progress) return false;
      return L.completeObjective(game.progress, id, game.events);
    };
    game.objectiveDone = (id) => !!(game.progress && game.progress.objectives[id]);
    game.addRelic = (id) => { if (game.progress) L.addRelic(game.progress, id); };
    game.setCheckpoint = (id) => {
      const cp = game.content.checkpoints.find((c) => c.id === id);
      if (!cp) return;
      game.checkpoint = cp;
      if (game.progress) {
        game.progress.checkpoint = id;
        game.progress.position = { x: cp.x, z: cp.z, yaw: cp.yaw || 0 };
      }
      game.player.hp = game.player.maxHp;
      game.player.fioles = game.player.maxFioles;
      game.message("Checkpoint · " + cp.label);
      game.save();
    };
    game.setTutorialProtect = (value) => { game.player.tutorialProtect = value; };
    game.dialogue = (id) => { if (game.ui) game.ui.startDialogue(id); };
    game.subtitle = (text, duration = 3.4) => { if (game.ui) game.ui.showSubtitle(text, duration); };
    game.vision = (id) => { if (game.ui) game.ui.startVision(id); };
    game.endMission = (nextLabel) => { game.finishMission(nextLabel); };
    game.save = () => {
      if (!game.progress || typeof localStorage === "undefined") return;
      game.progress.playTime = game.playTime;
      game.progress.deaths = game.deaths;
      try { localStorage.setItem(game.content.saveKey, L.serializeProgress(game.progress)); } catch (e) { /* stockage indisponible */ }
    };

    // ------------------------------------------------------------- Cycle de mission
    game.clearWorld = () => {
      game.colliders.length = 0;
      game.floors.length = 0;
      game.interactions.length = 0;
      game.triggers.length = 0;
      game.enemies.length = 0;
      game.breakables.length = 0;
      game.decorations.length = 0;
      game.dynamicGroups.length = 0;
      game.flags = {};
      game.boss = null;
      game.bossKind = null;
      game.attackTokens = 0;
      game.uncounterableActive = 0;
      game.ended = false;
      if (game.scene) {
        // La caméra, les lumières et l'épée sont persistants : seul le monde est reconstruit.
        const removable = game.scene.children.filter((child) => !child.userData || !child.userData.persistent);
        removable.forEach((child) => game.scene.remove(child));
      }
    };

    // Replace le joueur sur le plancher le plus haut du point visé. La sonde part
    // de y=100 pour que les checkpoints sur plateformes ou toits ne fassent pas
    // tomber le joueur à travers le décor au chargement.
    game.placePlayerAt = (x, z, yaw) => {
      const player = game.player;
      player.pos.x = x;
      player.pos.z = z;
      player.pos.y = 100;
      const ground = game.groundHeightAt(x, z);
      player.pos.y = ground > -20 ? ground : 0;
      player.vel.x = 0;
      player.vel.y = 0;
      player.vel.z = 0;
      player.grounded = true;
      player.jumpsUsed = 0;
      if (yaw !== undefined) game.yaw = yaw;
      player.yaw = game.yaw;
    };

    game.startMission = (loadedProgress = null) => {
      game.clearWorld();
      const entry = game.content.entry;
      game.progress = loadedProgress || L.createProgress(game.content.id, entry.capabilities);
      if (!loadedProgress) {
        (entry.relics || []).forEach((r) => L.addRelic(game.progress, r));
      }
      game.player = L.createPlayer(game.progress.capabilities);
      game.player.options = Object.assign(game.player.options, game.options || {});
      game.player.maxFioles = entry.fioles || L.RULES.heal.fioles;
      game.player.fioles = game.player.maxFioles;
      const spawn = game.content.spawn;
      const cp = loadedProgress && loadedProgress.position ? loadedProgress.position : spawn;
      game.yaw = cp.yaw || spawn.yaw || 0;
      game.pitch = 0;
      game.checkpoint = game.content.checkpoints.find((c) => c.id === game.progress.checkpoint) || game.content.checkpoints[0];
      // Un identifiant de checkpoint toujours valide, y compris pour une nouvelle partie.
      game.progress.checkpoint = game.checkpoint.id;
      if (!game.progress.position) {
        game.progress.position = { x: cp.x, z: cp.z, yaw: game.yaw };
      }
      game.playTime = loadedProgress ? loadedProgress.playTime || 0 : 0;
      game.deaths = loadedProgress ? loadedProgress.deaths || 0 : 0;
      game.time = 0;
      game.worldTime = 0;
      game.stepDistance = 0;
      game.killHeight = game.content.killHeight === undefined ? -12 : game.content.killHeight;
      game.inBossArena = false;
      game.mode = "playing";
      game.content.build(game.api);
      game.placePlayerAt(cp.x, cp.z, game.yaw);
      // Les objectifs déjà acquis sont restaurés sans rejouer les cinématiques.
      if (loadedProgress && game.content.restore) game.content.restore(game.api);
      const objective = loadedProgress && game.content.restoreObjective
        ? game.content.restoreObjective(game.api)
        : game.content.objectiveInitial(game.api);
      game.setObjective(objective);
      game.updateProgressText();
      game.save();
    };

    game.updateProgressText = () => {
      if (game.content.progressText) game.setProgressText(game.content.progressText(game.api));
    };

    game.api = {
      get state() { return game; },
      get player() { return game.player; },
      get progress() { return game.progress; },
      get boss() { return game.boss; },
      box: (o) => game.box(o), floor: (o) => game.floor(o), column: (o) => game.column(o),
      water: (o) => game.water(o), fireZone: (o) => game.fireZone(o), sprite: (o) => game.sprite(o),
      addInteraction: (o) => game.addInteraction(o), addTrigger: (o) => game.addTrigger(o),
      addEnemy: (type, id, x, z, o) => game.addEnemy(type, id, x, z, o),
      addBreakable: (o) => game.addBreakable(o),
      setObjective: (t) => game.setObjective(t), setProgressText: () => game.updateProgressText(),
      completeObjective: (id) => game.completeObjective(id), objectiveDone: (id) => game.objectiveDone(id),
      flag: (n, v) => game.flag(n, v), addRelic: (id) => game.addRelic(id),
      setCheckpoint: (id) => game.setCheckpoint(id), setTutorialProtect: (v) => game.setTutorialProtect(v),
      dialogue: (id) => game.dialogue(id), subtitle: (t, d) => game.subtitle(t, d), vision: (id) => game.vision(id),
      message: (t, d) => game.message(t, d), sound: (n) => game.sound(n), music: (s) => game.music(s),
      setZone: (n) => game.setZone(n), save: () => game.save(),
      spawnBoss: (kind) => game.spawnBoss(kind), endMission: (label) => game.endMission(label),
      giveReward: (reward) => game.giveReward(reward),
      dropHook: () => {
        if (!game.boss || game.boss.dead || game.bossKind !== "boss4") return false;
        const before = game.events.length;
        L.dropHookOnBoss(game.boss, game.events);
        return game.events.length > before;
      },
      setEnemyEnabled: (id, enabled) => {
        const enemy = game.enemies.find((e) => e.id === id);
        if (enemy) { enemy.enabled = enabled; if (enemy.sprite) enemy.sprite.visible = enabled; }
      },
      setInteractionEnabled: (id, enabled) => {
        const interaction = game.interactions.find((i) => i.id === id);
        if (interaction) interaction.enabled = enabled;
      },
      setColliderEnabled: (id, enabled) => {
        game.colliders.forEach((c) => { if (c.id === id) { c.enabled = enabled; if (c.mesh) c.mesh.visible = enabled; } });
        game.floors.forEach((f) => { if (f.id === id) { f.enabled = enabled; if (f.mesh) f.mesh.visible = enabled; } });
      },
      removeInteraction: (id) => {
        const index = game.interactions.findIndex((i) => i.id === id);
        if (index >= 0) game.interactions.splice(index, 1);
      },
      teleport: (x, z, yaw) => game.placePlayerAt(x, z, yaw)
    };

    game.giveReward = (reward) => {
      if (reward === "counter") {
        game.player.capabilities.counter = true;
        game.progress.capabilities.counter = true;
        game.message("Capacité débloquée · Contre parfait", 4);
      } else if (reward === "combo") {
        game.player.capabilities.combo = true;
        game.progress.capabilities.combo = true;
        game.message("Capacité débloquée · Combo de Sang", 4);
      }
      game.save();
    };

    game.spawnBoss = (kind) => {
      game.bossKind = kind;
      game.boss = kind === "boss3" ? L.createBoss3() : L.createBoss4();
      const arena = game.content.bossArena;
      game.boss.pos = { x: arena.x, y: 0, z: arena.z };
      game.inBossArena = true;
      game.music("boss");
      if (game.ui) game.ui.showBossHud(game.boss);
      if (game.content.onBossSpawn) game.content.onBossSpawn(game.api, game.boss);
    };

    // ------------------------------------------------------------- Mort et fin
    game.respawn = () => {
      game.deaths += 1;
      // startMission recharge les compteurs depuis la progression : conserver
      // explicitement la mort et le temps courant avant cette reconstruction.
      game.progress.deaths = game.deaths;
      game.progress.playTime = game.playTime;
      const cp = game.checkpoint || game.content.checkpoints[0];
      const inBoss = game.inBossArena;
      game.startMission(game.progress);
      // startMission recharge le monde ; on replace le joueur au checkpoint ou devant l'arène.
      const target = inBoss && game.content.bossArena ? { x: game.content.bossArena.entryX, z: game.content.bossArena.entryZ } : cp;
      game.placePlayerAt(target.x, target.z, target.yaw || cp.yaw || 0);
      game.player.hp = game.player.maxHp;
      game.player.fioles = game.player.maxFioles;
      game.player.dead = false;
      game.mode = "playing";
      if (game.ui) game.ui.hideDeathScreen();
      game.message(inBoss ? "Le boss recommence à pleine vie" : "Retour au dernier checkpoint");
    };

    // Retour au checkpoint sans compter une mort ni réinitialiser la progression.
    game.returnToCheckpoint = () => {
      const cp = game.checkpoint || game.content.checkpoints[0];
      game.placePlayerAt(cp.x, cp.z, cp.yaw || 0);
      game.player.hp = game.player.maxHp;
      game.player.fioles = game.player.maxFioles;
      game.player.dead = false;
      game.player.grabbed = false;
      game.mode = "playing";
      if (game.ui) game.ui.hideDeathScreen();
      game.message("Retour au checkpoint · " + cp.label);
    };

    game.finishMission = (nextLabel) => {
      if (game.ended) return;
      game.ended = true;
      game.progress.completed = true;
      game.save();
      game.mode = "ended";
      if (game.ui) game.ui.showEndScreen(nextLabel);
    };

    // ------------------------------------------------------------- Événements
    game.pushEvent = (type, data) => { game.events.push(Object.assign({ type }, data)); };

    game.processEvents = () => {
      const events = game.events;
      game.events = [];
      for (const event of events) {
        switch (event.type) {
          case "attackStart": game.sound("sword"); if (game.ui) game.ui.animateSword(event.step); break;
          case "swordHit": game.resolveSwordHit(event); break;
          case "dashStart": game.sound("dash"); break;
          case "jump": game.sound(event.double ? "doubleJump" : "jump"); break;
          case "land": game.sound("land"); break;
          case "healStart": game.sound("heal"); break;
          case "healDone": game.message("Fiole bue · " + event.hp + " PV"); break;
          case "healInterrupted": game.message("Soin interrompu"); break;
          case "playerHurt": game.sound("hurt"); if (game.ui) game.ui.flashDamage(); break;
          case "playerDeath": game.sound("death"); game.mode = "dead"; if (game.ui) game.ui.showDeathScreen(); break;
          case "counterStart": game.sound("counterStart"); break;
          case "counterSuccess": game.sound("counterSuccess"); game.message("Contre parfait", 1.4); break;
          case "counterFail": game.sound("counterFail"); break;
          case "counterAttack": game.sound("impact"); break;
          case "enemyAlert": game.sound("telegraph"); break;
          case "enemyAnnounce": game.onEnemyAnnounce(event); break;
          case "enemyAttack": game.sound("sword"); break;
          case "enemyHurt": game.sound("impact"); game.flashEnemy(event.id); break;
          case "enemyDeath": game.sound("impact"); game.onEnemyDeath(event.id); break;
          case "enemyStunned": game.sound("counterSuccess"); break;
          case "enemyInterrupted": game.message("Soin interrompu", 1.4); break;
          case "enemyHeal": game.sound("heal"); break;
          case "bossAnnounce": game.onBossAnnounce(event); break;
          case "bossAttack": game.sound("impact"); break;
          case "bossFeintCue": game.sound("metal"); break;
          case "bossHurt": game.sound("impact"); if (game.ui) game.ui.updateBossHud(game.boss); break;
          case "bossProtected": game.message(event.reason === "chaînes" ? "Les chaînes protègent l'Œil" : "Le Nœud de chair est protégé", 1.6); break;
          case "bossPhase": game.message("Phase " + event.phase, 2); if (game.ui) game.ui.updateBossHud(game.boss); break;
          case "chainHurt": game.sound("metal"); break;
          case "chainBroken": game.sound("chainBreak"); game.message("Chaîne brisée", 2); if (game.content.onChainBroken) game.content.onChainBroken(game.api, event.id); break;
          case "eyeExposed": game.message("L'Œil de basalte est exposé · dégâts doublés 6 s", 3); break;
          case "nodeExposed": game.message("Le Nœud de chair est exposé · dégâts doublés 6 s", 3); break;
          case "bossDeath": game.onBossDeath(); break;
          case "playerGrabbed": game.message("Emprise · frappe deux fois l'ancrage pour te libérer", 3); break;
          case "grabEscaped": game.message("Ancrage rompu", 1.4); break;
          case "grabHit": game.sound("metal"); break;
          case "playerPulled": game.sound("chainBreak"); break;
          case "fallOut": game.onFallOut(); break;
          case "objectiveComplete": game.updateProgressText(); game.save(); break;
          case "tutorialFloor": game.message("La Sentinelle retient ses coups · apprends le contre", 2.4); break;
          default: break;
        }
        if (game.content.onEvent) game.content.onEvent(event, game.api);
      }
    };

    const MELEE_VERTICAL_RANGE = 2.2;
    function meleeTargetY(target) {
      if (target.aimY !== undefined) return target.aimY;
      const baseY = target.pos && Number.isFinite(target.pos.y)
        ? target.pos.y
        : Number.isFinite(target.y) ? target.y : 0;
      return baseY + 1;
    }
    function meleeVerticallyReachable(player, target) {
      // La distance 2D ne suffit pas : elle permettait de frapper à travers un
      // plancher. Le centre de la cible et celui du coup doivent rester proches.
      return Math.abs(meleeTargetY(target) - (player.pos.y + 1.2)) <= MELEE_VERTICAL_RANGE;
    }

    game.resolveSwordHit = (event) => {
      const player = game.player;
      let hitSomething = false;
      for (const enemy of game.enemies) {
        if (enemy.dead || enemy.enabled === false) continue;
        if (!L.swordHitsTarget(player.pos, game.yaw, enemy.pos, event.range, event.arcDegrees)) continue;
        if (!meleeVerticallyReachable(player, enemy)) continue;
        if (enemy.invulnerable) {
          game.message("La Sentinelle retient ses coups · apprends le contre", 1.8);
          continue;
        }
        L.damageEnemy(enemy, event.damage, game.events, { knockback: event.knockback, fromPos: player.pos, ctx: game });
        hitSomething = true;
      }
      for (const breakable of game.breakables) {
        if (breakable.destroyed || !breakable.enabled) continue;
        if (!L.swordHitsTarget(player.pos, game.yaw, breakable, event.range, event.arcDegrees)) continue;
        if (!meleeVerticallyReachable(player, breakable)) continue;
        let damage = event.damage;
        if (breakable.training) {
          // Un pantin ne valide que la séquence complète 18, 18, 32. Un coup
          // isolé, une contre-attaque ou un ordre incorrect ne compte pas.
          const expected = (breakable.comboProgress || 0) + 1;
          if (event.counterAttack || event.step !== expected || expected < 1 || expected > 3) {
            breakable.comboProgress = 0;
            game.message("Séquence reprise · enchaîne les coups 1, 2 puis 3", 1.4);
            continue;
          }
          breakable.comboProgress = expected;
          damage = L.RULES.combo.damages[expected - 1];
        }
        breakable.hp -= damage;
        game.pushEvent("breakableHurt", { id: breakable.id, hp: breakable.hp, damage, step: event.step });
        if (breakable.hp <= 0) {
          breakable.destroyed = true;
          breakable.comboProgress = 0;
          game.pushEvent("breakableDestroyed", {
            id: breakable.id,
            step: event.step,
            comboComplete: !breakable.training || event.step === 3
          });
          if (breakable.mesh) breakable.mesh.visible = false;
          if (breakable.collider) breakable.collider.enabled = false;
        }
        hitSomething = true;
      }
      if (game.boss && !game.boss.dead) {
        const boss = game.boss;
        if (game.bossKind === "boss3") {
          const chainTargets = game.content.chainTargets ? game.content.chainTargets(game.api) : [];
          let chainHit = null;
          for (const target of chainTargets) {
            if (target.broken) continue;
            if (!meleeVerticallyReachable(player, target)) continue;
            if (L.swordHitsTarget(player.pos, game.yaw, target, event.range + 0.6, event.arcDegrees)) { chainHit = target; break; }
          }
          if (chainHit) {
            L.damageChain(boss, chainHit.id, event.damage, game.events);
            hitSomething = true;
          } else if (meleeVerticallyReachable(player, boss) && L.swordHitsTarget(player.pos, game.yaw, boss.pos, event.range + 1.2, event.arcDegrees)) {
            L.damageBoss3(boss, event.damage, game.events);
            hitSomething = true;
          }
        } else if (meleeVerticallyReachable(player, boss) && L.swordHitsTarget(player.pos, game.yaw, boss.pos, event.range + 1.4, event.arcDegrees)) {
          L.damageBoss4(boss, event.damage, game.events);
          hitSomething = true;
        }
      }
      if (hitSomething) game.sound("impact");
    };

    game.flashEnemy = (id) => {
      const enemy = game.enemies.find((e) => e.id === id);
      if (enemy && enemy.sprite) {
        enemy.flashTimer = 0.16;
      }
    };

    game.onEnemyDeath = (id) => {
      const enemy = game.enemies.find((e) => e.id === id);
      if (enemy) {
        enemy.dead = true;
        if (enemy.sprite && enemy.frames) enemy.sprite.material.map = enemy.frames.dead.texture;
        releaseEnemyToken(enemy);
      }
    };

    function releaseEnemyToken(enemy) {
      if (enemy.hasToken) {
        enemy.hasToken = false;
        game.attackTokens = Math.max(0, game.attackTokens - 1);
        if (!enemy.attackCounterable) game.uncounterableActive = Math.max(0, game.uncounterableActive - 1);
      }
    }
    game.releaseEnemyToken = releaseEnemyToken;

    game.onEnemyAnnounce = (event) => {
      game.sound(event.counterable ? "telegraph" : "telegraphRed");
      if (event.radius) game.telegraphRing(event.x, event.z, event.radius, event.counterable, event.duration);
      if (game.ui) game.ui.showAttackWarning(event.counterable ? "ATTAQUE CONTRABLE · BOUCLIER BLANC" : "ATTAQUE À ESQUIVER · SIGNAL ROUGE");
    };

    game.onBossAnnounce = (event) => {
      game.sound(event.counterable ? "telegraph" : event.face === "metal" ? "metal" : "telegraphRed");
      const from = game.boss ? game.boss.pos : { x: event.x, z: event.z };
      if (event.kind === "ring" && event.radius) game.telegraphRing(event.x, event.z, event.radius, event.counterable, event.duration);
      if ((event.kind === "line" || event.kind === "hook") && event.width) game.telegraphLine(from, event, event.width, event.counterable, event.duration);
      if (event.kind === "arc" && event.radius && game.boss) game.telegraphRing(game.boss.pos.x, game.boss.pos.z, event.radius, event.counterable, event.duration);
      if (game.ui) {
        game.ui.showAttackWarning((event.counterable ? "CONTRABLE · " : "À ESQUIVER · ") + (event.label || "Attaque").toUpperCase());
        game.ui.updateBossHud(game.boss);
      }
    };

    game.onBossDeath = () => {
      game.sound("chainBreak");
      game.music("exploration");
      if (game.ui) game.ui.hideBossHud();
      game.inBossArena = false;
      if (game.content.onBossDefeated) game.content.onBossDefeated(game.api, game.boss);
    };

    game.onFallOut = () => {
      // Une chute replace le joueur au checkpoint sans dégât ni perte de progression.
      const cp = game.checkpoint || game.content.checkpoints[0];
      game.placePlayerAt(cp.x, cp.z, cp.yaw || 0);
      game.player.hp = Math.max(1, game.player.hp);
      game.message("Le vide te rejette · retour au checkpoint", 2.4);
      game.sound("dash");
    };

    // ------------------------------------------------------------- Boucle de simulation
    game.update = (dt) => {
      if (game.mode !== "playing" || !game.player) return;
      game.time += dt;
      game.worldTime += dt;
      game.playTime += dt;
      const input = game.input;
      const player = game.player;
      player.options = Object.assign(player.options, game.options || {});
      // La caméra pilote la direction du déplacement, du dash et des coups d'épée.
      player.yaw = game.yaw;
      player.pitch = game.pitch;
      L.updatePlayer(player, input, dt, game, game.events);
      game.input.jumpPressed = false;
      game.input.dashPressed = false;
      game.input.attackPressed = false;
      game.input.counterPressed = false;
      game.input.healPressed = false;
      game.input.interactPressed = false;

      // Pas espacés de 1,45 m avec deux variantes alternées.
      const moved = Math.hypot(player.pos.x - (game.lastPos ? game.lastPos.x : player.pos.x), player.pos.z - (game.lastPos ? game.lastPos.z : player.pos.z));
      if (player.grounded && moved > 0) {
        game.stepDistance += moved;
        if (game.stepDistance >= 1.45) {
          game.stepDistance = 0;
          game.lastStepSign = -game.lastStepSign;
          game.sound("step");
        }
      }
      game.lastPos = { x: player.pos.x, z: player.pos.z };

      const ctx = {
        player, events: game.events, time: game.worldTime,
        attackTokens: game.attackTokens, uncounterableActive: game.uncounterableActive,
        allies: game.enemies, random: game.random, world: game
      };
      for (const enemy of game.enemies) {
        if (enemy.enabled === false) continue;
        const before = game.attackTokens;
        L.updateEnemy(enemy, dt, ctx);
        game.attackTokens = ctx.attackTokens;
        game.uncounterableActive = ctx.uncounterableActive;
        if (enemy.sprite) {
          const spriteH = enemy.sprite.scale.y || 2;
          enemy.sprite.position.set(enemy.pos.x, enemy.dead ? 0.35 : spriteH / 2, enemy.pos.z);
          if (enemy.frames) {
            const frame = enemy.dead ? "dead" : enemy.state === "stunned" ? "stun" : enemy.state === "announce" ? "announce" : enemy.state === "attack" ? "attack" : enemy.state === "chase" ? "walk" : "idle";
            if (enemy.currentFrame !== frame) {
              enemy.currentFrame = frame;
              enemy.sprite.material.map = enemy.frames[frame].texture;
              enemy.sprite.material.needsUpdate = true;
            }
          }
        }
        if (before !== game.attackTokens) { /* jetons synchronisés */ }
      }

      if (game.boss && !game.boss.dead) {
        const bossCtx = { player, events: game.events, random: game.random, world: game };
        if (game.bossKind === "boss3") L.updateBoss3(game.boss, dt, bossCtx);
        else L.updateBoss4(game.boss, dt, bossCtx);
        if (game.content.updateBossVisuals) game.content.updateBossVisuals(game.api, game.boss, dt);
      }

      // Musique de combat tant qu'un ennemi est en alerte, hors combat de boss.
      if (!game.boss || game.boss.dead) {
        const combat = game.enemies.some((e) => !e.dead && e.enabled !== false &&
          (e.state === "alert" || e.state === "chase" || e.state === "announce" || e.state === "attack"));
        game.music(combat ? "combat" : "exploration");
      }

      // Zones de feu de l'abattoir.
      for (const zone of game.decorations) {
        if (!zone.enabled || !zone.damage) continue;
        zone.timer -= dt;
        if (zone.timer <= 0 && L.dist2d(player.pos, zone) <= zone.radius) {
          zone.timer = 1;
          L.applyDamageToPlayer(player, zone.damage, game.events, { counterable: false });
        }
      }

      // Déclencheurs de zone : activation sur l'entrée dans la zone, pas à chaque frame.
      for (const trigger of game.triggers) {
        if (!trigger.enabled || (trigger.once && trigger.used)) { trigger.inside = false; continue; }
        const conditionOk = !trigger.condition || trigger.condition(game.api);
        const inside = conditionOk && L.dist2d(player.pos, trigger) <= trigger.radius;
        if (inside && !trigger.inside) {
          trigger.inside = true;
          trigger.used = true;
          if (trigger.onEnter) trigger.onEnter(game.api, trigger);
        } else if (!inside) {
          trigger.inside = false;
        }
      }

      // Script de mission continu : fuites, respawns de pantins, zones de feu.
      if (game.content.update) game.content.update(game.api, dt);

      game.processEvents();
      if (game.ui) game.ui.updateHud(game, dt);
      // Synchronisation des effets temporaires.
      for (let i = game.dynamicGroups.length - 1; i >= 0; i -= 1) {
        const effect = game.dynamicGroups[i];
        effect.ttl -= dt;
        if (effect.ttl <= 0) {
          if (game.scene && effect.mesh) game.scene.remove(effect.mesh);
          game.dynamicGroups.splice(i, 1);
        }
      }
    };

    return game;
  }

  return { create };
})();

if (typeof module !== "undefined" && module.exports) module.exports = GalliaRuntime;
