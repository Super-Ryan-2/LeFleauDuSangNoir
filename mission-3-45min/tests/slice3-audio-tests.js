
const Audio = require('../js/slice3-audio.js');

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed += 1; } catch (error) { failures.push({ name: name, error: error }); }
}
function assert(value, message) { if (!value) throw new Error(message || 'Assertion fausse'); }
function eq(actual, expected, message) {
  if (!Object.is(actual, expected)) throw new Error((message || 'Valeur différente') + ' : ' + JSON.stringify(actual) + ' !== ' + JSON.stringify(expected));
}
function near(actual, expected, tolerance, message) {
  const delta = tolerance === undefined ? 0.00001 : tolerance;
  if (Math.abs(actual - expected) > delta) throw new Error((message || 'Valeur proche attendue') + ' : ' + actual + ' !== ' + expected);
}
function lastEvent(param, type) {
  for (let i = param.events.length - 1; i >= 0; i -= 1) {
    if (!type || param.events[i].type === type) return param.events[i];
  }
  return null;
}
function midi(note) { return 440 * Math.pow(2, (note - 69) / 12); }

class Param {
  constructor(value) { this.value = value; this.events = []; }
  record(type, value, time) { this.events.push({ type: type, value: value, time: time }); }
  cancelScheduledValues(time) { this.record('cancel', undefined, time); }
  cancelAndHoldAtTime(time) { this.record('hold', this.value, time); }
  setValueAtTime(value, time) { this.record('set', value, time); }
  linearRampToValueAtTime(value, time) { this.record('ramp', value, time); }
  setTargetAtTime(value, time, constant) { this.record('target', value, time); this.timeConstant = constant; }
}
class Node {
  constructor(kind, context) {
    this.kind = kind;
    this.context = context;
    this.connections = [];
    this.startArgs = null;
    this.stopArgs = null;
    if (kind === 'gain') this.gain = new Param(1);
    if (kind === 'oscillator') this.frequency = new Param(440);
    if (kind === 'filter') { this.frequency = new Param(350); this.Q = new Param(1); }
    if (kind === 'panner') this.pan = new Param(0);
    if (kind === 'output') this.channelCount = 2;
  }
  connect(destination) { this.connections.push(destination); return destination; }
  start() { this.startArgs = Array.prototype.slice.call(arguments); }
  stop() { this.stopArgs = Array.prototype.slice.call(arguments); }
}
class FakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 1000;
    this.state = 'running';
    this.destination = new Node('destination', this);
    this.gains = [];
    this.oscillators = [];
    this.filters = [];
    this.panners = [];
    this.bufferSources = [];
  }
  createGain() { const node = new Node('gain', this); this.gains.push(node); return node; }
  createOscillator() { const node = new Node('oscillator', this); this.oscillators.push(node); return node; }
  createBiquadFilter() { const node = new Node('filter', this); this.filters.push(node); return node; }
  createStereoPanner() { const node = new Node('panner', this); this.panners.push(node); return node; }
  createBufferSource() { const node = new Node('buffer', this); this.bufferSources.push(node); return node; }
  createBuffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    return { numberOfChannels: channels, length: length, sampleRate: sampleRate, getChannelData: function () { return data; } };
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
}

function makeGame(mission) {
  return {
    mission: mission,
    player: { x: 0, y: 0, z: 0, yaw: 0, grounded: true, dashTime: 0 },
    enemies: [], bosses: [], flags: {}, world: {}
  };
}
function setup(mission, initialOptions) {
  const ac = new FakeAudioContext();
  const host = { AudioContext: function () { return ac; } };
  const options = Object.assign({
    sound: true, musicVolume: 0.55, effectsVolume: 0.8, ambienceVolume: 0.45, mono: false
  }, initialOptions || {});
  let surface = 'stone';
  const audio = Audio.create(mission, function () { return options; }, function () { return surface; }, host);
  return {
    ac: ac, audio: audio, options: options, game: makeGame(mission),
    setSurface: function (value) { surface = value; }
  };
}
function footNoises(ac) {
  return ac.bufferSources.filter(function (source) {
    return source.startArgs && source.startArgs.length >= 3 && Math.abs(source.startArgs[2] - 0.065) < 0.000001;
  });
}
function clearSources(ac) {
  ac.bufferSources.length = 0;
  ac.oscillators.length = 0;
  ac.panners.length = 0;
}

/* Les indexes de bus suivent l'ordre de création du graphe dans ensure(). */
const BUS = { master: 0, activity: 1, output: 2, music: 3, effects: 4, ambience: 5, musicA: 6, musicB: 7, musicDuck: 8, ambienceDuck: 9, ambienceNoise: 10, ambienceDrone: 11 };

test('Tempos, durées et motifs des deux missions', function () {
  eq(Audio.CONFIGS[3].tempo, 135);
  eq(Audio.CONFIGS[4].tempo, 143);
  [3, 4].forEach(function (mission) {
    const config = Audio.CONFIGS[mission];
    eq(config.steps, 16);
    eq(config.motif.length, 16);
    near((60 / config.tempo) / 2, mission === 3 ? 0.2222222222 : 0.2097902098, 0.0000001);
  });
  eq(Audio.CONFIGS[3].motif.join(','), '0,,7,,3,,7,,0,,10,,7,,3,');
  eq(Audio.CONFIGS[4].motif.join(','), '0,0,,3,0,,6,,0,0,,10,6,,3,');
});

test('Absence de Web Audio gérée sans exception', function () {
  const options = { sound: true };
  const audio = Audio.create(3, function () { return options; }, null, {});
  eq(audio.ensure(), false);
  eq(audio.tone(440, 0.1), false);
  eq(audio.noise(0.1, 0.1), false);
  eq(audio.getDebug().ready, false);
});

test('Graphe initial et volumes musique, effets et ambiances séparés', function () {
  const h = setup(3);
  eq(h.audio.ensure(), true);
  eq(h.audio.getDebug().outputChannels, 2);
  h.options.musicVolume = 0.2;
  h.options.effectsVolume = 0.3;
  h.options.ambienceVolume = 0.4;
  h.audio.setOptions();
  eq(lastEvent(h.ac.gains[BUS.music].gain, 'target').value, 0.2);
  eq(lastEvent(h.ac.gains[BUS.effects].gain, 'target').value, 0.3);
  eq(lastEvent(h.ac.gains[BUS.ambience].gain, 'target').value, 0.4);
  h.options.sound = false;
  h.audio.setOptions();
  eq(lastEvent(h.ac.gains[BUS.master].gain, 'target').value, 0);
  h.options.sound = true;
  h.audio.setOptions();
  eq(lastEvent(h.ac.gains[BUS.master].gain, 'target').value, 1);
});

test('Mode mono et retour stéréo sur le bus de sortie', function () {
  const h = setup(3, { mono: true });
  h.audio.ensure();
  eq(h.ac.gains[BUS.output].channelCount, 1);
  eq(h.ac.gains[BUS.output].channelCountMode, 'explicit');
  h.options.mono = false;
  h.audio.setOptions();
  eq(h.ac.gains[BUS.output].channelCount, 2);
  h.options.mono = true;
  h.audio.setOptions();
  eq(h.ac.gains[BUS.output].channelCount, 1);
});

test('Activation et extinction avec fondu de 0,35 s', function () {
  const h = setup(3);
  h.audio.ensure();
  eq(h.audio.getDebug().active, false);
  h.audio.setActive(true);
  eq(h.audio.getDebug().active, true);
  let ramp = lastEvent(h.ac.gains[BUS.activity].gain, 'ramp');
  eq(ramp.value, 1);
  near(ramp.time - h.ac.currentTime, 0.35);
  h.audio.setActive(false);
  ramp = lastEvent(h.ac.gains[BUS.activity].gain, 'ramp');
  eq(ramp.value, 0);
  near(ramp.time - h.ac.currentTime, 0.35);
});

test('Planification M3 à 135 BPM avec motif et index continus', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, true);
  let debug = h.audio.getDebug();
  eq(debug.stepIndex, 1);
  near(debug.nextStepTime, 0.05 + debug.stepDuration);
  eq(debug.scheduledNotes, 1);
  h.ac.currentTime = 0.3;
  h.audio.update(0, h.game, true);
  const previousNext = debug.nextStepTime;
  debug = h.audio.getDebug();
  eq(debug.stepIndex, 2);
  near(debug.nextStepTime - previousNext, debug.stepDuration);
  h.ac.currentTime = 0.5;
  h.audio.update(0, h.game, true);
  h.ac.currentTime = 0.72;
  h.audio.update(0, h.game, true);
  h.ac.currentTime = 0.83;
  h.audio.update(0, h.game, true);
  debug = h.audio.getDebug();
  eq(debug.stepIndex, 5);
  eq(debug.scheduledNotes, 2);
  const melodies = h.ac.oscillators.filter(function (node) { return node.type === 'triangle'; });
  eq(melodies.length, 2);
  near(melodies[0].frequency.value, midi(62));
  near(melodies[1].frequency.value, midi(65));
  near(melodies[1].startArgs[0] - melodies[0].startArgs[0], debug.stepDuration * 4);
});

test('Planification M4 à 143 BPM', function () {
  const h = setup(4);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, true);
  const debug = h.audio.getDebug();
  eq(debug.tempo, 143);
  eq(debug.stepIndex, 1);
  near(debug.stepDuration, 0.2097902098, 0.0000001);
  near(debug.nextStepTime, 0.05 + debug.stepDuration);
  const melody = h.ac.oscillators.filter(function (node) { return node.type === 'sawtooth'; })[0];
  assert(melody, 'Note M4 absente');
  near(melody.frequency.value, midi(48));
});

test('Transition exploration et boss sans reset du motif ni de index', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().stepIndex, 1);
  h.game.bosses.push({ dead: false, dormant: false, x: 2, z: 0 });
  h.ac.currentTime = 0.3;
  h.audio.update(0, h.game, true);
  let debug = h.audio.getDebug();
  eq(debug.state, 'boss');
  eq(debug.bus, 'b');
  eq(debug.stepIndex, 2);
  eq(lastEvent(h.ac.gains[BUS.musicA].gain, 'ramp').value, 0);
  eq(lastEvent(h.ac.gains[BUS.musicB].gain, 'ramp').value, 1);
  near(lastEvent(h.ac.gains[BUS.musicA].gain, 'ramp').time - h.ac.currentTime, 1.8);
  near(lastEvent(h.ac.gains[BUS.musicB].gain, 'ramp').time - h.ac.currentTime, 1.8);
  h.game.bosses.length = 0;
  h.ac.currentTime = 0.6;
  h.audio.update(0, h.game, true);
  debug = h.audio.getDebug();
  eq(debug.state, 'exploration');
  eq(debug.bus, 'a');
  assert(debug.stepIndex > 2, 'Index de pas réinitialisé pendant la transition');
  near(lastEvent(h.ac.gains[BUS.musicB].gain, 'ramp').time - h.ac.currentTime, 1.8);
  near(lastEvent(h.ac.gains[BUS.musicA].gain, 'ramp').time - h.ac.currentTime, 1.8);
});

test('Reset revient au bus A audible et à la exploration', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.game.bosses.push({ dead: false, dormant: false, x: 2, z: 0 });
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().bus, 'b');
  h.audio.reset(h.game);
  const debug = h.audio.getDebug();
  eq(debug.bus, 'a');
  eq(debug.state, 'exploration');
  eq(debug.region, '');
  eq(debug.stepIndex, 0);
  eq(debug.musicBusGain, 1);
  eq(debug.otherBusGain, 0);
  near(debug.nextStepTime - h.ac.currentTime, 0.05);
});

test('Ambiances M3 et transitions régionales de 1,5 s', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.game.player.y = -1;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().region, 'catacombes');
  eq(h.ac.filters[0].type, 'lowpass');
  eq(lastEvent(h.ac.filters[0].frequency, 'ramp').value, 260);
  near(lastEvent(h.ac.filters[0].frequency, 'ramp').time - h.ac.currentTime, 1.5);
  h.game.player.y = 0;
  h.game.player.z = -10;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().region, 'sanctuaire');
  eq(lastEvent(h.ac.filters[0].frequency, 'ramp').value, 180);
  eq(lastEvent(h.ac.gains[BUS.ambienceNoise].gain, 'ramp').value, 0.025);
  eq(lastEvent(h.ac.gains[BUS.ambienceDrone].gain, 'ramp').value, 0.028);
});

test('Ambiances M4 ville, abattoir et égouts', function () {
  const h = setup(4);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().region, 'ville');
  eq(h.ac.filters[0].type, 'highpass');
  eq(lastEvent(h.ac.filters[0].frequency, 'ramp').value, 1400);
  h.game.player.z = -11;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().region, 'abattoir');
  eq(h.ac.filters[0].type, 'bandpass');
  eq(lastEvent(h.ac.filters[0].frequency, 'ramp').value, 700);
  h.game.player.y = -1;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().region, 'egouts');
  eq(h.ac.filters[0].type, 'lowpass');
  eq(lastEvent(h.ac.filters[0].frequency, 'ramp').value, 240);
});

test('Télégraphes spatialisés et ducking avec retour du mix', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, false);
  h.audio.telegraph('counter', { x: 1, y: 0, z: 0 }, { windup: 0.8, signal: 'counter' });
  assert(h.ac.panners.length >= 2, 'Panner de télégraphe absent');
  near(h.ac.panners[h.ac.panners.length - 1].pan.value, 0.75);
  const musicRamps = h.ac.gains[BUS.musicDuck].gain.events.filter(function (event) { return event.type === 'ramp'; });
  const ambienceRamps = h.ac.gains[BUS.ambienceDuck].gain.events.filter(function (event) { return event.type === 'ramp'; });
  assert(musicRamps.some(function (event) { return event.value === 0.22 && Math.abs(event.time - 0.035) < 0.00001; }));
  assert(ambienceRamps.some(function (event) { return event.value === 0.3 && Math.abs(event.time - 0.035) < 0.00001; }));
  eq(musicRamps[musicRamps.length - 1].value, 1);
  near(musicRamps[musicRamps.length - 1].time, 0.8);
  h.audio.telegraph('dodge', { x: -1, y: 0, z: 0 }, { windup: 0.5, signal: 'dodge' });
  near(h.ac.panners[h.ac.panners.length - 1].pan.value, -0.75);
});

test('Pas tous les 1,45 m avec deux variantes', function () {
  const h = setup(3);
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, false);
  clearSources(h.ac);
  h.game.player.x = 1.44;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 0);
  near(h.audio.getDebug().footDistance, 1.44);
  eq(footNoises(h.ac).length, 0);
  h.game.player.x = 1.45;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 1);
  eq(h.audio.getDebug().footVariant, 1);
  near(h.audio.getDebug().footDistance, 0);
  eq(footNoises(h.ac).length, 1);
  near(footNoises(h.ac)[0].connections[0].frequency.value, 520 * 1.08);
  h.game.player.x = 2.90;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 2);
  eq(h.audio.getDebug().footVariant, 0);
  eq(footNoises(h.ac).length, 2);
  near(footNoises(h.ac)[1].connections[0].frequency.value, 520 * 0.94);
});

test('Pas bois et téléportation sans faux pas', function () {
  const h = setup(4);
  h.setSurface('wood');
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  h.audio.update(0, h.game, false);
  clearSources(h.ac);
  h.game.player.x = 1.45;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 1);
  near(footNoises(h.ac)[0].connections[0].frequency.value, 880 * 1.08);
  const tone = h.ac.oscillators.filter(function (node) { return node.type === 'sine'; })[0];
  assert(tone, 'Composante grave du pas bois absente');
  near(tone.frequency.value, 128 * 1.08);
  h.game.player.x = 8;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 1);
  eq(h.audio.getDebug().footDistance, 0);
  h.game.player.grounded = false;
  h.game.player.x = 8.5;
  h.audio.update(0, h.game, true);
  h.game.player.grounded = true;
  h.game.player.x = 9;
  h.audio.update(0, h.game, true);
  eq(h.audio.getDebug().footstepsPlayed, 1);
  near(h.audio.getDebug().footDistance, 0.5);
});

test('Son coupé ne planifie aucun nouveau source', function () {
  const h = setup(3, { sound: false });
  h.audio.ensure();
  h.audio.reset(h.game);
  h.audio.setActive(true);
  clearSources(h.ac);
  h.game.player.x = 1.45;
  h.audio.update(0, h.game, true);
  eq(h.ac.oscillators.length, 0);
  eq(h.ac.bufferSources.length, 0);
  eq(h.audio.getDebug().scheduledNotes, 0);
  eq(h.audio.getDebug().scheduledEffects, 0);
  eq(h.audio.getDebug().footstepsPlayed, 0);
  eq(lastEvent(h.ac.gains[BUS.master].gain, 'target').value, 0);
});

process.on('exit', function () {
  failures.forEach(function (failure) {
    console.error('FAIL ' + failure.name + '\n  ' + failure.error.stack);
  });
  console.log('RESULT ' + passed + '/' + (passed + failures.length) + ' audio-controls passed, ' + failures.length + ' failed');
  if (failures.length) process.exitCode = 1;
  else console.log('PASS_WEB_AUDIO_FACTICE_SEULEMENT : aucune écoute réelle validée.');
});
