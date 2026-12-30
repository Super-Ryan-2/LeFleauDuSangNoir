/* Options pures de la slice 3 : stockage et rendu sont gérés par le runtime. */
(function (root) {
  'use strict';

  var ACTIONS = ['forward', 'back', 'left', 'right', 'jump', 'dash', 'interact', 'heal', 'attack', 'counter', 'journal'];
  var DEFAULT_BINDINGS = {
    forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD',
    jump: 'Space', dash: 'ShiftLeft', interact: 'KeyE', heal: 'KeyR',
    attack: 'KeyQ', counter: 'KeyC', journal: 'KeyJ'
  };
  var ALLOWED_CODES = [
    'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
  ];
  for (var i = 0; i < 26; i++) {
    var code = 'Key' + String.fromCharCode(65 + i);
    /* F reste la lanterne, M le son et Échap la pause. */
    if (code !== 'KeyF' && code !== 'KeyM') ALLOWED_CODES.push(code);
  }
  for (var d = 0; d <= 9; d++) ALLOWED_CODES.push('Digit' + d);

  var DEFAULTS = {
    version: 3,
    assist: false,
    sound: true,
    musicVolume: 0.55,
    effectsVolume: 0.8,
    ambienceVolume: 0.45,
    mono: false,
    shake: true,
    subtitles: true,
    subtitleBackground: true,
    objective: true,
    compass: false,
    invertY: false,
    sensitivity: 1,
    fov: 68,
    textScale: 1,
    bindings: DEFAULT_BINDINGS
  };

  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function bool(value, fallback) { return typeof value === 'boolean' ? value : fallback; }
  function number(value, fallback, min, max) { return finite(value) ? clamp(value, min, max) : fallback; }
  function allowedCode(code) { return typeof code === 'string' && ALLOWED_CODES.indexOf(code) !== -1; }
  function plainObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }

  function copyBindings(bindings) {
    var result = {};
    ACTIONS.forEach(function (action) { result[action] = bindings[action]; });
    return result;
  }

  function normalizeBindings(raw) {
    var source = plainObject(raw) ? raw : {};
    var used = {};
    var result = {};
    ACTIONS.forEach(function (action) {
      var candidate = allowedCode(source[action]) ? source[action] : DEFAULT_BINDINGS[action];
      if (used[candidate]) candidate = DEFAULT_BINDINGS[action];
      if (used[candidate]) {
        candidate = ALLOWED_CODES.filter(function (code) { return !used[code]; })[0];
      }
      result[action] = candidate;
      used[candidate] = true;
    });
    return result;
  }

  function normalizeOptions(raw) {
    var source = plainObject(raw) ? raw : {};
    return {
      version: 3,
      assist: bool(source.assist, DEFAULTS.assist),
      sound: bool(source.sound, DEFAULTS.sound),
      musicVolume: number(source.musicVolume, DEFAULTS.musicVolume, 0, 1),
      effectsVolume: number(source.effectsVolume, DEFAULTS.effectsVolume, 0, 1),
      ambienceVolume: number(source.ambienceVolume, DEFAULTS.ambienceVolume, 0, 1),
      mono: bool(source.mono, DEFAULTS.mono),
      shake: bool(source.shake, DEFAULTS.shake),
      subtitles: bool(source.subtitles, DEFAULTS.subtitles),
      subtitleBackground: bool(source.subtitleBackground, DEFAULTS.subtitleBackground),
      objective: bool(source.objective, DEFAULTS.objective),
      compass: bool(source.compass, DEFAULTS.compass),
      invertY: bool(source.invertY, DEFAULTS.invertY),
      sensitivity: number(source.sensitivity, DEFAULTS.sensitivity, 0.4, 2),
      fov: number(source.fov, DEFAULTS.fov, 60, 90),
      textScale: number(source.textScale, DEFAULTS.textScale, 0.85, 1.3),
      bindings: normalizeBindings(source.bindings)
    };
  }

  function setBinding(options, action, code) {
    if (ACTIONS.indexOf(action) === -1 || !allowedCode(code)) return null;
    var normalized = normalizeOptions(options);
    var owner = ACTIONS.filter(function (key) { return normalized.bindings[key] === code; })[0];
    if (owner && owner !== action) return null;
    normalized.bindings[action] = code;
    return normalizeOptions(normalized);
  }

  function resetBindings(options) {
    var normalized = normalizeOptions(options);
    normalized.bindings = copyBindings(DEFAULT_BINDINGS);
    return normalizeOptions(normalized);
  }

  function actionForCode(options, code) {
    var normalized = normalizeOptions(options);
    return ACTIONS.filter(function (action) { return normalized.bindings[action] === code; })[0] || null;
  }

  function bindingLabel(code) {
    var labels = {
      Space: 'Espace', ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite',
      ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droit',
      AltLeft: 'Alt gauche', AltRight: 'Alt droit',
      ArrowUp: 'Flèche haut', ArrowDown: 'Flèche bas', ArrowLeft: 'Flèche gauche', ArrowRight: 'Flèche droite'
    };
    if (labels[code]) return labels[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    return code || 'Non assigné';
  }

  var API = {
    ACTIONS: ACTIONS,
    ALLOWED_CODES: ALLOWED_CODES.slice(),
    DEFAULT_BINDINGS: copyBindings(DEFAULT_BINDINGS),
    DEFAULTS: normalizeOptions(),
    normalizeOptions: normalizeOptions,
    normalizeBindings: normalizeBindings,
    setBinding: setBinding,
    resetBindings: resetBindings,
    actionForCode: actionForCode,
    bindingLabel: bindingLabel,
    allowedCode: allowedCode
  };

  root.GalliaSlice3Settings = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
