'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { webcrypto } = require('crypto');
const { createHarness } = require('../r5/runtime-harness.js');

const ROOT = path.resolve(__dirname, '../..');
const AUDIO_SOURCE = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/audio-system.js'), 'utf8');
const STEP_MIX = { grass: 0.3474, mud: 0.26064, stone: 0.36, wood: 0.3744, ash: 0.41688 };
const checks = [];
let currentGroup = 'general';

function group(name) { currentGroup = name; }
function check(name, condition, details = null) {
  checks.push({ group: currentGroup, name, status: condition ? 'PASS' : 'FAIL', details });
  return Boolean(condition);
}
function near(actual, expected, tolerance = 1e-6) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}

class FakeParam {
  constructor(value = 0) { this.value = value; this.events = []; }
  setValueAtTime(value, time) { this.value = value; this.events.push(['set', value, time]); }
  exponentialRampToValueAtTime(value, time) { this.value = value; this.events.push(['ramp', value, time]); }
  setTargetAtTime(value, time, constant) { this.value = value; this.events.push(['target', value, time, constant]); }
}

class FakeNode {
  constructor(context, kind) {
    this.context = context;
    this.kind = kind;
    this.connections = [];
    this.gain = new FakeParam(1);
    this.frequency = new FakeParam(0);
    this.detune = new FakeParam(0);
    this.Q = new FakeParam(0);
    this.pan = new FakeParam(0);
    this.startCalls = [];
    this.stopCalls = [];
    this.buffer = null;
    this.loop = false;
    context.nodes.push(this);
  }
  connect(destination) { this.connections.push(destination); return destination; }
  start(...args) { this.startCalls.push(args); }
  stop(...args) { this.stopCalls.push(args); }
}

function parseWav(data) {
  const bytes = new Uint8Array(data);
  const text = (offset, length) => Buffer.from(bytes.slice(offset, offset + length)).toString('ascii');
  if (bytes.length < 44 || text(0, 4) !== 'RIFF' || text(8, 4) !== 'WAVE') throw new Error('WAV RIFF invalide');
  let offset = 12;
  let format = null;
  let dataSize = null;
  while (offset + 8 <= bytes.length) {
    const id = text(offset, 4);
    const size = Buffer.from(bytes.slice(offset + 4, offset + 8)).readUInt32LE(0);
    if (id === 'fmt ') {
      const view = Buffer.from(bytes.slice(offset + 8, offset + 8 + size));
      format = {
        channels: view.readUInt16LE(2),
        sampleRate: view.readUInt32LE(4),
        byteRate: view.readUInt32LE(8),
        bitsPerSample: view.readUInt16LE(14)
      };
    } else if (id === 'data') {
      dataSize = size;
    }
    offset += 8 + size + (size % 2);
  }
  if (!format || dataSize === null || !format.byteRate) throw new Error('WAV fmt/data invalide');
  return {
    kind: 'decoded-wav',
    byteLength: bytes.length,
    channels: format.channels,
    sampleRate: format.sampleRate,
    bitsPerSample: format.bitsPerSample,
    durationSeconds: dataSize / format.byteRate
  };
}

class FakeAudioContext {
  constructor(options) {
    this.state = 'running';
    this.currentTime = 10;
    this.sampleRate = 44100;
    this.destination = { kind: 'destination' };
    this.nodes = [];
    this.options = options;
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  createGain() { return new FakeNode(this, 'gain'); }
  createBiquadFilter() { return new FakeNode(this, 'biquad'); }
  createOscillator() { return new FakeNode(this, 'oscillator'); }
  createBufferSource() { return new FakeNode(this, 'buffer-source'); }
  createStereoPanner() { return new FakeNode(this, 'stereo-panner'); }
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { kind: 'noise', numberOfChannels: channels, length, sampleRate, getChannelData: (channel) => data[channel] };
  }
  decodeAudioData(data, succeed, fail) {
    let result;
    try {
      if (this.options.decodeFailure) throw new Error('Décodage simulé refusé');
      result = parseWav(data);
    } catch (error) {
      if (fail) fail(error);
      return Promise.reject(error);
    }
    if (succeed) succeed(result);
    return Promise.resolve(result);
  }
}

function createAudioHarness(options = {}) {
  const fetchCalls = [];
  const manifestPath = path.join(ROOT, 'assets/audio/Gallia_Valmire_SFX/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    Math, Date, JSON, Map, Set, Promise, Number, String, Error,
    Uint8Array, ArrayBuffer, Float32Array,
    crypto: webcrypto,
    atob: (text) => Buffer.from(text, 'base64').toString('binary'),
    noise: (value) => {
      const x = Math.sin(value * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.AudioContext = class extends FakeAudioContext {
    constructor() { super(options); sandbox.context = this; }
  };
  if (!options.noFetch) {
    sandbox.fetch = async (url) => {
      fetchCalls.push(url);
      if (options.manifestFailure && String(url).endsWith('manifest.json')) {
        return { ok: false, status: 503, text: async () => '', json: async () => { throw new Error('indisponible'); } };
      }
      const relative = String(url).replace(/^\.\//, '');
      const filePath = path.join(ROOT, relative);
      if (!filePath.startsWith(ROOT + path.sep) || !fs.existsSync(filePath)) return { ok: false, status: 404, text: async () => '' };
      if (String(url).endsWith('manifest.json')) {
        return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(filePath, 'utf8')) };
      }
      let text = fs.readFileSync(filePath, 'utf8');
      if (options.corruptKey && String(url).endsWith(`${options.corruptKey}.wav.base64`)) {
        // Modifier un octet PCM sans casser RIFF ni la durée : seul le SHA-256
        // peut détecter cette corruption, ce qui rend le contre-test probant.
        const bytes = Buffer.from(text.replace(/\s+/g, ''), 'base64');
        bytes[bytes.length - 1] ^= 0x01;
        text = (bytes.toString('base64').match(/.{1,76}/g) || []).join('\n') + '\n';
      }
      return { ok: true, status: 200, text: async () => text };
    };
  }
  vm.createContext(sandbox);
  vm.runInContext(AUDIO_SOURCE, sandbox, { filename: 'audio-system.js' });
  const audio = vm.runInContext('createAudioSystem()', sandbox);
  return { audio, sandbox, fetchCalls, manifest };
}

function decodedSources(harness) {
  return harness.sandbox.context.nodes.filter((node) => node.kind === 'buffer-source' && node.buffer && node.buffer.kind === 'decoded-wav' && node.startCalls.length > 0);
}

function latestPlaybackChain(harness) {
  const sources = decodedSources(harness);
  const source = sources[sources.length - 1];
  if (!source) return null;
  const sampleGain = source.connections[0];
  const spatialGain = sampleGain && sampleGain.connections[0];
  const panner = spatialGain && spatialGain.connections[0];
  return { source, sampleGain, spatialGain, panner };
}

function proceduralRampPeaks(harness) {
  return harness.sandbox.context.nodes
    .filter((node) => node.kind === 'gain')
    .flatMap((node) => node.gain.events.filter((event) => event[0] === 'ramp').map((event) => event[1]));
}

async function testReadyPack() {
  group('chargement et gesture');
  const h = createAudioHarness();
  check('contexte absent avant gesture', h.audio.getState().created === false && h.fetchCalls.length === 0, h.audio.getState());
  h.audio.ensure();
  const first = h.audio.whenReady();
  const second = h.audio.whenReady();
  const readiness = await Promise.all([first, second, h.audio.whenReady()]);
  check('whenReady attend la fin et reste rejouable', readiness.every((value) => value === true), readiness);
  const state = h.audio.getState();
  check('22 assets décodés sans erreur', state.assets.state === 'ready' && state.assets.ready === 22 && state.assets.failed === 0, state.assets);
  check('22 SHA-256 vérifiés', state.assets.hashVerified === 22 && state.assets.hashSkipped === 0, state.assets);
  check('révision 2 chargée', state.assets.revision === '2026-12-28-SOUND-DESIGN-2', state.assets.revision);
  check('23 requêtes same-origin', h.fetchCalls.length === 23 && h.fetchCalls.every((url) => String(url).startsWith('assets/audio/Gallia_Valmire_SFX/')), h.fetchCalls);
  check('deux boucles prêtes', JSON.stringify(state.assets.loops) === JSON.stringify(['fire-loop', 'wind-outdoor']), state.assets.loops);
  check('clés du manifeste toutes chargées', h.manifest.assets.every((meta) => state.assets.keys.includes(meta.key)) && state.assets.keys.length === h.manifest.assets.length, state.assets.keys);
  check('cris non verbaux déclarés sans voix enregistrée', h.manifest.nonVerbalCriesIncluded === true && h.manifest.voicesIncluded === false && h.manifest.assets.filter((meta) => meta.category === 'villager').length === 3, h.manifest.voiceStatus);
  return h;
}

async function testOneShots(h) {
  group('pas et surfaces');
  for (const surface of ['grass', 'mud', 'stone', 'wood', 'ash']) {
    h.audio.playStep(surface);
    h.audio.playStep(surface);
    const state = h.audio.getState();
    check(`deux variantes ${surface}`, (state.counts[`sample:step-${surface}-1`] || 0) === 1 && (state.counts[`sample:step-${surface}-0`] || 0) === 1 && state.lastSurface === surface, state.counts);
    const chain = latestPlaybackChain(h);
    check(`gain réduit et équilibré ${surface}`, chain && near(chain.sampleGain.gain.value, STEP_MIX[surface]), { expected: STEP_MIX[surface], actual: chain && chain.sampleGain.gain.value });
  }
  h.audio.playStep('unknown');
  check('surface inconnue repli boue', (h.audio.getState().counts['sample:step-mud-1'] || 0) === 2, h.audio.getState().counts);

  group('épée et spatialisation');
  h.audio.playSword();
  check('whoosh sample', (h.audio.getState().counts['sample:sword-whoosh'] || 0) === 1, h.audio.getState().counts);
  const swordChain = latestPlaybackChain(h);
  check('gain épée hors pas inchangé', swordChain && near(swordChain.sampleGain.gain.value, 0.55), swordChain && swordChain.sampleGain.gain.value);
  h.audio.playImpact({ distance: 6, pan: 0.5, maxDistance: 12 });
  const chain = latestPlaybackChain(h);
  check('impact sample', (h.audio.getState().counts['sample:sword-impact'] || 0) === 1, h.audio.getState().counts);
  check('gain impact hors pas inchangé', chain && near(chain.sampleGain.gain.value, 0.65), chain && chain.sampleGain.gain.value);
  check('atténuation quadratique et panoramique', chain && near(chain.spatialGain.gain.value, 0.25) && chain.panner.kind === 'stereo-panner' && near(chain.panner.pan.value, 0.5), chain && { gain: chain.spatialGain.gain.value, pan: chain.panner.pan.value });
  const sourcesBeforeSilence = decodedSources(h).length;
  h.audio.playImpact({ distance: 12, maxDistance: 12 });
  check('impact hors portée silencieux sans repli audible', decodedSources(h).length === sourcesBeforeSilence && !h.audio.getState().counts['fallback:sword-impact'], h.audio.getState().counts);

  group('Rôdeurs et villageois');
  h.audio.playRodeurAlert({ distance: 3, pan: -0.25 });
  h.audio.playRodeurTelegraph({ distance: 3, pan: -0.25 });
  h.audio.playRodeurAttack({ distance: 3, pan: -0.25 });
  h.audio.playRodeurBreath({ distance: 3, pan: 0.25 });
  const counts = h.audio.getState().counts;
  check('quatre samples Rôdeur', ['rodeur-alert', 'rodeur-telegraph', 'rodeur-attack', 'rodeur-breath'].every((key) => (counts[`sample:${key}`] || 0) === 1), counts);
  const beforeBreathSilence = decodedSources(h).length;
  h.audio.playRodeurBreath({ distance: 7, maxDistance: 7 });
  check('respiration coupée à 7 m', decodedSources(h).length === beforeBreathSilence, h.audio.getState().counts);
  for (let variant = 0; variant < 3; variant += 1) h.audio.playVillagerCry(variant, { distance: 4, pan: variant - 1, delay: 0.12 + variant * 0.17 });
  const cryCounts = h.audio.getState().counts;
  check('trois cris non verbaux joués', [0, 1, 2].every((variant) => (cryCounts[`sample:villager-cry-${variant}`] || 0) === 1), cryCounts);
  const cryChain = latestPlaybackChain(h);
  check('délai du dernier cri conservé', cryChain && near(cryChain.source.startCalls[0][0], 10.46), cryChain && cryChain.source.startCalls);
}

async function testAmbiences(h) {
  group('vent et feu');
  h.audio.update(20, 'playing', 99, 0, { outdoor: true, fireVolume: 1 });
  check('vent extérieur actif', near(h.audio.getState().windLevel, 0.18), h.audio.getState());
  h.audio.update(20.1, 'playing', 99, 0, { outdoor: false, fireVolume: 1 });
  check('vent intérieur coupé', near(h.audio.getState().windLevel, 0.0001), h.audio.getState());
  h.audio.update(20.2, 'playing', 4.5, 0, { outdoor: true, fireVolume: 1 });
  check('feu atténué à 4,5 m', near(h.audio.getState().fireLevel, 0.15), h.audio.getState().fireLevel);
  h.audio.update(20.3, 'playing', 3, 0, { outdoor: false, fireVolume: 0.22 });
  check('bougie plus discrète', near(h.audio.getState().fireLevel, (1 - 3 / 9) * 0.30 * 0.22), h.audio.getState().fireLevel);
  const loops = decodedSources(h).filter((source) => source.loop);
  const wind = loops.find((source) => near(source.buffer.durationSeconds, 4));
  const fire = loops.find((source) => near(source.buffer.durationSeconds, 3));
  check('boucles natives bien décodées', Boolean(wind && fire), loops.map((source) => source.buffer.durationSeconds));
  check('gain de boucle vent appliqué', wind && near(wind.connections[0].gain.value, h.audio.getState().windLevel), wind && { gain: wind.connections[0].gain.value, expected: h.audio.getState().windLevel });
  check('gain de boucle feu appliqué', fire && near(fire.connections[0].gain.value, h.audio.getState().fireLevel), fire && fire.connections[0].gain.value);
  const cracklesBefore = h.audio.getState().counts.fireCrackle || 0;
  const samplesBefore = h.audio.getState().counts['sample:fire-crackle'] || 0;
  h.audio.update(30, 'playing', 3, 0, { outdoor: true, firePan: 0.4, fireVolume: 1 });
  const cracklesAfter = h.audio.getState().counts.fireCrackle || 0;
  check('crépitement sample proche', cracklesAfter === cracklesBefore + 1 && (h.audio.getState().counts['sample:fire-crackle'] || 0) === samplesBefore + 1, h.audio.getState().counts);
  h.audio.update(30.01, 'playing', 3, 0, { outdoor: true, firePan: 0.4, fireVolume: 1 });
  check('cooldown crépitement', (h.audio.getState().counts.fireCrackle || 0) === cracklesAfter, h.audio.getState().counts);
  h.audio.update(31, 'playing', 99, 0, { outdoor: true, fireVolume: 1 });
  check('pas de crépitement lointain', (h.audio.getState().counts.fireCrackle || 0) === cracklesAfter, h.audio.getState().counts);
}

async function testFallbacks() {
  group('replis et erreurs');
  const corrupted = createAudioHarness({ corruptKey: 'step-grass-0' });
  corrupted.audio.ensure();
  const corruptedReady = await corrupted.audio.whenReady();
  const corruptedState = corrupted.audio.getState();
  check('hash invalide détecté', corruptedReady === false && corruptedState.assets.state === 'partial' && corruptedState.assets.ready === 21 && corruptedState.assets.failed === 1 && corruptedState.assets.errors[0].key === 'step-grass-0', corruptedState.assets);
  check('whenReady rejoué après erreur', await corrupted.audio.whenReady() === false);
  corrupted.audio.playStep('grass');
  corrupted.audio.playStep('grass');
  check('asset corrompu utilise le repli procédural', (corrupted.audio.getState().counts['fallback:step-grass-0'] || 0) === 1 && !corrupted.audio.getState().counts['sample:step-grass-0'], corrupted.audio.getState().counts);
  const fallbackPeaks = proceduralRampPeaks(corrupted);
  check('repli des pas réduit de moitié', fallbackPeaks.includes(0.055) && fallbackPeaks.includes(0.045) && !fallbackPeaks.includes(0.11) && !fallbackPeaks.includes(0.09), fallbackPeaks);

  const manifestFailure = createAudioHarness({ manifestFailure: true });
  manifestFailure.audio.ensure();
  check('manifeste absent toujours settled', await manifestFailure.audio.whenReady() === false && await manifestFailure.audio.whenReady() === false);
  check('erreur manifeste explicite', manifestFailure.audio.getState().assets.state === 'error' && manifestFailure.audio.getState().assets.errors[0].key === 'manifest', manifestFailure.audio.getState().assets);
  manifestFailure.audio.playSword();
  check('repli épée sans manifeste', (manifestFailure.audio.getState().counts['fallback:sword-whoosh'] || 0) === 1, manifestFailure.audio.getState().counts);

  const decodeFailure = createAudioHarness({ decodeFailure: true });
  decodeFailure.audio.ensure();
  check('échec decodeAudioData contenu', await decodeFailure.audio.whenReady() === false && decodeFailure.audio.getState().assets.state === 'error' && decodeFailure.audio.getState().assets.failed === 22, decodeFailure.audio.getState().assets);
  decodeFailure.audio.playVillagerCry(0);
  check('repli cri non verbal', (decodeFailure.audio.getState().counts['fallback:villager-cry-0'] || 0) === 1, decodeFailure.audio.getState().counts);

  const unavailable = createAudioHarness({ noFetch: true });
  unavailable.audio.ensure();
  check('fetch absent repli sans rejection', await unavailable.audio.whenReady() === false && unavailable.audio.getState().assets.state === 'unavailable', unavailable.audio.getState().assets);
  unavailable.audio.playStep('stone');
  check('repli pas sans fetch', (unavailable.audio.getState().counts['fallback:step-stone-1'] || 0) === 1, unavailable.audio.getState().counts);
}

function testMissionMapping() {
  group('mapping mission réel');
  const harness = createHarness(ROOT);
  harness.loadCore();
  const { scene, camera } = harness.createScene();
  harness.sandbox.testScene = scene;
  harness.sandbox.testCamera = camera;
  harness.sandbox.testOptions = {};
  harness.sandbox.testEnvironment = harness.evaluate('buildEnvironment(testScene)');
  const mission = harness.evaluate('createMission1System(testScene, testCamera, testOptions)');
  mission.drainEvents();
  const THREE = harness.sandbox.THREE;
  const textureCache = harness.evaluate('TEXTURE_CACHE');

  function textureKey(map) {
    if (!map) return null;
    let found = null;
    textureCache.forEach((texture, key) => {
      if (!found && (map === texture || (map.image && map.image === texture.image))) found = key;
    });
    return found;
  }

  function actuallyVisible(object) {
    let current = object;
    while (current) {
      if (current.visible === false) return false;
      current = current.parent;
    }
    return true;
  }

  function groundAt(zone, x, z) {
    mission.getState().zone = zone;
    for (const [id, zoneGroup] of Object.entries(mission.getZoneGroups())) zoneGroup.visible = id === zone;
    scene.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    raycaster.camera = camera;
    const hits = raycaster.intersectObjects(scene.children, true);
    const grounds = [];
    for (const hit of hits) {
      const object = hit.object;
      if (!actuallyVisible(object)) continue;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        const key = textureKey(material && material.map);
        if (key !== 'ground-mud' && key !== 'road-cobbles') continue;
        grounds.push({ name: object.name || '(sans nom)', texture: key, y: hit.point.y });
        break;
      }
    }
    const top = grounds[0] || null;
    const audio = mission.getAudioSurface({ x, z }, zone);
    return {
      audio,
      visibleTexture: top ? top.texture : null,
      topGround: top,
      matches: top ? ((top.texture === 'road-cobbles' && audio === 'stone') || (top.texture === 'ground-mud' && audio === 'mud')) : false
    };
  }

  const cases = [
    ['village', 0, 38, 'road-cobbles', 'stone', 'route approche'],
    ['village', 5, 20, 'ground-mud', 'mud', 'sol approche hors axe'],
    ['village', 0, -14, 'road-cobbles', 'stone', 'place pavée'],
    ['village', 10, -10, 'ground-mud', 'mud', 'sol village hors pavés'],
    ['village', 2.5, -27, 'road-cobbles', 'stone', 'premier segment moulin'],
    ['village', 4.4, -39.9, 'road-cobbles', 'stone', 'segment moulin suivant'],
    ['village', 6.1, -27.9, 'road-cobbles', 'stone', 'jointure moulin'],
    ['village', 10, -40, 'ground-mud', 'mud', 'hors chemin moulin'],
    ['millPath', 40, 100, 'road-cobbles', 'stone', 'route du chemin'],
    ['millPath', 50, 100, 'ground-mud', 'mud', 'sol accessible hors route du chemin'],
    ['millPath', 40, -20, 'road-cobbles', 'stone', 'route du chemin centre'],
    ['millPath', 50, -20, 'ground-mud', 'mud', 'sol accessible hors route centre'],
    ['millExterior', 80, 16, 'ground-mud', 'mud', 'extérieur moulin'],
    ['house1', -80, 9.5, 'ground-mud', 'mud', 'maison 1 spawn'],
    ['house2', -120, 10.5, 'ground-mud', 'mud', 'maison 2 spawn'],
    ['house3', -160, 9.5, 'ground-mud', 'mud', 'maison 3 spawn'],
    ['chapel', -200, 12.5, 'ground-mud', 'mud', 'chapelle spawn'],
    ['millInterior', 120, 0, 'ground-mud', 'mud', 'moulin intérieur centre'],
    ['arena', 160, 10, 'ground-mud', 'mud', 'arène'],
    ['millPath', 40, 109, 'road-cobbles', 'stone', 'jonction village, route avant la limite'],
    ['millPath', 50, 109, 'ground-mud', 'mud', 'jonction village, sol continu avant la limite'],
    ['millPath', 40, 110, 'road-cobbles', 'stone', 'jonction village, route sur la limite'],
    ['millPath', 50, 110, 'ground-mud', 'mud', 'jonction village, sol continu sur la limite'],
    ['millPath', 40, 111, 'ground-mud', 'mud', 'jonction village, route après la limite logique'],
    ['millPath', 50, 111, 'ground-mud', 'mud', 'jonction village, sol continu après la limite'],
    ['millPath', 40, -149, 'road-cobbles', 'stone', 'jonction extérieur, route avant la limite'],
    ['millPath', 50, -149, 'ground-mud', 'mud', 'jonction extérieur, sol continu avant la limite'],
    ['millPath', 40, -150, 'road-cobbles', 'stone', 'jonction extérieur, route sur la limite'],
    ['millPath', 50, -150, 'ground-mud', 'mud', 'jonction extérieur, sol continu sur la limite'],
    ['millPath', 40, -151, 'ground-mud', 'mud', 'jonction extérieur, route après la limite logique'],
    ['millPath', 50, -151, 'ground-mud', 'mud', 'jonction extérieur, sol continu après la limite'],
    ['millPath', 36.3, 100, 'road-cobbles', 'stone', 'bord gauche, route'],
    ['millPath', 36.29, 100, 'ground-mud', 'mud', 'bord gauche, sol'],
    ['millPath', 43.7, 100, 'road-cobbles', 'stone', 'bord droit, route'],
    ['millPath', 43.71, 100, 'ground-mud', 'mud', 'bord droit, sol']
  ];
  for (const [zone, x, z, expectedTexture, expectedSurface, label] of cases) {
    const result = groundAt(zone, x, z);
    check(`texture visible et surface ${label}`, result.visibleTexture === expectedTexture && result.audio === expectedSurface && result.matches, { zone, x, z, expectedTexture, expectedSurface, ...result });
  }
  check('bande hors route accessible conservée', Math.abs(50 - 40) > 7.4 / 2 && 50 > 19.5 + 0.34 && 50 < 60.5 - 0.34 && harness.evaluate('APPROACH_HALF_WIDTH') < 7.4 / 2, { approachHalfWidth: harness.evaluate('APPROACH_HALF_WIDTH'), outsideRoadX: 50 });
  for (const zone of ['village', 'millPath', 'millExterior']) check(`extérieur ${zone}`, mission.isOutdoorZone(zone) === true);
  for (const zone of ['house1', 'house2', 'house3', 'chapel', 'millInterior', 'arena']) check(`intérieur ${zone}`, mission.isOutdoorZone(zone) === false);
  check('six incendies du village', mission.getFireSources('village').length === 6 && mission.getFireSources('village').every((fire) => fire.volume === 1), mission.getFireSources('village'));
  const candles = mission.getFireSources('house1');
  check('quatre sources de bougies dans la maison 1', candles.length === 4 && candles.every((fire) => fire.kind === 'candle' && fire.volume === 0.22), candles);
  check('foyer froid sans source de feu', !candles.some((fire) => near(fire.x, -85) && near(fire.z, -11.06)), candles);
  check('aucun feu invisible inventé sur le chemin', mission.getFireSources('millPath').length === 0 && mission.getFireSources('arena').length === 0);
  const expectedLogicalFlames = { house1: 4, house2: 4, house3: 4, chapel: 6 };
  let logicalFlameTotal = 0;
  let physicalFlameTotal = 0;
  for (const zone of Object.keys(expectedLogicalFlames)) {
    const sources = mission.getFireSources(zone);
    const logicalFlames = [];
    let physicalFlames = 0;
    const zoneGroup = mission.getZoneGroups()[zone];
    zoneGroup.updateMatrixWorld(true);
    zoneGroup.traverse((object) => {
      if (!object.name || !object.name.includes('flame')) return;
      physicalFlames += 1;
      const logical = object.name.includes(`interior-wall-flame-${zone}-`)
        || object.name.includes('altar-flame-outer-')
        || object.name.includes('stand-flame-');
      if (!logical) return;
      const position = object.getWorldPosition(new harness.sandbox.THREE.Vector3());
      logicalFlames.push({ name: object.name, x: position.x, z: position.z });
    });
    const matches = (flame, source) => source.kind === 'candle' && near(source.volume, 0.22) && near(source.x, flame.x) && near(source.z, flame.z);
    const unmatched = logicalFlames.filter((flame) => !sources.some((source) => matches(flame, source)));
    const extra = sources.filter((source) => !logicalFlames.some((flame) => matches(flame, source)));
    check(`meshes et sources audio alignés dans ${zone}`, logicalFlames.length === expectedLogicalFlames[zone] && unmatched.length === 0 && extra.length === 0, { expected: expectedLogicalFlames[zone], logical: logicalFlames.length, physical: physicalFlames, unmatched, extra });
    logicalFlameTotal += logicalFlames.length;
    physicalFlameTotal += physicalFlames;
  }
  check('18 sources pour les 20 meshes de flammes intérieures après retrait du chandelier', logicalFlameTotal === 18 && physicalFlameTotal === 20, { logicalFlameTotal, physicalFlameTotal, note: 'Les deux bougies de l’autel ont chacune un cône intérieur et extérieur, regroupés en une source. Le chandelier près du banc est retiré.' });
  check('chandelier de la chapelle supprimé sans retirer les autres bougies', harness.evaluate('MISSION1_ZONE_DEFINITIONS.chapel.obstacles.every((obstacle) => obstacle.kind !== "candles")') && expectedLogicalFlames.house1 === 4 && expectedLogicalFlames.chapel === 6);
  check('sept acteurs Rôdeur préservés', mission.getEnemyViews().size === 7 && ['rodeur-path-1', 'rodeur-path-2', 'rodeur-path-3'].every((id) => mission.getEnemyViews().get(id).maxHp === 45) && mission.getState().boss.maxHp === 450, { actors: mission.getEnemyViews().size, bossHp: mission.getState().boss.maxHp });
}

function testStaticIntegration() {
  group('intégration HTML et scripts');
  const html = fs.readFileSync(path.join(ROOT, 'LeFleauDuSangNoir.html'), 'utf8');
  const menu = fs.readFileSync(path.join(ROOT, 'mission-1-30min/js/menu-prologue-init.js'), 'utf8');
  check('CSP same-origin uniquement', html.includes("connect-src 'self'") && !html.includes("connect-src 'none'"));
  const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)).map((match) => match[1]);
  const expected = ['three.r128.min.js', 'standalone-helpers.js', 'prologue-frames.js', 'standalone-app-prefix.js', 'audio-system.js', 'rodeur-system.js', 'arrival-system.js', 'village-interactions.js', 'prologue-draw.js', 'mission-1-content.js', 'mission-1-system.js', 'menu-prologue-init.js'].map((name) => `mission-1-30min/js/${name}`);
  const classicScripts = scripts.filter((script) => expected.includes(script));
  check('ordre relatif des 12 scripts classiques préservé avec les 8 scripts M2 insérés', classicScripts.length === 12 && JSON.stringify(classicScripts) === JSON.stringify(expected), { classicScripts, allScripts: scripts });
  check('pas relié à la surface courante', menu.includes('audio.playStep(currentSurface)') && menu.includes('mission.getAudioSurface(next)'));
  check('cris sur le déclencheur unique de fuite', /arrival\.trigger\(\);\s*playBell\(\);\s*playVillagerArrivalCries\(\);/.test(menu));
  check('respiration reliée au gameplay actif', menu.includes('if (timerActive) updateRodeurBreath(worldTime);'));
  check('vent extérieur transmis à audio', menu.includes('outdoor,') && menu.includes('firePan: nearestFirePan') && menu.includes('fireVolume: nearestFireVolume'));
  check('note honnête sans parole et écoute restant à faire', html.includes('Sound design sans parole') && html.includes('Écoute et mix final encore à valider'));
}

async function main() {
  let readyHarness = null;
  try {
    readyHarness = await testReadyPack();
    await testOneShots(readyHarness);
    await testAmbiences(readyHarness);
  } catch (error) {
    check('exception pack nominal', false, { message: error.message, stack: error.stack });
  }
  try { await testFallbacks(); } catch (error) { check('exception replis', false, { message: error.message, stack: error.stack }); }
  try { testMissionMapping(); } catch (error) { check('exception mapping mission', false, { message: error.message, stack: error.stack }); }
  try { testStaticIntegration(); } catch (error) { check('exception intégration statique', false, { message: error.message, stack: error.stack }); }
  const passed = checks.filter((entry) => entry.status === 'PASS').length;
  const failed = checks.length - passed;
  const report = {
    schema: 'gallia-sound-design-test-v3',
    revision: '2026-12-28-SOUND-DESIGN-2',
    softwareOnly: true,
    realBrowser: false,
    realWebAudio: false,
    realListening: false,
    humanPlaytest: false,
    passed,
    failed,
    total: checks.length,
    checks
  };
  if (process.env.LEFLEAU_SOUND_REPORT) {
    const reportPath = path.resolve(process.env.LEFLEAU_SOUND_REPORT);
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  }
  console.log(JSON.stringify({ passed, failed, total: checks.length, report: process.env.LEFLEAU_SOUND_REPORT || null }));
  if (failed > 0) {
    for (const entry of checks.filter((item) => item.status === 'FAIL')) console.error(JSON.stringify(entry));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
