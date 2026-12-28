/* Audio procedural original de la Cité-Noire : aucune voix, aucun échantillon externe. */
(function attachMission4Audio(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Mission4Audio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Audio(root) {
  "use strict";

  const BPM = 143;
  const STEPS_PER_BEAT = 2;
  const LOOP_STEPS = 64;
  const LOOP_DURATION = LOOP_STEPS / (BPM / 60 * STEPS_PER_BEAT);
  const TRANSITION_DURATION = 1.8;
  const STEP_DISTANCE = 1.45;
  const MOTIF = Object.freeze([50, 51, 53, 49, 50, 48, 46, 45]);
  const MUSIC_STATES = Object.freeze(["exploration", "combat", "boss"]);
  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    music: 0.55,
    effects: 0.8,
    ambience: 0.45,
    mono: false
  });
  const SURFACES = Object.freeze({
    stone: Object.freeze({ frequency: 180, filter: 1050, volume: 0.12 }),
    wood: Object.freeze({ frequency: 135, filter: 780, volume: 0.13 }),
    mud: Object.freeze({ frequency: 95, filter: 520, volume: 0.11 }),
    water: Object.freeze({ frequency: 120, filter: 1450, volume: 0.1 })
  });

  function finite(value, fallback = 0) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function midi(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function hash(index) {
    let value = (Math.floor(index) + 0x9e3779b9) >>> 0;
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 4294967296;
  }

  function setValue(param, value, time = 0) {
    if (!param) return;
    if (typeof param.setValueAtTime === "function") param.setValueAtTime(value, time);
    else param.value = value;
  }

  function rampParam(param, value, time, duration, cancel = true) {
    if (!param) return;
    const now = finite(time);
    if (cancel && typeof param.cancelScheduledValues === "function") param.cancelScheduledValues(now);
    const current = finite(param.value, value);
    setValue(param, current, now);
    if (typeof param.linearRampToValueAtTime === "function") param.linearRampToValueAtTime(value, now + Math.max(0.001, duration));
    else param.value = value;
  }

  function copyPosition(position) {
    return position ? { x: finite(position.x), y: finite(position.y), z: finite(position.z) } : null;
  }

  class Mission4Audio {
    constructor(options = {}) {
      this.context = options.context || null;
      this.contextFactory = options.contextFactory || null;
      this.ownsContext = !options.context;
      this.settings = { ...DEFAULT_SETTINGS, ...(options.settings || {}) };
      this.musicState = MUSIC_STATES.includes(options.musicState) ? options.musicState : "exploration";
      this.pendingMusicState = this.musicState;
      this.unlocked = false;
      this.disposed = false;
      this.stepIndex = 0;
      this.nextStepTime = 0;
      this.nextCrackleTime = 0;
      this.stepAccumulator = 0;
      this.surfaceSteps = { stone: 0, wood: 0, mud: 0, water: 0 };
      this.riteUntil = -1;
      this.sources = new Set();
      this.ambienceSources = [];
      this.stats = {
        unlocks: 0,
        scheduledNotes: 0,
        scheduledSteps: 0,
        transitions: [],
        cues: [],
        footsteps: [],
        rites: [],
        environment: [],
        listenerUpdates: 0
      };
    }

    async unlock() {
      if (this.disposed) return false;
      if (!this.context) {
        if (!this.contextFactory) {
          const AudioContextClass = root.AudioContext || root.webkitAudioContext;
          if (!AudioContextClass) return false;
          this.contextFactory = () => new AudioContextClass();
        }
        this.context = this.contextFactory();
      }
      const context = this.context;
      if (!context) return false;
      if (!this.master) this.buildGraph(context);
      if (context.state === "suspended" && typeof context.resume === "function") await context.resume();
      this.unlocked = context.state !== "closed";
      if (this.unlocked) {
        this.stats.unlocks += 1;
        const now = context.currentTime;
        if (!this.nextStepTime || this.nextStepTime < now - LOOP_DURATION) this.nextStepTime = now + 0.06;
        this.nextCrackleTime = Math.max(this.nextCrackleTime, now + 0.1);
        this.applySettings(0.03);
        this.applyMusicState(this.pendingMusicState, now, 0.03);
      }
      return this.unlocked;
    }

    buildGraph(context) {
      this.master = context.createGain();
      this.compressor = context.createDynamicsCompressor();
      this.mix = context.createGain();
      this.musicGain = context.createGain();
      this.effectsGain = context.createGain();
      this.ambienceGain = context.createGain();
      this.patternGains = {};
      MUSIC_STATES.forEach((state) => {
        const gain = context.createGain();
        gain.gain.value = state === this.pendingMusicState ? 1 : 0;
        gain.connect(this.musicGain);
        this.patternGains[state] = gain;
      });
      this.musicGain.connect(this.mix);
      this.effectsGain.connect(this.mix);
      this.ambienceGain.connect(this.mix);
      this.mix.connect(this.compressor);
      this.compressor.connect(this.master);
      this.master.connect(context.destination);
      if (this.compressor.threshold) {
        setValue(this.compressor.threshold, -18, 0);
        setValue(this.compressor.knee, 12, 0);
        setValue(this.compressor.ratio, 5, 0);
        setValue(this.compressor.attack, 0.004, 0);
        setValue(this.compressor.release, 0.18, 0);
      }
      this.noiseBuffer = this.makeNoiseBuffer(context, 2);
      this.buildAmbience(context);
      this.applySettings(0);
    }

    makeNoiseBuffer(context, seconds) {
      const length = Math.max(1, Math.floor(context.sampleRate * seconds));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      let previous = 0;
      for (let index = 0; index < length; index += 1) {
        const white = hash(index * 2 + 17) * 2 - 1;
        previous = previous * 0.72 + white * 0.28;
        data[index] = clamp(previous * 0.82 + white * 0.18, -1, 1);
      }
      return buffer;
    }

    buildAmbience(context) {
      const wind = context.createBufferSource();
      wind.buffer = this.noiseBuffer;
      wind.loop = true;
      const windFilter = context.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 480;
      windFilter.Q.value = 0.55;
      this.windGain = context.createGain();
      this.windGain.gain.value = 0;
      wind.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.ambienceGain);
      wind.start(0);
      this.windFilter = windFilter;
      this.ambienceSources.push(wind);

      const metal = context.createOscillator();
      metal.type = "sine";
      metal.frequency.value = 43;
      const metalFilter = context.createBiquadFilter();
      metalFilter.type = "lowpass";
      metalFilter.frequency.value = 120;
      this.metalGain = context.createGain();
      this.metalGain.gain.value = 0;
      metal.connect(metalFilter);
      metalFilter.connect(this.metalGain);
      this.metalGain.connect(this.ambienceGain);
      metal.start(0);
      this.ambienceSources.push(metal);

      const fire = context.createBufferSource();
      fire.buffer = this.noiseBuffer;
      fire.loop = true;
      fire.playbackRate.value = 1.37;
      const fireFilter = context.createBiquadFilter();
      fireFilter.type = "highpass";
      fireFilter.frequency.value = 1350;
      this.fireGain = context.createGain();
      this.fireGain.gain.value = 0;
      fire.connect(fireFilter);
      fireFilter.connect(this.fireGain);
      this.fireGain.connect(this.ambienceGain);
      fire.start(0);
      this.ambienceSources.push(fire);
      this.trackSource(wind);
      this.trackSource(metal);
      this.trackSource(fire);
    }

    trackSource(source, temporary = true) {
      this.sources.add(source);
      if (temporary && typeof source.addEventListener === "function") {
        source.addEventListener("ended", () => this.sources.delete(source), { once: true });
      }
      return source;
    }

    setSettings(partial = {}) {
      const next = { ...this.settings };
      ["music", "effects", "ambience"].forEach((key) => {
        if (finite(partial[key], NaN) === partial[key]) next[key] = clamp(Number(partial[key]), 0, 1);
      });
      if (typeof partial.enabled === "boolean") next.enabled = partial.enabled;
      if (typeof partial.mono === "boolean") next.mono = partial.mono;
      this.settings = next;
      if (this.context && this.master) this.applySettings(0.08);
      return { ...this.settings };
    }

    applySettings(duration = 0.08) {
      if (!this.context || !this.master) return;
      const now = this.context.currentTime;
      const enabled = this.settings.enabled ? 1 : 0;
      rampParam(this.master.gain, enabled * 0.72, now, duration);
      rampParam(this.musicGain.gain, this.settings.music, now, duration);
      rampParam(this.effectsGain.gain, this.settings.effects, now, duration);
      rampParam(this.ambienceGain.gain, this.settings.ambience, now, duration);
      this.mix.channelCount = this.settings.mono ? 1 : 2;
      this.mix.channelCountMode = "explicit";
      this.mix.channelInterpretation = "speakers";
    }

    setMusicState(state, time = null) {
      if (!MUSIC_STATES.includes(state)) return false;
      this.pendingMusicState = state;
      if (!this.context || !this.unlocked) return true;
      const now = finite(time, this.context.currentTime);
      if (this.musicState === state && this.lastAppliedState === state && now >= this.riteUntil) return true;
      this.applyMusicState(state, now, TRANSITION_DURATION);
      return true;
    }

    applyMusicState(state, now, duration) {
      if (!MUSIC_STATES.includes(state)) return;
      const changed = this.lastAppliedState !== state;
      this.musicState = state;
      if (now < this.riteUntil) return;
      MUSIC_STATES.forEach((name) => {
        rampParam(this.patternGains[name].gain, name === state ? 1 : 0, now, duration);
      });
      if (changed && duration > 0.1) {
        this.stats.transitions.push({ from: this.lastAppliedState || null, to: state, time: now, duration, stepIndex: this.stepIndex, nextStepTime: this.nextStepTime });
        if (this.stats.transitions.length > 64) this.stats.transitions.shift();
      }
      this.lastAppliedState = state;
    }

    update(frame = {}) {
      if (frame.musicState) this.setMusicState(frame.musicState, finite(frame.time, this.context ? this.context.currentTime : 0));
      if (!this.context || !this.unlocked || this.disposed) return { scheduled: 0 };
      const now = finite(frame.time, this.context.currentTime);
      if (now >= this.riteUntil && this.riteUntil >= 0) {
        this.riteUntil = -1;
        this.applyMusicState(this.pendingMusicState, now, TRANSITION_DURATION);
      }
      this.updateListener(frame.listener);
      this.updateEnvironment(frame.environment, frame.listener, now);
      this.updateMovement(frame.movement, frame.listener, now);
      let scheduled = 0;
      if (!this.nextStepTime || this.nextStepTime < now - 0.5) this.nextStepTime = now + 0.04;
      while (this.nextStepTime < now + 0.22) {
        this.scheduleStep(this.stepIndex, this.nextStepTime);
        this.stepIndex = (this.stepIndex + 1) % LOOP_STEPS;
        this.nextStepTime += 60 / BPM / STEPS_PER_BEAT;
        scheduled += 1;
        if (scheduled > LOOP_STEPS * 2) break;
      }
      this.scheduleCrackles(now, frame.environment, frame.listener);
      return { scheduled, stepIndex: this.stepIndex, nextStepTime: this.nextStepTime, musicState: this.musicState };
    }

    scheduleStep(step, when) {
      const index = ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
      const motifNote = MOTIF[Math.floor(index / 8) % MOTIF.length];
      const stepDuration = 60 / BPM / STEPS_PER_BEAT;
      const exploration = this.patternGains.exploration;
      const combat = this.patternGains.combat;
      const boss = this.patternGains.boss;

      if (index % 8 === 0) {
        this.tone({ when, duration: stepDuration * 7.4, frequency: midi(motifNote - 12), endFrequency: midi(motifNote - 12) * 0.995, type: "sawtooth", volume: 0.12, filterFrequency: 240, bus: exploration });
        this.tone({ when, duration: stepDuration * 3.2, frequency: midi(motifNote), type: "triangle", volume: 0.035, filterFrequency: 900, bus: exploration });
      }
      if (index % 16 === 12) this.noise({ when, duration: 0.32, volume: 0.025, filterType: "bandpass", frequency: 1280, q: 4, bus: exploration });

      if (index % 2 === 0) this.noise({ when, duration: index % 8 === 0 ? 0.11 : 0.055, volume: index % 8 === 0 ? 0.12 : 0.065, filterType: index % 4 === 0 ? "lowpass" : "highpass", frequency: index % 4 === 0 ? 190 : 2100, bus: combat });
      if (index % 8 === 0) this.tone({ when, duration: stepDuration * 5.5, frequency: midi(motifNote - 12), endFrequency: midi(motifNote - 12) * 0.97, type: "sawtooth", volume: 0.14, filterFrequency: 330, bus: combat });
      if (index % 8 === 6) this.tone({ when, duration: 0.18, frequency: midi(motifNote + 12), endFrequency: midi(motifNote + 7), type: "square", volume: 0.035, filterFrequency: 1500, bus: combat });
      if (index % 16 === 4) this.noise({ when, duration: 0.22, volume: 0.055, filterType: "bandpass", frequency: 2600, q: 7, bus: combat });

      this.noise({ when, duration: index % 4 === 0 ? 0.09 : 0.038, volume: index % 4 === 0 ? 0.13 : 0.055, filterType: index % 2 ? "highpass" : "bandpass", frequency: index % 2 ? 2800 : 620, q: 2.5, bus: boss });
      if (index % 4 === 0) {
        this.tone({ when, duration: stepDuration * 3.4, frequency: midi(motifNote - 24), endFrequency: Math.max(28, midi(motifNote - 24) * 0.82), type: "sawtooth", volume: 0.18, filterFrequency: 190, bus: boss });
        this.tone({ when: when + stepDuration * 0.5, duration: 0.11, frequency: 72, endFrequency: 42, type: "sine", volume: 0.16, bus: boss });
      }
      if (index % 8 === 2 || index % 8 === 7) {
        this.tone({ when, duration: stepDuration * 1.8, frequency: midi(motifNote + 1), endFrequency: midi(motifNote - 1), type: "sawtooth", volume: 0.055, filterFrequency: 720, bus: boss });
      }
      this.stats.scheduledSteps += 1;
    }

    output(bus, position) {
      const destination = bus || this.effectsGain;
      if (!position || !this.context || typeof this.context.createPanner !== "function") return destination;
      const panner = this.context.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = 1.5;
      panner.maxDistance = 45;
      panner.rolloffFactor = 1.35;
      this.setNodePosition(panner, position);
      panner.connect(destination);
      return panner;
    }

    setNodePosition(node, position) {
      const value = copyPosition(position);
      if (!value) return;
      if (node.positionX) {
        setValue(node.positionX, value.x, this.context.currentTime);
        setValue(node.positionY, value.y, this.context.currentTime);
        setValue(node.positionZ, value.z, this.context.currentTime);
      } else if (typeof node.setPosition === "function") node.setPosition(value.x, value.y, value.z);
    }

    tone(options) {
      if (!this.context || !this.unlocked) return null;
      const context = this.context;
      const when = Math.max(context.currentTime, finite(options.when, context.currentTime));
      const duration = Math.max(0.025, finite(options.duration, 0.1));
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = options.type || "sine";
      const frequency = Math.max(20, finite(options.frequency, 220));
      const endFrequency = Math.max(20, finite(options.endFrequency, frequency));
      setValue(oscillator.frequency, frequency, when);
      if (typeof oscillator.frequency.exponentialRampToValueAtTime === "function") oscillator.frequency.exponentialRampToValueAtTime(endFrequency, when + duration);
      filter.type = options.filterType || "lowpass";
      setValue(filter.frequency, Math.max(40, finite(options.filterFrequency, 16000)), when);
      setValue(filter.Q, finite(options.q, 0.7), when);
      const volume = Math.max(0.0001, finite(options.volume, 0.1));
      setValue(gain.gain, 0.0001, when);
      if (typeof gain.gain.linearRampToValueAtTime === "function") {
        gain.gain.linearRampToValueAtTime(volume, when + Math.min(0.012, duration * 0.2));
        gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      } else gain.gain.value = volume;
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.output(options.bus, options.position));
      oscillator.start(when);
      oscillator.stop(when + duration + 0.025);
      this.trackSource(oscillator);
      this.stats.scheduledNotes += 1;
      return oscillator;
    }

    noise(options) {
      if (!this.context || !this.unlocked || !this.noiseBuffer) return null;
      const context = this.context;
      const when = Math.max(context.currentTime, finite(options.when, context.currentTime));
      const duration = Math.max(0.025, finite(options.duration, 0.08));
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = options.buffer || this.noiseBuffer;
      source.loop = Boolean(options.loop);
      source.playbackRate.value = Math.max(0.25, finite(options.playbackRate, 1));
      filter.type = options.filterType || "lowpass";
      setValue(filter.frequency, Math.max(40, finite(options.frequency, 900)), when);
      setValue(filter.Q, finite(options.q, 0.8), when);
      const volume = Math.max(0.0001, finite(options.volume, 0.08));
      setValue(gain.gain, 0.0001, when);
      if (typeof gain.gain.linearRampToValueAtTime === "function") {
        gain.gain.linearRampToValueAtTime(volume, when + Math.min(0.008, duration * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      } else gain.gain.value = volume;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.output(options.bus, options.position));
      source.start(when, finite(options.offset, 0) % 1.5);
      source.stop(when + duration + 0.02);
      this.trackSource(source);
      this.stats.scheduledNotes += 1;
      return source;
    }

    updateListener(listener) {
      if (!listener || !this.context || !this.context.listener) return;
      const context = this.context;
      const target = context.listener;
      const position = copyPosition(listener.position);
      if (position) {
        if (target.positionX) {
          setValue(target.positionX, position.x, context.currentTime);
          setValue(target.positionY, position.y, context.currentTime);
          setValue(target.positionZ, position.z, context.currentTime);
        } else if (typeof target.setPosition === "function") target.setPosition(position.x, position.y, position.z);
      }
      const yaw = finite(listener.yaw);
      const forward = { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) };
      if (target.forwardX) {
        setValue(target.forwardX, forward.x, context.currentTime);
        setValue(target.forwardY, 0, context.currentTime);
        setValue(target.forwardZ, forward.z, context.currentTime);
        setValue(target.upX, 0, context.currentTime);
        setValue(target.upY, 1, context.currentTime);
        setValue(target.upZ, 0, context.currentTime);
      } else if (typeof target.setOrientation === "function") target.setOrientation(forward.x, 0, forward.z, 0, 1, 0);
      this.stats.listenerUpdates += 1;
    }

    updateEnvironment(environment, listener, now) {
      if (!environment || !this.windGain) return;
      const indoors = Boolean(environment.indoors);
      const wind = indoors ? 0.012 : environment.district === "egout" ? 0.035 : 0.11;
      const metal = indoors ? 0.018 : 0.045;
      if (typeof this.windGain.gain.setTargetAtTime === "function") {
        this.windGain.gain.setTargetAtTime(wind, now, 0.35);
        this.metalGain.gain.setTargetAtTime(metal, now, 0.4);
      } else {
        this.windGain.gain.value = wind;
        this.metalGain.gain.value = metal;
      }
      setValue(this.windFilter.frequency, indoors ? 210 : environment.district === "egout" ? 330 : 520, now);
      const fires = Array.isArray(environment.fires) ? environment.fires : [];
      const position = listener && listener.position;
      let nearest = null;
      let nearestDistance = Infinity;
      fires.forEach((fire) => {
        if (!position || !fire) return;
        const distance = Math.hypot(position.x - finite(fire.x), position.y - finite(fire.y), position.z - finite(fire.z));
        if (distance < nearestDistance) { nearest = fire; nearestDistance = distance; }
      });
      const fireLevel = nearest && nearestDistance < 14 ? (1 - nearestDistance / 14) * 0.16 : 0;
      if (typeof this.fireGain.gain.setTargetAtTime === "function") this.fireGain.gain.setTargetAtTime(fireLevel, now, 0.12);
      else this.fireGain.gain.value = fireLevel;
      this.nearestFire = nearest ? { position: copyPosition(nearest), distance: nearestDistance } : null;
      if (this.stats.environment.length === 0 || now - this.stats.environment[this.stats.environment.length - 1].time > 1) {
        this.stats.environment.push({ time: now, indoors, district: environment.district || "fontaine", wind, fireLevel, nearestDistance: Number.isFinite(nearestDistance) ? nearestDistance : null });
        if (this.stats.environment.length > 64) this.stats.environment.shift();
      }
    }

    scheduleCrackles(now, environment, listener) {
      if (!this.nearestFire || !this.nearestFire.position || this.nearestFire.distance > 9 || now < this.nextCrackleTime) return;
      const strength = 1 - this.nearestFire.distance / 9;
      this.noise({ when: now + 0.01, duration: 0.025 + hash(this.stats.scheduledNotes) * 0.035, volume: 0.08 * strength, filterType: "highpass", frequency: 1800 + hash(this.stats.scheduledNotes + 9) * 1800, position: this.nearestFire.position, bus: this.ambienceGain });
      this.nextCrackleTime = now + 0.07 + hash(now * 10 + this.stats.scheduledNotes) * 0.19;
    }

    updateMovement(movement, listener, now) {
      if (!movement || !movement.grounded || !finite(movement.distance) || movement.distance <= 0) return [];
      const surface = SURFACES[movement.surface] ? movement.surface : "stone";
      this.stepAccumulator += movement.distance;
      const events = [];
      while (this.stepAccumulator + 0.000001 >= STEP_DISTANCE) {
        this.stepAccumulator -= STEP_DISTANCE;
        const variant = this.surfaceSteps[surface] % 2;
        this.surfaceSteps[surface] += 1;
        this.playFootstep(surface, variant, listener && listener.position, now);
        events.push({ surface, variant, distance: STEP_DISTANCE });
      }
      return events;
    }

    playFootstep(surface, variant, position, now) {
      const definition = SURFACES[surface] || SURFACES.stone;
      const variation = variant === 0 ? 1 : 1.122;
      this.noise({ when: now, duration: surface === "water" ? 0.16 : 0.075, volume: definition.volume, filterType: surface === "water" ? "highpass" : "lowpass", frequency: definition.filter * variation, position, bus: this.effectsGain });
      if (surface !== "water") this.tone({ when: now, duration: 0.065, frequency: definition.frequency * variation, endFrequency: definition.frequency * 0.72, type: "sine", volume: definition.volume * 0.55, position, bus: this.effectsGain });
      this.stats.footsteps.push({ time: now, surface, variant, spacing: STEP_DISTANCE });
      if (this.stats.footsteps.length > 128) this.stats.footsteps.shift();
    }

    handleEvents(events, listener = null) {
      if (!this.context || !this.unlocked || !Array.isArray(events)) return 0;
      this.updateListener(listener);
      const now = this.context.currentTime;
      let count = 0;
      events.forEach((event) => { if (this.playEvent(event, now)) count += 1; });
      return count;
    }

    playEvent(event, now) {
      if (!event || !event.type) return false;
      const position = event.position ? copyPosition(event.position) : null;
      const cue = (name) => {
        this.stats.cues.push({ name, type: event.type, time: now, position: copyPosition(position) });
        if (this.stats.cues.length > 256) this.stats.cues.shift();
      };
      switch (event.type) {
        case "attack":
          this.noise({ when: now, duration: event.counter ? 0.18 : 0.11, volume: event.counter ? 0.17 : 0.11, filterType: "highpass", frequency: event.counter ? 1500 : 950, playbackRate: 1.2 });
          cue(event.counter ? "counter-swing" : "sword-swing");
          return true;
        case "enemy-hit":
        case "boss-hit":
        case "barricade-hit":
        case "dummy-hit": {
          const heavy = event.type === "boss-hit" || event.type === "barricade-hit";
          this.noise({ when: now, duration: heavy ? 0.16 : 0.085, volume: heavy ? 0.22 : 0.16, filterType: "lowpass", frequency: heavy ? 420 : 760, position });
          this.tone({ when: now, duration: heavy ? 0.2 : 0.11, frequency: heavy ? 82 : 125, endFrequency: 48, type: "triangle", volume: heavy ? 0.2 : 0.12, position });
          cue("confirmed-impact");
          return true;
        }
        case "attack-miss":
          return false;
        case "parry-start":
          this.tone({ when: now, duration: 0.07, frequency: 510, endFrequency: 620, type: "triangle", volume: 0.045 });
          cue("parry-ready");
          return true;
        case "parry":
        case "enemy-parried":
        case "boss-parried":
          this.tone({ when: now, duration: 0.32, frequency: 1420, endFrequency: 630, type: "square", volume: 0.13, filterFrequency: 3200, position });
          this.noise({ when: now, duration: 0.19, volume: 0.13, filterType: "highpass", frequency: 2600, position });
          cue("parry-metal");
          return true;
        case "telegraph":
        case "boss-telegraph": {
          const parryable = event.parryable !== undefined ? event.parryable : Boolean(event.attack && event.attack.parryable);
          const frequency = parryable ? 880 : 185;
          this.tone({ when: now, duration: 0.11, frequency, type: parryable ? "triangle" : "sawtooth", volume: 0.12, filterFrequency: parryable ? 2400 : 620, position });
          this.tone({ when: now + 0.12, duration: 0.14, frequency: parryable ? 660 : 155, type: parryable ? "triangle" : "square", volume: 0.14, filterFrequency: parryable ? 2100 : 540, position });
          cue(parryable ? "double-signal-parry" : "double-signal-dodge");
          return true;
        }
        case "enemy-impact":
        case "boss-impact":
        case "fire-impact":
          if (event.hit) {
            this.noise({ when: now, duration: event.type === "fire-impact" ? 0.24 : 0.14, volume: 0.18, filterType: event.type === "fire-impact" ? "highpass" : "lowpass", frequency: event.type === "fire-impact" ? 1300 : 480, position });
            this.tone({ when: now, duration: 0.16, frequency: event.type === "boss-impact" ? 68 : 105, endFrequency: 42, type: "sine", volume: 0.17, position });
          } else this.noise({ when: now, duration: 0.12, volume: 0.07, filterType: "bandpass", frequency: 680, position });
          cue(event.hit ? "enemy-attack-hit" : "enemy-attack-miss");
          return true;
        case "player-hit":
          this.tone({ when: now, duration: 0.2, frequency: 92, endFrequency: 38, type: "sawtooth", volume: 0.18, filterFrequency: 280 });
          cue("player-hit");
          return true;
        case "jump":
          this.noise({ when: now, duration: 0.08, volume: 0.055, filterType: "highpass", frequency: event.double ? 1300 : 850 });
          cue(event.double ? "double-jump" : "jump");
          return true;
        case "dash":
          this.noise({ when: now, duration: 0.24, volume: 0.14, filterType: "bandpass", frequency: 740, playbackRate: 1.6 });
          cue("dash");
          return true;
        case "heal-start":
          this.tone({ when: now, duration: 0.65, frequency: 220, endFrequency: 330, type: "sine", volume: 0.055 });
          cue("heal-start");
          return true;
        case "healed":
          this.tone({ when: now, duration: 0.3, frequency: 330, type: "triangle", volume: 0.07 });
          this.tone({ when: now + 0.12, duration: 0.35, frequency: 495, type: "triangle", volume: 0.06 });
          cue("healed");
          return true;
        case "bell":
          [0, 0.08, 0.19].forEach((offset, index) => this.tone({ when: now + offset, duration: 1.1 - index * 0.18, frequency: [392, 587, 784][index], endFrequency: [380, 570, 760][index], type: "sine", volume: 0.12 / (index + 1), position }));
          cue("bell");
          return true;
        case "valve":
        case "abattoir-door":
          this.noise({ when: now, duration: 0.55, volume: 0.14, filterType: "bandpass", frequency: 340, q: 5, position });
          this.tone({ when: now, duration: 0.48, frequency: 78, endFrequency: 52, type: "sawtooth", volume: 0.1, filterFrequency: 240, position });
          cue(event.type);
          return true;
        case "relic":
        case "exit-unlocked":
        case "complete":
          MOTIF.slice(0, 4).forEach((note, index) => this.tone({ when: now + index * 0.22, duration: 0.65, frequency: midi(note + 12), type: "triangle", volume: 0.075, filterFrequency: 1800 }));
          cue(event.type);
          return true;
        case "death":
          this.tone({ when: now, duration: 1.4, frequency: 73, endFrequency: 31, type: "sawtooth", volume: 0.16, filterFrequency: 180 });
          cue("death");
          return true;
        default:
          return false;
      }
    }

    playRite() {
      if (!this.context || !this.unlocked) return false;
      const now = this.context.currentTime;
      this.riteUntil = now + 8;
      MUSIC_STATES.forEach((state) => rampParam(this.patternGains[state].gain, 0, now, 0.45));
      const notes = [50, 51, 53, 49, 50, 53, 56, 49];
      notes.forEach((note, index) => {
        const when = now + index * 0.82;
        this.tone({ when, duration: 1.35, frequency: midi(note), endFrequency: midi(note) * 0.998, type: "triangle", volume: 0.11, filterFrequency: 1500, bus: this.musicGain });
        this.tone({ when, duration: 1.8, frequency: midi(note - 12), type: "sine", volume: 0.075, bus: this.musicGain });
        if (index % 2 === 0) this.tone({ when: when + 0.18, duration: 1.1, frequency: midi(note + 12), endFrequency: midi(note + 12) * 0.97, type: "sine", volume: 0.045, bus: this.musicGain });
      });
      this.stats.rites.push({ time: now, duration: 8, notes: notes.length, voice: false });
      return true;
    }

    getStats() {
      return {
        unlocked: this.unlocked,
        contextState: this.context ? this.context.state : "unavailable",
        musicState: this.musicState,
        pendingMusicState: this.pendingMusicState,
        bpm: BPM,
        loopSteps: LOOP_STEPS,
        loopDuration: LOOP_DURATION,
        transitionDuration: TRANSITION_DURATION,
        stepIndex: this.stepIndex,
        nextStepTime: this.nextStepTime,
        stepAccumulator: this.stepAccumulator,
        settings: { ...this.settings },
        riteUntil: this.riteUntil,
        activeSources: this.sources.size,
        ...this.stats,
        transitions: this.stats.transitions.slice(),
        cues: this.stats.cues.slice(),
        footsteps: this.stats.footsteps.slice(),
        rites: this.stats.rites.slice()
      };
    }

    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      this.sources.forEach((source) => {
        try { if (typeof source.stop === "function") source.stop(this.context ? this.context.currentTime : 0); } catch (_) { /* déjà arrêté */ }
      });
      this.sources.clear();
      if (this.context && this.ownsContext && typeof this.context.close === "function") return this.context.close();
      return undefined;
    }
  }

  return {
    BPM,
    STEPS_PER_BEAT,
    LOOP_STEPS,
    LOOP_DURATION,
    TRANSITION_DURATION,
    STEP_DISTANCE,
    MOTIF,
    MUSIC_STATES,
    DEFAULT_SETTINGS,
    SURFACES,
    Mission4Audio,
    midi,
    hash
  };
});
