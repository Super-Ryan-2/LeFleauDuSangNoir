/*
 * Runtime Three.js des missions 3 et 4. Rendu greybox 480 × 270, palette du
 * manifeste, PC clavier/souris. Aucun asset raster, aucune voix et aucun FPS.
 * Le navigateur, WebGL, l'audio perçu et les performances ne sont pas validés
 * par ce fichier. Les options pures sont dans slice3-settings.js.
 */
(function (root) {
  'use strict';

  var S = root.GalliaSlice3;
  var Settings = root.GalliaSlice3Settings;
  var SAVE_KEY = 'gallia.slice3.save.v2';
  var SAVE_SLOT_KEYS = { 3: 'gallia.slice3.save.v2.m3', 4: 'gallia.slice3.save.v2.m4' };
  var OPTIONS_KEY = 'gallia.slice3.options.v3';
  var LEGACY_OPTIONS_KEYS = ['gallia.slice3.options.v2', 'gallia.slice3.options.v1'];
  var COLORS = {
    sentinelle: '#646b6a', traqueur: '#38453d', choriste: '#6f5040', veine: '#000000',
    rodeur: '#293330', colosse: '#454c52', gardien: '#303741', boucher: '#58483a',
    chain: '#747875', eye: '#d2d0d0', counter: '#d2d0d0', dodge: '#c84c1d',
    black: '#000000', marker: '#90827e', pantin: '#000000', rovan: '#d2d0d0', sword: '#afafb5'
  };
  var RELIC_LABELS = {
    'coeur-de-cendre': 'Cœur de cendre', 'poumon-de-cire': 'Poumon de cire',
    'oeil-de-basalte': 'Œil de basalte', 'noeud-de-chair': 'Nœud de chair'
  };
  var ACTION_LABELS = {
    forward: 'Avancer', back: 'Reculer', left: 'Gauche', right: 'Droite', jump: 'Saut',
    dash: 'Dash', interact: 'Interagir', heal: 'Soin', attack: 'Épée (alternative clavier)',
    counter: 'Contre (alternative clavier)', journal: 'Journal'
  };

  function el(id) { return document.getElementById(id); }
  function show(node, visible) { if (node) node.classList.toggle('hidden', !visible); }
  function text(id, value) { var node = el(id); if (node) node.textContent = value; }
  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }

  function boot(world) {
    if (!S || !Settings) throw new Error('Noyau ou options de la slice 3 absents.');
    var options = Settings.normalizeOptions(null);
    try {
      var rawOptions = storageGet(OPTIONS_KEY);
      if (!rawOptions) {
        for (var legacyIndex = 0; legacyIndex < LEGACY_OPTIONS_KEYS.length && !rawOptions; legacyIndex += 1) {
          rawOptions = storageGet(LEGACY_OPTIONS_KEYS[legacyIndex]);
        }
      }
      if (rawOptions) options = Settings.normalizeOptions(JSON.parse(rawOptions));
    } catch (error) { options = Settings.normalizeOptions(null); }

    var g = null;
    var paused = true;
    var started = false;
    var activeDialogue = null;
    var pendingDialogues = [];
    var pendingCompletion = null;
    var completionOpen = false;
    var settingsOpen = false;
    var settingsReturn = 'menu';
    var journalOpen = false;
    var remappingAction = null;
    var subtitleTimer = 0;
    var events = [];
    var dynamic = { enemies: {}, bosses: {}, chains: {}, breakables: {}, pantins: {}, props: {}, fireZones: {} };
    var telegraphs = [];
    var shakeTime = 0;
    var audioCtx = null;
    var lastTime = 0;
    var yaw = 0, pitch = 0;
    var keys = {};
    var pressed = {};
    var mouseAttack = false, mouseCounter = false;
    var lanternOn = true;
    var invalidSaveFound = false;
    var damageIndicatorTimer = 0;
    var healFlashTimer = 0;
    var audioActive = false;
    var audio = root.GalliaSlice3Audio ? root.GalliaSlice3Audio.create(world.mission, function () {
      return options;
    }, function (game) {
      return S.surfaceAt(game);
    }) : null;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false });
    } catch (error) {
      show(el('menu-screen'), false);
      show(el('fatal'), true);
      text('fatal', 'WebGL ne peut pas démarrer : ' + error.message + '. Utilisez un navigateur PC avec WebGL activé.');
      return null;
    }
    renderer.setPixelRatio(1);
    renderer.setSize(480, 270, false);
    renderer.domElement.id = 'game-canvas';
    el('viewport').appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    scene.background = new THREE.Color('#050811');
    scene.fog = new THREE.Fog('#050811', 12, 46);
    var camera = new THREE.PerspectiveCamera(options.fov, 480 / 270, 0.1, 120);
    scene.add(new THREE.AmbientLight('#646b6a', 0.55));
    var moon = new THREE.DirectionalLight('#afafb5', 0.5);
    moon.position.set(6, 12, 4);
    scene.add(moon);
    var lantern = new THREE.PointLight('#ffb34d', 1.1, 18);
    scene.add(lantern);

    function mat(color, basic) {
      return basic ? new THREE.MeshBasicMaterial({ color: color }) : new THREE.MeshLambertMaterial({ color: color });
    }
    function box(w, h, d, color, x, y, z, basic) {
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, basic));
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    }
    function disposeObject(object) {
      if (!object) return;
      scene.remove(object);
      if (object.traverse) {
        object.traverse(function (child) {
          if (child.geometry && child.geometry.dispose) child.geometry.dispose();
          if (child.material) {
            var materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach(function (material) { if (material.dispose) material.dispose(); });
          }
        });
      }
    }
    function initialPosition(def) {
      var pos = typeof def.position === 'function' ? def.position(g) : def;
      return { x: finite(pos.x) ? pos.x : 0, y: finite(pos.y) ? pos.y : 0, z: finite(pos.z) ? pos.z : 0 };
    }

    function buildDefaultGround() {
      /* Le sol par défaut est découpé aux frontières des zones qui le masquent.
       * Les cellules de rivière portent le même drapeau que les collisions et
       * disparaissent donc lorsque la vanne draine le lit. */
      var bounds = world.bounds;
      if (!bounds) return;
      var defaultY = world.defaultGroundY === undefined ? 0 : world.defaultGroundY;
      var xs = [bounds.minX, bounds.maxX], zs = [bounds.minZ, bounds.maxZ];
      (world.groundZones || []).forEach(function (r) {
        xs.push(S.clamp(r.x - r.w / 2, bounds.minX, bounds.maxX), S.clamp(r.x + r.w / 2, bounds.minX, bounds.maxX));
        zs.push(S.clamp(r.z - r.d / 2, bounds.minZ, bounds.maxZ), S.clamp(r.z + r.d / 2, bounds.minZ, bounds.maxZ));
      });
      function values(list) {
        return list.sort(function (a, b) { return a - b; }).filter(function (value, index, array) {
          return index === 0 || Math.abs(value - array[index - 1]) > 0.0001;
        });
      }
      xs = values(xs); zs = values(zs);
      var index = 0;
      for (var ix = 0; ix < xs.length - 1; ix += 1) {
        for (var iz = 0; iz < zs.length - 1; iz += 1) {
          var x0 = xs[ix], x1 = xs[ix + 1], z0 = zs[iz], z1 = zs[iz + 1];
          if (x1 - x0 < 0.0001 || z1 - z0 < 0.0001) continue;
          var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          var covering = (world.groundZones || []).filter(function (r) { return S.insideRect(cx, cz, r); });
          var suppressed = covering.some(function (r) { return !!r.suppressDefault; });
          var flatCover = covering.some(function (r) {
            var y2 = r.y2 === undefined ? r.y : r.y2;
            return !r.suppressDefault && !r.suppressDefaultByFlag &&
              Math.abs(r.y - defaultY) < 0.0001 && Math.abs(y2 - defaultY) < 0.0001;
          });
          if (suppressed || flatCover) continue;
          var flagZone = covering.filter(function (r) { return !!r.suppressDefaultByFlag; })[0];
          var def = flagZone ? { disabledByFlag: flagZone.suppressDefaultByFlag } : {};
          var mesh = box(x1 - x0, 0.3, z1 - z0, world.groundColor || '#23232a', cx, defaultY - 0.15, cz);
          mesh.name = 'default-ground-' + index;
          dynamic.props['default-ground-' + index] = { mesh: mesh, def: def, offsetY: 0 };
          index += 1;
        }
      }
    }

    function buildStatic() {
      buildDefaultGround();
      (world.colliders || []).forEach(function (c, i) {
        if (c.skipRender) return;
        var y0 = c.y0 || 0;
        var mesh = box(c.w, c.y1 - y0, c.d, c.color || '#303741', c.x, (y0 + c.y1) / 2, c.z);
        mesh.name = 'collider-' + i;
        dynamic.props['collider-' + i] = { mesh: mesh, def: c, offsetY: 0 };
      });
      (world.platforms || []).forEach(function (p, i) {
        var mesh = box(p.w, 0.3, p.d, p.color || '#383d46', p.x, p.y - 0.15, p.z);
        mesh.name = 'platform-' + i;
        mesh.visible = S.flagAllows({ flags: {} }, p);
        dynamic.props['platform-' + i] = { mesh: mesh, def: p, offsetY: -0.15 };
      });
      (world.groundZones || []).forEach(function (r, i) {
        var y2 = r.y2 === undefined ? r.y : r.y2;
        var rampZ = r.rampAxis === 'z' && y2 !== r.y;
        var rampX = r.rampAxis === 'x' && y2 !== r.y;
        var renderW = rampX ? Math.hypot(r.w, y2 - r.y) : r.w;
        var renderD = rampZ ? Math.hypot(r.d, y2 - r.y) : r.d;
        var mesh = box(renderW, 0.3, renderD, r.color || '#383d46', r.x, (r.y + y2) / 2 - 0.15, r.z);
        if (rampZ) {
          var angleZ = Math.atan2(y2 - r.y, r.d);
          mesh.rotation.x = r.rampReverse ? angleZ : -angleZ;
        }
        if (rampX) {
          var angleX = Math.atan2(y2 - r.y, r.w);
          mesh.rotation.z = r.rampReverse ? -angleX : angleX;
        }
        mesh.name = 'ground-' + i;
        dynamic.props['ground-' + i] = { mesh: mesh, def: r, offsetY: 0 };
      });
      (world.fireZones || []).forEach(function (z, i) {
        var material = new THREE.MeshBasicMaterial({ color: '#c84c1d', transparent: true, opacity: 0.35, side: THREE.DoubleSide });
        var mesh = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.08, z.d), material);
        mesh.position.set(z.x, (z.y || 0) + 0.04, z.z);
        mesh.visible = false;
        scene.add(mesh);
        dynamic.fireZones[z.id || ('feu-' + i)] = { mesh: mesh, def: z };
      });
      (world.props || []).forEach(function (p, i) {
        if (p.kind === 'barricade' || p.kind === 'pantin') return;
        var pos = initialPosition(p);
        var x = pos.x, y = pos.y, z = pos.z;
        var mesh;
        if (p.kind === 'water') {
          mesh = box(p.w, 0.05, p.d, p.color, x, y + 0.02, z, true);
        } else if (p.kind === 'fire') {
          mesh = box(0.6, 0.9, 0.6, p.color, x, y + 0.45, z, true);
        } else if (p.kind === 'fresco' || p.kind === 'inscription' || p.kind === 'archive') {
          mesh = box(1.6, 1.8, 0.2, p.color, x, y + 1, z);
        } else if (p.kind === 'lock') {
          mesh = box(0.5, 0.5, 0.5, p.color, x, y + 1.6, z, true);
        } else if (p.kind === 'altar' || p.kind === 'citerne' || p.kind === 'fountain') {
          mesh = box(2, 1, 2, p.color, x, y + 0.5, z);
        } else if (p.kind === 'bell') {
          mesh = box(0.8, 0.8, 0.8, p.color, x, y + 2.4, z);
        } else if (p.kind === 'rovan') {
          mesh = new THREE.Group();
          var body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 0.5), mat(COLORS.rovan));
          body.position.y = 0.675;
          mesh.add(body);
          var head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), mat('#afafb5'));
          head.position.y = 1.58;
          mesh.add(head);
          mesh.position.set(x, y, z);
          scene.add(mesh);
        } else if (p.kind === 'croc') {
          mesh = box(0.3, 1.6, 0.3, p.color, x, y + 2.4, z);
        } else if (p.kind === 'poster') {
          mesh = box(0.9, 1.2, 0.1, p.color, x, y + 1.6, z);
        } else if (p.kind === 'valve') {
          mesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 16), mat(p.color));
          mesh.position.set(x, y + 1.1, z);
          scene.add(mesh);
        } else if (p.kind === 'key') {
          mesh = box(0.8, 0.15, 0.15, p.color, x, y + 1, z, true);
        } else if (p.kind === 'fiole') {
          mesh = box(0.35, 0.7, 0.35, p.color, x, y + 0.35, z, true);
        } else if (p.kind === 'sanctuary-ring') {
          mesh = box(p.w, 0.05, p.d, p.color, x, y + 0.01, z);
        } else {
          mesh = box(1, 2, 1, p.color || '#293039', x, y + 1, z);
        }
        mesh.name = 'prop-' + i;
        mesh.visible = S.flagAllows({ flags: {} }, p);
        dynamic.props['prop-' + i] = { mesh: mesh, def: p, offsetY: mesh.position.y - y };
      });
      (world.interactions || []).forEach(function (it) {
        var pos = initialPosition(it);
        var ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.6, 16),
          new THREE.MeshBasicMaterial({ color: COLORS.marker, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, pos.y + 0.05, pos.z);
        ring.visible = false;
        scene.add(ring);
        dynamic.props['it-' + it.id] = { mesh: ring, def: it, offsetY: 0.05 };
      });
    }

    function enemyMesh(e) {
      var group = new THREE.Group();
      var h = e.type === 'sentinelle' ? 2 : (e.type === 'traqueur' ? 1.2 : (e.type === 'colosse' ? 2.8 : 1.8));
      var width = e.type === 'colosse' ? 1.8 : 0.8;
      var body = new THREE.Mesh(new THREE.BoxGeometry(width, h, e.type === 'colosse' ? 1.4 : 0.6), mat(COLORS[e.type] || '#646b6a'));
      body.position.y = h / 2;
      group.add(body);
      if (e.type === 'sentinelle') {
        var shield = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.15), mat('#afafb5'));
        shield.position.set(0, 1.1, -0.5);
        group.add(shield);
      }
      if (e.type === 'choriste') {
        var halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 12), mat('#90827e'));
        halo.position.y = 1.8;
        group.add(halo);
      }
      if (e.tutorial) {
        var ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 16), new THREE.MeshBasicMaterial({ color: COLORS.counter, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.06;
        group.add(ring);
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
        var red = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.1), mat('#7e2d18'));
        red.position.set(-0.5, 2.2, -0.85);
        red.name = 'face-red';
        group.add(red);
        var metal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.1), mat('#646b6a'));
        metal.position.set(0.5, 2.2, -0.85);
        metal.name = 'face-metal';
        group.add(metal);
        var eye = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.2), mat(COLORS.eye, true));
        eye.position.set(0, 1.4, -0.9);
        eye.name = 'eye';
        group.add(eye);
      } else {
        var body2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 1.6), mat(COLORS.boucher));
        body2.position.y = 1.3;
        group.add(body2);
        var cleaver = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 0.15), mat('#afafb5'));
        cleaver.position.set(1.4, 1.8, 0);
        group.add(cleaver);
        var node = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.2), mat(COLORS.black, true));
        node.position.set(0, 1.5, -0.9);
        node.name = 'node';
        group.add(node);
      }
      scene.add(group);
      return group;
    }

    function syncDynamic() {
      if (!g) return;
      Object.keys(dynamic.enemies).forEach(function (id) {
        if (!g.enemies.some(function (e) { return e.id === id; })) dynamic.enemies[id].visible = false;
      });
      Object.keys(dynamic.bosses).forEach(function (id) {
        if (!g.bosses.some(function (b) { return b.id === id; })) dynamic.bosses[id].visible = false;
      });
      g.enemies.forEach(function (e) {
        if (!dynamic.enemies[e.id]) dynamic.enemies[e.id] = enemyMesh(e);
        var mesh = dynamic.enemies[e.id];
        mesh.visible = !e.dead;
        mesh.position.set(e.x, e.y || 0, e.z);
        mesh.rotation.y = e.yaw || 0;
        mesh.rotation.z = e.stagger > 0 ? 0.25 : 0;
      });
      g.bosses.forEach(function (b) {
        if (!dynamic.bosses[b.id]) dynamic.bosses[b.id] = bossMesh(b);
        var mesh = dynamic.bosses[b.id];
        mesh.visible = !b.dead && !b.dormant;
        mesh.position.set(b.x, b.y || 0, b.z);
        mesh.rotation.y = b.yaw || 0;
        var eye = mesh.getObjectByName('eye');
        if (eye) eye.visible = !!b.eyeExposed;
        var node = mesh.getObjectByName('node');
        if (node) node.visible = !!b.nodeExposed;
        var activeFace = b.state === 'windup' && b.attack ? b.attack.face : null;
        var redFace = mesh.getObjectByName('face-red');
        var metalFace = mesh.getObjectByName('face-metal');
        if (redFace) redFace.material.color.set(activeFace === 'red' ? '#f07d28' : '#7e2d18');
        if (metalFace) metalFace.material.color.set(activeFace === 'metal' ? '#d2d0d0' : '#646b6a');
        (b.chains || []).forEach(function (chain) {
          var key = b.id + '-' + chain.id;
          if (!dynamic.chains[key]) dynamic.chains[key] = box(0.25, 0.25, 0.25, COLORS.chain, chain.x, 1.2, chain.z, true);
          var chainMesh = dynamic.chains[key];
          chainMesh.visible = !chain.broken && !b.dead && !b.dormant;
          chainMesh.position.set(chain.x, (chain.y || 0) + 1.2, chain.z);
        });
      });
      Object.keys(dynamic.breakables).forEach(function (id) {
        if (!g.breakables.some(function (b) { return b.id === id; })) dynamic.breakables[id].visible = false;
      });
      g.breakables.forEach(function (b) {
        if (!dynamic.breakables[b.id]) {
          dynamic.breakables[b.id] = box(b.w || 2, 2, b.d || 1, b.color || '#58483a', b.x, (b.y || 0) + 1, b.z);
        }
        dynamic.breakables[b.id].visible = !b.broken;
        dynamic.breakables[b.id].position.set(b.x, (b.y || 0) + 1, b.z);
      });
      Object.keys(dynamic.pantins).forEach(function (id) {
        if (!g.pantins.some(function (p) { return p.id === id; })) dynamic.pantins[id].visible = false;
      });
      g.pantins.forEach(function (p) {
        if (!dynamic.pantins[p.id]) dynamic.pantins[p.id] = box(0.6, 1.7, 0.4, COLORS.pantin, p.x, (p.y || 0) + 0.85, p.z);
        dynamic.pantins[p.id].visible = true;
        dynamic.pantins[p.id].position.set(p.x, (p.y || 0) + 0.85, p.z);
      });

      var near = paused || activeDialogue || settingsOpen || journalOpen || completionOpen ? null : S.nearestInteraction(g);
      Object.keys(dynamic.props).forEach(function (key) {
        var entry = dynamic.props[key];
        var def = entry.def;
        var mesh = entry.mesh;
        mesh.visible = S.flagAllows(g.world, def);
        if (def.flag && (def.kind === 'lock' || def.kind === 'bell' || def.kind === 'barricade')) {
          mesh.visible = mesh.visible && !g.flags[def.flag];
        }
        if (typeof def.position === 'function') {
          var pos = S.interactionPosition(g, def);
          mesh.position.set(pos.x, (pos.y || 0) + (entry.offsetY || 0), pos.z);
        }
        if (key.indexOf('it-') === 0) {
          mesh.visible = !!near && near.id === def.id && mesh.visible;
        }
        if (def.kind === 'rovan') {
          mesh.visible = mesh.visible && !g.flags.rovanDone && (!!g.rovan.available || !!g.flags.rovanTalking);
        }
        if (def.kind === 'fountain') {
          mesh.material.color.set(g.flags.rite ? '#646b6a' : '#000000');
        }
        if (def.kind === 'valve') mesh.rotation.z = g.flags.valveOpen ? Math.PI / 2 : 0;
        if (def.kind === 'croc') {
          var crocBoss = g.bosses.filter(function (b) { return b.type === 'boucher'; })[0];
          mesh.position.y = (def.y || 0) + (crocBoss && crocBoss.phase >= 2 ? 0.8 : 2.4);
        }
        if (def.phase) {
          var phaseBoss = g.bosses.filter(function (b) { return b.type === 'boucher'; })[0];
          mesh.visible = mesh.visible && !!phaseBoss && !phaseBoss.dormant && phaseBoss.phase >= def.phase && !phaseBoss.dead;
        }
      });
      Object.keys(dynamic.fireZones).forEach(function (id) {
        var entry = dynamic.fireZones[id];
        var zone = g.fireZones.filter(function (z) { return z.id === id; })[0];
        entry.mesh.visible = !!zone && zone.state !== 'idle';
        if (zone) {
          entry.mesh.material.color.set(zone.state === 'active' ? '#f07d28' : '#c84c1d');
          entry.mesh.material.opacity = zone.state === 'active' ? 0.85 : 0.35;
          entry.mesh.position.set(zone.x, zone.y + 0.04, zone.z);
        }
      });
    }

    function ensureAudio() {
      if (audio) {
        audio.ensure();
        audio.setOptions();
        return;
      }
      if (!audioCtx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }
    function tone(freq, duration, type, gain, delay, position, family) {
      if (audio) { audio.tone(freq, duration, type, gain, delay, position, family); return; }
      if (!options.sound || !audioCtx) return;
      var oscillator = audioCtx.createOscillator();
      var gainNode = audioCtx.createGain();
      var startAt = audioCtx.currentTime + (delay || 0);
      oscillator.type = type || 'square';
      oscillator.frequency.value = freq;
      gainNode.gain.value = gain === undefined ? 0.05 : gain;
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration);
    }
    function noise(duration, gain, delay, position, family, frequency) {
      if (audio) { audio.noise(duration, gain, delay, position, family, frequency); return; }
      if (!options.sound || !audioCtx) return;
      var length = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
      var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      var source = audioCtx.createBufferSource();
      var gainNode = audioCtx.createGain();
      gainNode.gain.value = gain || 0.08;
      source.buffer = buffer;
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      source.start();
    }

    function clearTelegraphs() {
      telegraphs.forEach(function (t) { disposeObject(t.mesh); });
      telegraphs = [];
      show(el('attack-warning'), false);
    }
    function removeTelegraphAt(index) {
      disposeObject(telegraphs[index].mesh);
      telegraphs.splice(index, 1);
    }
    function lineMesh(attack, origin, color) {
      var dir = attack.dir || S.norm(g.player.x - origin.x, g.player.z - origin.z);
      var length = attack.length || 8;
      var width = attack.width || 1;
      var perp = { x: -dir.z, z: dir.x };
      var y = origin.y + 0.07;
      var points = [
        { x: origin.x - perp.x * width / 2, z: origin.z - perp.z * width / 2 },
        { x: origin.x + perp.x * width / 2, z: origin.z + perp.z * width / 2 },
        { x: origin.x + dir.x * length + perp.x * width / 2, z: origin.z + dir.z * length + perp.z * width / 2 },
        { x: origin.x + dir.x * length - perp.x * width / 2, z: origin.z + dir.z * length - perp.z * width / 2 }
      ];
      var vertices = new Float32Array([
        points[0].x, y, points[0].z, points[1].x, y, points[1].z,
        points[2].x, y, points[2].z, points[3].x, y, points[3].z
      ]);
      var geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      var mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
      scene.add(mesh);
      return mesh;
    }
    function addTelegraph(source, attack, windup) {
      if (!attack) return;
      for (var i = telegraphs.length - 1; i >= 0; i--) {
        if (telegraphs[i].sourceId === source.id) removeTelegraphAt(i);
      }
      var color = attack.signal === 'counter' ? COLORS.counter : COLORS.dodge;
      var origin = {
        x: finite(attack.originX) ? attack.originX : source.x,
        y: finite(attack.originY) ? attack.originY : (source.y || 0),
        z: finite(attack.originZ) ? attack.originZ : source.z
      };
      var mesh;
      if (attack.shape === 'line') {
        mesh = lineMesh(attack, origin, color);
      } else {
        var radius = attack.shape === 'ring' ? attack.radius : (attack.shape === 'zone' ? attack.radius : (attack.range || 2));
        var point = attack.shape === 'zone' && attack.point ? attack.point : origin;
        mesh = new THREE.Mesh(
          new THREE.RingGeometry(Math.max(0.05, radius * 0.8), radius, 24),
          new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide })
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(point.x, (finite(point.y) ? point.y : origin.y) + 0.07, point.z);
        scene.add(mesh);
      }
      telegraphs.push({ mesh: mesh, time: windup, attack: attack, sourceId: source.id });
      updateWarning();
      if (audio) audio.telegraph(attack.signal, source, attack);
      else if (source.type === 'gardien' && attack.face === 'metal') {
        /* Repli sans le module : deux cliquetis, la feinte change seulement
         * leur rythme. Le module principal spatialise et atténue le mix. */
        tone(1320, 0.045, 'square', 0.045, 0);
        tone(1320, 0.045, 'square', 0.045, attack.feint ? 0.18 : 0.09);
      } else if (attack.signal === 'counter') tone(880, 0.08, 'square', 0.04);
      else tone(180, 0.12, 'sawtooth', 0.05);
    }
    function updateWarning() {
      if (!telegraphs.length) {
        show(el('attack-warning'), false);
        return;
      }
      var attack = telegraphs[telegraphs.length - 1].attack;
      var action;
      if (attack.signal === 'counter') {
        action = 'SIGNAL BLANC · CONTRER : clic droit ou ' + Settings.bindingLabel(options.bindings.counter);
      } else if (attack.avoidJump === 'double') {
        action = 'SIGNAL ROUGE · DOUBLE SAUT OU DASH';
      } else {
        action = 'SIGNAL ROUGE · DASH OU SORTIR DE LA ZONE';
      }
      var shape = attack.shape === 'ring' ? 'ANNEAU' : (attack.shape === 'line' ? 'LIGNE' : (attack.shape === 'zone' ? 'ZONE D’IMPACT' : 'COUP RAPPROCHÉ'));
      text('attack-warning', action + ' · ' + shape);
      show(el('attack-warning'), true);
    }
    function findSource(id) {
      if (!g) return null;
      var pools = [g.enemies, g.bosses, g.breakables, g.pantins, g.anchors];
      for (var i = 0; i < pools.length; i += 1) {
        var found = (pools[i] || []).filter(function (entry) { return entry.id === id; })[0];
        if (found) return found;
      }
      var chain = null;
      (g.bosses || []).forEach(function (boss) {
        chain = chain || (boss.chains || []).filter(function (entry) { return entry.id === id; })[0];
      });
      return chain || null;
    }

    function pushSubtitle(value) {
      if (!options.subtitles) return;
      text('subtitle', value);
      show(el('subtitle'), true);
      subtitleTimer = 4.5;
    }
    function showDamageIndicator(ev) {
      var node = el('damage-indicator');
      if (!node || !finite(ev.originX) || !finite(ev.originZ) || !g) return;
      var dx = ev.originX - g.player.x, dz = ev.originZ - g.player.z;
      var f = S.forward(yaw);
      var right = { x: -f.z, z: f.x };
      var frontDot = dx * f.x + dz * f.z;
      var rightDot = dx * right.x + dz * right.z;
      var angle = Math.atan2(rightDot, frontDot);
      node.style.transform = 'translate(-50%, -50%) rotate(' + angle + 'rad) translateY(-72px)';
      show(node, true);
      damageIndicatorTimer = 0.75;
    }
    function dialogueRequest(id, completionId) { return { id: id, completionId: completionId || id }; }
    function activateDialogue(request) {
      var source = (world.dialogues || {})[request.id];
      var pages = typeof source === 'function' ? source(g) : source;
      if (!Array.isArray(pages) || !pages.length) return false;
      activeDialogue = { id: request.id, completionId: request.completionId || request.id, pages: pages, index: 0 };
      renderDialoguePage();
      show(el('dialogue'), true);
      if (document.pointerLockElement) document.exitPointerLock();
      return true;
    }
    function queueDialogue(id, completionId) {
      var request = dialogueRequest(id, completionId);
      if (activeDialogue || pendingDialogues.length) pendingDialogues.push(request);
      else activateDialogue(request);
    }
    function renderDialoguePage() {
      if (!activeDialogue) return;
      var page = activeDialogue.pages[activeDialogue.index];
      text('dialogue-title', page.speaker || world.title);
      text('dialogue-text', page.text);
      show(el('dialogue-provisional'), !!page.provisional);
      var choices = (world.dialogueChoices || {})[activeDialogue.id];
      var last = activeDialogue.index === activeDialogue.pages.length - 1;
      var choiceBox = el('dialogue-choices');
      choiceBox.innerHTML = '';
      show(el('close-dialogue'), !(last && choices));
      text('close-dialogue', last ? 'Fermer [' + Settings.bindingLabel(options.bindings.interact) + ']' : 'Continuer [' + Settings.bindingLabel(options.bindings.interact) + ']');
      if (last && choices) {
        choices.forEach(function (choice) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'text-button';
          button.textContent = choice.label;
          button.onclick = function () { chooseDialogue(choice); };
          choiceBox.appendChild(button);
        });
        if (choiceBox.children.length) choiceBox.children[0].focus();
      }
    }
    function chooseDialogue(choice) {
      if (!activeDialogue) return;
      if (choice.dialogue) {
        var next = dialogueRequest(choice.dialogue, activeDialogue.completionId);
        activeDialogue = null;
        activateDialogue(next);
      } else closeDialogue();
    }
    function closeDialogue() {
      if (!activeDialogue) return;
      var finishedId = activeDialogue.completionId;
      activeDialogue = null;
      show(el('dialogue'), false);
      show(el('dialogue-provisional'), false);
      if (finishedId && g) S.finishDialogue(g, finishedId, events);
      handleEvents();
      if (!activeDialogue && pendingDialogues.length) activateDialogue(pendingDialogues.shift());
      if (!activeDialogue) {
        maybeShowCompletion();
        if (!completionOpen && started && !paused) requestControl();
      }
    }
    function advanceDialogue() {
      if (!activeDialogue) return;
      if (activeDialogue.index < activeDialogue.pages.length - 1) {
        activeDialogue.index += 1;
        renderDialoguePage();
      } else if (!(world.dialogueChoices || {})[activeDialogue.id]) closeDialogue();
    }
    function maybeShowCompletion() {
      if (pendingCompletion === null || activeDialogue || pendingDialogues.length || completionOpen) return;
      completionOpen = true;
      var mission = pendingCompletion;
      text('completion-title', 'Mission ' + mission + ' · sortie atteinte');
      text('completion-text', 'Le parcours greybox est terminé logiciellement. Les validations navigateur, WebGL, audio, performance, confort et le test narratif externe restent requises avant de déclarer la mission terminée selon les huit critères canoniques.');
      show(el('completion-screen'), true);
      if (document.pointerLockElement) document.exitPointerLock();
    }

    function handleEvent(ev) {
      if (ev.type === 'subtitle') pushSubtitle(ev.text);
      else if (ev.type === 'dialogue') queueDialogue(ev.id);
      else if (ev.type === 'telegraph') {
        var source = findSource(ev.id);
        if (source) addTelegraph(source, ev.attackData || source.attack, ev.windup);
      } else if (ev.type === 'strike') {
        /* Le balayage est audible même dans le vide, l'impact ne l'est que
         * si la frappe touche réellement une cible. */
        tone(ev.kind === 'counterAttack' ? 660 : 320, 0.06, 'square', 0.018);
        if (ev.hits > 0) {
          noise(0.12, 0.035);
          tone(ev.kind === 'counterAttack' ? 660 : 320, 0.08, 'square', 0.04);
        }
      } else if (ev.type === 'enemyHit' || ev.type === 'bossHit' || ev.type === 'chainHit' || ev.type === 'anchorHit' || ev.type === 'pantinHit') {
        noise(0.08, 0.075, 0, findSource(ev.id));
      }
      else if (ev.type === 'counterSuccess') {
        tone(1040, 0.18, 'square', 0.07);
        tone(1560, 0.12, 'square', 0.04);
        pushSubtitle('Contre parfait.');
      } else if (ev.type === 'counterFail') tone(140, 0.15, 'sawtooth', 0.04);
      else if (ev.type === 'playerHit') {
        noise(0.2, 0.12, 0, { x: ev.originX, y: ev.originY, z: ev.originZ });
        showDamageIndicator(ev);
        if (options.shake) shakeTime = 0.25;
      } else if (ev.type === 'death') {
        pushSubtitle('Le Sang Noir vous reprend. Retour au checkpoint.');
        S.respawn(g, events);
        clearTelegraphs();
        save();
      } else if (ev.type === 'fallRecovered') pushSubtitle('La chute vous ramène au checkpoint, sans dégât.');
      else if (ev.type === 'bossDead') {
        pushSubtitle(ev.id === 'gardien' ? 'L’Œil de basalte est dans l’inventaire. Placez-le sur l’autel.' : 'Le Nœud de chair est dans l’inventaire. Apportez-le à la citerne.');
        tone(110, 1.2, 'sawtooth', 0.06);
        save();
      } else if (ev.type === 'bossAwake') {
        var boss = findSource(ev.id);
        if (boss) pushSubtitle(boss.name);
      } else if (ev.type === 'objective') {
        pushSubtitle('Objectif : ' + ev.label);
        save();
      } else if (ev.type === 'checkpoint') save();
      else if (ev.type === 'rite') save();
      else if (ev.type === 'eyeExposed') pushSubtitle('Les deux chaînes se brisent. L’Œil est exposé : dégâts doublés pendant 6 secondes.');
      else if (ev.type === 'nodeExposed') pushSubtitle('Le Nœud de chair est exposé pendant 6 secondes : dégâts doublés.');
      else if (ev.type === 'nodeClosed') pushSubtitle('Le Nœud de chair n’est plus exposé.');
      else if (ev.type === 'chainBroken') pushSubtitle('Chaîne brisée.');
      else if (ev.type === 'breakableBroken') pushSubtitle('La barricade cède.');
      else if (ev.type === 'grabbed') pushSubtitle('Emprise : frappez deux fois avec des attaques légères pour briser l’ancrage.');
      else if (ev.type === 'grabEscaped') pushSubtitle('Ancrage brisé.');
      else if (ev.type === 'interactionRefused') {
        pushSubtitle(ev.reason === 'combat' ? 'Terminez l’attaque en cours avant de commencer cette conversation.' : (ev.reason === 'proximity' ? 'Rapprochez-vous et regardez l’élément à utiliser.' : 'Aucune action possible ici pour le moment.'));
      } else if (ev.type === 'tutorialCounterDone') pushSubtitle('Fenêtre de contre apprise.');
      else if (ev.type === 'healStart') tone(520, 0.2, 'sine', 0.03);
      else if (ev.type === 'healed') {
        tone(780, 0.2, 'sine', 0.04);
        show(el('heal-flash'), true);
        healFlashTimer = 0.45;
      }
      else if (ev.type === 'dash') noise(0.18, 0.04);
      else if (ev.type === 'rovanAvailable') pushSubtitle('Rovan est visible dans ce quartier. Il n’est pas une cible.');
      else if (ev.type === 'crocHit') pushSubtitle('Le croc arrête la charge. Le Nœud de chair est exposé.');
      else if (ev.type === 'fireActive') tone(90, 0.18, 'sawtooth', 0.04);
      else if (ev.type === 'missionComplete') {
        pendingCompletion = ev.mission;
        save();
      }
    }
    function handleEvents() {
      var guard = 0;
      while (events.length && guard < 6) {
        var batch = events;
        events = [];
        batch.forEach(handleEvent);
        guard += 1;
      }
      maybeShowCompletion();
    }

    function updateCompass() {
      var node = el('compass');
      if (!node) return;
      show(node, !!options.compass && !!g);
      if (!options.compass || !g) return;
      var p = g.player;
      var candidates = g.objectives.filter(function (o) {
        return !o.done && o.required !== false && (!o.requiresFlag || g.flags[o.requiresFlag]) && (world.objectiveTargets || {})[o.id];
      });
      if (!candidates.length) {
        text('compass', 'BOUSSOLE · Aucun objectif requis restant');
        return;
      }
      candidates.sort(function (a, b) {
        var ta = world.objectiveTargets[a.id], tb = world.objectiveTargets[b.id];
        return S.dist(p.x, p.z, ta.x, ta.z) - S.dist(p.x, p.z, tb.x, tb.z);
      });
      var objective = candidates[0];
      var target = world.objectiveTargets[objective.id];
      var dx = target.x - p.x, dz = target.z - p.z;
      var targetYaw = Math.atan2(-dx, -dz);
      var delta = targetYaw - yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      var arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'];
      var index = ((Math.round(delta / (Math.PI / 4)) % 8) + 8) % 8;
      text('compass', 'BOUSSOLE ' + arrows[index] + ' · ' + objective.label + ' · ' + Math.round(S.dist(p.x, p.z, target.x, target.z)) + ' m');
    }

    function updateHud() {
      if (!g) return;
      var p = g.player;
      text('hp-label', 'VIE ' + Math.max(0, Math.round(p.hp)) + ' / ' + p.maxHp + ' · FIOLES ' + p.fioles + ' / ' + p.maxFioles);
      var fill = el('hp-fill');
      if (fill) fill.style.width = Math.max(0, Math.min(100, p.hp / p.maxHp * 100)) + '%';
      var caps = [];
      if (p.caps.dash) caps.push('Dash');
      if (p.caps.doubleJump) caps.push('Double saut');
      if (p.caps.counter) caps.push('Contre');
      if (p.caps.combo) caps.push('Combo de Sang');
      if (p.caps.attackSpeed) caps.push('Vitesse d’attaque × 0,85 hors Combo');
      text('caps-label', caps.join(' · '));
      show(el('caps-label'), caps.length > 0);
      var relics = p.relics.map(function (id) { return RELIC_LABELS[id] || id; });
      text('relics-label', 'Reliques : ' + (relics.length ? relics.join(', ') : 'aucune'));
      var required = g.objectives.filter(function (o) { return o.required !== false && (!o.requiresFlag || g.flags[o.requiresFlag]); });
      var done = required.filter(function (o) { return o.done; }).length;
      var remaining = required.filter(function (o) { return !o.done; }).slice(0, 3).map(function (o) { return o.label; });
      var completeFlag = 'mission' + world.mission + 'Complete';
      var objectiveStatus = remaining.length ? ' · ' + remaining.join(' · ') : (g.flags[completeFlag] ? ' · Mission terminée' : ' · Sortie disponible');
      text('objective-label', 'OBJECTIFS REQUIS ' + done + '/' + required.length + objectiveStatus);
      show(el('objective-label'), options.objective);
      var boss = g.bosses.filter(function (b) { return !b.dead && !b.dormant && S.dist(p.x, p.z, b.x, b.z) < 18; })[0];
      show(el('boss-hud'), !!boss);
      if (boss) {
        var weak = boss.eyeExposed ? ' · ŒIL EXPOSÉ ' + Math.ceil(boss.doubleTimer) + ' s' : (boss.nodeExposed ? ' · NŒUD EXPOSÉ ' + Math.ceil(boss.windowTimer) + ' s' : '');
        text('boss-phase', boss.name + ' · PHASE ' + boss.phase + weak);
        var bossFill = el('boss-health-fill');
        if (bossFill) bossFill.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
      }
      var near = paused || activeDialogue || settingsOpen || journalOpen || completionOpen ? null : S.nearestInteraction(g);
      var prompt = '';
      if (near) {
        var handler = (world.handlers || {})[near.id];
        prompt = near.label + (handler && handler.available && !handler.available(g) ? ' (indisponible)' : '');
      }
      text('interaction-prompt', prompt);
      updateCompass();
    }

    function storageGet(key) { try { return root.localStorage.getItem(key); } catch (error) { return null; } }
    function storageSet(key, value) { try { root.localStorage.setItem(key, value); return true; } catch (error) { return false; } }
    function persistOptions() { storageSet(OPTIONS_KEY, JSON.stringify(options)); }

    function save(manual) {
      if (!g) return false;
      var serialized = JSON.stringify(S.serialize(g));
      var slotOk = storageSet(SAVE_SLOT_KEYS[world.mission], serialized);
      var sharedOk = storageSet(SAVE_KEY, serialized);
      var ok = slotOk && sharedOk;
      text('save-status', ok ? (manual ? 'Mission sauvegardée localement.' : 'Sauvegarde automatique.') : 'Sauvegarde locale indisponible.');
      refreshContinue();
      return ok;
    }
    function parseSave(key) {
      var raw = storageGet(key);
      if (!raw) return null;
      try {
        var data = JSON.parse(raw);
        return data && typeof data === 'object' ? data : null;
      } catch (error) {
        invalidSaveFound = true;
        return null;
      }
    }
    function worldForMission(mission) {
      if (mission === 3) return root.GalliaMission3World;
      if (mission === 4 && world.mission === 4) return world;
      return null;
    }
    function validatedSave(key, allowedMission) {
      var data = parseSave(key);
      if (!data) return null;
      if (allowedMission && data.mission !== allowedMission) return null;
      var sourceWorld = worldForMission(data.mission);
      if (!sourceWorld) return null;
      if (!S.validateSave(data, sourceWorld)) {
        invalidSaveFound = true;
        return null;
      }
      return data;
    }
    function readSave() {
      invalidSaveFound = false;
      var own = validatedSave(SAVE_SLOT_KEYS[world.mission], world.mission);
      var shared = validatedSave(SAVE_KEY, null);
      if (shared && !storageGet(SAVE_SLOT_KEYS[shared.mission])) {
        /* Migration seulement après validation complète du monde source. */
        storageSet(SAVE_SLOT_KEYS[shared.mission], JSON.stringify(shared));
      }
      if (own) return own;
      if (shared && (shared.mission === world.mission || (world.mission === 4 && shared.mission === 3))) return shared;
      if (world.mission === 4) return validatedSave(SAVE_SLOT_KEYS[3], 3);
      return null;
    }
    function refreshContinue() {
      var button = el('continue-game');
      if (!button) return;
      var data = readSave();
      var compatible = false;
      if (data && data.mission === world.mission) compatible = true;
      if (data && world.mission === 4 && data.mission === 3) compatible = data.flags.mission3Complete === true;
      button.disabled = !compatible;
      var small = button.querySelector('small');
      if (!small) return;
      if (compatible) small.textContent = data.mission === world.mission ? 'Reprendre la sauvegarde validée version 2' : 'Importer la mission 3 terminée et ses reliques';
      else if (data && data.mission === 3 && world.mission === 4) small.textContent = 'Terminer la mission 3 pour importer la campagne';
      else if (invalidSaveFound) small.textContent = 'Sauvegarde invalide ou incomplète ignorée';
      else small.textContent = 'Aucune sauvegarde compatible';
    }

    function clearDynamicGroups() {
      ['enemies', 'bosses', 'chains', 'breakables', 'pantins'].forEach(function (group) {
        Object.keys(dynamic[group]).forEach(function (key) { disposeObject(dynamic[group][key]); });
        dynamic[group] = {};
      });
    }
    function startGame(fromSave) {
      ensureAudio();
      if (fromSave) {
        var data = readSave();
        var sourceWorld = data && data.mission === 3 ? root.GalliaMission3World : world;
        g = data ? S.importCampaign(data, world, options, sourceWorld) : null;
        if (!g) {
          text('fatal', 'Sauvegarde incompatible ou incomplète. Choisissez Nouvelle partie ou terminez la mission 3.');
          show(el('fatal'), true);
          return;
        }
      } else {
        g = S.createGame(world.mission, world, options);
      }
      show(el('fatal'), false);
      activeDialogue = null;
      pendingDialogues = [];
      pendingCompletion = null;
      completionOpen = false;
      settingsOpen = false;
      journalOpen = false;
      events = [];
      damageIndicatorTimer = 0;
      healFlashTimer = 0;
      show(el('damage-indicator'), false);
      show(el('heal-flash'), false);
      show(el('dialogue'), false);
      show(el('completion-screen'), false);
      show(el('settings-screen'), false);
      show(el('journal-screen'), false);
      yaw = g.player.yaw || 0;
      pitch = 0;
      lanternOn = true;
      clearTelegraphs();
      clearDynamicGroups();
      started = true;
      paused = false;
      show(el('menu-screen'), false);
      show(el('pause-screen'), false);
      show(el('hud'), true);
      applyOptions();
      if (audio) {
        audio.reset(g);
        audioActive = true;
        audio.setActive(true);
      }
      requestControl();
      lastTime = performance.now();
      save();
    }

    function requestControl() {
      if (!renderer.domElement.requestPointerLock) return;
      try {
        var request = renderer.domElement.requestPointerLock();
        if (request && request.catch) request.catch(function () {});
      } catch (error) { /* Un clic dans le canvas permettra de réessayer. */ }
    }
    function togglePause(force) {
      if (!started || activeDialogue || settingsOpen || journalOpen || completionOpen) return;
      paused = force === undefined ? !paused : force;
      show(el('pause-screen'), paused);
      if (paused) {
        save();
        if (document.pointerLockElement) document.exitPointerLock();
      } else requestControl();
    }
    function openSettings(returnTo) {
      settingsReturn = returnTo;
      settingsOpen = true;
      remappingAction = null;
      show(el('menu-screen'), false);
      show(el('pause-screen'), false);
      show(el('settings-screen'), true);
      refreshSettingsUI();
      if (document.pointerLockElement) document.exitPointerLock();
    }
    function closeSettings() {
      settingsOpen = false;
      remappingAction = null;
      show(el('settings-screen'), false);
      if (settingsReturn === 'pause' && started) show(el('pause-screen'), true);
      else {
        show(el('menu-screen'), true);
        refreshContinue();
      }
    }
    function renderJournal() {
      if (!g) return;
      var list = el('journal-entries');
      list.innerHTML = '';
      if (!g.log.length) {
        var empty = document.createElement('p');
        empty.textContent = 'Aucun souvenir enregistré.';
        list.appendChild(empty);
      }
      g.log.forEach(function (entry) {
        var paragraph = document.createElement('p');
        paragraph.textContent = entry.text;
        list.appendChild(paragraph);
      });
      var relics = g.player.relics.map(function (id) { return RELIC_LABELS[id] || id; });
      text('journal-inventory', 'Reliques : ' + (relics.length ? relics.join(', ') : 'aucune') + ' · Rites : ' + (g.player.rites.length ? g.player.rites.join(', ') : 'aucun'));
    }
    function openJournal() {
      if (!started || !g || activeDialogue || settingsOpen || completionOpen) return;
      journalOpen = true;
      renderJournal();
      show(el('pause-screen'), false);
      show(el('journal-screen'), true);
      if (document.pointerLockElement) document.exitPointerLock();
    }
    function closeJournal() {
      journalOpen = false;
      show(el('journal-screen'), false);
      if (paused) show(el('pause-screen'), true);
      else if (started && !activeDialogue) requestControl();
    }

    function consumePressed(code) {
      var value = !!pressed[code];
      delete pressed[code];
      return value;
    }
    function clearPressed() {
      pressed = {};
      mouseAttack = false;
      mouseCounter = false;
    }
    function currentInput() {
      var f = S.forward(yaw);
      var right = { x: -f.z, z: f.x };
      var bindings = options.bindings;
      var forwardInput = (keys[bindings.forward] ? 1 : 0) - (keys[bindings.back] ? 1 : 0);
      var strafe = (keys[bindings.right] ? 1 : 0) - (keys[bindings.left] ? 1 : 0);
      /* Consommer les deux sources avant le OU évite qu'une pression clavier
       * simultanée à la souris ressorte comme action fantôme à la frame suivante. */
      var keyboardAttack = consumePressed(bindings.attack);
      var keyboardCounter = consumePressed(bindings.counter);
      var input = {
        moveX: f.x * forwardInput + right.x * strafe,
        moveZ: f.z * forwardInput + right.z * strafe,
        jumpPressed: consumePressed(bindings.jump),
        dashPressed: consumePressed(bindings.dash),
        attackPressed: mouseAttack || keyboardAttack,
        counterPressed: mouseCounter || keyboardCounter,
        healPressed: consumePressed(bindings.heal),
        assist: options.assist
      };
      mouseAttack = false;
      mouseCounter = false;
      return input;
    }

    function frame(now) {
      root.requestAnimationFrame(frame);
      /* Borne anti-retour de veille à 250 ms, puis laisse le noyau subdiviser
       * en pas de 50 ms. Un plafond de 50 ms ici supprimerait ce mécanisme. */
      var dt = Math.min(0.25, Math.max(0, (now - lastTime) / 1000 || 0));
      lastTime = now;
      var running = g && started && !paused && !activeDialogue && !settingsOpen && !journalOpen && !completionOpen;
      if (audio && g) {
        if (audioActive !== !!running) {
          audioActive = !!running;
          audio.setActive(audioActive);
        }
      }
      if (damageIndicatorTimer > 0) {
        damageIndicatorTimer -= dt;
        if (damageIndicatorTimer <= 0) show(el('damage-indicator'), false);
      }
      if (healFlashTimer > 0) {
        healFlashTimer -= dt;
        if (healFlashTimer <= 0) show(el('heal-flash'), false);
      }
      if (running) {
        g.player.yaw = yaw;
        g.player.pitch = pitch;
        var input = currentInput();
        if (consumePressed(options.bindings.interact)) {
          var near = S.nearestInteraction(g);
          if (near) S.useInteraction(g, near.id, events);
        }
        S.updateGame(g, input, dt, events);
        handleEvents();
        for (var i = telegraphs.length - 1; i >= 0; i--) {
          telegraphs[i].time -= dt;
          if (telegraphs[i].time <= 0) removeTelegraphAt(i);
        }
        updateWarning();
        if (subtitleTimer > 0) {
          subtitleTimer -= dt;
          if (subtitleTimer <= 0) show(el('subtitle'), false);
        }
        if (shakeTime > 0) shakeTime -= dt;
      } else clearPressed();
      if (audio && g) audio.update(dt, g, !!running);
      if (g) {
        var p = g.player;
        var shakeX = shakeTime > 0 && options.shake ? (Math.random() - 0.5) * 0.08 : 0;
        var shakeY = shakeTime > 0 && options.shake ? (Math.random() - 0.5) * 0.08 : 0;
        camera.position.set(p.x + shakeX, p.y + S.C.playerEye + shakeY, p.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
        lantern.position.set(p.x, p.y + 1.4, p.z);
        lantern.intensity = lanternOn ? 1.1 : 0;
        syncDynamic();
        updateHud();
      }
      renderer.render(scene, camera);
    }

    function applyOptions() {
      camera.fov = options.fov;
      camera.updateProjectionMatrix();
      document.documentElement.style.fontSize = (16 * options.textScale) + 'px';
      ['subtitle', 'dialogue'].forEach(function (id) {
        var node = el(id);
        if (node) node.classList.toggle('no-background', !options.subtitleBackground);
      });
      show(el('objective-label'), !!g && options.objective);
      if (g) g.options = options;
      if (audio) audio.setOptions();
      updateHelp();
    }
    function setOption(key, value) {
      var raw = Object.assign({}, options);
      raw[key] = value;
      options = Settings.normalizeOptions(raw);
      applyOptions();
      persistOptions();
      refreshSettingsUI();
    }
    function updateHelp() {
      var b = options.bindings;
      text('help', 'Déplacer : ' + Settings.bindingLabel(b.forward) + '/' + Settings.bindingLabel(b.left) + '/' + Settings.bindingLabel(b.back) + '/' + Settings.bindingLabel(b.right) +
        ' · Souris regarder · Épée : clic ou ' + Settings.bindingLabel(b.attack) + ' · Contre : clic droit ou ' + Settings.bindingLabel(b.counter) +
        ' · Interagir : ' + Settings.bindingLabel(b.interact) + ' · Saut : ' + Settings.bindingLabel(b.jump) + ' · Dash : ' + Settings.bindingLabel(b.dash) +
        ' · Soin : ' + Settings.bindingLabel(b.heal) + ' · Journal : ' + Settings.bindingLabel(b.journal) + ' · F lanterne · M son · Échap pause');
    }
    function refreshSettingsUI() {
      ['assist', 'sound', 'shake', 'subtitles', 'subtitleBackground', 'objective', 'compass', 'invertY', 'mono'].forEach(function (key) {
        var button = el('toggle-' + key);
        if (!button) return;
        button.setAttribute('aria-pressed', String(options[key]));
        var state = button.querySelector('.state');
        if (state) state.textContent = options[key] ? 'OUI' : 'NON';
      });
      [['sensitivity', 2], ['fov', 0], ['textScale', 2], ['musicVolume', 2], ['effectsVolume', 2], ['ambienceVolume', 2]].forEach(function (entry) {
        var key = entry[0], digits = entry[1];
        var input = el(key + '-input');
        if (input) input.value = String(options[key]);
        text(key + '-value', Number(options[key]).toFixed(digits));
      });
      var list = el('bindings-list');
      if (list) {
        list.innerHTML = '';
        Settings.ACTIONS.forEach(function (action) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'toggle binding-button';
          button.setAttribute('data-action', action);
          var label = document.createElement('span');
          label.textContent = ACTION_LABELS[action];
          var state = document.createElement('span');
          state.className = 'state';
          state.textContent = remappingAction === action ? 'APPUYEZ SUR UNE TOUCHE' : Settings.bindingLabel(options.bindings[action]);
          button.appendChild(label);
          button.appendChild(state);
          button.onclick = function () {
            remappingAction = action;
            text('settings-status', 'Appuyez sur une touche pour ' + ACTION_LABELS[action] + '. Échap annule.');
            refreshSettingsUI();
          };
          list.appendChild(button);
        });
      }
      updateHelp();
    }

    root.addEventListener('keydown', function (event) {
      if (event.repeat && (event.code === 'Escape' || event.code === 'KeyF' || event.code === 'KeyM')) {
        event.preventDefault();
        return;
      }
      if (remappingAction) {
        event.preventDefault();
        event.stopPropagation();
        if (event.code === 'Escape') {
          remappingAction = null;
          text('settings-status', 'Remappage annulé.');
          refreshSettingsUI();
          return;
        }
        var changed = Settings.setBinding(options, remappingAction, event.code);
        if (!changed) {
          text('settings-status', 'Touche invalide ou déjà assignée. Choisissez une autre touche.');
          return;
        }
        options = changed;
        remappingAction = null;
        applyOptions();
        persistOptions();
        text('settings-status', 'Touche assignée.');
        refreshSettingsUI();
        return;
      }
      if (settingsOpen) {
        if (event.code === 'Escape') { event.preventDefault(); closeSettings(); }
        return;
      }
      if (journalOpen) {
        if (event.repeat) return;
        if (event.code === 'Escape' || Settings.actionForCode(options, event.code) === 'journal') {
          event.preventDefault();
          closeJournal();
        }
        return;
      }
      if (activeDialogue) {
        if (event.repeat) return;
        var choiceBox = el('dialogue-choices');
        var focusedChoice = document.activeElement && choiceBox && document.activeElement.parentNode === choiceBox;
        if (focusedChoice && (event.code === 'Enter' || event.code === 'Space')) return;
        if (event.code === options.bindings.interact || event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          advanceDialogue();
        }
        return;
      }
      if (completionOpen) return;
      if (event.code === 'Escape') { event.preventDefault(); togglePause(); return; }
      if (event.code === 'KeyF' && started) {
        lanternOn = !lanternOn;
        pushSubtitle(lanternOn ? 'Lanterne allumée.' : 'Lanterne éteinte.');
        return;
      }
      if (event.code === 'KeyM' && started) {
        setOption('sound', !options.sound);
        pushSubtitle(options.sound ? 'Son activé.' : 'Son coupé.');
        return;
      }
      if (Settings.actionForCode(options, event.code) === 'journal' && started) {
        event.preventDefault();
        if (!event.repeat) openJournal();
        return;
      }
      keys[event.code] = true;
      if (!event.repeat) pressed[event.code] = true;
    });
    root.addEventListener('keyup', function (event) { keys[event.code] = false; });
    root.addEventListener('blur', function () { keys = {}; clearPressed(); });
    root.addEventListener('mousemove', function (event) {
      if (document.pointerLockElement !== renderer.domElement || !started || paused || activeDialogue) return;
      var direction = options.invertY ? -1 : 1;
      yaw -= event.movementX * 0.0022 * options.sensitivity;
      pitch = S.clamp(pitch - direction * event.movementY * 0.0022 * options.sensitivity, -1.2, 1.2);
    });
    renderer.domElement.addEventListener('mousedown', function (event) {
      ensureAudio();
      if (document.pointerLockElement !== renderer.domElement) { requestControl(); return; }
      if (event.button === 0) mouseAttack = true;
      if (event.button === 2) mouseCounter = true;
    });
    renderer.domElement.addEventListener('contextmenu', function (event) { event.preventDefault(); });
    document.addEventListener('pointerlockchange', function () {
      if (started && !document.pointerLockElement && !activeDialogue && !settingsOpen && !journalOpen && !completionOpen && !paused) togglePause(true);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && started && !paused && !activeDialogue && !completionOpen) togglePause(true);
    });

    el('new-game').addEventListener('click', function () { startGame(false); });
    el('continue-game').addEventListener('click', function () { startGame(true); });
    el('resume-game').addEventListener('click', function () { togglePause(false); });
    el('save-game').addEventListener('click', function () { save(true); });
    el('menu-settings').addEventListener('click', function () { openSettings('menu'); });
    el('pause-settings').addEventListener('click', function () { openSettings('pause'); });
    el('close-settings').addEventListener('click', closeSettings);
    el('reset-bindings').addEventListener('click', function () {
      options = Settings.resetBindings(options);
      applyOptions();
      persistOptions();
      refreshSettingsUI();
      text('settings-status', 'Commandes par défaut restaurées.');
    });
    el('pause-journal').addEventListener('click', openJournal);
    el('close-journal').addEventListener('click', closeJournal);
    el('return-menu').addEventListener('click', function () {
      save();
      paused = true;
      started = false;
      if (audio) { audioActive = false; audio.setActive(false); }
      show(el('pause-screen'), false);
      show(el('menu-screen'), true);
      show(el('hud'), false);
      if (document.pointerLockElement) document.exitPointerLock();
      refreshContinue();
    });
    el('completion-menu').addEventListener('click', function () {
      save();
      completionOpen = false;
      pendingCompletion = null;
      paused = true;
      started = false;
      if (audio) { audioActive = false; audio.setActive(false); }
      show(el('completion-screen'), false);
      show(el('menu-screen'), true);
      show(el('hud'), false);
      refreshContinue();
    });
    el('close-dialogue').addEventListener('click', advanceDialogue);
    ['assist', 'sound', 'shake', 'subtitles', 'subtitleBackground', 'objective', 'compass', 'invertY', 'mono'].forEach(function (key) {
      el('toggle-' + key).addEventListener('click', function () { setOption(key, !options[key]); });
    });
    ['sensitivity', 'fov', 'textScale', 'musicVolume', 'effectsVolume', 'ambienceVolume'].forEach(function (key) {
      el(key + '-input').addEventListener('input', function (event) { setOption(key, parseFloat(event.target.value)); });
    });

    text('menu-kicker', world.title);
    text('pause-note', 'Greybox provisoire : géométrie, statistiques non canoniques et équilibrage à valider. Aucun kill d’ennemi normal n’est requis. PC clavier/souris. Le tactile, le rendu réel, l’audio perçu et la durée restent à valider.');
    applyOptions();
    refreshSettingsUI();
    buildStatic();
    refreshContinue();
    root.requestAnimationFrame(frame);

    return {
      getGame: function () { return g; },
      getOptions: function () { return options; },
      getAudioDebug: function () { return audio ? audio.getDebug() : null; },
      startGame: startGame,
      save: save
    };
  }

  root.GalliaSlice3Render = { boot: boot, SAVE_KEY: SAVE_KEY, SAVE_SLOT_KEYS: SAVE_SLOT_KEYS, OPTIONS_KEY: OPTIONS_KEY };
})(typeof globalThis !== 'undefined' ? globalThis : this);
