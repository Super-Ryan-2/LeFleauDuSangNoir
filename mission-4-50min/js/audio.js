// Audio procédural Web Audio, sans voix ni échantillons externes.
// Démarrage après un geste utilisateur, repli silencieux si le contexte échoue.
// Musique instrumentale de travail : boucles exploration/combat/boss à 120 BPM
// en ré mineur partageant tempo, durée et motif pour des transitions synchronisées.
// Ceci n'est ni une écoute réelle ni un mix validé.

const GalliaAudio = (() => {
  let context = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let enabled = true;
  let started = false;
  let currentMusic = null;
  let musicTimer = null;
  let step = 0;

  const BPM = 120;
  const STEP_DURATION = 60 / BPM / 2; // croches, boucle de 32 pas = 8 s
  const LOOP_STEPS = 32;
  // Ré mineur : ré, fa, la, do, mi bémol. Motif commun aux trois états.
  const MOTIF = [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 155.56, 146.83];

  function ensure() {
    if (context) return context;
    const Ctor = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!Ctor) return null;
    try {
      context = new Ctor();
      master = context.createGain();
      master.gain.value = enabled ? 0.8 : 0;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.22;
      musicGain.connect(master);
      sfxGain = context.createGain();
      sfxGain.gain.value = 0.5;
      sfxGain.connect(master);
    } catch (e) {
      context = null;
    }
    return context;
  }

  // Doit être appelé depuis un geste utilisateur.
  function start() {
    const ctx = ensure();
    if (!ctx) return false;
    if (ctx.state === "suspended") ctx.resume();
    started = true;
    return true;
  }

  function setEnabled(value) {
    enabled = value;
    if (master) master.gain.value = value ? 0.8 : 0;
  }

  function tone(freq, duration, options = {}) {
    if (!started || !enabled || !context) return;
    const t0 = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = options.type || "triangle";
    osc.frequency.setValueAtTime(freq, t0);
    if (options.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.slideTo), t0 + duration);
    const volume = options.volume === undefined ? 0.3 : options.volume;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t0 + (options.attack || 0.01));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(options.music ? musicGain : sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noise(duration, options = {}) {
    if (!started || !enabled || !context) return;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = options.filter || "lowpass";
    filter.frequency.value = options.frequency || 900;
    const gain = context.createGain();
    gain.gain.value = options.volume === undefined ? 0.25 : options.volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    source.start();
  }

  const SFX = {
    sword: () => { noise(0.18, { frequency: 2400, volume: 0.18, filter: "highpass" }); },
    impact: () => { noise(0.12, { frequency: 500, volume: 0.4 }); tone(90, 0.12, { volume: 0.3, type: "square" }); },
    hurt: () => { tone(160, 0.25, { slideTo: 60, volume: 0.4, type: "sawtooth" }); },
    dash: () => { noise(0.25, { frequency: 1200, volume: 0.2, filter: "bandpass" }); },
    jump: () => { tone(220, 0.12, { slideTo: 330, volume: 0.12 }); },
    doubleJump: () => { tone(330, 0.16, { slideTo: 495, volume: 0.14 }); },
    land: () => { noise(0.09, { frequency: 300, volume: 0.18 }); },
    step: () => { noise(0.06, { frequency: 420, volume: 0.07 }); },
    heal: () => { tone(392, 0.5, { volume: 0.14 }); tone(523.25, 0.6, { volume: 0.1 }); },
    counterStart: () => { tone(660, 0.08, { volume: 0.12, type: "square" }); },
    counterSuccess: () => { tone(880, 0.18, { volume: 0.3, type: "square" }); tone(1320, 0.25, { volume: 0.18 }); noise(0.1, { frequency: 3000, volume: 0.2, filter: "highpass" }); },
    counterFail: () => { tone(140, 0.18, { volume: 0.16, type: "square" }); },
    telegraph: () => { tone(520, 0.09, { volume: 0.16, type: "square" }); },
    telegraphRed: () => { tone(180, 0.2, { volume: 0.24, type: "sawtooth" }); },
    metal: () => { tone(1200, 0.07, { volume: 0.14, type: "square" }); tone(1600, 0.05, { volume: 0.1, type: "square" }); },
    chainBreak: () => { noise(0.4, { frequency: 1800, volume: 0.3, filter: "highpass" }); tone(120, 0.4, { slideTo: 50, volume: 0.3 }); },
    relic: () => { [293.66, 349.23, 440, 587.33].forEach((f, i) => setTimeout(() => tone(f, 0.7, { volume: 0.16 }), i * 160)); },
    rite: () => { [146.83, 220, 293.66, 349.23].forEach((f, i) => setTimeout(() => tone(f, 1.4, { volume: 0.2, type: "sine" }), i * 240)); },
    door: () => { noise(0.5, { frequency: 260, volume: 0.24 }); },
    bell: () => { tone(740, 1.2, { volume: 0.2, type: "sine" }); tone(1108, 0.9, { volume: 0.1, type: "sine" }); },
    death: () => { tone(110, 1.2, { slideTo: 40, volume: 0.35, type: "sawtooth" }); },
    ui: () => { tone(440, 0.06, { volume: 0.1, type: "square" }); },
    whisper: () => { noise(0.7, { frequency: 1000, volume: 0.08, filter: "bandpass" }); }
  };

  function play(name) {
    if (SFX[name]) SFX[name]();
  }

  // Boucles partageant tempo, durée et motif ; seul l'arrangement change.
  function musicState(state) {
    // Après un démarrage audio tardif, une boucle déjà nommée mais jamais lancée
    // doit pouvoir démarrer : on ne court-circuite que si un timer existe.
    if (currentMusic === state && (musicTimer !== null || !started)) return;
    currentMusic = state;
    step = 0;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (!state || !started) return;
    musicTimer = setInterval(() => {
      if (!enabled || !context) return;
      const root = MOTIF[step % MOTIF.length];
      if (state === "exploration") {
        if (step % 4 === 0) tone(root / 2, STEP_DURATION * 3.6, { volume: 0.16, type: "sine", music: true, attack: 0.2 });
        if (step % 8 === 4) tone(root, STEP_DURATION * 1.6, { volume: 0.07, type: "triangle", music: true });
      } else if (state === "combat") {
        if (step % 2 === 0) tone(root / 2, STEP_DURATION * 0.9, { volume: 0.2, type: "square", music: true });
        if (step % 4 === 2) noise(0.05, { frequency: 600, volume: 0.05 });
        if (step % 8 === 0) tone(root, STEP_DURATION * 1.4, { volume: 0.09, type: "sawtooth", music: true });
      } else if (state === "boss") {
        tone(root / 2, STEP_DURATION * 0.9, { volume: 0.22, type: "sawtooth", music: true });
        if (step % 2 === 1) tone(root * 1.5, STEP_DURATION * 0.5, { volume: 0.1, type: "square", music: true });
        if (step % 4 === 0) noise(0.08, { frequency: 240, volume: 0.12 });
      }
      step = (step + 1) % LOOP_STEPS;
    }, STEP_DURATION * 1000);
  }

  function stopMusic() {
    currentMusic = null;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  return { start, setEnabled, play, musicState, stopMusic, isStarted: () => started, BPM, LOOP_STEPS };
})();

if (typeof module !== "undefined" && module.exports) module.exports = GalliaAudio;
