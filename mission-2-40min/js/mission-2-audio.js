// Audio procedural de la mission 2 : musique instrumentale partagee et signals
// de cloches spatialises. Aucune voix, aucun fichier externe.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mission-2-content.js"));
  else root.GalliaMission2Audio = factory(root.GalliaMission2Content);
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT) {
  "use strict";

  function createMission2Audio(options = {}) {
    const legacyAudio = options.legacyAudio || null;
    const getListener = typeof options.getListener === "function" ? options.getListener : () => null;
    let context = options.context || null;
    let master = null;
    let musicBus = null;
    let sfxBus = null;
    let ambienceBus = null;
    let windSource = null;
    let enabled = options.enabled !== false;
    let active = false;
    let nextNoteTime = 0;
    let noteIndex = 0;
    let lastMode = "exploration";
    let listener = null;
    let noiseSeed = 0x2f6e2b1;

    function random() {
      noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
      return noiseSeed / 4294967296;
    }

    function audioContextConstructor() {
      if (options.contextFactory) return options.contextFactory;
      if (typeof globalThis !== "undefined" && globalThis.AudioContext) return globalThis.AudioContext;
      if (typeof globalThis !== "undefined" && globalThis.webkitAudioContext) return globalThis.webkitAudioContext;
      return null;
    }

    function setParam(param, value, time, duration = 0.08) {
      if (!param) return;
      const now = Number.isFinite(time) ? time : context ? context.currentTime : 0;
      if (typeof param.cancelScheduledValues === "function") param.cancelScheduledValues(now);
      if (typeof param.setTargetAtTime === "function") param.setTargetAtTime(value, now, Math.max(0.005, duration / 3));
      else param.value = value;
    }

    function connect(node, destination) {
      if (node && typeof node.connect === "function") node.connect(destination);
      return node;
    }

    function ensure() {
      if (!context) {
        const Constructor = audioContextConstructor();
        if (!Constructor) return false;
        try {
          context = typeof Constructor === "function" ? new Constructor() : Constructor();
        } catch (error) {
          context = null;
          return false;
        }
      }
      if (!master) {
        master = context.createGain();
        musicBus = context.createGain();
        sfxBus = context.createGain();
        ambienceBus = context.createGain();
        connect(musicBus, master);
        connect(sfxBus, master);
        connect(ambienceBus, master);
        connect(master, context.destination);
        master.gain.value = enabled ? 0.58 : 0;
        musicBus.gain.value = 0;
        sfxBus.gain.value = 0.72;
        ambienceBus.gain.value = 0;
        nextNoteTime = context.currentTime + 0.06;
        startWind();
      }
      if (typeof context.resume === "function" && context.state === "suspended") {
        const result = context.resume();
        if (result && typeof result.catch === "function") result.catch(() => {});
      }
      return true;
    }

    function startWind() {
      if (!context || !ambienceBus || windSource || typeof context.createBuffer !== "function") return;
      const length = Math.max(1, Math.floor(context.sampleRate * 2));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let index = 0; index < length; index += 1) {
        last = last * 0.96 + (random() * 2 - 1) * 0.04;
        data[index] = last;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 540;
      connect(source, filter);
      connect(filter, ambienceBus);
      source.start(0);
      windSource = source;
    }

    function setEnabled(value) {
      enabled = Boolean(value);
      if (context && master) setParam(master.gain, enabled ? 0.58 : 0, context.currentTime, 0.05);
    }

    function setActive(value) {
      active = Boolean(value);
      if (!context) return;
      if (active) nextNoteTime = Math.max(nextNoteTime, context.currentTime + 0.04);
      updateMix(context.currentTime, active ? lastMode : "paused", { dialogue: false, outdoor: false });
    }

    function tone(frequency, start, duration, gainValue, type = "triangle", destination = null, detune = 0) {
      if (!context || !enabled) return null;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
      if (detune && oscillator.detune) oscillator.detune.setValueAtTime(detune, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), start + Math.min(0.018, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      connect(oscillator, gain);
      connect(gain, destination || sfxBus);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
      return { oscillator, gain };
    }

    function noise(start, duration, gainValue, frequency = 900, destination = null) {
      if (!context || !enabled || typeof context.createBuffer !== "function") return;
      const length = Math.max(1, Math.floor(context.sampleRate * duration));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) data[index] = random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(frequency, start);
      const gain = context.createGain();
      gain.gain.setValueAtTime(gainValue, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      connect(source, filter);
      connect(filter, gain);
      connect(gain, destination || sfxBus);
      source.start(start);
      source.stop(start + duration + 0.02);
    }

    function spatialBus(event, maximum = 16) {
      if (!context || !sfxBus) return null;
      listener = getListener() || listener;
      if (!listener || !event || !Number.isFinite(event.x) || !Number.isFinite(event.z) || typeof context.createStereoPanner !== "function") return sfxBus;
      const position = listener.position || listener;
      const yaw = Number.isFinite(listener.yaw) ? listener.yaw : 0;
      const dx = event.x - position.x;
      const dz = event.z - position.z;
      const distance = Math.hypot(dx, dz);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const side = distance > 0.0001 ? (dx * rightX + dz * rightZ) / distance : 0;
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, side * Math.min(1, distance / 2)));
      const gain = context.createGain();
      gain.gain.value = Math.max(0, 1 - distance / maximum);
      connect(panner, gain);
      connect(gain, sfxBus);
      return panner;
    }

    function motifNote(index, start, duration, gainValue, type, destination) {
      const motif = CONTENT.audio.motif;
      return tone(motif[index % motif.length], start, duration, gainValue, type, destination);
    }

    function scheduleMusic() {
      if (!context || !active || !enabled) return;
      const beat = 60 / CONTENT.audio.bpm;
      const horizon = context.currentTime + 0.14;
      let scheduled = 0;
      while (nextNoteTime < horizon && scheduled < 8) {
        const index = noteIndex % CONTENT.audio.beatsPerLoop;
        const mode = lastMode;
        const level = mode === "boss" ? 0.12 : mode === "combat" ? 0.085 : 0.052;
        motifNote(index % CONTENT.audio.motif.length, nextNoteTime, beat * 0.72, level, mode === "boss" ? "sawtooth" : "triangle", musicBus);
        if (mode !== "exploration" && index % 2 === 0) {
          motifNote((index + 2) % CONTENT.audio.motif.length, nextNoteTime, beat * 0.45, level * 0.42, "sine", musicBus);
        }
        if (mode === "boss" && index % 4 === 0) noise(nextNoteTime, 0.09, 0.028, 420, musicBus);
        nextNoteTime += beat;
        noteIndex = (noteIndex + 1) % CONTENT.audio.beatsPerLoop;
        scheduled += 1;
      }
    }

    function updateMix(time, mode, state) {
      if (!context || !musicBus) return;
      const playing = active && mode !== "paused" && mode !== "menu" && mode !== "blackout";
      const duck = state.dialogue ? 0.42 : 1;
      const musicLevel = playing ? (mode === "boss" ? 0.9 : mode === "combat" ? 0.74 : 0.52) * duck : 0;
      setParam(musicBus.gain, musicLevel, time, CONTENT.audio.transitionSeconds);
      setParam(ambienceBus.gain, playing ? (state.outdoor ? 0.22 : 0.1) * duck : 0, time, CONTENT.audio.transitionSeconds);
    }

    function update(time, mode, state = {}) {
      listener = getListener() || listener;
      if (!context || !master) return;
      const combat = Boolean(state.bossActive || (Number.isFinite(state.threat) && state.threat > 0.42));
      lastMode = state.bossActive ? "boss" : combat ? "combat" : "exploration";
      const mixedMode = mode === "playing" ? lastMode : mode;
      updateMix(context.currentTime, mixedMode, {
        dialogue: Boolean(state.dialogue),
        outdoor: Boolean(state.outdoor)
      });
      if (active && mode === "playing" && !state.dialogue) scheduleMusic();
      else nextNoteTime = Math.max(nextNoteTime, context.currentTime + 0.05);
    }

    function signal(event) {
      if (!context || !enabled || !active) return;
      const now = context.currentTime + 0.005;
      const destination = spatialBus(event, 20);
      const kind = event.signal && event.signal.kind ? event.signal.kind : event.type;
      if (kind === "wave") {
        [0, 1, 2].forEach((index) => motifNote(index, now + index * 0.2, 0.34, 0.16, "sine", destination));
      } else if (kind === "lance") {
        motifNote(3, now, 0.11, 0.18, "square", destination);
      } else if (kind === "bell" || kind === "choir" || kind === "boss-start" || kind === "phase-2") {
        [0, 2, 4, 6].forEach((index, order) => motifNote(index, now + order * 0.035, 0.72, 0.075, "sawtooth", destination));
      } else if (kind === "resonator-break" || kind === "resonator-respawn" || kind === "resonator-hit") {
        motifNote(5, now, 0.22, 0.12, "square", destination);
        motifNote(7, now + 0.08, 0.28, 0.08, "triangle", destination);
      } else if (kind === "exposure" || kind === "rite" || kind === "reward") {
        [0, 2, 4, 7].forEach((index, order) => motifNote(index, now + order * 0.16, 0.42, 0.1, "triangle", destination));
      } else if (kind === "collapse" || kind === "boss-death") {
        noise(now, 0.65, 0.16, 260, destination);
        motifNote(0, now, 0.8, 0.12, "sawtooth", destination);
      } else if (kind === "immune") {
        motifNote(1, now, 0.09, 0.055, "square", destination);
      }
    }

    function handleEvent(event) {
      if (!event || !context || !enabled || !active) return;
      if (event.signal) signal(event);
      const now = context.currentTime + 0.003;
      if (event.type === "step" && legacyAudio && typeof legacyAudio.playStep === "function") {
        legacyAudio.playStep(event.surface || "stone");
      } else if (event.type === "playerAttack" && legacyAudio && typeof legacyAudio.playSword === "function") {
        legacyAudio.playSword();
      } else if (event.type === "gateOpen" || event.type === "doorOpen") {
        motifNote(0, now, 0.36, 0.09, "triangle", spatialBus(event, 12));
        noise(now, 0.18, 0.04, 360, spatialBus(event, 12));
      } else if (event.type === "riteCompleted" || event.type === "reward" || event.type === "tutorialComplete") {
        signal({ type: event.type, signal: { kind: event.type === "riteCompleted" ? "rite" : event.type === "reward" ? "reward" : "exposure" }, x: event.x, z: event.z });
      } else if (event.type === "checkpoint") {
        motifNote(2, now, 0.24, 0.055, "sine", sfxBus);
      } else if (event.type === "positionRejected" || event.type === "progressionRejected" || event.type === "saveError") {
        motifNote(0, now, 0.08, 0.04, "square", sfxBus);
      }
    }

    function getState() {
      return {
        available: Boolean(context),
        active,
        enabled,
        mode: lastMode,
        bpm: CONTENT.audio.bpm,
        beatsPerLoop: CONTENT.audio.beatsPerLoop,
        loopSeconds: CONTENT.audio.beatsPerLoop * 60 / CONTENT.audio.bpm,
        motif: CONTENT.audio.motif.slice(),
        noteIndex,
        nextNoteTime,
        voices: false
      };
    }

    return Object.freeze({
      ensure,
      setEnabled,
      setActive,
      update,
      handleEvent,
      getState
    });
  }

  return Object.freeze({ createMission2Audio });
});
