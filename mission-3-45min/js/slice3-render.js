/*
 * Runtime Three.js de la slice 3 (missions 3 et 4). Rendu basse résolution
 * 480 × 270 agrandi en nearest-neighbor, géométrie greybox provisoire, palette
 * du manifeste DA uniquement. PC clavier/souris pour cette slice ; le mode
 * tactile reste à ajouter. Aucune voix : dialogues et signaux en sous-titres.
 * Ce fichier n'a pas été validé dans un vrai navigateur au moment de sa rédaction.
 */
(function (root) {
  'use strict';
  var S = root.GalliaSlice3;
  var SAVE_KEY = 'gallia.slice3.save.v1';
  var OPTIONS_KEY = 'gallia.slice3.options.v1';

  var COLORS = {
    sentinelle: '#646b6a', traqueur: '#38453d', choriste: '#6f5040', veine: '#000000', rodeur: '#293330',
    gardien: '#303741', boucher: '#58483a', chain: '#747875', eye: '#d2d0d0',
    counter: '#d2d0d0', dodge: '#b52a2d', black: '#000000', marker: '#90827e',
    pantin: '#000000', rovan: '#d2d0d0', sword: '#afafb5'
  };

  function el(id) { return document.getElementById(id); }
  function show(node, visible) { if (node) node.classList.toggle('hidden', !visible); }
  function text(id, value) { var n = el(id); if (n) n.textContent = value; }

  function boot(world) {
    var options = { assist: false, sound: true, shake: true };
    try {
      var rawOptions = root.localStorage.getItem(OPTIONS_KEY);
      if (rawOptions) {
        var parsed = JSON.parse(rawOptions);
        options.assist = !!parsed.assist;
        options.sound = parsed.sound !== false;
        options.shake = parsed.shake !== false;
      }
    } catch (e) { /* options indisponibles : valeurs par défaut */ }

    var g = null;
    var paused = true;
    var started = false;
    var dialogueQueue = null;
    var dialogueIndex = 0;
    var subtitleTimer = 0;
    var events = [];
    var dynamic = { enemies: {}, bosses: {}, chains: {}, breakables: {}, pantins: {}, props: {} };
    var telegraphs = [];
    var shakeTime = 0;
    var audioCtx = null;
    var lastTime = 0;
    var yaw = 0, pitch = 0;
    var keys = {};
    var mouseAttack = false, mouseCounter = false;

    var renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(1);
    renderer.setSize(480, 270, false);
    renderer.domElement.id = 'game-canvas';
    el('viewport').appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    scene.background = new THREE.Color('#050811');
    scene.fog = new THREE.Fog('#050811', 12, 46);
    var camera = new THREE.PerspectiveCamera(68, 480 / 270, 0.1, 120);
    scene.add(new THREE.AmbientLight('#646b6a', 0.55));
    var moon = new THREE.DirectionalLight('#afafb5', 0.5);
    moon.position.set(6, 12, 4);
    scene.add(moon);
    var lantern = new THREE.PointLight('#ffb34d', 1.1, 18);
    scene.add(lantern);

    function mat(color) { return new THREE.MeshLambertMaterial({ color: color }); }
    function box(w, h, d, color, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    }

    function buildStatic() {
      (world.colliders || []).forEach(function (c, i) {
        var mesh = box(c.w, c.y1 - c.y0, c.d, c.color || '#303741', c.x, (c.y0 + c.y1) / 2, c.z);
        mesh.userData.colliderIndex = i;
        if (!dynamic.props.colliders) dynamic.props.colliders = [];
        dynamic.props.colliders.push({ mesh: mesh, def: c });
      });
      (world.platforms || []).forEach(function (p) {
        box(p.w, 0.3, p.d, '#383d46', p.x, p.y - 0.15, p.z);
      });
      (world.props || []).forEach(function (p, i) {
        if (p.kind === 'barricade' || p.kind === 'pantin') return; /* meshes dynamiques dédiés */
        var y = p.y || 0;
        var mesh = null;
        if (p.kind === 'water') {
          mesh = box(p.w, 0.05, p.d, p.color, p.x, 0.02, p.z);
        } else if (p.kind === 'fire') {
          mesh = box(0.6, 0.9, 0.6, p.color, p.x, y + 0.45, p.z);
        } else if (p.kind === 'fresco' || p.kind === 'inscription' || p.kind === 'archive') {
          mesh = box(1.6, 1.8, 0.2, p.color, p.x, y + 1, p.z);
        } else if (p.kind === 'lock') {
          mesh = box(0.5, 0.5, 0.5, p.color, p.x, 1.6, p.z);
        } else if (p.kind === 'altar' || p.kind === 'citerne' || p.kind === 'fountain') {
          mesh = box(2, 1, 2, p.color, p.x, y + 0.5, p.z);
        } else if (p.kind === 'bell') {
          mesh = box(0.8, 0.8, 0.8, p.color, p.x, 2.4, p.z);
        } else if (p.kind === 'barricade') {
          mesh = box(6, 2.5, 1, p.color, p.x, 1.25, p.z);
        } else if (p.kind === 'rovan') {
          mesh = box(0.7, 1.8, 0.5, COLORS.rovan, p.x, 0.9, p.z);
        } else if (p.kind === 'croc') {
          mesh = box(0.3, 1.6, 0.3, p.color, p.x, 2.4, p.z);
        } else if (p.kind === 'pantin') {
          mesh = box(0.6, 1.7, 0.4, COLORS.pantin, p.x, y + 0.85, p.z);
        } else if (p.kind === 'poster') {
          mesh = box(0.9, 1.2, 0.1, p.color, p.x, 1.6, p.z);
        } else if (p.kind === 'sanctuary-ring') {
          mesh = box(p.w, 0.05, p.d, p.color, p.x, 0.01, p.z);
        } else {
          mesh = box(1, 2, 1, p.color || '#293039', p.x, y + 1, p.z);
        }
        dynamic.props['prop' + i] = { mesh: mesh, def: p };
      });
      (world.interactions || []).forEach(function (it) {
        var ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 16), new THREE.MeshBasicMaterial({ color: COLORS.marker, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(it.x, (it.y || 0) + 0.05, it.z);
        scene.add(ring);
        dynamic.props['it-' + it.id] = { mesh: ring, def: it };
      });
    }

    function enemyMesh(e) {
      var group = new THREE.Group();
      var bodyColor = COLORS[e.type] || '#646b6a';
      var h = e.type === 'sentinelle' ? 2 : (e.type === 'traqueur' ? 1.2 : 1.8);
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 0.6), mat(bodyColor));
      body.position.y = h / 2;
      group.add(body);
      if (e.type === 'sentinelle') {
        var shield = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.15), mat('#afafb5'));
        shield.position.set(0, 1.1, -0.5);
        group.add(shield);
      }
      if (e.tutorial) {
        var halo = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 16), new THREE.MeshBasicMaterial({ color: COLORS.counter, side: THREE.DoubleSide }));
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.06;
        group.add(halo);
      }
      scene.add(group);
      return group;
    }

    function bossMesh(b) {
      var group = new THREE.Group();
      if (b.type === 'gardien') {
        var body = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 1.6), mat(COLORS.gardien));
        body.position.y = 1.5;
        group.add(body);
        var red = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.1), mat(COLORS.dodge));
        red.position.set(-0.5, 2.2, -0.85);
        group.add(red);
        var metal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.1), mat('#afafb5'));
        metal.position.set(0.5, 2.2, -0.85);
        group.add(metal);
        var eye = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.2), mat(COLORS.eye));
        eye.position.set(0, 1.4, -0.9);
        eye.name = 'eye';
        group.add(eye);
      } else {
        var b2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 1.6), mat(COLORS.boucher));
        b2.position.y = 1.3;
        group.add(b2);
        var cleaver = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 0.15), mat('#afafb5'));
        cleaver.position.set(1.4, 1.8, 0);
        group.add(cleaver);
        var node = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.2), mat(COLORS.black));
        node.position.set(0, 1.5, -0.9);
        node.name = 'node';
        group.add(node);
      }
      scene.add(group);
      return group;
    }

    function syncDynamic() {
      if (!g) return;
      g.enemies.forEach(function (e) {
        if (!dynamic.enemies[e.id]) dynamic.enemies[e.id] = enemyMesh(e);
        var m = dynamic.enemies[e.id];
        m.visible = !e.dead;
        m.position.set(e.x, e.y || 0, e.z);
        m.rotation.y = e.yaw || 0;
        if (e.stagger > 0) m.rotation.z = 0.25; else m.rotation.z = 0;
      });
      g.bosses.forEach(function (b) {
        if (!dynamic.bosses[b.id]) dynamic.bosses[b.id] = bossMesh(b);
        var m = dynamic.bosses[b.id];
        m.visible = !b.dead && !b.dormant;
        m.position.set(b.x, b.y || 0, b.z);
        var eye = m.getObjectByName('eye');
        if (eye) eye.visible = !!b.eyeExposed;
        var node = m.getObjectByName('node');
        if (node) node.visible = !!b.nodeExposed;
        (b.chains || []).forEach(function (ch) {
          var key = b.id + '-' + ch.id;
          if (!dynamic.chains[key]) {
            dynamic.chains[key] = box(0.25, 0.25, 0.25, COLORS.chain, ch.x, 1.2, ch.z);
          }
          var cm = dynamic.chains[key];
          cm.visible = !ch.broken && !b.dead && !b.dormant;
          cm.position.set(ch.x, 1.2, ch.z);
        });
      });
      g.breakables.forEach(function (b) {
        if (!dynamic.breakables[b.id]) dynamic.breakables[b.id] = box(2, 2, 1, '#58483a', b.x, 1, b.z);
        dynamic.breakables[b.id].visible = !b.broken;
      });
      g.pantins.forEach(function (p) {
        if (!dynamic.pantins[p.id]) dynamic.pantins[p.id] = box(0.6, 1.7, 0.4, COLORS.pantin, p.x, (p.y || 0) + 0.85, p.z);
        dynamic.pantins[p.id].visible = true;
      });
      Object.keys(dynamic.props).forEach(function (k) {
        var entry = dynamic.props[k];
        var d = entry.def;
        if (!entry.mesh) return;
        if (d.disabledByFlag !== undefined || d.flag) {
          var flag = d.disabledByFlag || d.flag;
          if (d.disabledByFlag) entry.mesh.visible = !g.flags[flag];
          else if (d.kind === 'lock' || d.kind === 'bell' || d.kind === 'barricade') entry.mesh.visible = !g.flags[flag];
        }
        if (d.kind === 'rovan') entry.mesh.visible = !!g.flags.rovanDone === false && S.rovanReady(g);
        if (d.kind === 'pantin') entry.mesh.visible = !!g.flags.rite;
        if (d.phase) {
          var boss = g.bosses[0];
          entry.mesh.visible = !!boss && !boss.dormant && boss.phase >= d.phase && !boss.dead;
        }
        if (d.requiresFlag) entry.mesh.visible = !!g.flags[d.requiresFlag] && !g.flags[d.hiddenByFlag];
        if (d.hiddenByFlag && !d.requiresFlag) entry.mesh.visible = !g.flags[d.hiddenByFlag];
      });
    }

    /* Audio procédural minimal, sans voix, démarré après un geste utilisateur. */
    function ensureAudio() {
      if (!audioCtx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }
    function tone(freq, duration, type, gain) {
      if (!options.sound || !audioCtx) return;
      var o = audioCtx.createOscillator();
      var gnode = audioCtx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      gnode.gain.value = gain === undefined ? 0.05 : gain;
      o.connect(gnode); gnode.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + duration);
    }
    function noise(duration, gain) {
      if (!options.sound || !audioCtx) return;
      var len = Math.floor(audioCtx.sampleRate * duration);
      var buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = audioCtx.createBufferSource();
      var gnode = audioCtx.createGain();
      gnode.gain.value = gain || 0.08;
      src.buffer = buffer;
      src.connect(gnode); gnode.connect(audioCtx.destination);
      src.start();
    }

    function clearTelegraphs() {
      telegraphs.forEach(function (t) { scene.remove(t.mesh); });
      telegraphs = [];
    }

    function addTelegraph(source, attack, windup) {
      var color = attack.signal === 'counter' ? COLORS.counter : COLORS.dodge;
      var mesh;
      if (attack.shape === 'ring') {
        mesh = new THREE.Mesh(new THREE.RingGeometry(attack.radius * 0.85, attack.radius, 24), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(source.x, 0.07, source.z);
      } else if (attack.shape === 'line') {
        var dir = attack.dir || S.norm(g.player.x - source.x, g.player.z - source.z);
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(attack.width || 1, attack.length || 8), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = Math.atan2(dir.x, dir.z);
        mesh.position.set(source.x + dir.x * (attack.length || 8) / 2, 0.07, source.z + dir.z * (attack.length || 8) / 2);
      } else if (attack.shape === 'zone') {
        var pt = attack.point || { x: g.player.x, z: g.player.z };
        mesh = new THREE.Mesh(new THREE.RingGeometry(attack.radius * 0.8, attack.radius, 20), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(pt.x, 0.07, pt.z);
      } else {
        mesh = new THREE.Mesh(new THREE.RingGeometry((attack.range || 2) * 0.8, attack.range || 2, 20), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(source.x, 0.07, source.z);
      }
      scene.add(mesh);
      telegraphs.push({ mesh: mesh, time: windup, attack: attack, sourceId: source.id });
      var label = attack.signal === 'counter' ? '! · SIGNAL BLANC · BOUCLIER · CONTRER (clic droit)' : '! · SIGNAL ROUGE BRISÉ · ESQUIVER';
      var shape = attack.shape === 'ring' ? 'ANNEAU AU SOL' : (attack.shape === 'line' ? 'LIGNE AU SOL' : (attack.shape === 'zone' ? 'ZONE D’IMPACT' : 'COUP RAPPROCHÉ'));
      text('attack-warning', label + ' · ' + shape);
      show(el('attack-warning'), true);
      if (attack.signal === 'counter') tone(880, windup, 'square', 0.04);
      else tone(180, windup, 'sawtooth', 0.05);
      if (attack.feint) tone(1200, 0.06, 'square', 0.03);
    }

    function findSource(id) {
      var all = g.enemies.concat(g.bosses);
      return all.filter(function (e) { return e.id === id; })[0];
    }

    function pushSubtitle(t) {
      text('subtitle', t);
      show(el('subtitle'), true);
      subtitleTimer = 4.5;
    }

    function startDialogue(id) {
      var pages = (world.dialogues || {})[id];
      if (!pages) return;
      dialogueQueue = { id: id, pages: pages };
      dialogueIndex = 0;
      renderDialoguePage();
      show(el('dialogue'), true);
      if (document.pointerLockElement) document.exitPointerLock();
    }

    function renderDialoguePage() {
      if (!dialogueQueue) return;
      var page = dialogueQueue.pages[dialogueIndex];
      text('dialogue-title', page.speaker || world.title);
      text('dialogue-text', page.text);
      text('close-dialogue', dialogueIndex < dialogueQueue.pages.length - 1 ? 'Continuer [E]' : 'Fermer [E]');
      var choices = (world.dialogueChoices || {})[dialogueQueue.id];
      var boxChoices = el('dialogue-choices');
      if (boxChoices) {
        boxChoices.innerHTML = '';
        var last = dialogueIndex === dialogueQueue.pages.length - 1;
        if (last && choices) {
          choices.forEach(function (c) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'text-button';
            b.textContent = c.label;
            b.onclick = function () {
              if (c.dialogue) {
                var next = c.dialogue;
                closeDialogue();
                startDialogue(next);
              } else closeDialogue();
            };
            boxChoices.appendChild(b);
          });
        }
      }
    }

    function closeDialogue() {
      show(el('dialogue'), false);
      dialogueQueue = null;
      if (started && !paused) requestControl();
    }

    function advanceDialogue() {
      if (!dialogueQueue) return;
      if (dialogueIndex < dialogueQueue.pages.length - 1) {
        dialogueIndex += 1;
        renderDialoguePage();
      } else {
        var choices = (world.dialogueChoices || {})[dialogueQueue.id];
        if (choices) return;
        closeDialogue();
      }
    }

    function handleEvents() {
      events.forEach(function (ev) {
        if (ev.type === 'subtitle') pushSubtitle(ev.text);
        else if (ev.type === 'dialogue') startDialogue(ev.id);
        else if (ev.type === 'telegraph') {
          var src = findSource(ev.id);
          if (src) {
            var attack = src.attack;
            if (attack) addTelegraph(src, attack, ev.windup);
          }
        } else if (ev.type === 'strike') {
          noise(0.12, 0.05);
          tone(ev.kind === 'counterAttack' ? 660 : 320, 0.08, 'square', 0.04);
        } else if (ev.type === 'enemyHit' || ev.type === 'bossHit' || ev.type === 'chainHit') {
          noise(0.08, 0.09);
        } else if (ev.type === 'counterSuccess') {
          tone(1040, 0.18, 'square', 0.07);
          tone(1560, 0.12, 'square', 0.04);
          pushSubtitle('Contre parfait.');
        } else if (ev.type === 'counterFail') tone(140, 0.15, 'sawtooth', 0.04);
        else if (ev.type === 'playerHit') {
          noise(0.2, 0.12);
          if (options.shake) shakeTime = 0.25;
        } else if (ev.type === 'death') {
          pushSubtitle('Le Sang Noir vous reprend. Retour au checkpoint.');
          S.respawn(g, events);
          clearTelegraphs();
          save();
        } else if (ev.type === 'fallRecovered') pushSubtitle('La chute vous ramène au checkpoint, sans dégât.');
        else if (ev.type === 'bossDead') {
          pushSubtitle(ev.id === 'gardien' ? 'Le Gardien aux Deux Visages tombe. L’Œil de basalte est récupérable sur l’autel.' : 'Le Boucher tombe. Le Nœud de chair est récupérable.');
          tone(110, 1.2, 'sawtooth', 0.06);
          save();
        } else if (ev.type === 'bossAwake') {
          var b = findSource(ev.id);
          if (b) pushSubtitle(b.name);
        } else if (ev.type === 'objective') {
          pushSubtitle('Objectif : ' + ev.label);
          save();
        } else if (ev.type === 'rite') save();
        else if (ev.type === 'eyeExposed') pushSubtitle('Les deux chaînes se brisent. L’Œil est exposé : dégâts doublés pendant 6 secondes.');
        else if (ev.type === 'nodeExposed') pushSubtitle('Le Nœud de chair est exposé pendant 6 secondes : dégâts doublés.');
        else if (ev.type === 'chainBroken') pushSubtitle('Chaîne brisée.');
        else if (ev.type === 'breakableBroken') pushSubtitle('La barricade cède.');
        else if (ev.type === 'grabbed') pushSubtitle('Emprise : frappez deux fois pour briser l’ancrage.');
        else if (ev.type === 'grabEscaped') pushSubtitle('Ancrage brisé.');
        else if (ev.type === 'interactionRefused') pushSubtitle('Aucune action possible ici pour le moment.');
        else if (ev.type === 'tutorialCounterDone') pushSubtitle('Fenêtre de contre apprise.');
        else if (ev.type === 'healStart') tone(520, 0.2, 'sine', 0.03);
        else if (ev.type === 'healed') tone(780, 0.2, 'sine', 0.04);
        else if (ev.type === 'dash') noise(0.18, 0.04);
        else if (ev.type === 'aggro' && ev.id === 'sentinelle-tutoriel') { /* dialogue géré par la règle */ }
      });
      events = [];
    }

    function updateHud() {
      if (!g) return;
      var p = g.player;
      text('hp-label', 'VIE ' + Math.max(0, Math.round(p.hp)) + ' / ' + p.maxHp + ' · FIOLES ' + p.fioles);
      var fill = el('hp-fill');
      if (fill) fill.style.width = Math.max(0, Math.min(100, p.hp / p.maxHp * 100)) + '%';
      var caps = [];
      caps.push(p.caps.dash ? 'Dash' : 'Dash verrouillé');
      caps.push(p.caps.doubleJump ? 'Double saut' : 'Double saut verrouillé');
      caps.push(p.caps.counter ? 'Contre (clic droit)' : 'Contre verrouillé');
      caps.push(p.caps.combo ? 'Combo de Sang' : 'Combo verrouillé');
      text('caps-label', caps.join(' · '));
      text('relics-label', 'Reliques : ' + (p.relics.length ? p.relics.join(', ') : 'aucune'));
      var done = g.objectives.filter(function (o) { return o.done; }).length;
      text('objective-label', 'OBJECTIFS ' + done + '/' + g.objectives.length + ' · ' + g.objectives.filter(function (o) { return !o.done; }).map(function (o) { return o.label; }).join(' · '));
      var boss = g.bosses.filter(function (b) { return !b.dead && !b.dormant && S.dist(p.x, p.z, b.x, b.z) < 18; })[0];
      show(el('boss-hud'), !!boss);
      if (boss) {
        text('boss-phase', boss.name + ' · PHASE ' + boss.phase + (boss.eyeExposed ? ' · ŒIL EXPOSÉ' : '') + (boss.nodeExposed ? ' · NŒUD EXPOSÉ' : ''));
        var bf = el('boss-health-fill');
        if (bf) bf.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
      }
      var near = paused || dialogueQueue ? null : S.nearestInteraction(g);
      text('interaction-prompt', near ? (world.handlers[near.id] && world.handlers[near.id].available && !world.handlers[near.id].available(g) ? near.label + ' (indisponible)' : near.label + ' [E]') : '');
      show(el('reticle'), true);
    }

    function save() {
      if (!g) return;
      try {
        root.localStorage.setItem(SAVE_KEY, JSON.stringify(S.serialize(g)));
        text('save-status', 'Sauvegarde locale enregistrée.');
      } catch (e) {
        text('save-status', 'Sauvegarde indisponible dans ce navigateur.');
      }
      refreshContinue();
    }

    function readSave() {
      try {
        var raw = root.localStorage.getItem(SAVE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }

    function refreshContinue() {
      var data = readSave();
      var valid = data && S.importCampaign(data, world, options);
      var btn = el('continue-game');
      if (btn) {
        btn.disabled = !valid;
        btn.querySelector('small').textContent = valid ? 'Reprendre la sauvegarde de la slice 3' : 'Aucune sauvegarde valide';
      }
    }

    function startGame(fromSave) {
      ensureAudio();
      var data = fromSave ? readSave() : null;
      g = data ? S.importCampaign(data, world, options) : null;
      if (!g) g = S.createGame(world.mission, world, options);
      if (!g) {
        text('fatal', 'Sauvegarde illisible. Nouvelle partie requise.');
        show(el('fatal'), true);
        return;
      }
      yaw = g.player.yaw || 0;
      pitch = 0;
      clearTelegraphs();
      ['enemies', 'bosses', 'chains', 'breakables', 'pantins'].forEach(function (group) {
        Object.keys(dynamic[group]).forEach(function (k) { scene.remove(dynamic[group][k]); });
        dynamic[group] = {};
      });
      started = true;
      paused = false;
      show(el('menu-screen'), false);
      show(el('pause-screen'), false);
      show(el('hud'), true);
      requestControl();
      lastTime = performance.now();
    }

    function requestControl() {
      if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
    }

    function togglePause(force) {
      if (!started || dialogueQueue) return;
      paused = force === undefined ? !paused : force;
      show(el('pause-screen'), paused);
      if (paused && document.pointerLockElement) document.exitPointerLock();
      if (!paused) requestControl();
    }

    function currentInput() {
      var f = S.forward(yaw);
      var r = { x: -f.z, z: f.x };
      var fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      var strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      var input = {
        moveX: f.x * fwd + r.x * strafe,
        moveZ: f.z * fwd + r.z * strafe,
        jumpPressed: !!keys.Space,
        dashPressed: !!(keys.ShiftLeft || keys.ShiftRight),
        attackPressed: mouseAttack || !!keys.KeyJ,
        counterPressed: mouseCounter || !!keys.KeyK,
        healPressed: !!keys.KeyR,
        assist: options.assist
      };
      mouseAttack = false; mouseCounter = false;
      keys.Space = false;
      keys.ShiftLeft = false; keys.ShiftRight = false;
      keys.KeyR = false; keys.KeyJ = false; keys.KeyK = false;
      return input;
    }

    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
      lastTime = now;
      if (g && started && !paused && !dialogueQueue) {
        g.player.yaw = yaw;
        g.player.pitch = pitch;
        var input = currentInput();
        if (keys.KeyE) {
          keys.KeyE = false;
          var near = S.nearestInteraction(g);
          if (near) S.useInteraction(g, near.id, events);
        }
        S.updateGame(g, input, dt, events);
        handleEvents();
        telegraphs.forEach(function (t) { t.time -= dt; });
        telegraphs = telegraphs.filter(function (t) {
          if (t.time <= 0) { scene.remove(t.mesh); return false; }
          return true;
        });
        if (!telegraphs.length) show(el('attack-warning'), false);
        if (subtitleTimer > 0) {
          subtitleTimer -= dt;
          if (subtitleTimer <= 0) show(el('subtitle'), false);
        }
        if (shakeTime > 0) shakeTime -= dt;
      } else if (g) {
        currentInput();
      }
      if (g) {
        var p = g.player;
        var shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 0.08 : 0;
        var shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 0.08 : 0;
        camera.position.set(p.x + shakeX, p.y + S.C.playerEye + shakeY, p.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
        lantern.position.set(p.x, p.y + 1.4, p.z);
        syncDynamic();
        updateHud();
      }
      renderer.render(scene, camera);
    }

    /* Entrées. */
    root.addEventListener('keydown', function (e) {
      if (e.code === 'Escape') { togglePause(); return; }
      if (dialogueQueue && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); advanceDialogue(); return; }
      if (e.code === 'KeyM') {
        options.sound = !options.sound;
        try { root.localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)); } catch (err) { /* stockage indisponible */ }
        pushSubtitle(options.sound ? 'Son activé.' : 'Son coupé.');
        return;
      }
      keys[e.code] = true;
    });
    root.addEventListener('keyup', function (e) { keys[e.code] = false; });
    root.addEventListener('mousemove', function (e) {
      if (document.pointerLockElement !== renderer.domElement) return;
      yaw -= e.movementX * 0.0022;
      pitch = S.clamp(pitch - e.movementY * 0.0022, -1.2, 1.2);
    });
    renderer.domElement.addEventListener('mousedown', function (e) {
      ensureAudio();
      if (document.pointerLockElement !== renderer.domElement) { requestControl(); return; }
      if (e.button === 0) mouseAttack = true;
      if (e.button === 2) mouseCounter = true;
    });
    renderer.domElement.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('pointerlockchange', function () {
      if (started && !document.pointerLockElement && !dialogueQueue && !paused) togglePause(true);
    });

    el('new-game').addEventListener('click', function () { startGame(false); });
    el('continue-game').addEventListener('click', function () { startGame(true); });
    el('resume-game').addEventListener('click', function () { togglePause(false); });
    el('save-game').addEventListener('click', save);
    el('return-menu').addEventListener('click', function () {
      save();
      paused = true;
      started = false;
      show(el('pause-screen'), false);
      show(el('menu-screen'), true);
      show(el('hud'), false);
      refreshContinue();
    });
    el('close-dialogue').addEventListener('click', advanceDialogue);
    el('toggle-assist').addEventListener('click', function () {
      options.assist = !options.assist;
      if (g) g.options.assist = options.assist;
      el('toggle-assist').setAttribute('aria-pressed', String(options.assist));
      el('toggle-assist').querySelector('.state').textContent = options.assist ? 'OUI' : 'NON';
      try { root.localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)); } catch (err) { /* stockage indisponible */ }
    });
    el('toggle-sound').addEventListener('click', function () {
      options.sound = !options.sound;
      el('toggle-sound').setAttribute('aria-pressed', String(options.sound));
      el('toggle-sound').querySelector('.state').textContent = options.sound ? 'OUI' : 'NON';
      try { root.localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)); } catch (err) { /* stockage indisponible */ }
    });

    text('menu-kicker', world.title);
    text('pause-note', 'Slice 3 greybox provisoire : géométrie et valeurs de travail à valider. Aucun kill requis. PC clavier/souris ; tactile non inclus dans cette slice. Rendu navigateur, équilibrage et durée restent à playtester.');
    el('toggle-assist').setAttribute('aria-pressed', String(options.assist));
    el('toggle-assist').querySelector('.state').textContent = options.assist ? 'OUI' : 'NON';
    el('toggle-sound').setAttribute('aria-pressed', String(options.sound));
    el('toggle-sound').querySelector('.state').textContent = options.sound ? 'OUI' : 'NON';

    buildStatic();
    refreshContinue();
    requestAnimationFrame(frame);

    return {
      getGame: function () { return g; },
      startGame: startGame,
      save: save
    };
  }

  root.GalliaSlice3Render = { boot: boot, SAVE_KEY: SAVE_KEY, OPTIONS_KEY: OPTIONS_KEY };
})(typeof globalThis !== 'undefined' ? globalThis : this);
