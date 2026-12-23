// Sound design procédural local, sans voix ni échantillon externe.
// Le contexte n'est créé qu'après un geste utilisateur. Les impacts ne sont
// déclenchés par le gameplay que lorsqu'un coup est réellement confirmé.
function createAudioSystem() {
  let context = null;
  let masterGain = null;
  let effectsGain = null;
  let ambienceGain = null;
  let droneGain = null;
  let fireGain = null;
  let fireFilter = null;
  let noiseBuffer = null;
  let enabled = true;
  let lastUpdate = -1;
  let nextCrackle = 0;
  let stepFlip = 0;
  let currentFireLevel = 0.0001;
  let currentDroneLevel = 0.0001;
  const counts = {};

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

  function playStep() {
    if (!ensure()) return;
    count("step");
    stepFlip = 1 - stepFlip;
    noiseBurst({ duration: 0.11, peak: 0.11, from: stepFlip ? 430 : 360, to: 110, offset: stepFlip ? 0.31 : 0.77 });
    tone({ type: "sine", from: stepFlip ? 88 : 76, to: 42, duration: 0.12, peak: 0.09 });
  }

  function playSword() {
    if (!ensure()) return;
    count("sword");
    noiseBurst({ duration: 0.24, peak: 0.16, filterType: "bandpass", from: 1500, to: 420, attack: 0.025 });
    tone({ type: "triangle", from: 180, to: 70, duration: 0.18, peak: 0.045 });
  }

  function playImpact() {
    if (!ensure()) return;
    count("impact");
    noiseBurst({ duration: 0.16, peak: 0.22, from: 880, to: 130 });
    tone({ type: "triangle", from: 110, to: 38, duration: 0.22, peak: 0.20, attack: 0.006 });
    tone({ type: "sine", from: 620, to: 170, duration: 0.11, peak: 0.045, attack: 0.004 });
  }

  function playRodeurAlert() {
    if (!ensure()) return;
    count("rodeurAlert");
    tone({ type: "sawtooth", from: 72, to: 46, duration: 0.55, peak: 0.10, attack: 0.04 });
    noiseBurst({ duration: 0.48, peak: 0.08, from: 340, to: 120, attack: 0.04 });
  }

  function playRodeurTelegraph() {
    if (!ensure()) return;
    count("rodeurTelegraph");
    tone({ type: "sawtooth", from: 58, to: 92, duration: 0.76, peak: 0.09, attack: 0.06 });
    noiseBurst({ duration: 0.72, peak: 0.07, filterType: "bandpass", from: 260, to: 520, attack: 0.05 });
  }

  function playRodeurAttack() {
    if (!ensure()) return;
    count("rodeurAttack");
    noiseBurst({ duration: 0.18, peak: 0.18, filterType: "bandpass", from: 760, to: 180, attack: 0.006 });
    tone({ type: "triangle", from: 82, to: 40, duration: 0.20, peak: 0.12 });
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

  function update(time, mode, nearestFireDistance = 99, danger = 0) {
    if (!context || !enabled || time - lastUpdate < 0.08) return;
    lastUpdate = time;
    const droneLevel = mode === "prologue" ? 0.30
      : mode === "menu" ? 0.15
        : mode === "playing" ? 0.075 + clampNumber(danger, 0, 1) * 0.09
          : mode === "blackout" ? 0.025 : 0.04;
    currentDroneLevel = droneLevel;
    droneGain.gain.setTargetAtTime(droneLevel, context.currentTime, 0.15);
    const proximity = clampNumber(1 - nearestFireDistance / 9, 0, 1);
    currentFireLevel = mode === "playing" ? Math.max(0.0001, proximity * 0.30) : mode === "menu" ? 0.035 : 0.0001;
    fireGain.gain.setTargetAtTime(currentFireLevel, context.currentTime, 0.12);
    fireFilter.frequency.setTargetAtTime(720 + proximity * 620, context.currentTime, 0.10);
    if (mode === "playing" && nearestFireDistance < 6 && time >= nextCrackle) {
      const strength = clampNumber(1 - nearestFireDistance / 6, 0, 1);
      noiseBurst({ duration: 0.035 + strength * 0.025, peak: 0.025 + strength * 0.055, filterType: "highpass", from: 1500 + strength * 1800, to: 900, offset: noise(Math.floor(time * 13) + 91) });
      nextCrackle = time + 0.08 + noise(Math.floor(time * 17) + 37) * 0.24;
    }
  }

  function getState() {
    return {
      created: Boolean(context),
      enabled,
      contextState: context ? context.state : "absent",
      fireLevel: currentFireLevel,
      droneLevel: currentDroneLevel,
      counts: { ...counts }
    };
  }

  return {
    ensure,
    setEnabled,
    update,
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
    playHurt,
    playDeath,
    getState,
    isEnabled: () => enabled
  };
}
