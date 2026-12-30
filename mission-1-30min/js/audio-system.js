// Le contexte n'est créé qu'après un geste utilisateur. Les samples sont chargés
// en même origine après ce geste ; la synthèse procédurale reste le repli si un
// asset manque, si son empreinte est invalide ou si Web Audio ne peut le décoder.
function createAudioSystem() {
  const SFX_BASE = "assets/audio/Gallia_Valmire_SFX/";
  const SURFACES = ["grass", "mud", "stone", "wood", "ash"];
  // Mix logiciel calculé sur le RMS moyen des deux variantes, avec la pierre
  // comme référence. Les samples et les autres effets restent inchangés ;
  // l’équilibre perceptuel doit encore être validé par une écoute réelle.
  const STEP_SAMPLE_GAIN = 0.36;
  const STEP_FALLBACK_MULTIPLIER = 0.5;
  const STEP_SURFACE_TRIM = Object.freeze({ grass: 0.965, mud: 0.724, stone: 1, wood: 1.04, ash: 1.158 });
  let context = null;
  let masterGain = null;
  let effectsGain = null;
  let ambienceGain = null;
  let droneGain = null;
  let fireGain = null;
  let fireFilter = null;
  let windGain = null;
  let windFilter = null;
  let noiseBuffer = null;
  let enabled = true;
  let lastUpdate = -1;
  let nextCrackle = 0;
  let stepFlip = 0;
  let currentFireLevel = 0.0001;
  let currentDroneLevel = 0.0001;
  let currentWindLevel = 0.0001;
  let lastSurface = "mud";
  let loadPromise = null;
  let assetLoadState = "idle";
  let manifestRevision = null;
  let hashVerified = 0;
  let hashSkipped = 0;
  const counts = {};
  const buffers = new Map();
  const assetMetadata = new Map();
  const assetErrors = [];
  const loopSamples = new Map();

  function count(name) {
    counts[name] = (counts[name] || 0) + 1;
  }

  function makeNoiseBuffer(audioContext) {
    const length = Math.max(1, Math.floor(audioContext.sampleRate * 2));
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = 0x47a11a;
    let previous = 0;
    for (let index = 0; index < length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      previous = previous * 0.72 + white * 0.28;
      channel[index] = white * 0.62 + previous * 0.38;
    }
    return buffer;
  }

  function hexDigest(buffer) {
    return Array.from(new Uint8Array(buffer)).map((value) => value.toString(16).padStart(2, "0")).join("");
  }

  function decodeBase64(text) {
    const compact = String(text || "").replace(/\s+/g, "");
    if (!compact) throw new Error("Base64 vide");
    const binary = window.atob(compact);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  function decodeAudio(bytes) {
    return new Promise((resolve, reject) => {
      if (!context || typeof context.decodeAudioData !== "function") {
        reject(new Error("decodeAudioData indisponible"));
        return;
      }
      const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      let settled = false;
      const succeed = (buffer) => {
        if (settled) return;
        settled = true;
        resolve(buffer);
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error instanceof Error ? error : new Error(String(error || "Décodage audio impossible")));
      };
      try {
        const result = context.decodeAudioData(data, succeed, fail);
        if (result && typeof result.then === "function") result.then(succeed, fail);
      } catch (error) {
        fail(error);
      }
    });
  }

  function startSampleLoop(key) {
    if (!context || !ambienceGain || loopSamples.has(key) || !buffers.has(key)) return;
    const meta = assetMetadata.get(key);
    if (!meta || !meta.loop) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffers.get(key);
    source.loop = true;
    gain.gain.value = 0.0001;
    source.connect(gain);
    gain.connect(ambienceGain);
    source.start();
    loopSamples.set(key, { source, gain });
    count(`loop:${key}`);
  }

  async function loadAsset(meta) {
    const response = await window.fetch(SFX_BASE + meta.file, { credentials: "same-origin", cache: "no-cache" });
    if (!response || !response.ok) throw new Error(`HTTP ${response ? response.status : "sans réponse"} pour ${meta.file}`);
    const bytes = decodeBase64(await response.text());
    if (Number.isFinite(meta.bytes) && bytes.length !== meta.bytes) {
      throw new Error(`Taille invalide pour ${meta.key}: ${bytes.length} au lieu de ${meta.bytes}`);
    }
    const cryptoObject = window.crypto;
    if (cryptoObject && cryptoObject.subtle && typeof cryptoObject.subtle.digest === "function" && meta.sha256) {
      const digest = await cryptoObject.subtle.digest("SHA-256", bytes);
      if (hexDigest(digest) !== String(meta.sha256).toLowerCase()) throw new Error(`SHA-256 invalide pour ${meta.key}`);
      hashVerified += 1;
    } else {
      hashSkipped += 1;
    }
    const buffer = await decodeAudio(bytes);
    buffers.set(meta.key, buffer);
    assetMetadata.set(meta.key, meta);
    count("assetReady");
    if (meta.loop) startSampleLoop(meta.key);
    return true;
  }

  async function loadAssets() {
    if (typeof window.fetch !== "function" || typeof window.atob !== "function") {
      assetLoadState = "unavailable";
      count("assetLoadUnavailable");
      return false;
    }
    assetLoadState = "loading";
    try {
      const response = await window.fetch(SFX_BASE + "manifest.json", { credentials: "same-origin", cache: "no-cache" });
      if (!response || !response.ok) throw new Error(`HTTP ${response ? response.status : "sans réponse"} pour manifest.json`);
      const manifest = await response.json();
      if (!manifest || !Array.isArray(manifest.assets)) throw new Error("Manifeste SFX invalide");
      manifestRevision = manifest.revision || null;
      count("manifestLoaded");
      await Promise.all(manifest.assets.map(async (meta) => {
        if (!meta || !meta.key || !meta.file) {
          assetErrors.push({ key: "unknown", message: "Entrée de manifeste invalide" });
          return false;
        }
        assetMetadata.set(meta.key, meta);
        try {
          return await loadAsset(meta);
        } catch (error) {
          assetErrors.push({ key: meta.key, message: error && error.message ? error.message : String(error) });
          count("assetFallback");
          return false;
        }
      }));
      assetLoadState = assetErrors.length === 0 ? "ready" : buffers.size > 0 ? "partial" : "error";
      return assetLoadState === "ready";
    } catch (error) {
      assetLoadState = "error";
      assetErrors.push({ key: "manifest", message: error && error.message ? error.message : String(error) });
      count("assetLoadError");
      return false;
    }
  }

  function ensure() {
    if (!enabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!context) {
      context = new AudioContextClass();
      noiseBuffer = makeNoiseBuffer(context);
      masterGain = context.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(context.destination);
      effectsGain = context.createGain();
      effectsGain.gain.value = 0.72;
      effectsGain.connect(masterGain);
      ambienceGain = context.createGain();
      ambienceGain.gain.value = 0.52;
      ambienceGain.connect(masterGain);

      const droneFilter = context.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 240;
      droneFilter.connect(ambienceGain);
      droneGain = context.createGain();
      droneGain.gain.value = 0.0001;
      droneGain.connect(droneFilter);
      [73.42, 110, 146.83].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = index === 1 ? "triangle" : "sine";
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index === 2 ? -7 : 0;
        gain.gain.value = index === 2 ? 0.07 : 0.14;
        oscillator.connect(gain);
        gain.connect(droneGain);
        oscillator.start();
      });

      fireFilter = context.createBiquadFilter();
      fireFilter.type = "lowpass";
      fireFilter.frequency.value = 920;
      fireFilter.Q.value = 0.72;
      fireFilter.connect(ambienceGain);
      fireGain = context.createGain();
      fireGain.gain.value = 0.0001;
      fireGain.connect(fireFilter);
      const fireSource = context.createBufferSource();
      fireSource.buffer = noiseBuffer;
      fireSource.loop = true;
      fireSource.connect(fireGain);
      fireSource.start();

      windFilter = context.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.value = 480;
      windFilter.Q.value = 0.45;
      windFilter.connect(ambienceGain);
      windGain = context.createGain();
      windGain.gain.value = 0.0001;
      windGain.connect(windFilter);
      const windSource = context.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;
      windSource.connect(windGain);
      windSource.start();

      loadPromise = loadAssets();
    }
    if (context.state === "suspended" && context.resume) {
      const result = context.resume();
      if (result && result.catch) result.catch(() => {});
    }
    masterGain.gain.setTargetAtTime(0.32, context.currentTime, 0.08);
    return context;
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (enabled) ensure();
    if (context && masterGain) {
      masterGain.gain.setTargetAtTime(enabled ? 0.32 : 0.0001, context.currentTime, 0.05);
    }
    return enabled;
  }

  function tone(options) {
    if (!context || !effectsGain) return;
    const {
      type = "sine", from = 80, to = from, duration = 0.2,
      peak = 0.1, delay = 0, attack = 0.012, destination = effectsGain
    } = options;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(1, from), start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), start + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function noiseBurst(options) {
    if (!context || !noiseBuffer || !effectsGain) return;
    const {
      duration = 0.15, peak = 0.1, delay = 0,
      filterType = "lowpass", from = 800, to = from,
      offset = 0, destination = effectsGain, attack = 0.008
    } = options;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, from), start);
    if (to !== from) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), start + Math.min(attack, duration * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(start, offset % 1.5, duration);
  }

  function spatialInput(options = {}, defaultMaximum = 0) {
    if (!context || !effectsGain) return null;
    const distance = Number.isFinite(options.distance) ? Math.max(0, options.distance) : 0;
    const maximum = Number.isFinite(options.maxDistance) ? Math.max(0, options.maxDistance) : defaultMaximum;
    const proximity = maximum > 0 ? Math.max(0, Math.min(1, 1 - distance / maximum)) : 1;
    const attenuation = proximity * proximity;
    if (attenuation <= 0.000001) return null;
    const input = context.createGain();
    input.gain.value = attenuation;
    const pan = Number.isFinite(options.pan) ? Math.max(-1, Math.min(1, options.pan)) : 0;
    if (typeof context.createStereoPanner === "function") {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      input.connect(panner);
      panner.connect(effectsGain);
    } else {
      input.connect(effectsGain);
    }
    return input;
  }

  function playSample(key, destination, gainValue = 1, delay = 0) {
    if (!context || !destination || !buffers.has(key)) return false;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffers.get(key);
    source.loop = false;
    gain.gain.value = gainValue;
    source.connect(gain);
    gain.connect(destination);
    source.start(context.currentTime + Math.max(0, Number.isFinite(delay) ? delay : 0));
    count(`sample:${key}`);
    return true;
  }

  function normalizeStepArguments(surface, options) {
    if (surface && typeof surface === "object") return { surface: surface.surface || "mud", options: surface };
    return { surface: surface || "mud", options: options || {} };
  }

  function playBell() {
    if (!ensure()) return;
    count("bell");
    [196, 293.66, 415.3].forEach((frequency, index) => {
      tone({ type: "sine", from: frequency, to: frequency * 0.985, duration: 2.8 - index * 0.35, peak: 0.12 / (index + 1), delay: index * 0.012, attack: 0.012 });
    });
  }

  function playChime(chime, error = false) {
    if (!ensure()) return;
    if (error) {
      count("chimeError");
      tone({ type: "triangle", from: 138.59, to: 130.81, duration: 0.55, peak: 0.08, attack: 0.008 });
      tone({ type: "sine", from: 146.83, to: 138.59, duration: 0.55, peak: 0.05, attack: 0.008 });
      return;
    }
    const frequencies = { large: 146.83, medium: 220, small: 329.63 };
    const frequency = frequencies[chime] || frequencies.medium;
    count(`chime-${chime}`);
    tone({ type: "sine", from: frequency, to: frequency * 0.992, duration: 1.65, peak: 0.11, attack: 0.008 });
    tone({ type: "sine", from: frequency * 2.01, to: frequency * 1.99, duration: 1.1, peak: 0.035, delay: 0.012, attack: 0.008 });
  }

  function playHeartbeat() {
    if (!ensure()) return;
    count("heartbeat");
    [0, 0.18].forEach((delay, index) => {
      tone({ type: "sine", from: 62, to: 42, duration: 0.18, peak: 0.16 / (index + 1), delay, attack: 0.015 });
    });
  }

  function playTransition() {
    if (!ensure()) return;
    count("transition");
    noiseBurst({ duration: 0.32, peak: 0.07, filterType: "lowpass", from: 380, to: 90 });
    tone({ type: "sine", from: 58, to: 36, duration: 0.42, peak: 0.08 });
  }

  function playDoorSlam(closedCount = 1) {
    if (!ensure()) return;
    count("door");
    tone({ type: "triangle", from: 96, to: 38, duration: 0.20, peak: Math.min(0.14, 0.06 * closedCount), attack: 0.008 });
    noiseBurst({ duration: 0.12, peak: Math.min(0.12, 0.05 * closedCount), from: 520, to: 120 });
  }

  function playStep(surface = "mud", options = {}) {
    const arguments_ = normalizeStepArguments(surface, options);
    const normalized = SURFACES.includes(arguments_.surface) ? arguments_.surface : "mud";
    const settings = arguments_.options;
    if (!ensure()) return;
    count("step");
    lastSurface = normalized;
    stepFlip = 1 - stepFlip;
    const key = `step-${normalized}-${stepFlip}`;
    const input = spatialInput(settings, 0);
    if (!input) return;
    const sampleGain = STEP_SAMPLE_GAIN * STEP_SURFACE_TRIM[normalized];
    if (playSample(key, input, sampleGain, settings.delay)) return;
    count(`fallback:${key}`);
    noiseBurst({ duration: 0.11, peak: 0.11 * STEP_FALLBACK_MULTIPLIER, from: stepFlip ? 430 : 360, to: 110, offset: stepFlip ? 0.31 : 0.77, destination: input, delay: settings.delay || 0 });
    tone({ type: "sine", from: stepFlip ? 88 : 76, to: 42, duration: 0.12, peak: 0.09 * STEP_FALLBACK_MULTIPLIER, destination: input, delay: settings.delay || 0 });
  }

  function playSword(options = {}) {
    if (!ensure()) return;
    count("sword");
    const input = spatialInput(options, 0);
    if (!input) return;
    if (playSample("sword-whoosh", input, 0.55, options.delay)) return;
    count("fallback:sword-whoosh");
    noiseBurst({ duration: 0.24, peak: 0.16, filterType: "bandpass", from: 1500, to: 420, attack: 0.025, destination: input, delay: options.delay || 0 });
    tone({ type: "triangle", from: 180, to: 70, duration: 0.18, peak: 0.045, destination: input, delay: options.delay || 0 });
  }

  function playImpact(options = {}) {
    if (!ensure()) return;
    count("impact");
    const input = spatialInput(options, 12);
    if (!input) return;
    if (playSample("sword-impact", input, 0.65, options.delay)) return;
    count("fallback:sword-impact");
    noiseBurst({ duration: 0.16, peak: 0.22, from: 880, to: 130, destination: input, delay: options.delay || 0 });
    tone({ type: "triangle", from: 110, to: 38, duration: 0.22, peak: 0.20, attack: 0.006, destination: input, delay: options.delay || 0 });
    tone({ type: "sine", from: 620, to: 170, duration: 0.11, peak: 0.045, attack: 0.004, destination: input, delay: options.delay || 0 });
  }

  function playRodeurAlert(options = {}) {
    if (!ensure()) return;
    count("rodeurAlert");
    const input = spatialInput(options, 14);
    if (!input) return;
    if (playSample("rodeur-alert", input, 0.60, options.delay)) return;
    count("fallback:rodeur-alert");
    tone({ type: "sawtooth", from: 72, to: 46, duration: 0.55, peak: 0.10, attack: 0.04, destination: input, delay: options.delay || 0 });
    noiseBurst({ duration: 0.48, peak: 0.08, from: 340, to: 120, attack: 0.04, destination: input, delay: options.delay || 0 });
  }

  function playRodeurTelegraph(options = {}) {
    if (!ensure()) return;
    count("rodeurTelegraph");
    const input = spatialInput(options, 14);
    if (!input) return;
    if (playSample("rodeur-telegraph", input, 0.60, options.delay)) return;
    count("fallback:rodeur-telegraph");
    tone({ type: "sawtooth", from: 58, to: 92, duration: 0.76, peak: 0.09, attack: 0.06, destination: input, delay: options.delay || 0 });
    noiseBurst({ duration: 0.72, peak: 0.07, filterType: "bandpass", from: 260, to: 520, attack: 0.05, destination: input, delay: options.delay || 0 });
  }

  function playRodeurAttack(options = {}) {
    if (!ensure()) return;
    count("rodeurAttack");
    const input = spatialInput(options, 14);
    if (!input) return;
    if (playSample("rodeur-attack", input, 0.62, options.delay)) return;
    count("fallback:rodeur-attack");
    noiseBurst({ duration: 0.18, peak: 0.18, filterType: "bandpass", from: 760, to: 180, attack: 0.006, destination: input, delay: options.delay || 0 });
    tone({ type: "triangle", from: 82, to: 40, duration: 0.20, peak: 0.12, destination: input, delay: options.delay || 0 });
  }

  function playRodeurBreath(options = {}) {
    if (!ensure()) return;
    count("rodeurBreath");
    const input = spatialInput(options, 7);
    if (!input) return;
    if (playSample("rodeur-breath", input, 0.55, options.delay)) return;
    count("fallback:rodeur-breath");
    noiseBurst({ duration: 0.42, peak: 0.035, filterType: "bandpass", from: 620, to: 280, attack: 0.16, destination: input, delay: options.delay || 0 });
    noiseBurst({ duration: 0.52, peak: 0.045, filterType: "bandpass", from: 420, to: 190, attack: 0.12, destination: input, delay: (options.delay || 0) + 0.58 });
  }

  function playVillagerCry(variant = 0, options = {}) {
    if (variant && typeof variant === "object") {
      options = variant;
      variant = options.variant || 0;
    }
    if (!ensure()) return;
    count("villagerCry");
    const index = Math.max(0, Math.min(2, Math.floor(Number(variant) || 0)));
    const input = spatialInput(options, 18);
    if (!input) return;
    const key = `villager-cry-${index}`;
    if (playSample(key, input, 0.50, options.delay)) return;
    count(`fallback:${key}`);
    const delay = options.delay || 0;
    const base = 210 + index * 32;
    tone({ type: "sawtooth", from: base * 1.25, to: base * 0.82, duration: 0.62 + index * 0.08, peak: 0.035, attack: 0.035, destination: input, delay });
    tone({ type: "triangle", from: base * 2.1, to: base * 1.35, duration: 0.46 + index * 0.06, peak: 0.022, attack: 0.025, destination: input, delay: delay + 0.035 });
    noiseBurst({ duration: 0.50, peak: 0.018, filterType: "bandpass", from: 1800, to: 900, attack: 0.04, destination: input, delay });
  }

  function playHurt() {
    if (!ensure()) return;
    count("hurt");
    tone({ type: "sine", from: 55, to: 32, duration: 0.35, peak: 0.22, attack: 0.008 });
    noiseBurst({ duration: 0.20, peak: 0.15, from: 300, to: 80 });
  }

  function playDeath() {
    if (!ensure()) return;
    count("death");
    tone({ type: "sine", from: 49, to: 24, duration: 1.4, peak: 0.20, attack: 0.03 });
    tone({ type: "triangle", from: 98, to: 41, duration: 1.1, peak: 0.08, delay: 0.08 });
  }

  function setLoopLevels(key, proceduralGain, level, time) {
    const sample = loopSamples.get(key);
    const sampleLevel = sample ? level : 0.0001;
    const proceduralLevel = sample ? 0.0001 : level;
    proceduralGain.gain.setTargetAtTime(Math.max(0.0001, proceduralLevel), time, 0.12);
    if (sample) sample.gain.gain.setTargetAtTime(Math.max(0.0001, sampleLevel), time, 0.12);
  }

  function update(time, mode, nearestFireDistance = 99, danger = 0, environment = {}) {
    if (!context || !enabled || time - lastUpdate < 0.08) return;
    lastUpdate = time;
    const droneLevel = mode === "mission2" ? 0.0001
      : mode === "prologue" ? 0.30
        : mode === "menu" ? 0.15
          : mode === "playing" ? 0.075 + Math.max(0, Math.min(1, danger)) * 0.09
            : mode === "blackout" ? 0.025 : 0.04;
    currentDroneLevel = droneLevel;
    droneGain.gain.setTargetAtTime(droneLevel, context.currentTime, 0.15);

    const proximity = Math.max(0, Math.min(1, 1 - nearestFireDistance / 9));
    const fireVolume = Number.isFinite(environment.fireVolume) ? Math.max(0, environment.fireVolume) : 1;
    currentFireLevel = mode === "mission2" ? 0.0001 : mode === "playing" ? Math.max(0.0001, proximity * 0.30 * fireVolume) : mode === "menu" ? 0.035 : 0.0001;
    setLoopLevels("fire-loop", fireGain, currentFireLevel, context.currentTime);
    fireFilter.frequency.setTargetAtTime(720 + proximity * 620, context.currentTime, 0.10);

    const outdoor = Boolean(environment.outdoor);
    currentWindLevel = mode === "mission2" ? 0.0001
      : mode === "playing" ? (outdoor ? 0.18 : 0.0001)
        : mode === "menu" ? 0.055
          : mode === "paused" && outdoor ? 0.055 : 0.0001;
    setLoopLevels("wind-outdoor", windGain, currentWindLevel, context.currentTime);

    if (mode === "playing" && nearestFireDistance < 6 && time >= nextCrackle) {
      count("fireCrackle");
      const strength = Math.max(0, Math.min(1, 1 - nearestFireDistance / 6));
      const input = spatialInput({ distance: nearestFireDistance, pan: environment.firePan || 0, maxDistance: 6 }, 6);
      if (input && !playSample("fire-crackle", input, 0.20 + strength * 0.16)) {
        count("fallback:fire-crackle");
        noiseBurst({ duration: 0.035 + strength * 0.025, peak: 0.025 + strength * 0.055, filterType: "highpass", from: 1500 + strength * 1800, to: 900, offset: noise(Math.floor(time * 13) + 91), destination: input });
      }
      nextCrackle = time + 0.08 + noise(Math.floor(time * 17) + 37) * 0.24;
    }
  }

  function whenReady() {
    if (!loadPromise) return Promise.resolve(false);
    return loadPromise.then(() => assetLoadState === "ready", () => false);
  }

  function getState() {
    return {
      created: Boolean(context),
      enabled,
      contextState: context ? context.state : "absent",
      fireLevel: currentFireLevel,
      droneLevel: currentDroneLevel,
      windLevel: currentWindLevel,
      lastSurface,
      assets: {
        state: assetLoadState,
        revision: manifestRevision,
        ready: buffers.size,
        failed: assetErrors.length,
        hashVerified,
        hashSkipped,
        keys: Array.from(buffers.keys()).sort(),
        errors: assetErrors.map((error) => ({ ...error })),
        loops: Array.from(loopSamples.keys()).sort()
      },
      counts: { ...counts }
    };
  }

  return {
    ensure,
    setEnabled,
    update,
    whenReady,
    playBell,
    playChime,
    playHeartbeat,
    playTransition,
    playDoorSlam,
    playStep,
    playSword,
    playImpact,
    playRodeurAlert,
    playRodeurTelegraph,
    playRodeurAttack,
    playRodeurBreath,
    playVillagerCry,
    playHurt,
    playDeath,
    getState,
    isEnabled: () => enabled
  };
}
