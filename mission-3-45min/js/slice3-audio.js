/*
 * Audio procédural original des missions 3 et 4, sans sample, voix ni réseau.
 * Les choix de synthèse sont provisoires et le mix doit être écouté sur PC.
 * Les boucles d'une mission partagent tempo, durée, motif et index de pas.
 */
(function (root) {
  'use strict';

  var CONFIGS = {
    3: {
      tempo: 135, rootNote: 50, steps: 16,
      motif: [0, null, 7, null, 3, null, 7, null, 0, null, 10, null, 7, null, 3, null]
    },
    4: {
      tempo: 143, rootNote: 36, steps: 16,
      motif: [0, 0, null, 3, 0, null, 6, null, 0, 0, null, 10, 6, null, 3, null]
    }
  };

  var REGIONS = {
    ruines: { filter: 'bandpass', frequency: 420, noise: 0.05, drone: 55, droneGain: 0.018, delay: 5.5 },
    catacombes: { filter: 'lowpass', frequency: 260, noise: 0.035, drone: 46, droneGain: 0.022, delay: 4.2 },
    sanctuaire: { filter: 'lowpass', frequency: 180, noise: 0.025, drone: 42, droneGain: 0.028, delay: 3.8 },
    ville: { filter: 'highpass', frequency: 1400, noise: 0.025, drone: 65, droneGain: 0.015, delay: 4.5 },
    abattoir: { filter: 'bandpass', frequency: 700, noise: 0.045, drone: 48, droneGain: 0.026, delay: 3.2 },
    egouts: { filter: 'lowpass', frequency: 240, noise: 0.04, drone: 38, droneGain: 0.024, delay: 3.6 }
  };

  var SURFACES = {
    stone: { frequency: 520, tone: 92, gain: 0.022 },
    mud: { frequency: 240, tone: 64, gain: 0.027 },
    wood: { frequency: 880, tone: 128, gain: 0.023 },
    grass: { frequency: 680, tone: 82, gain: 0.018 },
    ash: { frequency: 360, tone: 74, gain: 0.02 }
  };

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
  function midi(note) { return 440 * Math.pow(2, (note - 69) / 12); }
  function copyPosition(p) { return p ? { x: p.x, y: p.y || 0, z: p.z } : null; }

  function create(mission, getOptions, getSurface, audioRoot) {
    var config = CONFIGS[mission] || CONFIGS[3];
    var host = audioRoot || root;
    var ac = null;
    var nodes = null;
    var noiseBuffer = null;
    var active = false;
    var state = 'exploration';
    var region = '';
    var busName = 'a';
    var nextStepTime = 0;
    var stepIndex = 0;
    var ambienceTimer = 0;
    var noiseOffset = 0;
    var lastPlayer = null;
    var footDistance = 0;
    var footVariant = 0;
    var listener = { x: 0, z: 0, yaw: 0 };
    var scheduledNotes = 0;
    var scheduledEffects = 0;
    var footstepsPlayed = 0;

    function options() { return getOptions() || {}; }
    function now() { return ac ? ac.currentTime : 0; }
    function holdCurrentValue(param, t) {
      if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
      else {
        var current = param.value;
        if (param.cancelScheduledValues) param.cancelScheduledValues(t);
        if (param.setValueAtTime) param.setValueAtTime(current, t);
      }
    }
    function setTarget(param, value, seconds) {
      if (!param) return;
      var t = now();
      holdCurrentValue(param, t);
      if (param.setTargetAtTime) param.setTargetAtTime(value, t, seconds === undefined ? 0.08 : seconds);
      else param.value = value;
    }
    function ramp(param, value, seconds) {
      if (!param) return;
      var t = now();
      holdCurrentValue(param, t);
      if (param.linearRampToValueAtTime) param.linearRampToValueAtTime(value, t + seconds);
      else param.value = value;
    }
    function envelope(param, start, peak, duration) {
      var attack = Math.min(0.012, duration / 3);
      if (param.setValueAtTime) param.setValueAtTime(0.0001, start);
      else param.value = 0.0001;
      if (param.linearRampToValueAtTime) {
        param.linearRampToValueAtTime(Math.max(0.0001, peak), start + attack);
        param.linearRampToValueAtTime(0.0001, start + duration);
      } else param.value = peak;
    }
    function makeNoiseBuffer() {
      var length = Math.max(1, Math.floor(ac.sampleRate * 2));
      var buffer = ac.createBuffer(1, length, ac.sampleRate);
      var data = buffer.getChannelData(0);
      var seed = 173;
      for (var i = 0; i < length; i += 1) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
      return buffer;
    }
    function applyOptions() {
      if (!nodes) return;
      var o = options();
      setTarget(nodes.master.gain, o.sound === false ? 0 : 1, 0.03);
      setTarget(nodes.music.gain, finite(o.musicVolume) ? o.musicVolume : 0.55, 0.05);
      setTarget(nodes.effects.gain, finite(o.effectsVolume) ? o.effectsVolume : 0.8, 0.05);
      setTarget(nodes.ambience.gain, finite(o.ambienceVolume) ? o.ambienceVolume : 0.45, 0.05);
      var channels = o.mono ? 1 : 2;
      if (nodes.output.channelCount !== channels) {
        try {
          nodes.output.channelCount = channels;
          nodes.output.channelCountMode = 'explicit';
          nodes.output.channelInterpretation = 'speakers';
        } catch (error) { /* Certains navigateurs figent le nombre de canaux. */ }
      }
    }
    function ensure() {
      if (ac) {
        if (ac.state === 'suspended' && ac.resume) {
          var resumed = ac.resume();
          if (resumed && resumed.catch) resumed.catch(function () {});
        }
        applyOptions();
        return true;
      }
      var AC = host.AudioContext || host.webkitAudioContext;
      if (!AC) return false;
      try { ac = new AC(); } catch (error) { ac = null; return false; }
      var master = ac.createGain();
      var activity = ac.createGain();
      var output = ac.createGain();
      var music = ac.createGain();
      var effects = ac.createGain();
      var ambience = ac.createGain();
      var musicA = ac.createGain();
      var musicB = ac.createGain();
      var musicDuck = ac.createGain();
      var ambienceDuck = ac.createGain();
      musicA.gain.value = 1; musicB.gain.value = 0;
      musicDuck.gain.value = 1; ambienceDuck.gain.value = 1;
      activity.gain.value = 0;
      output.channelCount = options().mono ? 1 : 2;
      output.channelCountMode = 'explicit';
      output.channelInterpretation = 'speakers';
      musicA.connect(musicDuck); musicB.connect(musicDuck);
      musicDuck.connect(music); music.connect(master);
      effects.connect(master);
      ambienceDuck.connect(ambience); ambience.connect(master);
      master.connect(activity); activity.connect(output); output.connect(ac.destination);
      nodes = {
        master: master, activity: activity, output: output,
        music: music, effects: effects, ambience: ambience,
        musicA: musicA, musicB: musicB, musicDuck: musicDuck, ambienceDuck: ambienceDuck,
        ambienceFilter: null, ambienceNoiseGain: null, ambienceDroneGain: null, drone: null
      };
      noiseBuffer = makeNoiseBuffer();

      var filter = ac.createBiquadFilter();
      var noiseGain = ac.createGain();
      var droneGain = ac.createGain();
      var drone = ac.createOscillator();
      var ambienceNoise = ac.createBufferSource();
      noiseGain.gain.value = 0; droneGain.gain.value = 0;
      drone.type = 'sine'; drone.frequency.value = 55;
      ambienceNoise.buffer = noiseBuffer; ambienceNoise.loop = true;
      ambienceNoise.connect(filter); filter.connect(noiseGain); noiseGain.connect(ambienceDuck);
      drone.connect(droneGain); droneGain.connect(ambienceDuck);
      ambienceNoise.start(); drone.start();
      nodes.ambienceFilter = filter;
      nodes.ambienceNoiseGain = noiseGain;
      nodes.ambienceDroneGain = droneGain;
      nodes.drone = drone;
      nextStepTime = ac.currentTime + 0.05;
      applyOptions();
      return true;
    }

    function panFor(position) {
      if (!position || !finite(position.x) || !finite(position.z)) return 0;
      var dx = position.x - listener.x, dz = position.z - listener.z;
      var length = Math.hypot(dx, dz);
      if (length < 0.001) return 0;
      var fx = -Math.sin(listener.yaw), fz = -Math.cos(listener.yaw);
      var rightX = -fz, rightZ = fx;
      return clamp((dx * rightX + dz * rightZ) / length, -1, 1) * 0.75;
    }
    function connectSource(source, gainNode, destination, position) {
      source.connect(gainNode);
      if (ac.createStereoPanner && position) {
        var panner = ac.createStereoPanner();
        panner.pan.value = panFor(position);
        gainNode.connect(panner); panner.connect(destination);
      } else gainNode.connect(destination);
    }
    function toneAt(freq, duration, type, gain, delay, position, destination, family) {
      if (!ac || !noiseBuffer || options().sound === false) return false;
      var start = now() + Math.max(0, delay || 0);
      var oscillator = ac.createOscillator();
      var gainNode = ac.createGain();
      oscillator.type = type || 'square';
      oscillator.frequency.value = Math.max(20, freq);
      envelope(gainNode.gain, start, gain === undefined ? 0.04 : gain, Math.max(0.02, duration));
      connectSource(oscillator, gainNode, destination || nodes[family || 'effects'], position);
      oscillator.start(start); oscillator.stop(start + Math.max(0.02, duration) + 0.02);
      scheduledEffects += 1;
      return true;
    }
    function noiseAt(duration, gain, delay, position, destination, family, frequency) {
      if (!ac || !noiseBuffer || options().sound === false) return false;
      var start = now() + Math.max(0, delay || 0);
      var source = ac.createBufferSource();
      var gainNode = ac.createGain();
      var filter = ac.createBiquadFilter();
      source.buffer = noiseBuffer;
      filter.type = 'bandpass';
      filter.frequency.value = frequency || 700;
      filter.Q.value = 0.7;
      envelope(gainNode.gain, start, gain === undefined ? 0.04 : gain, Math.max(0.02, duration));
      source.connect(filter); filter.connect(gainNode);
      if (ac.createStereoPanner && position) {
        var panner = ac.createStereoPanner();
        panner.pan.value = panFor(position);
        gainNode.connect(panner); panner.connect(destination || nodes[family || 'effects']);
      } else gainNode.connect(destination || nodes[family || 'effects']);
      noiseOffset = (noiseOffset + 0.37) % 1.5;
      source.start(start, noiseOffset, Math.max(0.02, duration));
      scheduledEffects += 1;
      return true;
    }

    function setState(next) {
      if (next === state || !nodes) return;
      var previousBus = nodes[busName === 'a' ? 'musicA' : 'musicB'];
      busName = busName === 'a' ? 'b' : 'a';
      var nextBus = nodes[busName === 'a' ? 'musicA' : 'musicB'];
      ramp(previousBus.gain, 0, 1.8);
      ramp(nextBus.gain, 1, 1.8);
      state = next;
    }
    function gameState(g) {
      var p = g.player;
      var boss = (g.bosses || []).some(function (b) {
        return !b.dead && !b.dormant && Math.hypot(p.x - b.x, p.z - b.z) < 18;
      });
      if (boss) return 'boss';
      var combat = (g.enemies || []).some(function (e) {
        return !e.dead && e.state !== 'idle' && Math.hypot(p.x - e.x, p.z - e.z) < 12;
      });
      return combat ? 'combat' : 'exploration';
    }
    function gameRegion(g) {
      var p = g.player;
      if (g.mission === 3) {
        if (p.y < -0.5) return 'catacombes';
        if (p.z < -8 && Math.abs(p.x) < 11) return 'sanctuaire';
        return 'ruines';
      }
      if (p.y < -0.5) return 'egouts';
      if (p.z < -10 && Math.abs(p.x) < 10) return 'abattoir';
      return 'ville';
    }
    function setRegion(next) {
      if (next === region || !nodes) return;
      region = next;
      var r = REGIONS[region] || REGIONS.ruines;
      nodes.ambienceFilter.type = r.filter;
      ramp(nodes.ambienceFilter.frequency, r.frequency, 1.5);
      ramp(nodes.ambienceNoiseGain.gain, r.noise, 1.5);
      ramp(nodes.ambienceDroneGain.gain, r.droneGain, 1.5);
      ramp(nodes.drone.frequency, r.drone, 1.5);
      ambienceTimer = Math.min(ambienceTimer || 1, 1);
    }
    function musicNote(step, start, destination) {
      var beat = 60 / config.tempo;
      var stepDuration = beat / 2;
      var semitone = config.motif[step % config.steps];
      var playMelody = semitone !== null && (state === 'boss' || state === 'combat' || step % 4 === 0);
      if (playMelody) {
        var note = config.rootNote + semitone + (state === 'exploration' ? 12 : 0);
        var duration = stepDuration * (state === 'exploration' ? 1.6 : 0.85);
        var gain = state === 'boss' ? 0.05 : (state === 'combat' ? 0.04 : 0.032);
        var noteScheduled = toneAt(midi(note), duration, mission === 4 ? 'sawtooth' : 'triangle', gain,
          start - now(), null, destination, 'music');
        if (mission === 3 && state !== 'exploration') {
          toneAt(midi(note + 7), duration * 0.8, 'sine', gain * 0.35,
            start - now(), null, destination, 'music');
        }
        if (noteScheduled) scheduledNotes += 1;
      }
      var percussion = state === 'boss' ? step % 2 === 0 : (state === 'combat' && step % 4 === 0);
      if (percussion) {
        noiseAt(0.055, state === 'boss' ? 0.026 : 0.016, start - now(), null,
          destination, 'music', mission === 4 ? 1800 : 900);
      }
      if (state === 'boss' && step % 8 === 0) {
        toneAt(midi(config.rootNote - 12), stepDuration * 1.8, 'sine', 0.045,
          start - now(), null, destination, 'music');
      }
    }
    function scheduleMusic() {
      if (!ac || !nodes || !active) return;
      var stepDuration = (60 / config.tempo) / 2;
      if (nextStepTime < ac.currentTime - 0.25) nextStepTime = ac.currentTime + 0.03;
      var destination = nodes[busName === 'a' ? 'musicA' : 'musicB'];
      var guard = 0;
      while (nextStepTime < ac.currentTime + 0.12 && guard < 8) {
        musicNote(stepIndex, nextStepTime, destination);
        stepIndex += 1;
        nextStepTime += stepDuration;
        guard += 1;
      }
    }
    function ambientSignature() {
      var position = { x: listener.x, z: listener.z };
      if (region === 'sanctuaire' || region === 'catacombes') {
        noiseAt(0.7, 0.016, 0, position, nodes.ambienceDuck, 'ambience', 260);
        toneAt(region === 'sanctuaire' ? 48 : 52, 0.65, 'sine', 0.012, 0.08, position, nodes.ambienceDuck, 'ambience');
      } else if (region === 'ville' || region === 'abattoir') {
        toneAt(region === 'ville' ? 1240 : 82, region === 'ville' ? 0.035 : 0.16,
          region === 'ville' ? 'square' : 'sawtooth', 0.014, 0, position, nodes.ambienceDuck, 'ambience');
        noiseAt(0.08, 0.012, 0.03, position, nodes.ambienceDuck, 'ambience', region === 'ville' ? 2100 : 650);
      } else {
        noiseAt(0.22, 0.014, 0, position, nodes.ambienceDuck, 'ambience', 620);
        toneAt(96, 0.06, 'triangle', 0.01, 0.04, position, nodes.ambienceDuck, 'ambience');
      }
    }
    function footsteps(dt, g, running) {
      var p = g.player;
      var current = copyPosition(p);
      if (!running || !p.grounded || p.dashTime > 0) {
        lastPlayer = current;
        return;
      }
      if (!lastPlayer) { lastPlayer = current; return; }
      var distance = Math.hypot(current.x - lastPlayer.x, current.z - lastPlayer.z);
      lastPlayer = current;
      if (distance > 3) { footDistance = 0; return; }
      footDistance += distance;
      var count = Math.min(4, Math.floor(footDistance / 1.45));
      if (!count) return;
      footDistance -= count * 1.45;
      var surfaceName = 'stone';
      try { surfaceName = getSurface ? getSurface(g) : 'stone'; } catch (error) { surfaceName = 'stone'; }
      var surface = SURFACES[surfaceName] || SURFACES.stone;
      for (var i = 0; i < count; i += 1) {
        footVariant = 1 - footVariant;
        var variation = footVariant ? 1.08 : 0.94;
        var noiseScheduled = noiseAt(0.065, surface.gain, i * 0.045, current, nodes.effects, 'effects', surface.frequency * variation);
        var toneScheduled = toneAt(surface.tone * variation, 0.045, 'sine', surface.gain * 0.35,
          i * 0.045, current, nodes.effects, 'effects');
        if (noiseScheduled || toneScheduled) footstepsPlayed += 1;
      }
    }

    function update(dt, g, running) {
      if (!ac || !nodes || !g || !active) return;
      listener.x = g.player.x; listener.z = g.player.z; listener.yaw = g.player.yaw || 0;
      setState(gameState(g));
      setRegion(gameRegion(g));
      if (running) {
        scheduleMusic();
        ambienceTimer -= dt;
        if (ambienceTimer <= 0) {
          ambientSignature();
          ambienceTimer = (REGIONS[region] || REGIONS.ruines).delay;
        }
      }
      footsteps(dt, g, running);
    }
    function reset(g) {
      state = 'exploration'; region = ''; busName = 'a';
      stepIndex = 0; footDistance = 0; footVariant = 0; footstepsPlayed = 0; noiseOffset = 0;
      lastPlayer = g ? copyPosition(g.player) : null;
      ambienceTimer = 1;
      if (ac) nextStepTime = ac.currentTime + 0.05;
      if (nodes) {
        [nodes.musicA, nodes.musicB, nodes.musicDuck, nodes.ambienceDuck].forEach(function (node) {
          if (node.gain.cancelScheduledValues) node.gain.cancelScheduledValues(now());
        });
        nodes.musicA.gain.value = 1; nodes.musicB.gain.value = 0;
        nodes.musicDuck.gain.value = 1; nodes.ambienceDuck.gain.value = 1;
      }
    }
    function setActive(value) {
      active = !!value;
      if (nodes) ramp(nodes.activity.gain, active ? 1 : 0, 0.35);
      if (active && ac) nextStepTime = ac.currentTime + 0.05;
    }
    function duck(seconds) {
      if (!nodes) return;
      ramp(nodes.musicDuck.gain, 0.22, 0.035);
      ramp(nodes.ambienceDuck.gain, 0.3, 0.035);
      var t = now();
      var duration = Math.max(0.35, seconds || 0.8);
      [nodes.musicDuck, nodes.ambienceDuck].forEach(function (node) {
        if (node.gain.setValueAtTime) node.gain.setValueAtTime(node === nodes.musicDuck ? 0.22 : 0.3, t + 0.04);
        if (node.gain.linearRampToValueAtTime) node.gain.linearRampToValueAtTime(1, t + duration);
      });
    }
    function telegraph(signal, source, attack) {
      if (!ensure()) return;
      var position = source ? { x: source.x, y: source.y || 0, z: source.z } : null;
      duck(attack && attack.windup ? Math.max(0.5, attack.windup) : 0.8);
      if (attack && attack.face === 'metal') {
        toneAt(1320, 0.045, 'square', 0.045, 0, position, nodes.effects, 'effects');
        toneAt(1320, 0.045, 'square', 0.045, attack.feint ? 0.18 : 0.09, position, nodes.effects, 'effects');
      } else if (signal === 'counter') {
        toneAt(880, 0.08, 'square', 0.05, 0, position, nodes.effects, 'effects');
        toneAt(1320, 0.06, 'square', 0.035, 0.09, position, nodes.effects, 'effects');
      } else {
        toneAt(170, 0.12, 'sawtooth', 0.05, 0, position, nodes.effects, 'effects');
        toneAt(90, 0.16, 'sawtooth', 0.04, 0.1, position, nodes.effects, 'effects');
      }
    }
    function getDebug() {
      var currentBus = nodes ? nodes[busName === 'a' ? 'musicA' : 'musicB'] : null;
      var otherBus = nodes ? nodes[busName === 'a' ? 'musicB' : 'musicA'] : null;
      return {
        ready: !!ac, active: active, state: state, region: region, tempo: config.tempo,
        loopSteps: config.steps, stepDuration: (60 / config.tempo) / 2,
        motif: config.motif.slice(), stepIndex: stepIndex, nextStepTime: nextStepTime, bus: busName,
        footDistance: footDistance, footVariant: footVariant, footstepsPlayed: footstepsPlayed,
        scheduledNotes: scheduledNotes, scheduledEffects: scheduledEffects,
        outputChannels: nodes ? nodes.output.channelCount : 0,
        musicVolume: nodes ? nodes.music.gain.value : 0,
        effectsVolume: nodes ? nodes.effects.gain.value : 0,
        ambienceVolume: nodes ? nodes.ambience.gain.value : 0,
        activityGain: nodes ? nodes.activity.gain.value : 0,
        musicBusGain: currentBus ? currentBus.gain.value : 0,
        otherBusGain: otherBus ? otherBus.gain.value : 0,
        musicDuckGain: nodes ? nodes.musicDuck.gain.value : 0,
        ambienceDuckGain: nodes ? nodes.ambienceDuck.gain.value : 0,
        ambienceFilter: nodes && nodes.ambienceFilter ? nodes.ambienceFilter.type : '',
        listener: { x: listener.x, z: listener.z, yaw: listener.yaw }
      };
    }

    return {
      ensure: ensure, setOptions: applyOptions, update: update, reset: reset, setActive: setActive,
      tone: function (freq, duration, type, gain, delay, position, family) {
        if (!ensure()) return false;
        return toneAt(freq, duration, type, gain, delay, position, nodes[family || 'effects'], family || 'effects');
      },
      noise: function (duration, gain, delay, position, family, frequency) {
        if (!ensure()) return false;
        return noiseAt(duration, gain, delay, position, nodes[family || 'effects'], family || 'effects', frequency);
      },
      telegraph: telegraph, duck: duck, getDebug: getDebug
    };
  }

  var API = { create: create, CONFIGS: CONFIGS, REGIONS: REGIONS, SURFACES: SURFACES };
  root.GalliaSlice3Audio = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
