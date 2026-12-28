"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const AudioModule = require("../../mission-4-cite-noire/js/audio.js");
const { createFakeAudioContext } = require("./helpers/fake-web-audio.js");

const ROOT = path.join(__dirname, "../..");
let passed = 0;
const failures = [];
const evidence = {};

async function test(name, callback) {
  try {
    await callback();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

async function instantiate(options = {}) {
  const context = createFakeAudioContext({ currentTime: options.currentTime || 0, sampleRate: options.sampleRate || 44100 });
  const audio = new AudioModule.Mission4Audio({ context, settings: options.settings, musicState: options.musicState });
  const unlocked = await audio.unlock();
  assert.equal(unlocked, true);
  return { audio, context };
}

function close(actual, expected, tolerance = 0.000001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

async function main() {
  await test("le transport à 143 BPM partage une boucle de 64 pas et des fondus de 1,8 s", () => {
    close(AudioModule.BPM, 143);
    close(AudioModule.LOOP_STEPS, 64);
    close(AudioModule.LOOP_DURATION, 64 / (143 / 60 * 2));
    close(AudioModule.LOOP_DURATION, 13.426573426573427);
    close(AudioModule.TRANSITION_DURATION, 1.8);
    assert.deepEqual(AudioModule.MOTIF, [50, 51, 53, 49, 50, 48, 46, 45]);
    assert.deepEqual(AudioModule.MUSIC_STATES, ["exploration", "combat", "boss"]);
    evidence.loop = { bpm: AudioModule.BPM, steps: AudioModule.LOOP_STEPS, duration: AudioModule.LOOP_DURATION };
  });

  await test("aucun contexte ni nœud n’est créé avant le geste utilisateur", async () => {
    let factoryCalls = 0;
    const audio = new AudioModule.Mission4Audio({ contextFactory: () => { factoryCalls += 1; return createFakeAudioContext(); } });
    audio.update({ musicState: "boss" });
    audio.handleEvents([{ type: "attack" }]);
    assert.equal(factoryCalls, 0);
    assert.equal(audio.context, null);
    assert.equal(audio.getStats().scheduledNotes, 0);
    assert.equal(audio.pendingMusicState, "boss");
    assert.equal(await audio.unlock(), true);
    assert.equal(factoryCalls, 1);
    assert.equal(audio.context.state, "running");
    assert.equal(audio.musicState, "boss");
  });

  await test("le graphe sépare musique, effets, ambiance, compression et mode mono", async () => {
    const { audio } = await instantiate();
    const settings = audio.setSettings({ music: 0.2, effects: 0.3, ambience: 0.4, mono: true, enabled: false });
    assert.deepEqual(settings, { enabled: false, music: 0.2, effects: 0.3, ambience: 0.4, mono: true });
    close(audio.musicGain.gain.value, 0.2);
    close(audio.effectsGain.gain.value, 0.3);
    close(audio.ambienceGain.gain.value, 0.4);
    close(audio.master.gain.value, 0);
    assert.equal(audio.mix.channelCount, 1);
    assert.equal(audio.mix.channelCountMode, "explicit");
    assert.ok(audio.mix.connections.includes(audio.compressor));
    assert.ok(audio.compressor.connections.includes(audio.master));
    assert.ok(audio.master.connections.includes(audio.context.destination));
    const transport = audio.nextStepTime;
    audio.setSettings({ enabled: true, mono: false });
    close(audio.master.gain.value, 0.72);
    assert.equal(audio.mix.channelCount, 2);
    assert.equal(audio.nextStepTime, transport);
  });

  await test("les réglages invalides sont ignorés et les curseurs bornés", async () => {
    const { audio } = await instantiate();
    audio.setSettings({ music: 4, effects: -2, ambience: "invalid", mono: "yes", enabled: "yes" });
    assert.equal(audio.settings.music, 1);
    assert.equal(audio.settings.effects, 0);
    assert.equal(audio.settings.ambience, AudioModule.DEFAULT_SETTINGS.ambience);
    assert.equal(audio.settings.mono, false);
    assert.equal(audio.settings.enabled, true);
  });

  await test("le séquenceur avance, boucle après 64 pas et reste déterministe", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 5;
    audio.nextStepTime = 5.01;
    audio.stepIndex = 63;
    const result = audio.update({ time: 5 });
    assert.ok(result.scheduled >= 1);
    assert.equal(audio.stats.scheduledSteps, result.scheduled);
    assert.ok(audio.stepIndex <= 1, `index ${audio.stepIndex}`);
    const first = audio.stats.scheduledNotes;
    context.currentTime = 5.1;
    audio.update({ time: 5.1 });
    assert.ok(audio.stats.scheduledNotes >= first);
    assert.ok(audio.nextStepTime > 5.1);
    evidence.transport = { stepIndex: audio.stepIndex, nextStepTime: audio.nextStepTime, scheduledSteps: audio.stats.scheduledSteps };
  });

  await test("une transition ne réinitialise ni le pas ni l’horloge et n’est pas dupliquée", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 10;
    audio.stepIndex = 17;
    audio.nextStepTime = 10.06;
    audio.setMusicState("combat", 10);
    assert.equal(audio.stepIndex, 17);
    close(audio.nextStepTime, 10.06);
    assert.equal(audio.stats.transitions.length, 1);
    assert.equal(audio.stats.transitions[0].to, "combat");
    close(audio.stats.transitions[0].duration, 1.8);
    assert.ok(audio.patternGains.combat.gain.events.some((event) => event.type === "linear" && event.time === 11.8 && event.value === 1));
    assert.ok(audio.patternGains.exploration.gain.events.some((event) => event.type === "linear" && event.time === 11.8 && event.value === 0));
    audio.setMusicState("combat", 10.1);
    assert.equal(audio.stats.transitions.length, 1);
  });

  await test("exploration, combat et boss ont des patterns distincts sur le même motif", async () => {
    const { audio } = await instantiate();
    const records = [];
    audio.tone = (options) => { records.push({ kind: "tone", ...options }); return null; };
    audio.noise = (options) => { records.push({ kind: "noise", ...options }); return null; };
    audio.scheduleStep(0, 1);
    audio.scheduleStep(1, 1.2);
    const byBus = (bus) => records.filter((record) => record.bus === bus);
    const exploration = byBus(audio.patternGains.exploration);
    const combat = byBus(audio.patternGains.combat);
    const boss = byBus(audio.patternGains.boss);
    assert.ok(exploration.length > 0 && combat.length > 0 && boss.length > 0);
    assert.notEqual(exploration.length, boss.length);
    assert.ok(exploration.some((record) => record.frequency === AudioModule.midi(AudioModule.MOTIF[0])));
    assert.ok(combat.some((record) => record.frequency === AudioModule.midi(AudioModule.MOTIF[0] - 12)));
    assert.ok(boss.some((record) => record.frequency === AudioModule.midi(AudioModule.MOTIF[0] - 24)));
    assert.ok(boss.some((record) => record.kind === "noise"));
    evidence.patternCounts = { exploration: exploration.length, combat: combat.length, boss: boss.length };
  });

  await test("le rite est une pièce unique de huit secondes sans voix puis rend le transport", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 20;
    const before = audio.stats.scheduledNotes;
    assert.equal(audio.playRite(), true);
    close(audio.riteUntil, 28);
    assert.equal(audio.stats.rites.length, 1);
    assert.equal(audio.stats.rites[0].duration, 8);
    assert.equal(audio.stats.rites[0].voice, false);
    assert.equal(audio.stats.scheduledNotes - before, 20);
    context.currentTime = 27;
    audio.setMusicState("boss", 27);
    assert.ok(audio.patternGains.boss.gain.value === 0 || audio.riteUntil === 28);
    context.currentTime = 28;
    audio.update({ time: 28 });
    assert.equal(audio.riteUntil, -1);
    assert.ok(audio.patternGains.boss.gain.events.some((event) => event.type === "linear" && event.time === 29.8 && event.value === 1));
  });

  await test("les pas sont espacés de 1,45 m avec deux variantes par surface", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 2;
    assert.deepEqual(audio.updateMovement({ grounded: true, distance: 1.44, surface: "stone" }, null, 2), []);
    const first = audio.updateMovement({ grounded: true, distance: 0.01, surface: "stone" }, null, 2);
    assert.equal(first.length, 1);
    const next = audio.updateMovement({ grounded: true, distance: 2.9, surface: "stone" }, null, 2.1);
    assert.equal(next.length, 2);
    assert.deepEqual(audio.stats.footsteps.map((step) => step.variant), [0, 1, 0]);
    assert.ok(audio.stats.footsteps.every((step) => step.spacing === 1.45 && step.surface === "stone"));
    const count = audio.stats.footsteps.length;
    audio.updateMovement({ grounded: false, distance: 20, surface: "stone" }, null, 2.2);
    assert.equal(audio.stats.footsteps.length, count);
    ["wood", "mud", "water"].forEach((surface, index) => {
      audio.updateMovement({ grounded: true, distance: 1.45, surface }, null, 3 + index);
      assert.equal(audio.stats.footsteps[audio.stats.footsteps.length - 1].surface, surface);
      assert.equal(audio.stats.footsteps[audio.stats.footsteps.length - 1].variant, 0);
    });
  });

  await test("une surface inconnue utilise la pierre sans introduire de béton implicite", async () => {
    const { audio } = await instantiate();
    audio.updateMovement({ grounded: true, distance: 1.45, surface: "concrete" }, null, 0);
    assert.equal(audio.stats.footsteps[0].surface, "stone");
    assert.deepEqual(Object.keys(AudioModule.SURFACES).sort(), ["mud", "stone", "water", "wood"]);
  });

  await test("les cues monde sont spatialisés et le listener suit position et yaw", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 4;
    const listener = { position: { x: 1, y: 2, z: 3 }, yaw: Math.PI / 2 };
    const handled = audio.handleEvents([{ type: "enemy-hit", position: { x: 8, y: 0, z: -2 } }], listener);
    assert.equal(handled, 1);
    assert.equal(audio.context.listener.positionX.value, 1);
    assert.equal(audio.context.listener.positionY.value, 2);
    assert.equal(audio.context.listener.positionZ.value, 3);
    close(audio.context.listener.forwardX.value, -1);
    close(audio.context.listener.forwardZ.value, 0);
    const panner = audio.context.nodes.find((node) => node.kind === "panner" && node.positionX.value === 8);
    assert.ok(panner);
    assert.equal(panner.positionZ.value, -2);
    assert.equal(panner.panningModel, "HRTF");
    assert.equal(panner.distanceModel, "inverse");
  });

  await test("un coup manqué ne produit aucun impact, un coup confirmé en produit un", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 3;
    const before = audio.stats.scheduledNotes;
    assert.equal(audio.handleEvents([{ type: "attack-miss" }]), 0);
    assert.equal(audio.stats.scheduledNotes, before);
    assert.equal(audio.handleEvents([{ type: "enemy-hit", position: { x: 0, y: 0, z: 0 } }]), 1);
    assert.ok(audio.stats.scheduledNotes > before);
    assert.equal(audio.stats.cues[audio.stats.cues.length - 1].name, "confirmed-impact");
  });

  await test("chaque télégraphe possède un double signal distinct pour contrer ou esquiver", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 6;
    let start = audio.context.nodes.length;
    audio.handleEvents([{ type: "telegraph", parryable: false, position: { x: 2, y: 0, z: 2 } }]);
    const dodge = audio.context.nodes.slice(start).filter((node) => node.kind === "oscillator");
    assert.equal(dodge.length, 2);
    assert.deepEqual(dodge.map((node) => node.frequency.events[0].value), [185, 155]);
    close(dodge[1].startCalls[0][0] - dodge[0].startCalls[0][0], 0.12);
    start = audio.context.nodes.length;
    audio.handleEvents([{ type: "boss-telegraph", attack: { parryable: true } }]);
    const parry = audio.context.nodes.slice(start).filter((node) => node.kind === "oscillator");
    assert.equal(parry.length, 2);
    assert.deepEqual(parry.map((node) => node.frequency.events[0].value), [880, 660]);
    assert.equal(audio.stats.cues[audio.stats.cues.length - 1].name, "double-signal-parry");
  });

  await test("l’ambiance coupe le vent intérieur et attenue le feu avec la distance", async () => {
    const { audio, context } = await instantiate();
    const listener = { position: { x: 0, y: 0, z: 0 }, yaw: 0 };
    context.currentTime = 8;
    audio.updateEnvironment({ indoors: true, district: "abattoir", fires: [{ x: 3, y: 0, z: 4 }] }, listener, 8);
    close(audio.windGain.gain.value, 0.012);
    assert.ok(audio.fireGain.gain.value > 0);
    close(audio.nearestFire.distance, 5);
    context.currentTime = 9;
    audio.updateEnvironment({ indoors: false, district: "fontaine", fires: [{ x: 30, y: 0, z: 0 }] }, listener, 9);
    close(audio.windGain.gain.value, 0.11);
    close(audio.fireGain.gain.value, 0);
    context.currentTime = 10;
    audio.updateEnvironment({ indoors: false, district: "egout", fires: [] }, listener, 10);
    close(audio.windGain.gain.value, 0.035);
  });

  await test("deux contextes produisent le même bruit et le même séquencement", async () => {
    const a = await instantiate({ sampleRate: 8000 });
    const b = await instantiate({ sampleRate: 8000 });
    const noiseA = Array.from(a.audio.noiseBuffer.getChannelData(0).slice(0, 128));
    const noiseB = Array.from(b.audio.noiseBuffer.getChannelData(0).slice(0, 128));
    assert.deepEqual(noiseA, noiseB);
    a.audio.scheduleStep(9, 1);
    b.audio.scheduleStep(9, 1);
    assert.equal(a.audio.stats.scheduledNotes, b.audio.stats.scheduledNotes);
    const frequencies = (audio) => audio.context.nodes.filter((node) => node.kind === "oscillator").map((node) => node.frequency.events.map((event) => event.value));
    assert.deepEqual(frequencies(a.audio), frequencies(b.audio));
  });

  await test("couper puis rétablir le son ne réinitialise pas la boucle", async () => {
    const { audio, context } = await instantiate();
    context.currentTime = 2;
    audio.update({ time: 2 });
    const step = audio.stepIndex;
    const next = audio.nextStepTime;
    audio.setSettings({ enabled: false });
    context.currentTime = 3;
    audio.update({ time: 3, musicState: "combat" });
    assert.notEqual(audio.nextStepTime, next);
    const during = audio.nextStepTime;
    audio.setSettings({ enabled: true });
    assert.equal(audio.stepIndex >= step, true);
    assert.ok(audio.nextStepTime >= during);
  });

  await test("le module ne contient ni voix, ni réseau, ni hasard non déterministe", () => {
    const source = fs.readFileSync(path.join(ROOT, "mission-4-cite-noire/js/audio.js"), "utf8");
    assert.equal(/\bfetch\s*\(/.test(source), false);
    assert.equal(/https?:\/\//.test(source), false);
    assert.equal(/Math\.random\s*\(/.test(source), false);
    assert.equal(/speechSynthesis|SpeechSynthesis|createMediaElementSource|\.wav\b|\.mp3\b|\.ogg\b/i.test(source), false);
    assert.equal(/\bvoice\s*:\s*true/.test(source), false);
  });

  await test("dispose arrête les sources et ferme seulement le contexte possédé", async () => {
    const context = createFakeAudioContext();
    const audio = new AudioModule.Mission4Audio({ contextFactory: () => context });
    await audio.unlock();
    assert.ok(audio.sources.size >= 3);
    await audio.dispose();
    assert.equal(context.state, "closed");
    assert.equal(context.closeCalls, 1);
    assert.equal(audio.sources.size, 0);
    assert.ok(context.stopped.length >= 3);
    const injected = await instantiate();
    await injected.audio.dispose();
    assert.equal(injected.context.closeCalls, 0);
  });

  const report = {
    suite: "mission-4-audio",
    passed,
    failed: failures.length,
    total: passed + failures.length,
    mode: "PASS_SOFTWARE_ONLY",
    evidence,
    limits: [
      "Web Audio simulé sous Node, aucun rendu acoustic réel",
      "Aucune écoute, validation du mix, mesure de latence ou playtest humain",
      "Les niveaux et la sensation rythmique restent à ajuster après écoute sur PC et mobile"
    ],
    failures
  };
  fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "reports/audio.json"), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode }, null, 2));
  if (failures.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
