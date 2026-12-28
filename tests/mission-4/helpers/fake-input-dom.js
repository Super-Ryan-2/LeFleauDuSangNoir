const assert = require("node:assert/strict");

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
}

class FakeTarget {
  constructor(name = "target") {
    this.name = name;
    this.listeners = new Map();
    this.classList = new FakeClassList();
    this.style = {};
    this.attributes = new Map();
    this.children = [];
    this.captures = new Set();
    this.rect = { left: 0, top: 0, width: 100, height: 100 };
  }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(handler);
  }
  removeEventListener(type, handler) {
    const list = this.listeners.get(type) || [];
    this.listeners.set(type, list.filter((item) => item !== handler));
  }
  dispatch(type, properties = {}) {
    const event = {
      type,
      target: this,
      code: "",
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      movementX: 0,
      movementY: 0,
      defaultPrevented: false,
      propagationStopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.propagationStopped = true; },
      ...properties
    };
    if (!event.target) event.target = this;
    [...(this.listeners.get(type) || [])].forEach((handler) => handler(event));
    return event;
  }
  listenerCount(type) { return (this.listeners.get(type) || []).length; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  append(child) { this.children.push(child); child.parent = this; return child; }
  setPointerCapture(pointerId) {
    assert.notEqual(pointerId, undefined, "pointerId de capture");
    this.captures.add(pointerId);
  }
  releasePointerCapture(pointerId) { this.captures.delete(pointerId); }
  getBoundingClientRect() { return { ...this.rect }; }
  querySelectorAll(selector) {
    const matches = [];
    const visit = (element) => {
      element.children.forEach((child) => {
        if (selector === "[data-touch-action]" && child.getAttribute("data-touch-action")) matches.push(child);
        if (selector === ".pressed" && child.classList.contains("pressed")) matches.push(child);
        visit(child);
      });
    };
    visit(this);
    return matches;
  }
}

class FakeDocument extends FakeTarget {
  constructor() { super("document"); this.pointerLockElement = null; this.exitCalls = 0; }
  exitPointerLock() {
    this.exitCalls += 1;
    this.pointerLockElement = null;
    this.dispatch("pointerlockchange");
  }
}

class FakeStorage {
  constructor() { this.values = new Map(); this.failWrites = false; }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) {
    if (this.failWrites) throw new Error("stockage indisponible");
    this.values.set(key, String(value));
  }
}

function createInputFixture(InputModule, options = {}) {
  const document = new FakeDocument();
  const window = new FakeTarget("window");
  const canvas = new FakeTarget("canvas");
  const touchRoot = new FakeTarget("touch");
  const joystick = touchRoot.append(new FakeTarget("joystick"));
  joystick.rect = { left: 20, top: 400, width: 140, height: 140 };
  const joystickKnob = joystick.append(new FakeTarget("knob"));
  const buttons = {};
  ["attack", "parry", "dash", "jump", "heal", "interact", "lantern", "pause", "confirm", "back", "respawn", "journal"].forEach((action) => {
    const button = touchRoot.append(new FakeTarget(action));
    button.setAttribute("data-touch-action", action);
    buttons[action] = button;
  });
  const storage = options.storage === undefined ? new FakeStorage() : options.storage;
  const navigator = { pads: [], getGamepads() { return this.pads; } };
  const callbacks = options.callbacks || {};
  const input = new InputModule.Mission4Input({
    document, window, canvas, touchRoot, joystick, joystickKnob, storage, navigator,
    mode: options.mode || "pc", bindings: options.bindings, callbacks, root: null
  });
  input.attach();
  return { input, document, window, canvas, touchRoot, joystick, joystickKnob, buttons, storage, navigator, callbacks };
}

function gamepad(overrides = {}) {
  return {
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    ...overrides
  };
}

function pressPad(pad, index, pressed = true) {
  pad.buttons[index] = { pressed, value: pressed ? 1 : 0 };
}

module.exports = { FakeTarget, FakeDocument, FakeStorage, createInputFixture, gamepad, pressPad };
