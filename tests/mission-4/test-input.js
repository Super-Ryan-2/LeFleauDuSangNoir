const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const InputModule = require("../../mission-4-cite-noire/js/input.js");
const { FakeStorage, createInputFixture, gamepad, pressPad } = require("./helpers/fake-input-dom.js");

let passed = 0;
const failures = [];
const proof = { checks: {}, bindingsKey: InputModule.BINDINGS_KEY };
function test(name, callback) {
  try {
    callback();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message, stack: error.stack });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}
function close(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}
function fixture(options = {}) {
  const value = createInputFixture(InputModule, options);
  if (options.active !== false) {
    value.input.setGameplayActive(true);
    value.input.sample();
  }
  return value;
}
function key(f, code, type = "keydown", target = f.document) {
  return target.dispatch(type, { code });
}
function tapKey(f, code) {
  key(f, code, "keydown");
  key(f, code, "keyup");
}
function mouse(f, button = 0, target = f.canvas) {
  return f.document.dispatch("mousedown", { button, target });
}
function pointer(target, type, pointerId, x = 0, y = 0) {
  return target.dispatch(type, { pointerId, clientX: x, clientY: y, pointerType: "touch" });
}
function zeroMovement(sample) {
  close(sample.forward, 0);
  close(sample.right, 0);
  close(sample.lookDX, 0);
  close(sample.lookDY, 0);
}

test("les commandes canoniques PC et les libellés français sont stables", () => {
  const bindings = InputModule.copyBindings(InputModule.DEFAULT_BINDINGS);
  assert.deepEqual(bindings.forward, ["KeyW"]);
  assert.deepEqual(bindings.back, ["KeyS"]);
  assert.deepEqual(bindings.left, ["KeyA"]);
  assert.deepEqual(bindings.right, ["KeyD"]);
  assert.deepEqual(bindings.attack, ["Mouse0"]);
  assert.deepEqual(bindings.parry, ["Mouse2"]);
  assert.deepEqual(bindings.dash, ["ShiftLeft"]);
  assert.deepEqual(bindings.jump, ["Space"]);
  assert.deepEqual(bindings.heal, ["KeyR"]);
  assert.deepEqual(bindings.interact, ["KeyE"]);
  assert.deepEqual(bindings.lantern, ["KeyF"]);
  assert.deepEqual(bindings.pause, ["Escape"]);
  assert.equal(InputModule.labelForCode("ShiftLeft"), "Maj gauche");
  assert.equal(InputModule.labelForCode("Mouse2"), "Clic droit");
  assert.equal(InputModule.labelForCode("KeyE"), "E");
  assert.equal(InputModule.labelForCode("Digit4"), "4");
  proof.checks.defaults = bindings;
});

test("un stockage absent, corrompu ou invalide retombe sur des commandes sûres", () => {
  const storage = new FakeStorage();
  storage.values.set(InputModule.BINDINGS_KEY, "{json cassé");
  let f = fixture({ storage });
  assert.deepEqual(f.input.getBindings().jump, ["Space"]);
  storage.values.set(InputModule.BINDINGS_KEY, JSON.stringify({ jump: ["", 4, "X".repeat(80)], attack: ["Mouse4"], unknown: ["KeyZ"] }));
  f = fixture({ storage });
  assert.deepEqual(f.input.getBindings().jump, ["Space"]);
  assert.deepEqual(f.input.getBindings().attack, ["Mouse4"]);
  assert.equal(f.input.getBindings().unknown, undefined);
  const bare = new InputModule.Mission4Input({ root: null, document: null, window: null, navigator: null, storage: null });
  assert.doesNotThrow(() => bare.attach());
  zeroMovement(bare.sample());
});

test("W est maintenu pour avancer mais ne produit pas d’à-coup d’action", () => {
  const f = fixture();
  key(f, "KeyW");
  let sample = f.input.sample();
  close(sample.forward, 1);
  close(sample.right, 0);
  sample = f.input.sample();
  close(sample.forward, 1);
  assert.equal(sample.actions.jump, false);
  key(f, "KeyW", "keyup");
  close(f.input.sample().forward, 0);
});

test("une diagonale clavier est normalisée et les directions opposées s’annulent", () => {
  const f = fixture();
  key(f, "KeyW");
  key(f, "KeyD");
  const sample = f.input.sample();
  close(Math.hypot(sample.forward, sample.right), 1);
  close(sample.forward, Math.SQRT1_2);
  close(sample.right, Math.SQRT1_2);
  key(f, "KeyS");
  key(f, "KeyA");
  const cancelled = f.input.sample();
  close(cancelled.forward, 0);
  close(cancelled.right, 0);
  proof.checks.normalizedDiagonal = { forward: sample.forward, right: sample.right, length: Math.hypot(sample.forward, sample.right) };
});

test("saut, dash et soin sont des fronts : pas de répétition tant que la touche reste enfoncée", () => {
  const f = fixture();
  for (const [code, action] of [["Space", "jump"], ["ShiftLeft", "dash"], ["KeyR", "heal"]]) {
    key(f, code);
    assert.equal(f.input.sample().actions[action], true, action);
    assert.equal(f.input.sample().actions[action], false, `${action} répété`);
    key(f, code);
    assert.equal(f.input.sample().actions[action], false, `${action} auto-repeat`);
    key(f, code, "keyup");
    key(f, code);
    assert.equal(f.input.sample().actions[action], true, `${action} second appui`);
    key(f, code, "keyup");
  }
});

test("le premier clic capture le pointeur sans attaquer, puis les clics attaquent et parent", () => {
  let lockRequests = 0;
  let lockChanges = 0;
  const f = fixture({ callbacks: { onRequestPointerLock: () => { lockRequests += 1; }, onPointerLockChange: () => { lockChanges += 1; } } });
  const first = mouse(f, 0);
  assert.equal(first.defaultPrevented, true);
  assert.equal(lockRequests, 1);
  assert.equal(f.input.sample().actions.attack, false);
  f.document.pointerLockElement = f.canvas;
  f.document.dispatch("pointerlockchange");
  assert.equal(lockChanges, 1);
  mouse(f, 0);
  assert.equal(f.input.sample().actions.attack, true);
  const parry = mouse(f, 2);
  assert.equal(parry.defaultPrevented, true);
  assert.equal(f.input.sample().actions.parry, true);
  assert.equal(f.input.getStats().pointerLocked, true);
});

test("la souris ne tourne la caméra que pendant le gameplay avec pointer lock", () => {
  const f = fixture();
  f.document.dispatch("mousemove", { movementX: 40, movementY: 20 });
  zeroMovement(f.input.sample());
  f.document.pointerLockElement = f.canvas;
  f.document.dispatch("mousemove", { movementX: 40, movementY: 20 });
  f.document.dispatch("mousemove", { movementX: -5, movementY: 7 });
  const sample = f.input.sample();
  close(sample.lookDX, 35);
  close(sample.lookDY, 27);
  zeroMovement(f.input.sample());
  f.input.setGameplayActive(false);
  f.document.dispatch("mousemove", { movementX: 100, movementY: 100 });
  zeroMovement(f.input.sample());
  const menu = f.document.dispatch("contextmenu", {});
  assert.equal(menu.defaultPrevented, true, "menu contextuel encore bloqué sous pointer lock");
});

test("le remappage clavier persiste et l’ancienne touche cesse d’agir", () => {
  const storage = new FakeStorage();
  const f = fixture({ storage });
  assert.equal(f.input.beginRemap("interact"), true);
  tapKey(f, "KeyQ");
  assert.deepEqual(f.input.getBindings().interact, ["KeyQ"]);
  assert.equal(f.input.getStats().remapping, null);
  tapKey(f, "KeyE");
  assert.equal(f.input.sample().actions.interact, false);
  tapKey(f, "KeyQ");
  assert.equal(f.input.sample().actions.interact, true);
  const saved = JSON.parse(storage.values.get(InputModule.BINDINGS_KEY));
  assert.deepEqual(saved.interact, ["KeyQ"]);
  const restored = fixture({ storage });
  assert.deepEqual(restored.input.getBindings().interact, ["KeyQ"]);
  proof.checks.remapPersistence = saved.interact;
});

test("attribuer une touche déjà utilisée échange les deux commandes sans doublon", () => {
  const f = fixture();
  f.input.beginRemap("interact");
  tapKey(f, "Space");
  assert.deepEqual(f.input.getBindings().interact, ["Space"]);
  assert.deepEqual(f.input.getBindings().jump, ["KeyE"]);
  tapKey(f, "Space");
  assert.equal(f.input.sample().actions.interact, true);
  tapKey(f, "KeyE");
  assert.equal(f.input.sample().actions.jump, true);
  const tokens = Object.values(f.input.getBindings()).flat();
  assert.equal(new Set(tokens).size, tokens.length);
});

test("Échap annule un remappage et le clic droit peut être réassigné par échange", () => {
  const storage = new FakeStorage();
  const f = fixture({ storage });
  const before = storage.values.get(InputModule.BINDINGS_KEY);
  f.input.beginRemap("heal");
  tapKey(f, "Escape");
  assert.deepEqual(f.input.getBindings().heal, ["KeyR"]);
  assert.equal(storage.values.get(InputModule.BINDINGS_KEY), before);
  f.input.beginRemap("attack");
  mouse(f, 2, f.document);
  assert.deepEqual(f.input.getBindings().attack, ["Mouse2"]);
  assert.deepEqual(f.input.getBindings().parry, ["Mouse0"]);
  assert.equal(f.input.sample().actions.attack, false, "le clic de remappage ne traverse pas dans le jeu");
  f.input.resetBindings();
  assert.deepEqual(f.input.getBindings(), InputModule.copyBindings(InputModule.DEFAULT_BINDINGS));
  assert.deepEqual(JSON.parse(storage.values.get(InputModule.BINDINGS_KEY)).attack, ["Mouse0"]);
});

test("une erreur d’écriture du stockage ne casse jamais la saisie", () => {
  const storage = new FakeStorage();
  storage.failWrites = true;
  const f = fixture({ storage });
  assert.doesNotThrow(() => f.input.setBinding("heal", "KeyH"));
  assert.deepEqual(f.input.getBindings().heal, ["KeyH"]);
  tapKey(f, "KeyH");
  assert.equal(f.input.sample().actions.heal, true);
});

test("la manette applique deadzone, mouvement normalisé et caméra proportionnelle au temps", () => {
  const f = fixture();
  const pad = gamepad({ axes: [0.1, 0.1, 0.1, 0.1] });
  f.navigator.pads = [pad];
  let sample = f.input.sample(1 / 60);
  zeroMovement(sample);
  assert.equal(sample.gamepadConnected, true);
  pad.axes = [0.8, -0.8, 0.6, -0.4];
  sample = f.input.sample(1 / 60);
  close(Math.hypot(sample.forward, sample.right), 1);
  assert.ok(sample.lookDX > 0);
  assert.ok(sample.lookDY < 0);
  const firstLook = sample.lookDX;
  sample = f.input.sample(2 / 60);
  close(sample.lookDX, firstLook * 2, 0.001);
  f.navigator.pads = [null];
  sample = f.input.sample();
  assert.equal(sample.gamepadConnected, false);
  zeroMovement(sample);
});

test("les boutons manette sont des fronts et B reste utilisable comme retour hors gameplay", () => {
  const f = fixture();
  const pad = gamepad();
  f.navigator.pads = [pad];
  pressPad(pad, 0);
  let sample = f.input.sample();
  assert.equal(sample.actions.jump, true);
  assert.equal(sample.confirm, true);
  assert.equal(f.input.sample().actions.jump, false);
  pressPad(pad, 0, false);
  f.input.sample();
  pressPad(pad, 0);
  assert.equal(f.input.sample().actions.jump, true);
  pressPad(pad, 0, false);
  pressPad(pad, 1);
  sample = f.input.sample();
  assert.equal(sample.actions.dash, true);
  assert.equal(sample.back, true);
  pressPad(pad, 1, false);
  pressPad(pad, 2);
  assert.equal(f.input.sample().actions.attack, true);
  pressPad(pad, 2, false);
  pressPad(pad, 5);
  assert.equal(f.input.sample().actions.parry, true);
});

test("la croix et le stick navigent sans déclencher la lanterne ; le stick ne répète pas", () => {
  const f = fixture({ active: false });
  const pad = gamepad();
  f.navigator.pads = [pad];
  pressPad(pad, 12);
  let sample = f.input.sample();
  assert.deepEqual(sample.navigation, ["up"]);
  assert.equal(sample.actions.lantern, false);
  pressPad(pad, 12, false);
  pressPad(pad, 13);
  assert.deepEqual(f.input.sample().navigation, ["down"]);
  pressPad(pad, 13, false);
  pad.axes = [0, -0.9, 0, 0];
  assert.deepEqual(f.input.sample().navigation, ["up"]);
  assert.deepEqual(f.input.sample().navigation, []);
  pad.axes = [0, 0, 0, 0];
  f.input.sample();
  pad.axes = [0, -0.9, 0, 0];
  assert.deepEqual(f.input.sample().navigation, ["up"]);
  pad.axes = [0, 0, 0, 0];
  pressPad(pad, 11);
  sample = f.input.sample();
  assert.equal(sample.actions.lantern, true);
  assert.deepEqual(sample.navigation, []);
});

test("une déconnexion puis reconnexion ne perd pas le premier front de bouton", () => {
  const f = fixture();
  const pad = gamepad();
  f.navigator.pads = [pad];
  pressPad(pad, 2);
  assert.equal(f.input.sample().actions.attack, true);
  f.navigator.pads = [];
  f.input.sample();
  f.navigator.pads = [pad];
  assert.equal(f.input.sample().actions.attack, true);
});

test("le tactile ne demande jamais de pointer lock et ignore les boutons hors gameplay", () => {
  let lockRequests = 0;
  const f = fixture({ mode: "touch", active: false, callbacks: { onRequestPointerLock: () => { lockRequests += 1; } } });
  mouse(f, 0);
  pointer(f.buttons.attack, "pointerdown", 8, 10, 10);
  assert.equal(lockRequests, 0);
  assert.equal(f.input.getStats().capturedPointers, 0);
  assert.equal(f.input.sample().actions.attack, false);
  f.input.setGameplayActive(true);
  pointer(f.buttons.attack, "pointerdown", 8, 10, 10);
  assert.equal(f.input.sample().actions.attack, true);
  pointer(f.buttons.attack, "pointerup", 8, 10, 10);
});

test("le joystick est borné, normalisé et revient exactement au centre au relâchement", () => {
  const f = fixture({ mode: "touch" });
  pointer(f.joystick, "pointerdown", 1, 90, 470);
  pointer(f.joystick, "pointermove", 1, 500, 100);
  let sample = f.input.sample();
  close(Math.hypot(sample.forward, sample.right), 1);
  assert.ok(sample.forward > 0 && sample.right > 0);
  assert.equal(f.joystick.classList.contains("pressed"), true);
  pointer(f.joystick, "pointerup", 1, 500, 100);
  sample = f.input.sample();
  close(sample.forward, 0);
  close(sample.right, 0);
  assert.equal(f.joystickKnob.style.transform, "translate(0px, 0px)");
  assert.equal(f.joystick.classList.contains("pressed"), false);
  assert.equal(f.joystick.captures.size, 0);
});

test("quatre contacts simultanés déplacent, regardent, attaquent et parent sans se voler la capture", () => {
  const f = fixture({ mode: "touch" });
  pointer(f.joystick, "pointerdown", 1, 90, 470);
  pointer(f.joystick, "pointermove", 1, 90, 405);
  pointer(f.canvas, "pointerdown", 2, 500, 300);
  pointer(f.canvas, "pointermove", 2, 535, 275);
  pointer(f.buttons.attack, "pointerdown", 3, 700, 400);
  pointer(f.buttons.parry, "pointerdown", 4, 750, 450);
  const sample = f.input.sample();
  assert.ok(sample.forward > 0.85);
  close(sample.lookDX, 35);
  close(sample.lookDY, -25);
  assert.equal(sample.actions.attack, true);
  assert.equal(sample.actions.parry, true);
  assert.equal(f.input.getStats().capturedPointers, 4);
  proof.checks.multiTouch = { forward: sample.forward, lookDX: sample.lookDX, lookDY: sample.lookDY, captures: 4, actions: ["attack", "parry"] };
  pointer(f.buttons.parry, "pointerup", 4, 750, 450);
  pointer(f.buttons.attack, "pointerup", 3, 700, 400);
  pointer(f.canvas, "pointerup", 2, 535, 275);
  pointer(f.joystick, "pointerup", 1, 90, 405);
  assert.equal(f.input.getStats().capturedPointers, 0);
  const released = f.input.sample();
  close(released.forward, 0);
  close(released.lookDX, 0);
  assert.equal(released.actions.attack, false);
  assert.equal(released.actions.parry, false);
});

test("un second pointeur caméra est ignoré puis accepté après annulation du premier", () => {
  const f = fixture({ mode: "touch" });
  pointer(f.canvas, "pointerdown", 2, 100, 100);
  pointer(f.canvas, "pointerdown", 3, 200, 200);
  assert.equal(f.input.getStats().lookPointerId, 2);
  assert.equal(f.input.getStats().capturedPointers, 1);
  pointer(f.canvas, "pointermove", 3, 260, 240);
  close(f.input.sample().lookDX, 0);
  pointer(f.canvas, "pointercancel", 2, 100, 100);
  assert.equal(f.input.getStats().lookPointerId, null);
  assert.equal(f.input.getStats().pointerCancel, 1);
  pointer(f.canvas, "pointerdown", 3, 200, 200);
  pointer(f.canvas, "pointermove", 3, 225, 220);
  const sample = f.input.sample();
  close(sample.lookDX, 25);
  close(sample.lookDY, 20);
  pointer(f.canvas, "pointerup", 3, 225, 220);
});

test("pause, dialogue et reset libèrent touches, joystick, caméra et boutons sans entrée fantôme", () => {
  const f = fixture({ mode: "touch" });
  key(f, "KeyW");
  pointer(f.joystick, "pointerdown", 1, 90, 405);
  pointer(f.canvas, "pointerdown", 2, 100, 100);
  pointer(f.buttons.attack, "pointerdown", 3, 100, 100);
  f.input.setGameplayActive(false);
  const stats = f.input.getStats();
  assert.equal(stats.capturedPointers, 0);
  assert.equal(stats.activeTouchButtons, 0);
  assert.equal(stats.lookPointerId, null);
  assert.equal(stats.joystickPointerId, null);
  assert.equal(f.canvas.captures.size + f.joystick.captures.size + f.buttons.attack.captures.size, 0);
  const sample = f.input.sample();
  zeroMovement(sample);
  assert.equal(sample.actions.attack, false);
  f.input.setGameplayActive(true);
  zeroMovement(f.input.sample());
  assert.equal(f.input.sample().actions.attack, false);
});

test("une perte de focus fenêtre efface les touches maintenues", () => {
  const f = fixture();
  key(f, "KeyW");
  key(f, "Space");
  f.input.sample();
  f.window.dispatch("blur");
  const sample = f.input.sample();
  close(sample.forward, 0);
  assert.equal(sample.actions.jump, false);
  key(f, "KeyW", "keyup");
  key(f, "KeyW");
  close(f.input.sample().forward, 1);
});

test("passer au tactile sort du pointer lock et notifie le changement de mode", () => {
  let mode = null;
  const f = fixture({ callbacks: { onModeChange: (value) => { mode = value; } } });
  f.document.pointerLockElement = f.canvas;
  f.input.setMode("touch");
  assert.equal(f.document.exitCalls, 1);
  assert.equal(f.document.pointerLockElement, null);
  assert.equal(f.input.getStats().pointerLocked, false);
  assert.equal(mode, "touch");
  pointer(f.canvas, "pointerdown", 4, 10, 10);
  pointer(f.canvas, "pointermove", 4, 30, 25);
  const sample = f.input.sample();
  close(sample.lookDX, 20);
  close(sample.lookDY, 15);
});

test("les codes non assignés restent disponibles pour les menus et les raccourcis de diagnostic", () => {
  const f = fixture({ active: false });
  tapKey(f, "Digit1");
  tapKey(f, "ArrowDown");
  tapKey(f, "Enter");
  const sample = f.input.sample();
  assert.equal(sample.pressedCodes.includes("Digit1"), true);
  assert.deepEqual(sample.navigation, ["down"]);
  assert.equal(sample.confirm, true);
  assert.equal(sample.actions.attack, false);
});

test("detach supprime tous les écouteurs et libère les captures sans fuite", () => {
  const f = fixture({ mode: "touch" });
  pointer(f.canvas, "pointerdown", 2, 10, 10);
  pointer(f.buttons.jump, "pointerdown", 3, 20, 20);
  const count = f.input.listeners.length + f.input.touchListeners.length;
  assert.ok(count > 20);
  f.input.detach();
  assert.equal(f.input.listenerCount, undefined);
  assert.equal(f.document.listenerCount("keydown"), 0);
  assert.equal(f.canvas.listenerCount("pointerdown"), 0);
  assert.equal(f.buttons.jump.listenerCount("pointerdown"), 0);
  assert.equal(f.input.getStats().capturedPointers, 0);
  assert.equal(f.canvas.captures.size + f.buttons.jump.captures.size, 0);
  assert.equal(f.input.attached, false);
});

test("aucune dépendance réseau ou aléatoire dans le module de saisie", () => {
  const source = fs.readFileSync(path.join(__dirname, "../../mission-4-cite-noire/js/input.js"), "utf8");
  assert.equal(/\bfetch\s*\(/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/\bMath\.random\s*\(/.test(source), false);
  assert.equal(/\b(?:XMLHttpRequest|WebSocket|importScripts)\b/.test(source), false);
});

const report = {
  suite: "mission-4-input",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  proof,
  limits: [
    "Clavier, souris, manette standard et Pointer Events simulés sous Node",
    "Aucun navigateur, écran tactile physique, pointer lock natif, manette physique ou mesure de latence",
    "Le multi-touch simulé vérifie les identifiants et captures, pas le comportement d’un GPU ou d’un OS réel"
  ],
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/input.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode, proof }, null, 2));
if (failures.length) process.exitCode = 1;
