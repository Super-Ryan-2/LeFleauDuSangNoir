/* Entrées PC, manette standard et Pointer Events multi-touch de la mission 4. */
(function attachMission4Input(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Mission4Input = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Input(root) {
  "use strict";

  const BINDINGS_KEY = "lefleau.mission4.bindings.v1";
  const ACTIONS = Object.freeze(["attack", "parry", "dash", "jump", "heal", "interact", "lantern", "pause"]);
  const BINDABLE_ACTIONS = Object.freeze(["forward", "back", "left", "right", ...ACTIONS, "journal"]);
  const DEFAULT_BINDINGS = Object.freeze({
    forward: Object.freeze(["KeyW"]),
    back: Object.freeze(["KeyS"]),
    left: Object.freeze(["KeyA"]),
    right: Object.freeze(["KeyD"]),
    attack: Object.freeze(["Mouse0"]),
    parry: Object.freeze(["Mouse2"]),
    dash: Object.freeze(["ShiftLeft"]),
    jump: Object.freeze(["Space"]),
    heal: Object.freeze(["KeyR"]),
    interact: Object.freeze(["KeyE"]),
    lantern: Object.freeze(["KeyF"]),
    pause: Object.freeze(["Escape"]),
    journal: Object.freeze(["KeyJ"])
  });
  const GAME_PAD_ACTIONS = Object.freeze({ 0: "jump", 1: "dash", 2: "attack", 3: "interact", 4: "heal", 5: "parry", 9: "pause", 11: "lantern", 8: "journal" });
  const CODE_LABELS = Object.freeze({
    Space: "Espace", Escape: "Échap", Enter: "Entrée", NumpadEnter: "Entrée pavé",
    ShiftLeft: "Maj gauche", ShiftRight: "Maj droite", ControlLeft: "Ctrl gauche", ControlRight: "Ctrl droit",
    AltLeft: "Alt gauche", AltRight: "Alt droit", Tab: "Tab", Backspace: "Retour",
    ArrowUp: "Flèche haut", ArrowDown: "Flèche bas", ArrowLeft: "Flèche gauche", ArrowRight: "Flèche droite",
    Mouse0: "Clic gauche", Mouse1: "Clic molette", Mouse2: "Clic droit", Mouse3: "Souris 3", Mouse4: "Souris 4"
  });

  function copyBindings(bindings) {
    const result = {};
    BINDABLE_ACTIONS.forEach((action) => { result[action] = [...(bindings[action] || DEFAULT_BINDINGS[action])]; });
    return result;
  }

  function normalizeBindings(value) {
    const source = value && typeof value === "object" ? value : {};
    const result = copyBindings(DEFAULT_BINDINGS);
    BINDABLE_ACTIONS.forEach((action) => {
      if (!Array.isArray(source[action])) return;
      const tokens = source[action].filter((token) => typeof token === "string" && token.length > 0 && token.length <= 64).slice(0, 2);
      if (tokens.length) result[action] = [...new Set(tokens)];
    });
    return result;
  }

  function labelForCode(code) {
    if (CODE_LABELS[code]) return CODE_LABELS[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad[0-9]$/.test(code)) return `Pavé ${code.slice(6)}`;
    if (/^F([1-9]|1[0-2])$/.test(code)) return code;
    return String(code || "Non assigné").replace(/([a-z])([A-Z])/g, "$1 $2");
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function deadzone(value, threshold = 0.18) {
    const number = Number(value) || 0;
    if (Math.abs(number) <= threshold) return 0;
    return Math.sign(number) * (Math.abs(number) - threshold) / (1 - threshold);
  }

  class Mission4Input {
    constructor(options = {}) {
      this.root = options.root || root;
      this.document = options.document || (root && root.document) || null;
      this.window = options.window || (root && root.window) || null;
      this.navigator = options.navigator || (root && root.navigator) || null;
      this.canvas = options.canvas || null;
      this.touchRoot = options.touchRoot || null;
      this.joystick = options.joystick || null;
      this.joystickKnob = options.joystickKnob || null;
      this.storage = options.storage !== undefined ? options.storage : this.defaultStorage();
      this.storageKey = options.storageKey || BINDINGS_KEY;
      this.callbacks = options.callbacks || {};
      this.mode = options.mode === "touch" ? "touch" : "pc";
      this.gameplayActive = false;
      this.bindings = this.readBindings(options.bindings);
      this.held = new Set();
      this.pressed = new Set();
      this.pressedActions = new Set();
      this.lookDX = 0;
      this.lookDY = 0;
      this.touchMove = { forward: 0, right: 0 };
      this.lookPointerId = null;
      this.lookLast = { x: 0, y: 0 };
      this.joystickPointerId = null;
      this.touchButtons = new Map();
      this.capturedPointers = new Map();
      this.remapping = null;
      this.gamepadPrevious = [];
      this.gamepadConnected = false;
      this.menuAxisLatch = null;
      this.listeners = [];
      this.touchListeners = [];
      this.attached = false;
      this.stats = { keyDown: 0, keyUp: 0, mouseDown: 0, pointerDown: 0, pointerUp: 0, pointerCancel: 0, captures: 0, releases: 0, remaps: 0, resets: 0, pointerLockChanges: 0, userGestures: 0, samples: 0 };
    }

    defaultStorage() {
      try { return root && root.localStorage ? root.localStorage : null; } catch (_) { return null; }
    }

    readBindings(overrides) {
      let stored = null;
      if (this.storage) {
        try { stored = JSON.parse(this.storage.getItem(this.storageKey) || "null"); } catch (_) { stored = null; }
      }
      return normalizeBindings({ ...(stored || {}), ...(overrides || {}) });
    }

    persistBindings() {
      if (!this.storage) return false;
      try { this.storage.setItem(this.storageKey, JSON.stringify(this.bindings)); return true; } catch (_) { return false; }
    }

    listen(target, type, handler, options = false, collection = this.listeners) {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(type, handler, options);
      collection.push({ target, type, handler, options });
    }

    attach() {
      if (this.attached) return this;
      this.attached = true;
      this.listen(this.document, "keydown", (event) => this.onKeyDown(event));
      this.listen(this.document, "keyup", (event) => this.onKeyUp(event));
      this.listen(this.document, "mousedown", (event) => this.onMouseDown(event));
      this.listen(this.document, "mouseup", (event) => this.onMouseUp(event));
      this.listen(this.document, "mousemove", (event) => this.onMouseMove(event));
      this.listen(this.document, "contextmenu", (event) => this.onContextMenu(event));
      this.listen(this.document, "pointerlockchange", () => this.onPointerLockChange());
      this.listen(this.window, "blur", () => this.reset());
      this.listen(this.canvas, "pointerdown", (event) => this.onLookPointerDown(event), { passive: false }, this.touchListeners);
      this.listen(this.canvas, "pointermove", (event) => this.onLookPointerMove(event), { passive: false }, this.touchListeners);
      this.listen(this.canvas, "pointerup", (event) => this.onLookPointerUp(event), false, this.touchListeners);
      this.listen(this.canvas, "pointercancel", (event) => this.onLookPointerUp(event, true), false, this.touchListeners);
      if (this.touchRoot && typeof this.touchRoot.querySelectorAll === "function") {
        const buttons = this.touchRoot.querySelectorAll("[data-touch-action]");
        Array.from(buttons || []).forEach((button) => this.attachTouchButton(button));
      }
      if (this.joystick) this.attachJoystick(this.joystick);
      return this;
    }

    attachTouchButton(button) {
      if (!button) return;
      const action = button.getAttribute("data-touch-action");
      if (!action) return;
      this.listen(button, "pointerdown", (event) => {
        this.userGesture();
        if (this.mode !== "touch" || !this.gameplayActive) return;
        event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
        this.capturePointer(button, event.pointerId);
        this.touchButtons.set(event.pointerId, action);
        this.pressedActions.add(action);
        this.stats.pointerDown += 1;
        button.classList.add("pressed");
      }, { passive: false }, this.touchListeners);
      const release = (event, cancelled = false) => {
        if (!this.touchButtons.has(event.pointerId)) return;
        this.touchButtons.delete(event.pointerId);
        this.releasePointer(button, event.pointerId);
        button.classList.remove("pressed");
        if (cancelled) this.stats.pointerCancel += 1; else this.stats.pointerUp += 1;
        event.preventDefault();
      };
      this.listen(button, "pointerup", (event) => release(event), false, this.touchListeners);
      this.listen(button, "pointercancel", (event) => release(event, true), false, this.touchListeners);
      this.listen(button, "lostpointercapture", (event) => {
        this.touchButtons.delete(event.pointerId);
        button.classList.remove("pressed");
      }, false, this.touchListeners);
    }

    attachJoystick(joystick) {
      this.listen(joystick, "pointerdown", (event) => {
        this.userGesture();
        if (this.mode !== "touch" || !this.gameplayActive || this.joystickPointerId !== null) return;
        event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
        this.joystickPointerId = event.pointerId;
        this.capturePointer(joystick, event.pointerId);
        this.updateJoystick(event);
        this.stats.pointerDown += 1;
      }, { passive: false }, this.touchListeners);
      this.listen(joystick, "pointermove", (event) => {
        if (event.pointerId !== this.joystickPointerId) return;
        event.preventDefault();
        this.updateJoystick(event);
      }, { passive: false }, this.touchListeners);
      const release = (event, cancelled = false) => {
        if (event.pointerId !== this.joystickPointerId) return;
        this.joystickPointerId = null;
        this.touchMove = { forward: 0, right: 0 };
        this.releasePointer(joystick, event.pointerId);
        if (this.joystickKnob && this.joystickKnob.style) this.joystickKnob.style.transform = "translate(0px, 0px)";
        joystick.classList.remove("pressed");
        if (cancelled) this.stats.pointerCancel += 1; else this.stats.pointerUp += 1;
        event.preventDefault();
      };
      this.listen(joystick, "pointerup", (event) => release(event), false, this.touchListeners);
      this.listen(joystick, "pointercancel", (event) => release(event, true), false, this.touchListeners);
      this.listen(joystick, "lostpointercapture", (event) => {
        if (event.pointerId !== this.joystickPointerId) return;
        this.joystickPointerId = null;
        this.touchMove = { forward: 0, right: 0 };
      }, false, this.touchListeners);
    }

    capturePointer(target, pointerId) {
      if (pointerId === undefined || pointerId === null || !target || typeof target.setPointerCapture !== "function") return false;
      try {
        target.setPointerCapture(pointerId);
        this.capturedPointers.set(pointerId, target);
        this.stats.captures += 1;
        return true;
      } catch (_) { return false; }
    }

    releasePointer(target, pointerId) {
      if (pointerId === undefined || pointerId === null) return;
      const captured = this.capturedPointers.get(pointerId) || target;
      if (captured && typeof captured.releasePointerCapture === "function") {
        try { captured.releasePointerCapture(pointerId); } catch (_) { /* capture déjà libérée */ }
      }
      this.capturedPointers.delete(pointerId);
      this.stats.releases += 1;
    }

    updateJoystick(event) {
      if (!this.joystick || typeof this.joystick.getBoundingClientRect !== "function") return;
      const rect = this.joystick.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const radius = Math.max(24, Math.min(rect.width, rect.height) * 0.32);
      let dx = (event.clientX || 0) - centerX;
      let dy = (event.clientY || 0) - centerY;
      const length = Math.hypot(dx, dy);
      if (length > radius) { dx = dx / length * radius; dy = dy / length * radius; }
      this.touchMove = { right: clamp(dx / radius, -1, 1), forward: clamp(-dy / radius, -1, 1) };
      const total = Math.hypot(this.touchMove.right, this.touchMove.forward);
      if (total > 1) { this.touchMove.right /= total; this.touchMove.forward /= total; }
      if (this.joystickKnob && this.joystickKnob.style) this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joystick.classList.add("pressed");
    }

    userGesture() {
      this.stats.userGestures += 1;
      if (typeof this.callbacks.onUserGesture === "function") this.callbacks.onUserGesture();
    }

    onKeyDown(event) {
      const code = event.code || "";
      if (!code) return;
      this.userGesture();
      if (this.remapping) {
        event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
        if (code === "Escape") this.remapping = null;
        else {
          const action = this.remapping;
          this.remapping = null;
          this.setBinding(action, code);
        }
        return;
      }
      if (!this.held.has(code)) this.pressed.add(code);
      this.held.add(code);
      this.stats.keyDown += 1;
      if (code === "Escape" || (this.gameplayActive && this.tokenInBindings(code))) event.preventDefault();
    }

    onKeyUp(event) {
      const code = event.code || "";
      this.held.delete(code);
      this.stats.keyUp += 1;
      if (this.gameplayActive && this.tokenInBindings(code)) event.preventDefault();
    }

    onMouseDown(event) {
      const button = Number(event.button) || 0;
      const token = `Mouse${button}`;
      this.userGesture();
      if (this.remapping) {
        event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
        const action = this.remapping;
        this.remapping = null;
        this.setBinding(action, token);
        return;
      }
      this.stats.mouseDown += 1;
      if (this.mode !== "pc") return;
      const locked = this.document && this.document.pointerLockElement === this.canvas;
      if (locked) {
        if (this.gameplayActive) this.pressed.add(token);
        event.preventDefault();
      } else if (event.target === this.canvas && this.gameplayActive) {
        event.preventDefault();
        if (typeof this.callbacks.onRequestPointerLock === "function") this.callbacks.onRequestPointerLock();
      }
    }

    onMouseUp(event) {
      if (this.mode === "pc" && this.document && this.document.pointerLockElement === this.canvas) event.preventDefault();
    }

    onMouseMove(event) {
      if (this.mode !== "pc" || !this.gameplayActive || !this.document || this.document.pointerLockElement !== this.canvas) return;
      this.lookDX += Number(event.movementX) || 0;
      this.lookDY += Number(event.movementY) || 0;
    }

    onContextMenu(event) {
      if (this.mode === "pc" && (this.gameplayActive || (this.document && this.document.pointerLockElement === this.canvas))) event.preventDefault();
    }

    onPointerLockChange() {
      this.stats.pointerLockChanges += 1;
      if (typeof this.callbacks.onPointerLockChange === "function") this.callbacks.onPointerLockChange(Boolean(this.document && this.document.pointerLockElement === this.canvas));
    }

    onLookPointerDown(event) {
      this.userGesture();
      if (this.mode !== "touch" || !this.gameplayActive || this.lookPointerId !== null) return;
      event.preventDefault();
      this.lookPointerId = event.pointerId;
      this.lookLast = { x: event.clientX || 0, y: event.clientY || 0 };
      this.capturePointer(this.canvas, event.pointerId);
      this.stats.pointerDown += 1;
    }

    onLookPointerMove(event) {
      if (this.mode !== "touch" || event.pointerId !== this.lookPointerId || !this.gameplayActive) return;
      event.preventDefault();
      const x = event.clientX || 0;
      const y = event.clientY || 0;
      this.lookDX += x - this.lookLast.x;
      this.lookDY += y - this.lookLast.y;
      this.lookLast = { x, y };
    }

    onLookPointerUp(event, cancelled = false) {
      if (event.pointerId !== this.lookPointerId) return;
      this.lookPointerId = null;
      this.releasePointer(this.canvas, event.pointerId);
      if (cancelled) this.stats.pointerCancel += 1; else this.stats.pointerUp += 1;
      event.preventDefault();
    }

    tokenInBindings(token) {
      return BINDABLE_ACTIONS.some((action) => this.bindings[action].includes(token));
    }

    actionPressed(action, pressedCodes) {
      return this.pressedActions.has(action) || this.bindings[action].some((token) => pressedCodes.has(token));
    }

    setBinding(action, token) {
      if (!BINDABLE_ACTIONS.includes(action) || typeof token !== "string" || !token || token.length > 64) return false;
      if (this.bindings[action].includes(token)) return true;
      const previous = this.bindings[action][0] || token;
      const other = BINDABLE_ACTIONS.find((name) => name !== action && this.bindings[name].includes(token));
      const next = copyBindings(this.bindings);
      if (other) next[other] = next[other].map((bound) => bound === token ? previous : bound);
      next[action] = [token];
      this.bindings = normalizeBindings(next);
      this.stats.remaps += 1;
      this.persistBindings();
      if (typeof this.callbacks.onBindingsChange === "function") this.callbacks.onBindingsChange(this.getBindings(), action, token);
      return true;
    }

    beginRemap(action) {
      if (!BINDABLE_ACTIONS.includes(action)) return false;
      this.remapping = action;
      this.resetPressed();
      return true;
    }

    cancelRemap() { this.remapping = null; }

    resetBindings() {
      this.bindings = copyBindings(DEFAULT_BINDINGS);
      this.stats.resets += 1;
      this.persistBindings();
      if (typeof this.callbacks.onBindingsChange === "function") this.callbacks.onBindingsChange(this.getBindings(), null, null);
      return this.getBindings();
    }

    getBindings() { return copyBindings(this.bindings); }

    setMode(mode) {
      const next = mode === "touch" ? "touch" : "pc";
      if (next === this.mode) return;
      this.mode = next;
      this.reset();
      if (next === "touch" && this.document && this.document.pointerLockElement && typeof this.document.exitPointerLock === "function") this.document.exitPointerLock();
      if (typeof this.callbacks.onModeChange === "function") this.callbacks.onModeChange(next);
    }

    setGameplayActive(active) {
      const next = Boolean(active);
      if (this.gameplayActive === next) return;
      this.gameplayActive = next;
      if (!next) this.reset();
    }

    resetPressed() {
      this.pressed.clear();
      this.pressedActions.clear();
      this.lookDX = 0;
      this.lookDY = 0;
    }

    reset() {
      this.stats.resets += 1;
      this.held.clear();
      this.resetPressed();
      this.touchMove = { forward: 0, right: 0 };
      this.lookPointerId = null;
      this.joystickPointerId = null;
      this.touchButtons.clear();
      this.capturedPointers.forEach((target, pointerId) => this.releasePointer(target, pointerId));
      this.capturedPointers.clear();
      if (this.joystickKnob && this.joystickKnob.style) this.joystickKnob.style.transform = "translate(0px, 0px)";
      if (this.joystick && this.joystick.classList) this.joystick.classList.remove("pressed");
      if (this.touchRoot && typeof this.touchRoot.querySelectorAll === "function") {
        Array.from(this.touchRoot.querySelectorAll(".pressed") || []).forEach((element) => element.classList.remove("pressed"));
      }
    }

    pollGamepad(dt) {
      const result = { forward: 0, right: 0, lookDX: 0, lookDY: 0, actions: new Set(), confirm: false, back: false, navigation: new Set() };
      if (!this.navigator || typeof this.navigator.getGamepads !== "function") return result;
      let pads = [];
      try { pads = this.navigator.getGamepads() || []; } catch (_) { return result; }
      const pad = Array.from(pads).find((item) => item && item.connected !== false);
      if (!pad) {
        this.gamepadConnected = false;
        this.gamepadPrevious = [];
        return result;
      }
      this.gamepadConnected = true;
      const axes = pad.axes || [];
      const leftX = deadzone(axes[0]);
      const leftY = deadzone(axes[1]);
      result.right = leftX;
      result.forward = -leftY;
      const lookX = deadzone(axes[2], 0.2);
      const lookY = deadzone(axes[3], 0.2);
      result.lookDX = lookX * 520 * clamp(dt, 0, 0.05);
      result.lookDY = lookY * 360 * clamp(dt, 0, 0.05);
      const buttons = Array.from(pad.buttons || []).map((button) => Boolean(button && (button.pressed || button.value > 0.5)));
      buttons.forEach((down, index) => {
        if (!down || this.gamepadPrevious[index]) return;
        const action = GAME_PAD_ACTIONS[index];
        if (action) result.actions.add(action);
        if (index === 0) result.confirm = true;
        if (index === 1) result.back = true;
        if (index === 12) result.navigation.add("up");
        if (index === 13) result.navigation.add("down");
        if (index === 14) result.navigation.add("left");
        if (index === 15) result.navigation.add("right");
      });
      this.gamepadPrevious = buttons;
      const axisDirection = Math.abs(leftX) > Math.abs(leftY) ? (leftX > 0.65 ? "right" : leftX < -0.65 ? "left" : null) : (leftY > 0.65 ? "down" : leftY < -0.65 ? "up" : null);
      if (axisDirection && this.menuAxisLatch !== axisDirection) result.navigation.add(axisDirection);
      this.menuAxisLatch = axisDirection && Math.max(Math.abs(leftX), Math.abs(leftY)) > 0.35 ? axisDirection : null;
      return result;
    }

    sample(dt = 1 / 60) {
      this.stats.samples += 1;
      const pressedCodes = new Set(this.pressed);
      const gamepad = this.pollGamepad(dt);
      let forward = (this.actionHeld("forward") ? 1 : 0) - (this.actionHeld("back") ? 1 : 0);
      let right = (this.actionHeld("right") ? 1 : 0) - (this.actionHeld("left") ? 1 : 0);
      forward += this.touchMove.forward + gamepad.forward;
      right += this.touchMove.right + gamepad.right;
      const length = Math.hypot(forward, right);
      if (length > 1) { forward /= length; right /= length; }
      const actions = {};
      ACTIONS.forEach((action) => {
        actions[action] = this.actionPressed(action, pressedCodes) || gamepad.actions.has(action);
      });
      if (pressedCodes.has("Escape")) actions.pause = true;
      const navigation = new Set(gamepad.navigation);
      if (pressedCodes.has("ArrowUp")) navigation.add("up");
      if (pressedCodes.has("ArrowDown")) navigation.add("down");
      if (pressedCodes.has("ArrowLeft")) navigation.add("left");
      if (pressedCodes.has("ArrowRight")) navigation.add("right");
      const result = {
        forward: clamp(forward, -1, 1),
        right: clamp(right, -1, 1),
        lookDX: this.lookDX + gamepad.lookDX,
        lookDY: this.lookDY + gamepad.lookDY,
        actions,
        confirm: pressedCodes.has("Enter") || pressedCodes.has("NumpadEnter") || pressedCodes.has("Space") || actions.interact || gamepad.confirm,
        back: pressedCodes.has("Escape") || gamepad.back,
        journal: this.actionPressed("journal", pressedCodes) || gamepad.actions.has("journal"),
        navigation: Array.from(navigation),
        pressedCodes: Array.from(pressedCodes),
        gamepadConnected: this.gamepadConnected
      };
      this.resetPressed();
      return result;
    }

    actionHeld(action) {
      return this.bindings[action].some((token) => this.held.has(token));
    }

    getStats() {
      return {
        mode: this.mode,
        gameplayActive: this.gameplayActive,
        pointerLocked: Boolean(this.document && this.document.pointerLockElement === this.canvas),
        gamepadConnected: this.gamepadConnected,
        remapping: this.remapping,
        lookPointerId: this.lookPointerId,
        joystickPointerId: this.joystickPointerId,
        activeTouchButtons: this.touchButtons.size,
        capturedPointers: this.capturedPointers.size,
        bindings: this.getBindings(),
        ...this.stats
      };
    }

    detach() {
      this.reset();
      [...this.listeners, ...this.touchListeners].forEach(({ target, type, handler, options }) => {
        if (target && typeof target.removeEventListener === "function") target.removeEventListener(type, handler, options);
      });
      this.listeners = [];
      this.touchListeners = [];
      this.attached = false;
    }
  }

  return { BINDINGS_KEY, ACTIONS, BINDABLE_ACTIONS, DEFAULT_BINDINGS, GAME_PAD_ACTIONS, Mission4Input, Input: Mission4Input, normalizeBindings, copyBindings, labelForCode, deadzone };
});
