(function attachMission4Application(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const dependencies = isNode ? {
    Core: require("./core.js"),
    Content: require("./content.js"),
    DA: require("./da.js"),
    Textures: require("./textures.js"),
    World: require("./world.js"),
    Entities: require("./entities.js"),
    Game: require("./game.js"),
    Input: require("./input.js"),
    Audio: require("./audio.js"),
    THREE: require("../vendor/three.r128.min.js")
  } : {
    Core: root.Mission4Core,
    Content: root.Mission4Content,
    DA: root.Mission4DA,
    Textures: root.Mission4Textures,
    World: root.Mission4World,
    Entities: root.Mission4Entities,
    Game: root.Mission4Game,
    Input: root.Mission4Input,
    Audio: root.Mission4Audio,
    THREE: root.THREE
  };
  const api = factory(root, dependencies);
  if (isNode) module.exports = api;
  if (root) root.Mission4Application = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Application(root, D) {
  "use strict";

  const Core = D.Core;
  const Content = D.Content;
  const Game = D.Game;
  const Input = D.Input;
  const Audio = D.Audio;
  const AUDIO_SETTINGS_KEY = "lefleau.mission4.audio.v1";
  const MODE_KEY = "lefleau.mission4.input-mode.v1";
  const DEFAULT_AUDIO_SETTINGS = Object.freeze({ ...Audio.DEFAULT_SETTINGS });
  const ACTION_LABELS = Object.freeze({
    forward: "Avancer",
    back: "Reculer",
    left: "Aller à gauche",
    right: "Aller à droite",
    attack: "Épée",
    parry: "Parade",
    dash: "Dash",
    jump: "Saut",
    heal: "Soin",
    interact: "Interagir",
    lantern: "Lanterne",
    pause: "Pause",
    journal: "Journal"
  });
  const SCREEN_FOR_MODE = Object.freeze({
    menu: "menu",
    playing: "game",
    paused: "pause",
    journal: "journal",
    dialogue: "dialogue",
    dead: "death",
    complete: "complete"
  });
  const CHECKPOINT_LABELS = Object.freeze({
    fontaine: "Fontaine centrale",
    "caserne-termine": "Caserne",
    "aqueduc-termine": "Aqueduc",
    "marche-termine": "Marché",
    "cathedrale-termine": "Cathédrale",
    rovan: "Capitaine Rovan",
    "entree-abattoir": "Entrée de l’abattoir",
    "citerne-rituelle": "Citerne rituelle",
    "toits-sortie": "Toits de la sortie"
  });

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, Number(value) || 0));
  }

  function finite(value, fallback = 0) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(finite(seconds)));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return hours > 0
      ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      : `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function defaultStorage() {
    try { return root && root.localStorage ? root.localStorage : null; } catch (_) { return null; }
  }

  function readJSON(storage, key, fallback) {
    if (!storage) return fallback;
    try {
      const value = JSON.parse(storage.getItem(key) || "null");
      return value && typeof value === "object" ? value : fallback;
    } catch (_) { return fallback; }
  }

  function normalizeAudioSettings(value = {}) {
    const source = value && typeof value === "object" ? value : {};
    const normalized = { ...DEFAULT_AUDIO_SETTINGS };
    ["music", "effects", "ambience"].forEach((key) => {
      if (Number.isFinite(Number(source[key]))) normalized[key] = clamp(Number(source[key]), 0, 1);
    });
    if (typeof source.enabled === "boolean") normalized.enabled = source.enabled;
    if (typeof source.mono === "boolean") normalized.mono = source.mono;
    return normalized;
  }

  function notificationForEvent(event) {
    if (!event || !event.type) return null;
    const district = Content.DISTRICTS[event.district];
    switch (event.type) {
      case "bell":
        return { text: `Cloche désactivée : ${event.bells.filter(Boolean).length} / 3.`, kind: "objective", duration: 2.8 };
      case "valve":
        return { text: "La vanne est ouverte. La rivière baisse et le lit devient praticable.", kind: "objective", duration: 4.5 };
      case "key":
        return { text: "Clef de l’abattoir obtenue.", kind: "objective", duration: 4 };
      case "objective-complete":
        return { text: `${district ? district.name : "Quartier"} accompli. Raccourci : ${event.shortcut || (district && district.shortcut) || "ouvert"}.`, kind: "objective", duration: 5 };
      case "rovan-finished":
        return event.ok ? { text: "Rovan s’enfuit vers le palais pour prévenir le chevalier du roi.", kind: "warning", duration: 6 } : null;
      case "abattoir-locked":
        return { text: `L’abattoir reste fermé. ${(event.texts || []).join(" ")}`, kind: "warning", duration: 6 };
      case "boss-parried":
        return event.opened ? { text: "Deux contres : le Nœud est exposé. Frappez pendant 6 s, dégâts doublés.", kind: "objective", duration: 4.5 } : null;
      case "arena-hook":
        if (event.ok) return { text: "Le croc abaissé expose le Nœud pendant 6 s. Dégâts doublés.", kind: "objective", duration: 4.5 };
        if (event.reason === "boss-not-under-hook") return { text: "Le Boucher doit se trouver sous le croc.", kind: "warning", duration: 3 };
        return null;
      case "boss-dead":
        return { text: "Le Boucher est vaincu. Récupérez le Nœud de chair dans l’abattoir.", kind: "objective", duration: 6 };
      case "colosse-defeated":
        return { text: "Le Colosse optionnel est vaincu. Une page et des fioles demeurent dans les égouts.", kind: "objective", duration: 5 };
      case "relic":
        return event.ok ? { text: "Relique obtenue : Nœud de chair. Rejoignez la citerne sur les toits.", kind: "reward", duration: 6 } : null;
      case "rite-start":
        return null;
      case "reward":
        return { text: event.text || "Capacité débloquée : Combo de Sang.", kind: "reward", duration: 9 };
      case "exit-unlocked":
        return event.exit && event.exit.ok ? { text: "La sortie vers le Palais de Gallia est ouverte.", kind: "reward", duration: 6 } : null;
      case "refill":
        return { text: "Vie et fioles réapprovisionnées.", kind: "objective", duration: 3.5 };
      case "healed":
        return { text: `Fiole utilisée : +${event.amount} PV.`, kind: "info", duration: 2.2 };
      case "lantern":
        return { text: event.enabled ? "Lanterne allumée." : "Lanterne éteinte.", kind: "info", duration: 1.6 };
      case "load-error":
        return { text: event.reason === "storage-unavailable" ? "Le stockage local est indisponible." : "La sauvegarde est illisible ou invalide.", kind: "error", duration: 7 };
      case "save-error":
        return { text: "La sauvegarde locale a échoué. La session reste jouable, mais sa progression n’est pas garantie.", kind: "error", duration: 8 };
      case "interaction-error":
        return { text: "Cette interaction n’est pas disponible actuellement.", kind: "warning", duration: 3 };
      default:
        return null;
    }
  }

  function emptySample() {
    return {
      forward: 0,
      right: 0,
      lookDX: 0,
      lookDY: 0,
      actions: {},
      confirm: false,
      back: false,
      journal: false,
      navigation: [],
      pressedCodes: [],
      gamepadConnected: false
    };
  }

  function copySample(sample = {}) {
    const base = emptySample();
    return {
      ...base,
      ...sample,
      actions: { ...base.actions, ...(sample.actions || {}) },
      navigation: Array.isArray(sample.navigation) ? [...sample.navigation] : [],
      pressedCodes: Array.isArray(sample.pressedCodes) ? [...sample.pressedCodes] : []
    };
  }

  class DomInterface {
    constructor(document, window, options = {}) {
      if (!document || typeof document.getElementById !== "function") throw new Error("Document navigateur absent");
      this.document = document;
      this.window = window;
      this.options = options;
      this.elements = {};
      this.listeners = [];
      this.textCache = new Map();
      this.currentScreen = "boot";
      this.dialogueSignature = "";
      this.bindingsSignature = "";
      this.notificationSignature = "";
      const ids = [
        "game-canvas", "damage-vignette", "boot-screen", "boot-status", "boot-error",
        "menu-screen", "new-game", "continue-game", "menu-options", "menu-controls", "new-game-confirm",
        "confirm-new-game", "cancel-new-game", "mode-pc", "mode-touch", "hud", "hud-location", "hud-objective",
        "hp-text", "hp-meter", "hp-fill", "flask-text", "hud-time", "boss-hud", "boss-phase", "boss-meter",
        "boss-fill", "boss-node", "combo-hud", "combat-status", "healing-meter", "healing-fill", "interaction-prompt",
        "interaction-key", "interaction-label", "notifications", "dialogue-screen", "dialogue-context", "dialogue-speaker",
        "dialogue-text", "dialogue-progress", "dialogue-choices", "dialogue-next", "journal-screen", "journal-list",
        "journal-close", "pause-screen", "resume-game", "pause-journal", "pause-options", "pause-controls", "pause-menu",
        "death-screen", "death-respawn", "death-menu", "complete-screen", "complete-stats", "complete-menu",
        "options-screen", "options-apply", "options-reset", "options-back", "controls-screen", "bindings-list",
        "bindings-reset", "controls-back", "touch-controls", "joystick", "joystick-knob", "debug-panel", "debug-content", "debug-close"
      ];
      ids.forEach((id) => {
        const element = document.getElementById(id);
        if (!element) throw new Error(`Élément d’interface manquant: #${id}`);
        this.elements[id] = element;
      });
      this.elements["opt-parry-assist"] = document.getElementById("opt-parry-assist");
      this.elements["opt-reduce-damage"] = document.getElementById("opt-reduce-damage");
      this.elements["opt-reduce-motion"] = document.getElementById("opt-reduce-motion");
      this.elements["opt-reduced-violence"] = document.getElementById("opt-reduced-violence");
      this.elements["opt-lantern"] = document.getElementById("opt-lantern");
      this.elements["opt-sensitivity"] = document.getElementById("opt-sensitivity");
      this.elements["opt-fov"] = document.getElementById("opt-fov");
      this.elements["opt-subtitles"] = document.getElementById("opt-subtitles");
      this.elements["opt-audio-enabled"] = document.getElementById("opt-audio-enabled");
      this.elements["opt-audio-mono"] = document.getElementById("opt-audio-mono");
      this.elements["opt-music"] = document.getElementById("opt-music");
      this.elements["opt-effects"] = document.getElementById("opt-effects");
      this.elements["opt-ambience"] = document.getElementById("opt-ambience");
      Object.entries(this.elements).forEach(([id, element]) => {
        if (!element) throw new Error(`Option d’interface manquante: #${id}`);
      });
      this.screens = {
        boot: this.elements["boot-screen"],
        menu: this.elements["menu-screen"],
        game: null,
        pause: this.elements["pause-screen"],
        journal: this.elements["journal-screen"],
        dialogue: this.elements["dialogue-screen"],
        death: this.elements["death-screen"],
        complete: this.elements["complete-screen"],
        options: this.elements["options-screen"],
        controls: this.elements["controls-screen"]
      };
    }

    listen(target, type, handler, options = false) {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(type, handler, options);
      this.listeners.push({ target, type, handler, options });
    }

    bind(handlers) {
      this.handlers = handlers;
      const click = (id, name) => this.listen(this.elements[id], "click", (event) => {
        event.preventDefault();
        const handler = typeof name === "function" ? name : handlers[name];
        if (typeof handler === "function") handler.call(handlers);
      });
      click("new-game", "requestNewGame");
      click("confirm-new-game", "startNewGame");
      click("cancel-new-game", "closePanel");
      click("continue-game", "continueGame");
      click("menu-options", "openOptions");
      click("menu-controls", "openControls");
      click("mode-pc", () => handlers.setInputMode("pc"));
      click("mode-touch", () => handlers.setInputMode("touch"));
      click("resume-game", "resumeGame");
      click("pause-journal", "openJournal");
      click("pause-options", "openOptions");
      click("pause-controls", "openControls");
      click("pause-menu", "returnToMenu");
      click("journal-close", "closeJournal");
      click("dialogue-next", "advanceDialogue");
      click("death-respawn", "respawn");
      click("death-menu", "returnToMenu");
      click("complete-menu", "returnToMenu");
      click("options-apply", () => handlers.applyOptions(this.readOptionsForm()));
      click("options-reset", "resetOptions");
      click("options-back", "closePanel");
      click("bindings-reset", "resetBindings");
      click("controls-back", "closePanel");
      click("debug-close", () => handlers.toggleDebug(false));
      this.listen(this.elements["journal-list"], "click", (event) => {
        const button = event.target && event.target.closest ? event.target.closest("[data-journal-id]") : null;
        if (button) handlers.replayJournal(button.getAttribute("data-journal-id"));
      });
      this.listen(this.elements["dialogue-choices"], "click", (event) => {
        const button = event.target && event.target.closest ? event.target.closest("[data-choice]") : null;
        if (button) handlers.chooseDialogue(button.getAttribute("data-choice"));
      });
      this.listen(this.elements["bindings-list"], "click", (event) => {
        const button = event.target && event.target.closest ? event.target.closest("[data-remap]") : null;
        if (button) handlers.remapBinding(button.getAttribute("data-remap"));
      });
      this.listen(this.elements["options-screen"], "input", () => this.updateRangeOutputs());
      this.listen(this.document, "keydown", (event) => {
        if (handlers.shouldCaptureKey(event)) event.preventDefault();
      }, true);
      this.listen(this.window, "resize", () => handlers.resize());
      this.listen(this.document, "visibilitychange", () => handlers.visibilityChange(Boolean(this.document.hidden)));
      this.listen(this.elements["game-canvas"], "webglcontextlost", (event) => {
        event.preventDefault();
        handlers.contextLost();
      });
      this.listen(this.elements["game-canvas"], "webglcontextrestored", () => handlers.contextRestored());
      this.updateRangeOutputs();
      return this;
    }

    setText(id, value) {
      const text = String(value === undefined || value === null ? "" : value);
      if (this.textCache.get(id) === text) return;
      this.textCache.set(id, text);
      this.elements[id].textContent = text;
    }

    setHidden(id, hidden) {
      const element = typeof id === "string" ? this.elements[id] : id;
      if (element && element.hidden !== Boolean(hidden)) element.hidden = Boolean(hidden);
    }

    showScreen(name) {
      const normalized = name === "confirm-new" ? "menu" : name;
      Object.entries(this.screens).forEach(([key, element]) => {
        if (element) element.hidden = key !== normalized && !(key === "boot" && normalized === "boot");
      });
      this.screens.boot.hidden = normalized !== "boot";
      this.currentScreen = name;
      this.document.body.dataset.screen = name;
      this.setHidden("hud", !["game", "dialogue"].includes(name));
      this.setHidden("new-game-confirm", name !== "confirm-new");
      if (name !== "dialogue") this.dialogueSignature = "";
    }

    focusFirst(name) {
      const screenName = name === "confirm-new" ? "menu" : name;
      const screen = this.screens[screenName];
      if (!screen || typeof screen.querySelectorAll !== "function") return;
      const controls = Array.from(screen.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex='0']"))
        .filter((element) => !element.closest || !element.closest("[hidden]"));
      const target = name === "confirm-new" ? this.elements["confirm-new-game"] : controls[0];
      if (target && typeof target.focus === "function") {
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
      }
    }

    moveFocus(name, direction, fromKeyboard = false) {
      const screenName = name === "confirm-new" ? "menu" : name;
      const screen = this.screens[screenName];
      if (!screen || typeof screen.querySelectorAll !== "function") return false;
      const forward = direction === "down" || direction === "right";
      const active = this.document.activeElement;
      if (active && active.matches && active.matches("input[type='range']") && (direction === "left" || direction === "right")) {
        if (fromKeyboard) return true;
        const step = Number(active.step) || 1;
        active.value = String(clamp(Number(active.value) + (forward ? step : -step), Number(active.min), Number(active.max)));
        active.dispatchEvent(new Event("input", { bubbles: true }));
        active.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
      const controls = Array.from(screen.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex='0']"))
        .filter((element) => !element.closest || !element.closest("[hidden]"));
      if (!controls.length) return false;
      let index = controls.indexOf(active);
      if (index < 0) index = forward ? 0 : controls.length - 1;
      else index = (index + (forward ? 1 : -1) + controls.length) % controls.length;
      const target = controls[index];
      try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
      return true;
    }

    confirmFocused(sample) {
      const active = this.document.activeElement;
      if (!active || typeof active.click !== "function") return false;
      const keyboardCode = sample.pressedCodes.find((code) => ["Enter", "NumpadEnter", "Space", "KeyE"].includes(code));
      const nativeControl = active.matches && active.matches("button, input, select, textarea, a");
      if (nativeControl && keyboardCode && keyboardCode !== "KeyE") return false;
      active.click();
      return true;
    }

    setContinueAvailable(available) {
      this.elements["continue-game"].disabled = !Boolean(available);
      this.elements["continue-game"].setAttribute("aria-disabled", String(!Boolean(available)));
    }

    setInputMode(mode) {
      const touch = mode === "touch";
      this.elements["mode-pc"].setAttribute("aria-pressed", String(!touch));
      this.elements["mode-touch"].setAttribute("aria-pressed", String(touch));
      this.document.body.dataset.inputMode = touch ? "touch" : "pc";
    }

    setTouchVisible(visible) {
      this.setHidden("touch-controls", !visible);
    }

    setNewGameConfirmation(visible) {
      this.setHidden("new-game-confirm", !visible);
    }

    updateHUD(hud, state, details = {}) {
      this.setText("hud-location", hud.location);
      this.setText("hud-objective", hud.objective);
      this.setText("hp-text", `${hud.hp} / ${hud.maxHp}`);
      this.setText("flask-text", `Fioles : ${hud.flasks}`);
      this.setText("hud-time", `${formatTime(hud.playTime)} · Morts : ${hud.deaths}`);
      const hpRatio = clamp(hud.hp / Math.max(1, hud.maxHp), 0, 1);
      this.elements["hp-fill"].style.width = `${hpRatio * 100}%`;
      this.elements["hp-meter"].setAttribute("aria-valuenow", String(hud.hp));
      this.elements["hp-meter"].setAttribute("aria-valuemax", String(hud.maxHp));
      Array.from(this.document.querySelectorAll("[data-district]")).forEach((element) => {
        const id = element.getAttribute("data-district");
        const complete = Core.hasDistrict(state, id);
        element.classList.toggle("complete", complete);
        const marker = element.querySelector("[data-district-state]");
        if (marker) marker.textContent = complete ? "●" : "○";
      });
      this.setHidden("boss-hud", !hud.boss.visible);
      if (hud.boss.visible) {
        const ratio = clamp(hud.boss.hp / Math.max(1, hud.boss.maxHp), 0, 1);
        this.elements["boss-fill"].style.width = `${ratio * 100}%`;
        this.elements["boss-meter"].setAttribute("aria-valuenow", String(hud.boss.hp));
        this.elements["boss-meter"].setAttribute("aria-valuemax", String(hud.boss.maxHp));
        this.setText("boss-phase", `Phase ${hud.boss.phase} · ${hud.boss.hp} / ${hud.boss.maxHp}`);
        this.setText("boss-node", hud.boss.nodeOpen
          ? `NŒUD EXPOSÉ · ${hud.boss.nodeRemaining.toFixed(1)} s · dégâts doublés`
          : `Contres : ${Math.min(2, hud.boss.counters)} / 2 · deux contres ou un croc ouvrent le Nœud`);
        this.elements["boss-node"].classList.toggle("exposed", hud.boss.nodeOpen);
      }
      this.setHidden("combo-hud", !state.comboUnlocked);
      if (state.comboUnlocked) {
        Array.from(this.document.querySelectorAll("[data-combo-step]")).forEach((element) => {
          const step = Number(element.getAttribute("data-combo-step"));
          element.classList.toggle("active", hud.combo.comboStep === step);
          element.classList.toggle("ready", hud.combo.attackReady && (step === 0 || hud.combo.comboStep === step));
        });
        const statuses = [];
        if (hud.combo.counterReady) statuses.push("CONTRE OUVERT");
        if (hud.combo.parryActive) statuses.push("Parade active");
        else if (!hud.combo.parryReady) statuses.push("Parade en récupération");
        if (hud.combo.dashing) statuses.push("Dash invulnérable");
        else if (!hud.combo.dashReady) statuses.push("Dash en récupération");
        if (hud.combo.healing > 0) statuses.push("Soin en cours");
        if (!hud.combo.grounded) statuses.push(`Sauts : ${hud.combo.jumpsUsed} / 2`);
        this.setText("combat-status", statuses.length ? statuses.join(" · ") : hud.combo.attackReady ? "Épée prête · 18 / 18 / 32" : "Épée en récupération");
        this.setHidden("healing-meter", !(hud.combo.healing > 0));
        this.elements["healing-fill"].style.width = `${clamp(hud.combo.healing, 0, 1) * 100}%`;
      }
      this.setHidden("interaction-prompt", !hud.interaction || hud.mode !== "playing");
      if (hud.interaction && hud.mode === "playing") {
        this.setText("interaction-key", details.interactionKey || "E");
        this.setText("interaction-label", hud.interaction.label);
      }
    }

    renderDialogue(dialogue, selectedIndex = 0) {
      if (!dialogue) return;
      const signature = JSON.stringify([dialogue, selectedIndex]);
      this.setText("dialogue-context", dialogue.context);
      this.setText("dialogue-speaker", dialogue.speaker);
      this.setText("dialogue-text", dialogue.text);
      this.setText("dialogue-progress", `${dialogue.index + 1} / ${dialogue.total}`);
      this.setHidden("dialogue-next", dialogue.awaitingChoice);
      this.setHidden("dialogue-choices", !dialogue.awaitingChoice);
      this.setText("dialogue-next", dialogue.kind === "rite" && dialogue.index === dialogue.total - 1 ? "Accomplir le rite" : dialogue.index === dialogue.total - 1 ? "Terminer" : "Continuer");
      if (this.dialogueSignature === signature) return;
      this.dialogueSignature = signature;
      const container = this.elements["dialogue-choices"];
      container.textContent = "";
      if (!dialogue.awaitingChoice) return;
      this.setText("dialogue-progress", dialogue.choicePrompt);
      dialogue.choices.forEach((choice, index) => {
        const button = this.document.createElement("button");
        button.type = "button";
        button.setAttribute("data-choice", choice.id);
        button.classList.toggle("selected", index === selectedIndex);
        button.setAttribute("aria-pressed", String(index === selectedIndex));
        button.textContent = choice.text;
        container.appendChild(button);
      });
    }

    renderJournal(entries) {
      const container = this.elements["journal-list"];
      container.textContent = "";
      if (!entries.length) {
        const empty = this.document.createElement("p");
        empty.className = "journal-empty";
        empty.textContent = "Aucune entrée pour le moment. Les objectifs, l’ordre royal, Rovan et le rite apparaîtront ici.";
        container.appendChild(empty);
        return;
      }
      entries.forEach((entry) => {
        const article = this.document.createElement("article");
        article.className = "journal-entry";
        const body = this.document.createElement("div");
        const title = this.document.createElement("h3");
        title.textContent = entry.title;
        const text = this.document.createElement("p");
        text.textContent = entry.text;
        body.appendChild(title);
        body.appendChild(text);
        if (entry.detail) {
          const detail = this.document.createElement("small");
          detail.textContent = entry.detail;
          body.appendChild(detail);
        }
        const button = this.document.createElement("button");
        button.type = "button";
        button.setAttribute("data-journal-id", entry.id);
        button.textContent = "Relire";
        article.appendChild(body);
        article.appendChild(button);
        container.appendChild(article);
      });
    }

    renderBindings(bindings, remapping = null) {
      const signature = JSON.stringify([bindings, remapping]);
      if (signature === this.bindingsSignature) return;
      this.bindingsSignature = signature;
      const container = this.elements["bindings-list"];
      container.textContent = "";
      Input.BINDABLE_ACTIONS.forEach((action) => {
        const row = this.document.createElement("div");
        row.className = "binding-row";
        row.classList.toggle("remapping", remapping === action);
        const label = this.document.createElement("span");
        label.textContent = ACTION_LABELS[action] || action;
        const keys = this.document.createElement("kbd");
        keys.textContent = (bindings[action] || []).map((code) => Input.labelForCode(code)).join(" / ") || "Non assigné";
        const button = this.document.createElement("button");
        button.type = "button";
        button.setAttribute("data-remap", action);
        button.textContent = remapping === action ? "Appuyez sur une touche…" : "Modifier";
        row.appendChild(label);
        row.appendChild(keys);
        row.appendChild(button);
        container.appendChild(row);
      });
    }

    readOptionsForm() {
      const value = (id) => this.elements[id];
      const number = (id) => Number(value(id).value);
      const checked = (id) => Boolean(value(id).checked);
      return {
        game: {
          parryAssist: checked("opt-parry-assist"),
          reduceDamage: checked("opt-reduce-damage"),
          reduceMotion: checked("opt-reduce-motion"),
          reducedViolence: checked("opt-reduced-violence"),
          lantern: checked("opt-lantern"),
          mouseSensitivity: number("opt-sensitivity"),
          fov: number("opt-fov"),
          subtitleScale: number("opt-subtitles")
        },
        audio: {
          enabled: checked("opt-audio-enabled"),
          mono: checked("opt-audio-mono"),
          music: number("opt-music"),
          effects: number("opt-effects"),
          ambience: number("opt-ambience")
        }
      };
    }

    writeOptionsForm(gameOptions, audioSettings) {
      const setChecked = (id, value) => { this.elements[id].checked = Boolean(value); };
      const setValue = (id, value) => { this.elements[id].value = String(value); };
      setChecked("opt-parry-assist", gameOptions.parryAssist);
      setChecked("opt-reduce-damage", gameOptions.reduceDamage);
      setChecked("opt-reduce-motion", gameOptions.reduceMotion);
      setChecked("opt-reduced-violence", gameOptions.reducedViolence);
      setChecked("opt-lantern", gameOptions.lantern);
      setValue("opt-sensitivity", gameOptions.mouseSensitivity);
      setValue("opt-fov", gameOptions.fov);
      setValue("opt-subtitles", gameOptions.subtitleScale);
      setChecked("opt-audio-enabled", audioSettings.enabled);
      setChecked("opt-audio-mono", audioSettings.mono);
      setValue("opt-music", audioSettings.music);
      setValue("opt-effects", audioSettings.effects);
      setValue("opt-ambience", audioSettings.ambience);
      this.updateRangeOutputs();
      this.applyComfortOptions(gameOptions);
    }

    updateRangeOutputs() {
      const set = (id, value) => {
        const output = this.document.getElementById(id);
        if (output) output.textContent = value;
      };
      set("opt-sensitivity-value", Number(this.elements["opt-sensitivity"].value).toFixed(4));
      set("opt-fov-value", `${this.elements["opt-fov"].value}°`);
      set("opt-subtitles-value", `${Math.round(Number(this.elements["opt-subtitles"].value) * 100)} %`);
      set("opt-music-value", `${Math.round(Number(this.elements["opt-music"].value) * 100)} %`);
      set("opt-effects-value", `${Math.round(Number(this.elements["opt-effects"].value) * 100)} %`);
      set("opt-ambience-value", `${Math.round(Number(this.elements["opt-ambience"].value) * 100)} %`);
    }

    applyComfortOptions(options) {
      this.document.body.dataset.reduceMotion = options.reduceMotion ? "true" : "false";
      this.elements["dialogue-text"].style.fontSize = `${options.subtitleScale || 1}em`;
    }

    renderNotifications(notifications) {
      const signature = notifications.map((item) => `${item.id}:${item.kind}:${item.text}`).join("|");
      if (signature === this.notificationSignature) return;
      this.notificationSignature = signature;
      const container = this.elements.notifications;
      container.textContent = "";
      notifications.forEach((item) => {
        const element = this.document.createElement("div");
        element.className = `notification ${item.kind || "info"}`;
        element.setAttribute("data-notification-id", String(item.id));
        element.textContent = item.text;
        container.appendChild(element);
      });
    }

    setDamageFlash(value) {
      this.elements["damage-vignette"].style.opacity = String(clamp(value, 0, 1));
    }

    setDebugVisible(visible) {
      this.setHidden("debug-panel", !visible);
    }

    updateDebug(snapshot) {
      this.setText("debug-content", JSON.stringify(snapshot, null, 2));
    }

    updateComplete(hud) {
      this.setText("complete-stats", `Temps : ${formatTime(hud.playTime)} · Morts : ${hud.deaths} · Relique : Nœud de chair · Capacité : Combo de Sang 18 / 18 / 32`);
    }

    showFatalError(error) {
      const message = error && error.message ? error.message : String(error || "Erreur inconnue");
      this.showScreen("boot");
      this.setText("boot-status", "La mission n’a pas pu démarrer.");
      this.setHidden("boot-error", false);
      this.setText("boot-error", message);
      this.setHidden("hud", true);
      this.setHidden("touch-controls", true);
    }

    dispose() {
      this.listeners.forEach(({ target, type, handler, options }) => {
        if (target && typeof target.removeEventListener === "function") target.removeEventListener(type, handler, options);
      });
      this.listeners = [];
    }
  }

  class Mission4Application {
    constructor(options = {}) {
      if (!options.game || !options.input || !options.audio || !options.ui) throw new Error("game, input, audio et ui sont requis");
      this.root = options.root || root;
      this.document = options.document || (root && root.document) || null;
      this.window = options.window || (root && root.window) || null;
      this.storage = options.storage !== undefined ? options.storage : defaultStorage();
      this.game = options.game;
      this.input = options.input;
      this.audio = options.audio;
      this.ui = options.ui;
      this.renderer = options.renderer || null;
      this.scene = options.scene || null;
      this.camera = options.camera || null;
      this.world = options.world || null;
      this.entities = options.entities || null;
      this.canvas = options.canvas || (this.document && this.document.getElementById ? this.document.getElementById("game-canvas") : null);
      this.pipeline = options.pipeline || null;
      this.requestAnimationFrame = options.requestAnimationFrame || (this.window && this.window.requestAnimationFrame ? this.window.requestAnimationFrame.bind(this.window) : null);
      this.cancelAnimationFrame = options.cancelAnimationFrame || (this.window && this.window.cancelAnimationFrame ? this.window.cancelAnimationFrame.bind(this.window) : null);
      this.audioSettings = normalizeAudioSettings(options.audioSettings || readJSON(this.storage, AUDIO_SETTINGS_KEY, DEFAULT_AUDIO_SETTINGS));
      const storedMode = (() => { try { return this.storage && this.storage.getItem(MODE_KEY); } catch (_) { return null; } })();
      this.selectedInputMode = options.inputMode || (storedMode === "touch" ? "touch" : "pc");
      this.panel = null;
      this.panelReturn = "menu";
      this.lastScreen = null;
      this.initialized = false;
      this.running = false;
      this.disposed = false;
      this.rafId = null;
      this.lastTimestamp = null;
      this.uiTime = 0;
      this.menuTime = 0;
      this.frameCount = 0;
      this.fps = 0;
      this.frameMilliseconds = 0;
      this.notifications = [];
      this.notificationSerial = 0;
      this.lastEvents = [];
      this.damageFlash = 0;
      this.debugVisible = false;
      this.debugUpdatedAt = -1;
      this.dialogueChoiceIndex = 0;
      this.suppressNextEscape = false;
      this.intentionalPointerUnlock = false;
      this.pointerLockWarningAt = -999;
      this.audioUnlockPromise = null;
      this.lastHud = null;
      this._boundTick = (timestamp) => this.tick(timestamp);
    }

    init() {
      if (this.initialized) return this;
      this.initialized = true;
      this.ui.bind(this.createUIHandlers());
      this.input.callbacks = {
        ...(this.input.callbacks || {}),
        onUserGesture: () => { this.unlockAudio(); },
        onRequestPointerLock: () => this.requestPointerLock(),
        onPointerLockChange: (locked) => this.handlePointerLockChange(locked),
        onBindingsChange: () => this.refreshBindings(),
        onModeChange: (mode) => { this.selectedInputMode = mode; this.ui.setInputMode(mode); }
      };
      this.input.setMode(this.selectedInputMode);
      this.ui.setInputMode(this.selectedInputMode);
      this.audio.setSettings(this.audioSettings);
      this.ui.applyComfortOptions(this.game.getOptions());
      this.input.attach();
      this.resize();
      this.resetVisualSession();
      this.game.consumeEvents();
      this.ui.writeOptionsForm(this.game.getOptions(), this.audioSettings);
      this.refreshBindings();
      this.ui.setContinueAvailable(this.game.hasSave());
      this.syncScreen(true);
      this.syncInputState();
      return this;
    }

    createUIHandlers() {
      return {
        requestNewGame: () => this.requestNewGame(),
        startNewGame: () => this.startNewGame(),
        continueGame: () => this.continueGame(),
        closePanel: () => this.closePanel(),
        openOptions: () => this.openOptions(),
        openControls: () => this.openControls(),
        setInputMode: (mode) => this.setInputMode(mode),
        resumeGame: () => this.resumeGame(),
        openJournal: () => this.openJournal(),
        closeJournal: () => this.closeJournal(),
        returnToMenu: () => this.returnToMenu(),
        advanceDialogue: () => this.advanceDialogue(),
        chooseDialogue: (choice) => this.chooseDialogue(choice),
        replayJournal: (id) => this.replayJournal(id),
        respawn: () => this.respawn(),
        applyOptions: (values) => this.applyOptions(values),
        resetOptions: () => this.resetOptions(),
        remapBinding: (action) => this.remapBinding(action),
        resetBindings: () => this.resetBindings(),
        toggleDebug: (force) => this.toggleDebug(force),
        resize: () => this.resize(),
        visibilityChange: (hidden) => this.visibilityChange(hidden),
        contextLost: () => this.contextLost(),
        contextRestored: () => this.contextRestored(),
        shouldCaptureKey: (event) => this.shouldCaptureKey(event)
      };
    }

    start() {
      if (!this.initialized) this.init();
      if (this.running || this.disposed || !this.requestAnimationFrame) return this;
      this.running = true;
      this.lastTimestamp = null;
      this.rafId = this.requestAnimationFrame(this._boundTick);
      return this;
    }

    stop() {
      this.running = false;
      if (this.rafId !== null && this.cancelAnimationFrame) this.cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.lastTimestamp = null;
      return this;
    }

    tick(timestamp) {
      if (!this.running || this.disposed) return;
      const dt = this.lastTimestamp === null ? 1 / 60 : clamp((timestamp - this.lastTimestamp) / 1000, 0, 0.1);
      this.lastTimestamp = timestamp;
      this.frame(dt);
      if (this.running && !this.disposed) this.rafId = this.requestAnimationFrame(this._boundTick);
    }

    frame(dt = 1 / 60, suppliedSample = undefined) {
      if (this.disposed) return [];
      const step = clamp(finite(dt, 1 / 60), 0, 0.1);
      this.uiTime += step;
      this.frameCount += 1;
      this.frameMilliseconds = step * 1000;
      this.fps = step > 0 ? 1 / step : this.fps;
      const sample = copySample(suppliedSample === undefined ? this.input.sample(step) : suppliedSample);
      this.handleSample(sample, step);
      if (this.game.mode === "menu") this.updateMenuCamera(step);
      this.drainEvents();
      this.updateAudio();
      this.damageFlash = Math.max(0, this.damageFlash - step * 1.8);
      this.ui.setDamageFlash(this.damageFlash);
      this.notifications = this.notifications.filter((item) => item.expiresAt > this.uiTime);
      this.syncScreen();
      this.syncInputState();
      this.lastHud = this.game.getHUD();
      if (["game", "dialogue"].includes(this.lastScreen)) {
        this.ui.updateHUD(this.lastHud, this.game.state, { interactionKey: this.interactionKeyLabel() });
      }
      this.ui.renderNotifications(this.notifications);
      if (this.debugVisible && this.uiTime - this.debugUpdatedAt >= 0.25) this.updateDebug();
      if (this.renderer && this.scene && this.camera && typeof this.renderer.render === "function") {
        try { this.renderer.render(this.scene, this.camera); } catch (error) { this.fail(error); }
      }
      return this.lastEvents;
    }

    handleSample(sample, dt) {
      if (this.input.remapping) return;
      if (sample.pressedCodes.includes("F3")) {
        this.toggleDebug();
        return;
      }
      const escape = Boolean(sample.actions.pause || sample.back);
      if (this.suppressNextEscape) {
        this.suppressNextEscape = false;
        if (escape) {
          sample.actions.pause = false;
          sample.back = false;
          return;
        }
      }
      if (this.panel) {
        if (escape) { this.closePanel(); return; }
        this.handleFocusNavigation(sample);
        return;
      }
      switch (this.game.mode) {
        case "menu":
          this.handleFocusNavigation(sample);
          break;
        case "playing":
          if (sample.actions.pause || sample.back) { this.pauseGame(); break; }
          if (sample.journal) { this.openJournal(); break; }
          this.game.frame(dt, sample);
          break;
        case "paused":
          if (sample.actions.pause || sample.back) { this.resumeGame(); break; }
          if (sample.journal) { this.openJournal(); break; }
          this.handleFocusNavigation(sample);
          break;
        case "journal":
          if (sample.journal || sample.actions.pause || sample.back) { this.closeJournal(); break; }
          this.handleFocusNavigation(sample);
          break;
        case "dialogue":
          this.handleDialogueSample(sample);
          break;
        case "dead":
          if (sample.confirm || sample.actions.interact || sample.actions.attack || sample.actions.jump) this.respawn();
          else if (sample.back) this.returnToMenu();
          break;
        case "complete":
          if (sample.confirm || sample.back) this.returnToMenu();
          break;
        default:
          break;
      }
    }

    handleFocusNavigation(sample) {
      const screen = this.lastScreen || (this.game.mode === "menu" ? "menu" : "pause");
      const direction = sample.navigation[0];
      if (direction) this.ui.moveFocus(screen, direction, sample.pressedCodes.length > 0);
      if (sample.confirm) this.ui.confirmFocused(sample);
    }

    handleDialogueSample(sample) {
      const dialogue = this.game.getDialogue();
      if (!dialogue) return;
      if (dialogue.awaitingChoice && sample.navigation.length) {
        const direction = sample.navigation[0];
        const delta = direction === "left" || direction === "up" ? -1 : 1;
        this.dialogueChoiceIndex = (this.dialogueChoiceIndex + delta + dialogue.choices.length) % dialogue.choices.length;
        this.ui.renderDialogue(dialogue, this.dialogueChoiceIndex);
      }
      if (sample.back && dialogue.kind === "journal") {
        this.game.finishDialogue();
        this.syncAfterModeChange();
        return;
      }
      if (!sample.confirm) return;
      if (dialogue.awaitingChoice) {
        const choice = dialogue.choices[this.dialogueChoiceIndex] || dialogue.choices[0];
        if (choice) this.chooseDialogue(choice.id);
      } else this.advanceDialogue();
    }

    drainEvents() {
      const events = this.game.consumeEvents();
      this.lastEvents = events;
      events.forEach((event) => {
        const notification = notificationForEvent(event);
        if (notification) this.notify(notification.text, notification.kind, notification.duration);
        if (event.type === "rite-start") this.audio.playRite();
        if (event.type === "player-hit") this.damageFlash = this.game.options.reduceMotion ? 0.12 : Math.min(0.72, 0.28 + finite(event.damage) * 0.008);
        if (event.type === "death") this.damageFlash = this.game.options.reduceMotion ? 0.15 : 0.72;
        if (event.type === "dialogue-open") this.dialogueChoiceIndex = 0;
      });
      this.audio.handleEvents(events, this.game.getListener());
      return events;
    }

    updateAudio() {
      const movement = this.game.consumeMovement();
      const now = this.audio.context && Number.isFinite(this.audio.context.currentTime) ? this.audio.context.currentTime : this.uiTime;
      this.audio.update({
        time: now,
        musicState: this.game.mode === "menu" ? "exploration" : this.game.getMusicState(),
        listener: this.game.getListener(),
        environment: this.game.getEnvironment(),
        movement
      });
    }

    updateMenuCamera(dt) {
      if (!this.camera) return;
      this.menuTime += dt;
      const angle = this.menuTime * 0.055 + 0.4;
      const radius = 17.5;
      this.camera.position.set(Math.sin(angle) * radius, 7.2 + Math.sin(this.menuTime * 0.17) * 0.8, Math.cos(angle) * radius);
      if (typeof this.camera.lookAt === "function") this.camera.lookAt(0, 2.1, 0);
      if (typeof this.camera.updateMatrixWorld === "function") this.camera.updateMatrixWorld();
      if (this.world && typeof this.world.sync === "function") this.world.sync(this.game.state, this.menuTime, dt);
    }

    syncScreen(force = false) {
      let screen = SCREEN_FOR_MODE[this.game.mode] || "menu";
      if (this.panel === "confirm-new") screen = "confirm-new";
      else if (this.panel) screen = this.panel;
      if (!force && screen === this.lastScreen) {
        if (screen === "dialogue") this.ui.renderDialogue(this.game.getDialogue(), this.dialogueChoiceIndex);
        return;
      }
      const previous = this.lastScreen;
      this.lastScreen = screen;
      if (screen === "journal") this.ui.renderJournal(this.game.getJournal());
      if (screen === "dialogue") {
        this.dialogueChoiceIndex = 0;
        this.ui.renderDialogue(this.game.getDialogue(), this.dialogueChoiceIndex);
      }
      if (screen === "complete") this.ui.updateComplete(this.game.getHUD());
      this.ui.showScreen(screen);
      this.ui.setContinueAvailable(this.game.hasSave());
      if (screen !== "game" && previous !== screen) this.ui.focusFirst(screen);
    }

    syncAfterModeChange() {
      this.syncScreen(true);
      this.syncInputState();
      if (this.game.mode === "playing") {
        this.input.resetPressed();
        this.requestPointerLock();
      }
      if (this.game.mode === "journal") this.ui.renderJournal(this.game.getJournal());
    }

    syncInputState() {
      const active = this.game.mode === "playing" && !this.panel;
      this.input.setGameplayActive(active);
      this.ui.setTouchVisible(this.input.mode === "touch" && active);
      if (this.entities && this.entities.firstPerson) this.entities.firstPerson.root.visible = !["menu", "complete"].includes(this.game.mode);
      if (!active && this.document && this.document.pointerLockElement === this.canvas) this.exitPointerLock();
    }

    requestNewGame() {
      if (this.game.mode !== "menu") return false;
      if (this.game.hasSave()) {
        this.panel = "confirm-new";
        this.panelReturn = "menu";
        this.syncScreen(true);
        this.syncInputState();
        return false;
      }
      return this.startNewGame();
    }

    startNewGame() {
      if (this.game.mode !== "menu" && this.game.mode !== "paused" && this.game.mode !== "complete") return false;
      this.panel = null;
      this.game.newGame();
      this.notifications = [];
      this.damageFlash = 0;
      this.resetVisualSession();
      this.syncAfterModeChange();
      this.notify("Nouvelle partie. Explorez les quatre quartiers dans l’ordre de votre choix.", "info", 5);
      return true;
    }

    continueGame() {
      if (this.game.mode !== "menu") return false;
      const loaded = this.game.load();
      if (!loaded) {
        this.panel = null;
        this.syncScreen(true);
        this.drainEvents();
        return false;
      }
      this.panel = null;
      this.notifications = [];
      this.resetVisualSession();
      this.syncAfterModeChange();
      this.notify(`Sauvegarde chargée : ${CHECKPOINT_LABELS[this.game.state.checkpoint.id] || this.game.state.checkpoint.id}.`, "info", 4);
      return true;
    }

    returnToMenu() {
      this.panel = null;
      this.game.returnToMenu();
      this.resetVisualSession();
      this.syncScreen(true);
      this.syncInputState();
      this.ui.setContinueAvailable(this.game.hasSave());
      return true;
    }

    pauseGame() {
      if (!this.game.pause()) return false;
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    resumeGame() {
      if (!this.game.resume()) return false;
      this.panel = null;
      this.syncAfterModeChange();
      return true;
    }

    openJournal() {
      if (!this.game.openJournal()) return false;
      this.ui.renderJournal(this.game.getJournal());
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    closeJournal() {
      if (!this.game.closeJournal()) return false;
      this.syncAfterModeChange();
      return true;
    }

    replayJournal(id) {
      if (!this.game.replayJournalEntry(id)) return false;
      this.dialogueChoiceIndex = 0;
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    advanceDialogue() {
      if (!this.game.advanceDialogue()) return false;
      this.syncAfterModeChange();
      return true;
    }

    chooseDialogue(choice) {
      if (!this.game.chooseDialogue(choice)) return false;
      this.syncScreen(true);
      return true;
    }

    respawn() {
      const result = this.game.respawn();
      if (!result) return false;
      this.resetVisualSession();
      this.syncAfterModeChange();
      this.notify(`Retour au checkpoint : ${CHECKPOINT_LABELS[result.checkpoint] || result.checkpoint}.`, "info", 3.5);
      return true;
    }

    openOptions() {
      if (!["menu", "paused"].includes(this.game.mode)) return false;
      this.panelReturn = this.game.mode === "menu" ? "menu" : "pause";
      this.panel = "options";
      this.ui.writeOptionsForm(this.game.getOptions(), this.audioSettings);
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    openControls() {
      if (!["menu", "paused"].includes(this.game.mode)) return false;
      this.panelReturn = this.game.mode === "menu" ? "menu" : "pause";
      this.panel = "controls";
      this.refreshBindings();
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    closePanel() {
      if (!this.panel) return false;
      this.panel = null;
      this.input.cancelRemap();
      this.refreshBindings();
      this.syncScreen(true);
      this.syncInputState();
      return true;
    }

    applyOptions(values = {}) {
      const gameOptions = this.game.setOptions(values.game || {});
      this.audioSettings = this.audio.setSettings(normalizeAudioSettings({ ...this.audioSettings, ...(values.audio || {}) }));
      this.persistAudioSettings();
      this.ui.writeOptionsForm(gameOptions, this.audioSettings);
      this.ui.applyComfortOptions(gameOptions);
      this.resize();
      this.notify("Options enregistrées localement.", "info", 3);
      return { game: gameOptions, audio: { ...this.audioSettings } };
    }

    resetOptions() {
      return this.applyOptions({ game: { ...Game.DEFAULT_OPTIONS }, audio: { ...DEFAULT_AUDIO_SETTINGS } });
    }

    persistAudioSettings() {
      if (!this.storage) return false;
      try { this.storage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(this.audioSettings)); return true; } catch (_) { return false; }
    }

    remapBinding(action) {
      if (!this.input.beginRemap(action)) return false;
      this.refreshBindings();
      return true;
    }

    resetBindings() {
      this.input.resetBindings();
      this.refreshBindings();
      this.notify("Commandes par défaut rétablies.", "info", 3);
      return true;
    }

    refreshBindings() {
      this.ui.renderBindings(this.input.getBindings(), this.input.remapping);
    }

    setInputMode(mode) {
      const next = mode === "touch" ? "touch" : "pc";
      this.selectedInputMode = next;
      this.input.setMode(next);
      this.ui.setInputMode(next);
      if (this.storage) {
        try { this.storage.setItem(MODE_KEY, next); } catch (_) { /* le mode reste actif pour la session */ }
      }
      this.syncInputState();
      if (next === "pc" && this.game.mode === "playing") this.requestPointerLock();
      return next;
    }

    interactionKeyLabel() {
      const bindings = this.input.getBindings();
      const token = bindings.interact && bindings.interact[0];
      return token ? Input.labelForCode(token) : "E";
    }

    async unlockAudio() {
      if (this.audio.unlocked) return true;
      if (this.audioUnlockPromise) return this.audioUnlockPromise;
      this.audioUnlockPromise = Promise.resolve(this.audio.unlock())
        .then((unlocked) => {
          this.audio.setSettings(this.audioSettings);
          if (unlocked) this.audio.setMusicState(this.game.getMusicState());
          return unlocked;
        })
        .catch(() => {
          this.notify("Le navigateur n’a pas pu démarrer l’audio. Le jeu reste utilisable sans son.", "warning", 6);
          return false;
        })
        .finally(() => { this.audioUnlockPromise = null; });
      return this.audioUnlockPromise;
    }

    requestPointerLock() {
      if (this.input.mode !== "pc" || this.game.mode !== "playing" || this.panel || !this.canvas || !this.document) return false;
      if (this.document.pointerLockElement === this.canvas) return true;
      if (typeof this.canvas.requestPointerLock !== "function") return false;
      this.intentionalPointerUnlock = false;
      try {
        const result = this.canvas.requestPointerLock();
        if (result && typeof result.catch === "function") {
          result.catch(() => {
            if (this.uiTime - this.pointerLockWarningAt > 5) {
              this.pointerLockWarningAt = this.uiTime;
              this.notify("Cliquez dans la vue 3D pour capturer la souris.", "info", 3.5);
            }
          });
        }
        return true;
      } catch (_) {
        if (this.uiTime - this.pointerLockWarningAt > 5) {
          this.pointerLockWarningAt = this.uiTime;
          this.notify("Cliquez dans la vue 3D pour capturer la souris.", "info", 3.5);
        }
        return false;
      }
    }

    exitPointerLock() {
      if (!this.document || this.document.pointerLockElement !== this.canvas || typeof this.document.exitPointerLock !== "function") return false;
      this.intentionalPointerUnlock = true;
      this.document.exitPointerLock();
      return true;
    }

    handlePointerLockChange(locked) {
      if (locked) {
        this.intentionalPointerUnlock = false;
        return;
      }
      if (this.intentionalPointerUnlock) {
        this.intentionalPointerUnlock = false;
        return;
      }
      if (this.input.mode === "pc" && this.game.mode === "playing" && !this.panel) {
        this.suppressNextEscape = true;
        this.pauseGame();
        this.notify("La capture de la souris a été perdue. La mission est en pause.", "warning", 4);
      }
    }

    shouldCaptureKey(event) {
      const code = event.code || "";
      if (code === "F3") return true;
      if (this.input.remapping || (this.game.mode === "playing" && !this.panel)) return false;
      if (!["Space", "Enter", "NumpadEnter", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) return false;
      const target = event.target;
      const native = target && target.matches ? target.matches("button, input, select, textarea, a") : false;
      const range = target && target.matches ? target.matches("input[type='range']") : false;
      if (range && code.startsWith("Arrow")) return false;
      if (native && ["Space", "Enter", "NumpadEnter"].includes(code)) return false;
      if (native && code === "KeyE" && target.matches("input, select, textarea")) return false;
      return true;
    }

    visibilityChange(hidden) {
      if (hidden && this.game.mode === "playing") this.pauseGame();
    }

    contextLost() {
      if (this.game.mode === "playing") this.pauseGame();
      this.notify("Le contexte WebGL a été perdu. Rechargez la page si le rendu ne revient pas.", "error", 10);
    }

    contextRestored() {
      this.notify("Le contexte WebGL est restauré.", "info", 4);
      this.resize();
    }

    resize() {
      if (!this.renderer || !this.camera) return false;
      const width = Math.max(1, finite(this.window && this.window.innerWidth, this.canvas && this.canvas.clientWidth ? this.canvas.clientWidth : 1280));
      const height = Math.max(1, finite(this.window && this.window.innerHeight, this.canvas && this.canvas.clientHeight ? this.canvas.clientHeight : 720));
      if (typeof this.renderer.setSize === "function") this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.fov = this.game.getOptions().fov;
      if (typeof this.camera.updateProjectionMatrix === "function") this.camera.updateProjectionMatrix();
      return true;
    }

    resetVisualSession() {
      const state = this.game.state;
      if (this.world) {
        this.world.doorOpen = state.boss.active || state.boss.dead ? 1 : 0;
        this.world.waterLevel = state.valveOpen ? -1.05 : 0.08;
        this.world.barricadeBrokenAt = state.barricadeBroken ? this.game.time : null;
        this.world.lastState = null;
        if (this.world.leftDoor) this.world.leftDoor.rotation.y = -this.world.doorOpen * Math.PI * 0.48;
        if (this.world.rightDoor) this.world.rightDoor.rotation.y = this.world.doorOpen * Math.PI * 0.48;
        const water = this.world.dynamic && this.world.dynamic.get ? this.world.dynamic.get("riviere-courant") : null;
        if (water) water.position.y = this.world.waterLevel;
        if (this.world.valveWheel) this.world.valveWheel.rotation.z = 0;
        if (this.world.hooks) {
          this.world.hooks.forEach((hook) => {
            hook.group.position.y = state.boss.hooksLowered && state.boss.active && !state.boss.dead ? hook.loweredY : hook.baseY;
            if (typeof this.world.updateHookChain === "function") this.world.updateHookChain(hook);
          });
        }
      }
      if (this.entities) {
        if (D.Entities && typeof D.Entities.RovanController === "function") this.entities.rovan = new D.Entities.RovanController(state);
        else if (this.entities.rovan) {
          this.entities.rovan.state = state;
          this.entities.rovan.active = false;
          this.entities.rovan.finished = false;
          this.entities.rovan.waypoints = [];
          this.entities.rovan.collisions = [];
        }
        this.entities.lastRovanState = null;
        this.entities.lastRovanDistrict = null;
        this.entities.lastEvents = [];
        this.entities.dummyImpulses = [0, 0, 0];
        const actors = [
          ...Array.from(this.entities.enemyViews ? this.entities.enemyViews.values() : []),
          this.entities.boss,
          this.entities.rovanView,
          ...Array.from(this.entities.dummies || []),
          ...Array.from(this.entities.survivors || []).map((entry) => entry.view)
        ].filter(Boolean);
        actors.forEach((actor) => {
          actor.lastPosition = null;
          actor.lastState = null;
          actor.deathStartedAt = null;
          actor.deathContactKey = null;
          if (actor.telegraph && typeof actor.telegraph.hide === "function") actor.telegraph.hide();
        });
        const particles = this.entities.particles;
        if (particles) {
          particles.serial = 0;
          Object.values(particles.pools || {}).forEach((pool) => {
            pool.cursor = 0;
            pool.particles.forEach((particle, index) => {
              particle.life = 0;
              particle.maxLife = 1;
              particle.velocity = { x: 0, y: 0, z: 0 };
              pool.positions[index * 3 + 1] = -1000;
            });
            if (pool.points && pool.points.geometry && pool.points.geometry.attributes.position) pool.points.geometry.attributes.position.needsUpdate = true;
          });
        }
        const firstPerson = this.entities.firstPerson;
        if (firstPerson) {
          firstPerson.attack = null;
          firstPerson.parryAt = -999;
          firstPerson.lastStep = -1;
          firstPerson.root.position.set(0, 0, 0);
          firstPerson.root.rotation.set(0, 0, 0);
        }
      }
      if (typeof this.game.attachViews === "function") this.game.attachViews({ world: this.world, entities: this.entities, camera: this.camera });
      return this;
    }

    notify(text, kind = "info", duration = 4) {
      if (!text) return null;
      const item = { id: ++this.notificationSerial, text: String(text), kind, expiresAt: this.uiTime + Math.max(0.5, finite(duration, 4)) };
      this.notifications.push(item);
      if (this.notifications.length > 5) this.notifications.shift();
      this.ui.renderNotifications(this.notifications);
      return item;
    }

    toggleDebug(force) {
      this.debugVisible = typeof force === "boolean" ? force : !this.debugVisible;
      this.ui.setDebugVisible(this.debugVisible);
      if (this.debugVisible) this.updateDebug();
      return this.debugVisible;
    }

    updateDebug() {
      this.debugUpdatedAt = this.uiTime;
      let entityStats = null;
      if (this.entities && typeof this.entities.computeStats === "function") entityStats = this.entities.computeStats();
      const rendererInfo = this.renderer && this.renderer.info ? JSON.parse(JSON.stringify(this.renderer.info)) : null;
      this.ui.updateDebug({
        build: "Mission 4 · La Cité-Noire · Three.js r128",
        mode: this.game.mode,
        panel: this.panel,
        screen: this.lastScreen,
        frame: this.frameCount,
        fpsInstantaneous: Number(this.fps.toFixed(1)),
        frameMilliseconds: Number(this.frameMilliseconds.toFixed(2)),
        time: this.game.time,
        player: this.game.state.player,
        phase: this.game.state.phase,
        completed: this.game.state.completed,
        checkpoint: this.game.state.checkpoint,
        boss: this.game.state.boss,
        world: this.world && this.world.stats ? this.world.stats : null,
        entities: entityStats,
        input: typeof this.input.getStats === "function" ? this.input.getStats() : null,
        audio: typeof this.audio.getStats === "function" ? this.audio.getStats() : null,
        renderer: rendererInfo,
        pipeline: this.pipeline && typeof this.pipeline.getStats === "function" ? this.pipeline.getStats() : null,
        limits: "Diagnostic logiciel instantané. Ce panneau ne mesure pas une validation GPU, navigateur ou humaine."
      });
    }

    fail(error) {
      this.stop();
      if (this.game.mode === "playing") this.game.pause();
      this.ui.showFatalError(error);
      return false;
    }

    dispose() {
      if (this.disposed) return;
      this.stop();
      this.disposed = true;
      if (this.input && typeof this.input.detach === "function") this.input.detach();
      if (this.audio && typeof this.audio.dispose === "function") this.audio.dispose();
      if (this.renderer && typeof this.renderer.dispose === "function") this.renderer.dispose();
      if (this.ui && typeof this.ui.dispose === "function") this.ui.dispose();
    }
  }

  function createBrowserApplication(options = {}) {
    const document = options.document || root.document;
    const window = options.window || root.window || root;
    const THREE = options.THREE || D.THREE || root.THREE;
    if (!document || !THREE) throw new Error("Three.js et le document sont nécessaires");
    const storage = options.storage !== undefined ? options.storage : defaultStorage();
    const canvas = options.canvas || document.getElementById("game-canvas");
    if (!canvas) throw new Error("Canvas de jeu absent");
    const renderer = options.renderer || new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    const pixelRatio = Math.min(1.5, Math.max(1, finite(window.devicePixelRatio, 1)));
    if (typeof renderer.setPixelRatio === "function") renderer.setPixelRatio(pixelRatio);
    if (typeof renderer.setSize === "function") renderer.setSize(Math.max(1, window.innerWidth || 1280), Math.max(1, window.innerHeight || 720), false);
    if ("outputEncoding" in renderer && THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    if (renderer.shadowMap) renderer.shadowMap.enabled = false;
    if (typeof renderer.setClearColor === "function") renderer.setClearColor(new THREE.Color(D.World.PALETTE.night), 1);
    const scene = options.scene || new THREE.Scene();
    const camera = options.camera || new THREE.PerspectiveCamera(72, Math.max(1, window.innerWidth || 1280) / Math.max(1, window.innerHeight || 720), 0.05, 180);
    camera.rotation.order = "YXZ";
    if (camera.parent !== scene) scene.add(camera);
    const pipeline = options.pipeline || new D.DA.DAPipeline({ THREE, document });
    const textures = options.textures || D.Textures.createTextures(pipeline);
    const world = options.world || new D.World.World({ scene, pipeline, textures });
    const game = options.game || new Game.Mission4Game({ storage, mode: "menu" });
    const entities = options.entities || new D.Entities.Entities({ world, camera, state: game.state });
    const audioSettings = normalizeAudioSettings(options.audioSettings || readJSON(storage, AUDIO_SETTINGS_KEY, DEFAULT_AUDIO_SETTINGS));
    const audio = options.audio || new Audio.Mission4Audio({ settings: audioSettings });
    const storedMode = (() => { try { return storage && storage.getItem(MODE_KEY); } catch (_) { return null; } })();
    const inputMode = options.inputMode || (storedMode === "touch" ? "touch" : "pc");
    const ui = options.ui || new DomInterface(document, window);
    const input = options.input || new Input.Mission4Input({
      root,
      document,
      window,
      navigator: window.navigator || root.navigator,
      canvas,
      touchRoot: document.getElementById("touch-controls"),
      joystick: document.getElementById("joystick"),
      joystickKnob: document.getElementById("joystick-knob"),
      storage,
      mode: inputMode
    });
    return new Mission4Application({
      root,
      document,
      window,
      storage,
      game,
      input,
      audio,
      ui,
      renderer,
      scene,
      camera,
      world,
      entities,
      canvas,
      pipeline,
      inputMode,
      audioSettings,
      requestAnimationFrame: options.requestAnimationFrame,
      cancelAnimationFrame: options.cancelAnimationFrame
    });
  }

  function boot(options = {}) {
    try {
      const app = createBrowserApplication(options);
      app.init();
      app.start();
      if (root) root.mission4App = app;
      return app;
    } catch (error) {
      const document = options.document || root.document;
      if (document) {
        const bootScreen = document.getElementById("boot-screen");
        const status = document.getElementById("boot-status");
        const output = document.getElementById("boot-error");
        if (bootScreen) bootScreen.hidden = false;
        if (status) status.textContent = "La mission n’a pas pu démarrer.";
        if (output) {
          output.hidden = false;
          output.textContent = error && error.message ? error.message : String(error);
        }
      }
      throw error;
    }
  }

  return {
    AUDIO_SETTINGS_KEY,
    MODE_KEY,
    DEFAULT_AUDIO_SETTINGS,
    ACTION_LABELS,
    CHECKPOINT_LABELS,
    DomInterface,
    Mission4Application,
    Application: Mission4Application,
    createBrowserApplication,
    boot,
    formatTime,
    normalizeAudioSettings,
    notificationForEvent,
    emptySample,
    copySample
  };
});
