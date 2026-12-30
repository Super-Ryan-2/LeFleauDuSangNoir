'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const H = require('./slice3-test-helpers.js');

function assert(value, message) { if (!value) throw new Error(message || 'Smoke test runtime en échec'); }

function createRuntime(mission) {
  const root = path.resolve(__dirname, '../..');
  const htmlName = 'LeFleauDuSangNoir-Mission' + mission + '.html';
  const html = fs.readFileSync(path.join(root, htmlName), 'utf8');
  const elements = {};
  const documentListeners = {};
  const windowListeners = {};
  const storageData = {};
  const rafQueue = [];
  const instances = { renderers: [], pointLights: [] };
  let now = 0;

  class ClassList {
    constructor(owner, initial) { this.owner = owner; this.values = new Set(initial || []); }
    toggle(name, force) {
      const value = force === undefined ? !this.values.has(name) : !!force;
      if (value) this.values.add(name); else this.values.delete(name);
      return value;
    }
    contains(name) { return this.values.has(name); }
    add(name) { this.values.add(name); }
    remove(name) { this.values.delete(name); }
  }
  class Element {
    constructor(tag, id, className) {
      this.tagName = (tag || 'div').toUpperCase();
      this.id = id || '';
      this.children = [];
      this.parentNode = null;
      this.style = {};
      this.attributes = {};
      this.listeners = {};
      this.classList = new ClassList(this, className ? className.split(/\s+/) : []);
      this.textContent = '';
      this.value = '';
      this.disabled = false;
      this.visible = true;
      this._innerHTML = '';
    }
    set innerHTML(value) { this._innerHTML = value; if (value === '') this.children = []; }
    get innerHTML() { return this._innerHTML; }
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
    addEventListener(type, fn) { (this.listeners[type] || (this.listeners[type] = [])).push(fn); }
    dispatch(type, event) {
      const ev = event || { target: this, preventDefault: function () {}, stopPropagation: function () {} };
      (this.listeners[type] || []).forEach(function (fn) { fn(ev); });
      if (type === 'click' && typeof this.onclick === 'function') this.onclick(ev);
    }
    click() { this.dispatch('click', { target: this, preventDefault: function () {}, stopPropagation: function () {} }); }
    setAttribute(key, value) { this.attributes[key] = value; }
    querySelector(selector) {
      const wanted = selector.charAt(0) === '.' ? selector.slice(1) : selector;
      let found = null;
      function visit(node) {
        if (found) return;
        node.children.forEach(function (child) {
          if (found) return;
          const match = selector.charAt(0) === '.' ? child.classList.contains(wanted) : child.tagName.toLowerCase() === wanted.toLowerCase();
          if (match) { found = child; return; }
          visit(child);
        });
      }
      visit(this);
      return found;
    }
    focus() { document.activeElement = this; }
    requestPointerLock() {
      document.pointerLockElement = this;
      (documentListeners.pointerlockchange || []).forEach(function (fn) { fn({}); });
      return Promise.resolve();
    }
  }

  const document = {
    pointerLockElement: null,
    hidden: false,
    activeElement: null,
    documentElement: new Element('html', 'document-element'),
    getElementById: function (id) { return elements[id] || null; },
    createElement: function (tag) { return new Element(tag); },
    addEventListener: function (type, fn) { (documentListeners[type] || (documentListeners[type] = [])).push(fn); },
    exitPointerLock: function () {
      this.pointerLockElement = null;
      (documentListeners.pointerlockchange || []).forEach(function (fn) { fn({}); });
    }
  };

  const tagPattern = /<([a-zA-Z0-9]+)([^>]*?)id="([^"]+)"([^>]*)>/g;
  let match;
  while ((match = tagPattern.exec(html))) {
    const attrs = match[2] + match[4];
    const classMatch = attrs.match(/class="([^"]*)"/);
    elements[match[3]] = new Element(match[1], match[3], classMatch ? classMatch[1] : '');
  }
  Object.keys(elements).forEach(function (id) {
    if (id === 'continue-game') elements[id].appendChild(new Element('small'));
    if (id.indexOf('toggle-') === 0) elements[id].appendChild(new Element('span')).classList.add('state');
  });

  class Object3D {
    constructor() {
      this.children = [];
      this.parent = null;
      this.visible = true;
      this.name = '';
      this.position = { x: 0, y: 0, z: 0, set: function (x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.rotation = { x: 0, y: 0, z: 0, order: '' };
    }
    add(child) { child.parent = this; this.children.push(child); return this; }
    remove(child) { this.children = this.children.filter(function (candidate) { return candidate !== child; }); }
    traverse(fn) { fn(this); this.children.forEach(function (child) { child.traverse(fn); }); }
    getObjectByName(name) {
      let found = null;
      this.traverse(function (node) { if (!found && node.name === name) found = node; });
      return found;
    }
  }
  class Scene extends Object3D {}
  class Group extends Object3D {}
  class Mesh extends Object3D {
    constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
  }
  class Camera extends Object3D {
    constructor(fov) { super(); this.fov = fov; }
    updateProjectionMatrix() {}
  }
  class Light extends Object3D {
    constructor(color, intensity) { super(); this.color = color; this.intensity = intensity; }
  }
  class PointLight extends Light {
    constructor(color, intensity, distance) { super(color, intensity); this.distance = distance; instances.pointLights.push(this); }
  }
  class Geometry {
    constructor() { this.parameters = Array.prototype.slice.call(arguments); }
    dispose() {}
    setAttribute(name, value) { this[name] = value; }
    setIndex(value) { this.index = value; }
  }
  class Material {
    constructor(options) {
      options = options || {};
      this.color = { value: options.color, set: function (value) { this.value = value; } };
      this.opacity = options.opacity === undefined ? 1 : options.opacity;
      this.transparent = !!options.transparent;
      this.side = options.side;
    }
    dispose() {}
  }
  class Renderer {
    constructor() {
      this.domElement = new Element('canvas');
      this.renderCount = 0;
      instances.renderers.push(this);
    }
    setPixelRatio() {}
    setSize() {}
    render(scene, camera) { this.renderCount += 1; this.lastScene = scene; this.lastCamera = camera; }
  }
  const THREE = {
    WebGLRenderer: Renderer, Scene: Scene, Group: Group, Mesh: Mesh,
    PerspectiveCamera: Camera, AmbientLight: Light, DirectionalLight: Light, PointLight: PointLight,
    Color: function (value) { this.value = value; }, Fog: function (color, near, far) { this.color = color; this.near = near; this.far = far; },
    BoxGeometry: Geometry, TorusGeometry: Geometry, RingGeometry: Geometry, BufferGeometry: Geometry,
    BufferAttribute: function (array, size) { this.array = array; this.size = size; },
    MeshBasicMaterial: Material, MeshLambertMaterial: Material, DoubleSide: 2
  };

  const localStorage = {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(storageData, key) ? storageData[key] : null; },
    setItem: function (key, value) { storageData[key] = String(value); },
    removeItem: function (key) { delete storageData[key]; },
    clear: function () { Object.keys(storageData).forEach(function (key) { delete storageData[key]; }); }
  };
  const context = {
    console: console, THREE: THREE, document: document, localStorage: localStorage,
    performance: { now: function () { return now; } },
    requestAnimationFrame: function (fn) { rafQueue.push(fn); return rafQueue.length; },
    addEventListener: function (type, fn) { (windowListeners[type] || (windowListeners[type] = [])).push(fn); },
    Math: Math, JSON: JSON, Number: Number, String: String, Object: Object, Array: Array,
    Set: Set, Map: Map, Date: Date, Float32Array: Float32Array, Promise: Promise
  };
  context.window = context;
  context.self = context;
  context.globalThis = context;
  vm.createContext(context);

  const scripts = [
    'mission-3-45min/js/slice3-core.js', 'mission-3-45min/js/slice3-settings.js',
    'mission-3-45min/js/slice3-audio.js', 'mission-3-45min/js/mission-3-world.js'
  ];
  if (mission === 4) scripts.push('mission-4-50min/js/mission-4-world.js');
  scripts.push('mission-3-45min/js/slice3-render.js');
  scripts.push(mission === 3 ? 'mission-3-45min/js/slice3-boot.js' : 'mission-4-50min/js/slice3-boot.js');
  scripts.forEach(function (file) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  });

  function frame(stepMs) {
    now += stepMs === undefined ? 1000 / 60 : stepMs;
    const fn = rafQueue.shift();
    assert(fn, 'Frame requestAnimationFrame absente');
    fn(now);
  }
  function key(type, code, repeat) {
    const event = { code: code, repeat: !!repeat, preventDefault: function () {}, stopPropagation: function () {} };
    (windowListeners[type] || []).forEach(function (fn) { fn(event); });
  }
  function visible(id) { return !elements[id].classList.contains('hidden'); }

  return {
    context: context, app: context.slice3App, elements: elements, storageData: storageData,
    frame: frame, key: key, visible: visible, instances: instances,
    keydown: function (code) { key('keydown', code, false); },
    keyup: function (code) { key('keyup', code, false); }
  };
}

function runRuntimeSmoke(mission) {
  const rt = createRuntime(mission);
  const S = rt.context.GalliaSlice3;
  const world = mission === 3 ? rt.context.GalliaMission3World : rt.context.GalliaMission4World;
  assert(rt.app, 'API runtime absente M' + mission);
  assert(rt.elements.viewport.children.length === 1, 'Canvas non ajouté M' + mission);
  assert(rt.instances.renderers.length === 1, 'Renderer absent M' + mission);
  rt.elements['new-game'].click();
  const g = rt.app.getGame();
  assert(g && g.mission === mission, 'Nouvelle partie non démarrée M' + mission);
  assert(!rt.visible('menu-screen') && rt.visible('hud'), 'Écrans de démarrage incorrects M' + mission);
  rt.frame();
  assert(rt.instances.renderers[0].renderCount >= 1, 'Aucune frame rendue M' + mission);
  assert(rt.elements['hp-label'].textContent.indexOf('125') !== -1, 'HUD vie absent M' + mission);
  assert(S.validateSave(S.serialize(g), world), 'Sauvegarde initiale runtime invalide M' + mission);
  const beforeLongFrame = g.time;
  rt.frame(100);
  assert(Math.abs(g.time - beforeLongFrame - 0.1) < 0.000001,
    'Frame de 100 ms non subdivisée M' + mission + ' : ' + (g.time - beforeLongFrame));
  assert(rt.app.getAudioDebug().active, 'Audio actif absent au démarrage M' + mission);
  assert(rt.elements['caps-label'].textContent.indexOf('verrouillé') === -1, 'Capacité verrouillée affichée M' + mission);
  if (mission === 3) assert(rt.elements['caps-label'].textContent.indexOf('Contre') === -1, 'Contre affiché avant déblocage M3');
  else assert(rt.elements['caps-label'].textContent.indexOf('Combo de Sang') === -1, 'Combo affiché avant déblocage M4');

  const scene = rt.instances.renderers[0].lastScene;
  const defaultGround = scene.children.filter(function (node) { return node.name.indexOf('default-ground-') === 0; });
  assert(defaultGround.length > 0, 'Sol par défaut absent M' + mission);
  function centersIn(zone) {
    return defaultGround.filter(function (node) { return S.insideRect(node.position.x, node.position.z, zone); });
  }
  if (mission === 3) {
    const ramp = world.groundZones[0];
    const room = world.groundZones[1];
    eqOption(centersIn(ramp).length, 0, 'Dalle parasite dans la rampe M3');
    assert(centersIn(room).length > 0, 'Plafond praticable de la salle souterraine absent M3');
    assert(scene.getObjectByName('ground-1').visible, 'Sol des catacombes invisible M3');
  } else {
    const river = world.groundZones[0];
    const ramp = world.groundZones[1];
    const riverCells = centersIn(river);
    assert(riverCells.length > 0, 'Dalles de rivière absentes M4');
    assert(riverCells.every(function (node) { return node.visible; }), 'Rivière masquée avant la vanne M4');
    eqOption(centersIn(ramp).length, 0, 'Dalle parasite dans la rampe M4');
    const waterIndex = world.props.findIndex(function (prop) { return prop.kind === 'water'; });
    const water = scene.getObjectByName('prop-' + waterIndex);
    g.flags.valveOpen = true;
    rt.frame();
    assert(riverCells.every(function (node) { return !node.visible; }), 'Dalles de rivière visibles après la vanne M4');
    assert(!water.visible, 'Eau visible après la vanne M4');
    g.flags.valveOpen = false;
    rt.frame();
    assert(riverCells.every(function (node) { return node.visible; }), 'Dalles de rivière non restaurées M4');
    assert(water.visible, 'Eau non restaurée M4');
  }

  const z = g.player.z;
  rt.keydown('KeyW');
  for (let i = 0; i < 10; i += 1) rt.frame();
  rt.keyup('KeyW');
  assert(g.player.z < z, 'Déplacement clavier inactif M' + mission);

  rt.keydown('KeyF');
  rt.frame();
  assert(rt.instances.pointLights[0].intensity === 0, 'Lanterne F ne s’éteint pas M' + mission);
  rt.keydown('KeyF');
  rt.frame();
  assert(rt.instances.pointLights[0].intensity > 0, 'Lanterne F ne se rallume pas M' + mission);

  const enemy = g.enemies.filter(function (candidate) { return !candidate.dead && !candidate.tutorial; })[0];
  assert(enemy, 'Ennemi de test absent M' + mission);
  const enemySettings = { aggro: enemy.aggro, range: enemy.range, speed: enemy.speed };
  H.place(g, { x: enemy.x, y: enemy.y || 0, z: enemy.z + 1 });
  g.player.hp = g.player.maxHp;
  g.player.counterTime = 0;
  g.player.dashInvuln = 0;
  enemy.aggro = 0;
  enemy.state = 'windup';
  enemy.stateTime = 0.0001;
  enemy.attack = {
    id: 'test-indicateur', shape: 'melee', range: 3, damage: 5, counterable: false,
    originX: enemy.x, originY: enemy.y || 0, originZ: enemy.z
  };
  const hpBeforeHit = g.player.hp;
  rt.frame();
  assert(g.player.hp < hpBeforeHit, 'Coup de test non appliqué M' + mission);
  assert(rt.visible('damage-indicator'), 'Indicateur de dégâts absent M' + mission);
  assert(rt.elements['damage-indicator'].style.transform.indexOf('rotate(') !== -1, 'Direction des dégâts absente M' + mission);
  enemy.state = 'recover';
  enemy.stateTime = 999;
  enemy.attack = null;
  for (let i = 0; i < 3; i += 1) rt.frame(300);
  assert(!rt.visible('damage-indicator'), 'Indicateur de dégâts persistant M' + mission);

  g.player.hp = g.player.maxHp - 50;
  const fiolesBeforeHeal = g.player.fioles;
  rt.keydown('KeyR');
  rt.frame();
  eqOption(g.player.fioles, fiolesBeforeHeal - 1, 'Fiole non consommée M' + mission);
  g.player.healTime = 0.0001;
  rt.frame();
  assert(rt.visible('heal-flash'), 'Animation de soin absente M' + mission);
  for (let i = 0; i < 2; i += 1) rt.frame(300);
  assert(!rt.visible('heal-flash'), 'Animation de soin persistante M' + mission);
  enemy.aggro = enemySettings.aggro;
  enemy.range = enemySettings.range;
  enemy.speed = enemySettings.speed;
  enemy.state = 'idle';
  enemy.stateTime = 0;
  H.place(g, world.spawn);
  rt.frame();

  rt.keydown('KeyM');
  eqOption(rt.app.getOptions().sound, false, 'Son M' + mission);
  rt.keydown('KeyM');

  if (mission === 3) {
    H.placeAtInteraction(g, 'archive-fresque');
    rt.keydown('KeyE');
    rt.frame();
    assert(rt.visible('dialogue'), 'Dialogue M3 non ouvert');
    assert(S.objectiveDone(g, 'archive'), 'Approche M3 non enregistrée par le runtime');
    for (let i = 0; i < 12 && rt.visible('dialogue'); i += 1) { rt.keydown('KeyE'); rt.frame(); }
    assert(!rt.visible('dialogue'), 'Dialogue M3 ne se ferme pas');
  } else {
    H.completeQuarter(g, 'caserne');
    H.completeQuarter(g, 'marche');
    H.place(g, { x: 0, y: 0, z: 14 });
    H.tick(g);
    H.place(g, { x: g.rovan.x, y: g.rovan.y, z: g.rovan.z });
    rt.keydown('KeyE');
    rt.frame();
    assert(rt.visible('dialogue'), 'Dialogue Rovan non ouvert');
    assert(rt.visible('dialogue-provisional'), 'Variante Rovan non étiquetée');
    for (let i = 0; i < 12 && rt.elements['dialogue-choices'].children.length === 0; i += 1) {
      rt.keydown('KeyE'); rt.frame();
    }
    assert(rt.elements['dialogue-choices'].children.length === 2, 'Choix Rovan absents');
    rt.elements['dialogue-choices'].children[0].click();
    for (let i = 0; i < 8 && rt.visible('dialogue'); i += 1) { rt.keydown('KeyE'); rt.frame(); }
    assert(g.flags.rovanDone && g.rovan.fled, 'Rovan non finalisé par la fermeture du dialogue');
    assert(!rt.visible('dialogue'), 'Dialogue Rovan ne se ferme pas');
  }

  assert(rt.app.save(true), 'Sauvegarde runtime refusée M' + mission);
  const slot = rt.context.GalliaSlice3Render.SAVE_SLOT_KEYS[mission];
  const saved = JSON.parse(rt.storageData[slot]);
  assert(S.validateSave(saved, world), 'Sauvegarde runtime stockée invalide M' + mission);
  rt.keydown('Escape');
  rt.elements['return-menu'].click();
  assert(rt.visible('menu-screen'), 'Retour menu impossible M' + mission);
  assert(!rt.app.getAudioDebug().active, 'Audio encore actif dans le menu M' + mission);
  assert(rt.elements['continue-game'].disabled === false, 'Continuer non proposé M' + mission);
  rt.elements['continue-game'].click();
  assert(rt.app.getGame() && rt.app.getGame() !== g, 'Reprise ne recrée pas la partie M' + mission);
  assert(S.validateSave(S.serialize(rt.app.getGame()), world), 'Reprise runtime invalide M' + mission);
  rt.frame();

  rt.keydown('Escape');
  rt.elements['pause-settings'].click();
  assert(rt.visible('settings-screen'), 'Options non ouvertes M' + mission);
  rt.frame();
  assert(!rt.app.getAudioDebug().active, 'Audio actif pendant les options M' + mission);
  rt.elements['toggle-mono'].click();
  rt.elements['toggle-subtitleBackground'].click();
  rt.elements['toggle-objective'].click();
  eqOption(rt.app.getOptions().mono, true, 'Mode mono inactif M' + mission);
  eqOption(rt.app.getOptions().subtitleBackground, false, 'Fond de dialogue non désactivé M' + mission);
  eqOption(rt.app.getOptions().objective, false, 'Objectif non masqué M' + mission);
  assert(rt.elements.subtitle.classList.contains('no-background'), 'Classe de fond du sous-titre absente M' + mission);
  assert(rt.elements.dialogue.classList.contains('no-background'), 'Classe de fond du dialogue absente M' + mission);
  [['musicVolume', 0.25], ['effectsVolume', 0.35], ['ambienceVolume', 0.55]].forEach(function (entry) {
    const input = rt.elements[entry[0] + '-input'];
    input.value = String(entry[1]);
    input.dispatch('input', { target: input });
    eqOption(rt.app.getOptions()[entry[0]], entry[1], 'Volume inactif M' + mission);
  });
  const persistedOptions = JSON.parse(rt.storageData[rt.context.GalliaSlice3Render.OPTIONS_KEY]);
  eqOption(persistedOptions.version, 3, 'Version des options M' + mission);
  eqOption(persistedOptions.musicVolume, 0.25, 'Volume musique non persisté M' + mission);
  eqOption(persistedOptions.effectsVolume, 0.35, 'Volume effets non persisté M' + mission);
  eqOption(persistedOptions.ambienceVolume, 0.55, 'Volume ambiance non persisté M' + mission);
  eqOption(rt.elements['musicVolume-value'].textContent, '0.25', 'Sortie du volume musique M' + mission);
  const firstBinding = rt.elements['bindings-list'].children[0];
  firstBinding.click();
  rt.keydown('KeyB');
  assert(rt.app.getOptions().bindings.forward === 'KeyB', 'Remappage runtime inactif M' + mission);
  assert(JSON.parse(rt.storageData[rt.context.GalliaSlice3Render.OPTIONS_KEY]).bindings.forward === 'KeyB', 'Remappage non persisté M' + mission);
  rt.elements['reset-bindings'].click();
  assert(rt.app.getOptions().bindings.forward === 'KeyW', 'Reset des commandes inactif M' + mission);
  rt.elements['close-settings'].click();
  rt.elements['resume-game'].click();
  rt.frame();
  assert(!rt.visible('objective-label'), 'Objectif encore visible après désactivation M' + mission);
  assert(rt.app.getAudioDebug().active, 'Audio non réactivé après les options M' + mission);
  return { mission: mission, renderCount: rt.instances.renderers[0].renderCount, saveValid: true };
}

function eqOption(actual, expected, label) { assert(actual === expected, label + ' : ' + actual + ' !== ' + expected); }

module.exports = { createRuntime: createRuntime, runRuntimeSmoke: runRuntimeSmoke };

if (require.main === module) {
  [3, 4].forEach(function (mission) {
    const result = runRuntimeSmoke(mission);
    console.log('RUNTIME_SMOKE_M' + mission + ' PASS frames=' + result.renderCount);
  });
  console.log('PASS_DOM_THREE_FACTICES_SEULEMENT');
}
