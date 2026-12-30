"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "../..");
const SCRIPTS = [
  "mission-1-30min/js/standalone-helpers.js",
  "mission-1-30min/js/prologue-frames.js",
  "mission-1-30min/js/standalone-app-prefix.js",
  "mission-1-30min/js/audio-system.js",
  "mission-1-30min/js/rodeur-system.js",
  "mission-1-30min/js/arrival-system.js",
  "mission-1-30min/js/village-interactions.js",
  "mission-1-30min/js/prologue-draw.js",
  "mission-1-30min/js/mission-1-content.js",
  "mission-1-30min/js/mission-1-system.js",
  "mission-2-40min/js/mission-2-content.js",
  "mission-2-40min/js/mission-2-core.js",
  "mission-2-40min/js/mission-2-world.js",
  "mission-2-40min/js/mission-2-simulation.js",
  "mission-2-40min/js/mission-2-assets.js",
  "mission-2-40min/js/mission-2-audio.js",
  "mission-2-40min/js/mission-2-runtime.js",
  "mission-2-40min/js/mission-2-campaign.js"
];

function createClassList(element, initial = "") {
  const values = new Set(String(initial).split(/\s+/).filter(Boolean));
  return {
    add(...names) { names.forEach((name) => values.add(name)); },
    remove(...names) { names.forEach((name) => values.delete(name)); },
    contains(name) { return values.has(name); },
    toggle(name, force) {
      const enabled = force === undefined ? !values.has(name) : Boolean(force);
      if (enabled) values.add(name); else values.delete(name);
      return enabled;
    },
    toString() { return Array.from(values).join(" "); }
  };
}

function createCanvas(document, tag = "canvas", id = "") {
  const canvas = createElement(document, tag, id);
  canvas.width = 300;
  canvas.height = 150;
  canvas.operations = [];
  canvas.getContext = function getContext(type) {
    if (type !== "2d") return null;
    if (canvas.context) return canvas.context;
    const gradient = { addColorStop() {} };
    const target = {
      canvas,
      fillStyle: "#000000",
      strokeStyle: "#000000",
      globalAlpha: 1,
      imageSmoothingEnabled: true,
      fillRect(...args) { canvas.operations.push({ type: "fillRect", args, color: target.fillStyle }); },
      clearRect(...args) { canvas.operations.push({ type: "clearRect", args }); },
      drawImage(...args) { canvas.operations.push({ type: "drawImage", args }); },
      getImageData(x, y, width, height) {
        return { data: new Uint8ClampedArray(Math.max(0, width * height * 4)), width, height };
      },
      createImageData(width, height) {
        return { data: new Uint8ClampedArray(Math.max(0, width * height * 4)), width, height };
      },
      createLinearGradient() { return gradient; },
      createRadialGradient() { return gradient; },
      createPattern() { return {}; },
      measureText(text) { return { width: String(text).length * 8 }; },
      isPointInPath() { return false; }
    };
    canvas.context = new Proxy(target, {
      get(object, property) {
        if (property in object) return object[property];
        return (...args) => {
          canvas.operations.push({ type: String(property), args });
          return undefined;
        };
      },
      set(object, property, value) {
        object[property] = value;
        return true;
      }
    });
    return canvas.context;
  };
  canvas.toDataURL = () => "data:image/png;base64,";
  return canvas;
}

function createElement(document, tag = "div", id = "") {
  const element = {
    tagName: String(tag).toUpperCase(),
    id,
    children: [],
    parentNode: null,
    style: { setProperty(name, value) { this[name] = value; } },
    dataset: {},
    attributes: {},
    listeners: new Map(),
    textContent: "",
    innerHTML: "",
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    tabIndex: 0,
    clientWidth: id === "game" ? 1280 : 320,
    clientHeight: id === "game" ? 720 : 240,
    offsetWidth: 320,
    offsetHeight: 240,
    classList: null,
    addEventListener(type, listener) {
      if (!element.listeners.has(type)) element.listeners.set(type, []);
      element.listeners.get(type).push(listener);
    },
    removeEventListener(type, listener) {
      const list = element.listeners.get(type) || [];
      element.listeners.set(type, list.filter((item) => item !== listener));
    },
    dispatchEvent(event) {
      const value = event && event.type ? event : { type: String(event) };
      if (!value.target) value.target = element;
      if (!value.preventDefault) value.preventDefault = () => { value.defaultPrevented = true; };
      if (!value.stopPropagation) value.stopPropagation = () => {};
      (element.listeners.get(value.type) || []).slice().forEach((listener) => listener.call(element, value));
      return !value.defaultPrevented;
    },
    click() { element.dispatchEvent({ type: "click", target: element }); },
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      element.children.push(child);
      child.parentNode = element;
      return child;
    },
    insertBefore(child, reference) {
      if (child.parentNode) child.parentNode.removeChild(child);
      const index = reference ? element.children.indexOf(reference) : -1;
      if (index < 0) element.children.push(child); else element.children.splice(index, 0, child);
      child.parentNode = element;
      return child;
    },
    removeChild(child) {
      const index = element.children.indexOf(child);
      if (index >= 0) element.children.splice(index, 1);
      child.parentNode = null;
      return child;
    },
    replaceChildren(...children) {
      element.children.slice().forEach((child) => element.removeChild(child));
      children.forEach((child) => element.appendChild(child));
    },
    setAttribute(name, value) {
      element.attributes[name] = String(value);
      if (name === "class") element.classList = createClassList(element, value);
      if (name === "id") element.id = String(value);
    },
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(element.attributes, name) ? element.attributes[name] : null; },
    removeAttribute(name) { delete element.attributes[name]; },
    querySelector(selector) {
      if (!element.queries.has(selector)) {
        const child = createElement(document, selector.replace(/[^a-z0-9]/gi, "") || "span");
        element.queries.set(selector, child);
        element.appendChild(child);
      }
      return element.queries.get(selector);
    },
    querySelectorAll() { return []; },
    getBoundingClientRect() {
      return { x: 0, y: 0, left: 0, top: 0, right: element.clientWidth, bottom: element.clientHeight, width: element.clientWidth, height: element.clientHeight };
    },
    setPointerCapture() {},
    releasePointerCapture() {},
    focus() { document.activeElement = element; },
    blur() { if (document.activeElement === element) document.activeElement = null; },
    requestPointerLock() {
      document.pointerLockElement = element;
      document.dispatchEvent({ type: "pointerlockchange" });
    },
    queries: new Map()
  };
  Object.defineProperty(element, "firstChild", { get: () => element.children[0] || null });
  Object.defineProperty(element, "lastChild", { get: () => element.children[element.children.length - 1] || null });
  element.classList = createClassList(element);
  return element;
}

function createDocument(html) {
  const document = {
    listeners: new Map(),
    elements: new Map(),
    missingIds: [],
    pointerLockElement: null,
    activeElement: null,
    hidden: false,
    visibilityState: "visible",
    createElement(tag) { return String(tag).toLowerCase() === "canvas" ? createCanvas(document, tag) : createElement(document, tag); },
    createElementNS(namespace, tag) { return document.createElement(tag); },
    getElementById(id) {
      if (document.elements.has(id)) return document.elements.get(id);
      document.missingIds.push(id);
      const element = createElement(document, "div", id);
      document.elements.set(id, element);
      return element;
    },
    addEventListener(type, listener) {
      if (!document.listeners.has(type)) document.listeners.set(type, []);
      document.listeners.get(type).push(listener);
    },
    removeEventListener() {},
    dispatchEvent(event) {
      (document.listeners.get(event.type) || []).slice().forEach((listener) => listener(event));
    },
    exitPointerLock() {
      document.pointerLockElement = null;
      document.dispatchEvent({ type: "pointerlockchange" });
    },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  document.body = createElement(document, "body", "body");
  document.documentElement = createElement(document, "html", "html");
  const tagPattern = /<([a-zA-Z0-9]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g;
  for (const match of html.matchAll(tagPattern)) {
    const [, tag, attributes, id] = match;
    if (document.elements.has(id)) throw new Error(`Identifiant HTML dupliqué: ${id}`);
    const element = String(tag).toLowerCase() === "canvas" ? createCanvas(document, tag, id) : createElement(document, tag, id);
    const classMatch = /\bclass="([^"]*)"/.exec(attributes);
    if (classMatch) element.classList = createClassList(element, classMatch[1]);
    const valueMatch = /\bvalue="([^"]*)"/.exec(attributes);
    if (valueMatch) element.value = valueMatch[1];
    document.elements.set(id, element);
  }
  return document;
}

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, String(value)]));
  return {
    values,
    writes: 0,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { this.writes += 1; values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
  };
}

function exposeMenu(source) {
  const needle = "  animate();\n}";
  if (!source.includes(needle)) throw new Error("Point d’instrumentation du menu introuvable");
  const exposure = `
  globalThis.__menu = {
    animate, startPlaying, startPcPlaying, startMobilePlaying, startMission2FromCampaign,
    restartMission2FromMenu, continueMission2, returnToMenu, resetPosition, respawnPlayer,
    handleGameEvents, handleMission2Events, updatePlayer, updateAudio, ensureAudio,
    setDialogue, advanceDialogue, finishDialogue, selectDialogueChoice, handleInteract,
    getCurrentInteraction, getDevSnapshot, rebuildDevDebug, rebuildMission2DevDebug,
    toggleDevMode, openDevMode, closeDevMode, setDevHealth, syncScreens, updateMissionHud,
    get mission() { return mission; }, get mission1() { return mission1; }, get audio() { return audio; },
    get arrival() { return arrival; }, get interactions() { return interactions; },
    get environment() { return environment; }, get scene() { return scene; }, get camera() { return camera; },
    get renderer() { return renderer; }, get keys() { return keys; }, get touchMove() { return touchMove; },
    get dialogue() { return dialogue; }, get dialoguePages() { return dialoguePages; },
    get dialoguePageIndex() { return dialoguePageIndex; }, get currentDialogueId() { return currentDialogueId; },
    get mode() { return mode; }, set mode(value) { mode = value; },
    get started() { return started; }, set started(value) { started = Boolean(value); },
    get mobileMode() { return mobileMode; }, set mobileMode(value) { mobileMode = Boolean(value); },
    get playerHealth() { return playerHealth; }, set playerHealth(value) { playerHealth = value; },
    get yaw() { return yaw; }, set yaw(value) { yaw = value; },
    get pitch() { return pitch; }, set pitch(value) { pitch = value; },
    get worldTime() { return worldTime; }, set worldTime(value) { worldTime = value; },
    get devOpen() { return devOpen; }, get devSpeedMultiplier() { return devSpeedMultiplier; },
    set devSpeedMultiplier(value) { devSpeedMultiplier = value; },
    get blackoutNext() { return blackoutNext; }, get blackoutRemaining() { return blackoutRemaining; },
    get riteFadeElapsed() { return riteFadeElapsed; }, get missionComplete() { return missionComplete; },
    setKeys(value) { Object.keys(keys).forEach((key) => delete keys[key]); Object.assign(keys, value || {}); },
    setTouchMove(x, y) { touchMove.x = x; touchMove.y = y; },
    setAttackRequested(value) { attackRequested = Boolean(value); },
    getAttackHitPending() { return attackHitPending; }
  };
  animate();
}`;
  return source.replace(needle, exposure);
}

function createFakeAudioClass(getNow, contexts) {
  class FakeParam {
    constructor(value = 0) { this.value = value; this.events = []; }
    setTargetAtTime(...args) { this.events.push(["setTargetAtTime", ...args]); }
    setValueAtTime(...args) { this.events.push(["setValueAtTime", ...args]); this.value = args[0]; }
    exponentialRampToValueAtTime(...args) { this.events.push(["exponentialRampToValueAtTime", ...args]); this.value = args[0]; }
    linearRampToValueAtTime(...args) { this.events.push(["linearRampToValueAtTime", ...args]); this.value = args[0]; }
    cancelScheduledValues(...args) { this.events.push(["cancelScheduledValues", ...args]); }
  }
  class FakeNode {
    constructor(kind) { this.kind = kind; this.connections = []; }
    connect(destination) { this.connections.push(destination); return destination; }
    disconnect() { this.connections = []; }
  }
  return class FakeAudioContext {
    constructor() {
      this.state = "running";
      this.sampleRate = 44100;
      this.destination = new FakeNode("destination");
      this.nodes = [];
      contexts.push(this);
    }
    get currentTime() { return getNow() / 1000; }
    resume() { this.state = "running"; return Promise.resolve(); }
    track(node) { this.nodes.push(node); return node; }
    createGain() { const node = new FakeNode("gain"); node.gain = new FakeParam(1); return this.track(node); }
    createBiquadFilter() {
      const node = new FakeNode("filter");
      node.frequency = new FakeParam(350);
      node.Q = new FakeParam(1);
      node.detune = new FakeParam(0);
      return this.track(node);
    }
    createOscillator() {
      const node = new FakeNode("oscillator");
      node.frequency = new FakeParam(440);
      node.detune = new FakeParam(0);
      node.start = (...args) => { node.started = args; };
      node.stop = (...args) => { node.stopped = args; };
      return this.track(node);
    }
    createStereoPanner() { const node = new FakeNode("panner"); node.pan = new FakeParam(0); return this.track(node); }
    createBufferSource() {
      const node = new FakeNode("buffer-source");
      node.playbackRate = new FakeParam(1);
      node.start = (...args) => { node.started = args; };
      node.stop = (...args) => { node.stopped = args; };
      return this.track(node);
    }
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { numberOfChannels: channels, length, sampleRate, getChannelData(channel) { return data[channel]; } };
    }
  };
}

function createMenuHarness(options = {}) {
  const html = fs.readFileSync(path.join(ROOT, "LeFleauDuSangNoir.html"), "utf8");
  const document = createDocument(html);
  const storage = options.storage || createStorage(options.initialStorage || {});
  const errors = [];
  const testConsole = {
    log() {}, warn() {}, info() {}, debug() {},
    error(...args) { errors.push(args.map((value) => value && value.stack ? value.stack : String(value)).join(" ")); }
  };
  const THREE = require(path.join(ROOT, "mission-1-30min/js/three.r128.min.js"));
  let now = 0;
  class FakeRenderer {
    constructor() {
      this.domElement = createCanvas(document, "canvas", "renderer");
      this.shadowMap = {};
      this.renderCount = 0;
      this.capabilities = { getMaxAnisotropy: () => 1 };
    }
    setPixelRatio(value) { this.pixelRatio = value; }
    setClearColor() {}
    setSize(width, height) { this.width = width; this.height = height; this.domElement.width = width; this.domElement.height = height; }
    render() { this.renderCount += 1; }
    dispose() {}
  }
  class FakeClock {
    constructor() { this.elapsedTime = 0; this.oldTime = now; this.running = false; }
    getDelta() {
      if (!this.running) { this.running = true; this.oldTime = now; return 0; }
      const delta = Math.max(0, (now - this.oldTime) / 1000);
      this.oldTime = now;
      this.elapsedTime += delta;
      return delta;
    }
  }
  THREE.WebGLRenderer = FakeRenderer;
  THREE.Clock = FakeClock;
  const sandbox = {
    THREE,
    console: testConsole,
    document,
    localStorage: storage,
    performance: { now: () => now },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    TextEncoder,
    TextDecoder,
    setTimeout,
    clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.innerWidth = 1280;
  sandbox.innerHeight = 720;
  sandbox.devicePixelRatio = 1;
  const audioContexts = [];
  if (options.fakeAudio === true) sandbox.AudioContext = createFakeAudioClass(() => now, audioContexts);
  sandbox.listeners = new Map();
  sandbox.addEventListener = function addEventListener(type, listener) {
    if (!sandbox.listeners.has(type)) sandbox.listeners.set(type, []);
    sandbox.listeners.get(type).push(listener);
  };
  sandbox.removeEventListener = function removeEventListener() {};
  sandbox.dispatchEvent = function dispatchEvent(event) {
    (sandbox.listeners.get(event.type) || []).slice().forEach((listener) => listener(event));
  };
  vm.createContext(sandbox);
  function load(relativePath, transform = null) {
    const filename = path.join(ROOT, relativePath);
    const original = fs.readFileSync(filename, "utf8");
    const optionTransform = options.transforms && options.transforms[relativePath];
    let code = optionTransform ? optionTransform(original) : original;
    if (transform) code = transform(code);
    vm.runInContext(code, sandbox, { filename });
  }
  SCRIPTS.forEach((file) => load(file));
  load("mission-1-30min/js/menu-prologue-init.js", exposeMenu);
  if (!sandbox.__menu) throw new Error(`Initialisation du menu impossible: ${errors.join("\n")}; fatal=${document.getElementById("fatal").textContent}`);
  return {
    sandbox,
    document,
    storage,
    errors,
    audioContexts,
    menu: sandbox.__menu,
    THREE,
    load,
    evaluate(expression) { return vm.runInContext(expression, sandbox); },
    advance(milliseconds) { now += milliseconds; sandbox.__menu.animate(); },
    setNow(value) { now = value; }
  };
}

module.exports = { createMenuHarness, createStorage, ROOT, SCRIPTS };
