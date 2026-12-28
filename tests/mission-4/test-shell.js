"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Input = require("../../mission-4-cite-noire/js/input.js");

const ROOT = path.join(__dirname, "../..");
const HTML_PATH = path.join(ROOT, "LeFleauDuSangNoir-Mission4-Cite-Noire.html");
const MODULE = path.join(ROOT, "mission-4-cite-noire");
const html = fs.readFileSync(HTML_PATH, "utf8");
const css = fs.readFileSync(path.join(MODULE, "css/mission-4.css"), "utf8");
const app = fs.readFileSync(path.join(MODULE, "js/app.js"), "utf8");
const bootstrap = fs.readFileSync(path.join(MODULE, "js/bootstrap.js"), "utf8");
const world = fs.readFileSync(path.join(MODULE, "js/world.js"), "utf8");

let passed = 0;
const failures = [];
const proof = { scripts: [], ids: 0, touchActions: [], paletteColors: 0, syntax: [] };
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
function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    result[match[1]] = match[2] === undefined ? (match[3] === undefined ? (match[4] === undefined ? true : match[4]) : match[3]) : match[2];
  }
  return result;
}

const scriptTags = [...html.matchAll(/<script\b([^>]*)>/g)].map((match) => attributes(match[1]));
const scripts = scriptTags.map((tag) => tag.src);
const expectedScripts = [
  "vendor/three.r128.min.js",
  "js/core.js", "js/content.js", "js/combat.js", "js/da.js", "js/textures.js",
  "js/world.js", "js/entities.js", "js/game.js", "js/input.js", "js/audio.js", "js/app.js", "js/bootstrap.js"
].map((file) => `mission-4-cite-noire/${file}`);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const idSet = new Set(ids);

test("le document français a une CSP locale qui interdit toute connexion réseau", () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html lang="fr">/);
  const meta = [...html.matchAll(/<meta\b([^>]*)>/g)].map((match) => attributes(match[1]));
  const csp = meta.find((tag) => tag["http-equiv"] === "Content-Security-Policy");
  assert.ok(csp && csp.content);
  assert.match(csp.content, /default-src 'self' data: blob:/);
  assert.match(csp.content, /script-src 'self'/);
  assert.match(csp.content, /connect-src 'none'/);
  assert.match(csp.content, /object-src 'none'/);
  assert.match(csp.content, /base-uri 'none'/);
  assert.match(csp.content, /form-action 'none'/);
  const viewport = meta.find((tag) => tag.name === "viewport");
  assert.ok(viewport && viewport.content.includes("viewport-fit=cover"));
  assert.equal(/<html[^>]*lang="(?:en|es|it)"/.test(html), false);
});

test("les treize scripts classiques sont locaux, dans le bon ordre et sans script inline", () => {
  assert.deepEqual(scripts, expectedScripts);
  assert.equal(scriptTags.every((tag) => typeof tag.src === "string"), true);
  scripts.forEach((source) => {
    assert.equal(/^(?:https?:)?\/\//.test(source), false, source);
    assert.equal(fs.existsSync(path.join(ROOT, source)), true, source);
  });
  proof.scripts = scripts;
});

test("chaque script, y compris Three.js et le bootstrap, compile comme JavaScript classique", () => {
  scripts.forEach((source) => {
    const filename = path.join(ROOT, source);
    assert.doesNotThrow(() => new vm.Script(fs.readFileSync(filename, "utf8"), { filename }), source);
    proof.syntax.push(source);
  });
});

test("tous les identifiants requis par le contrôleur existent une seule fois", () => {
  const block = app.match(/const ids = \[([\s\S]*?)\];/);
  assert.ok(block);
  const required = [...block[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  for (const match of app.matchAll(/this\.elements\["opt-[^"]+"\] = document\.getElementById\("([^"]+)"\)/g)) required.push(match[1]);
  required.push("opt-sensitivity-value", "opt-fov-value", "opt-subtitles-value", "opt-music-value", "opt-effects-value", "opt-ambience-value");
  const missing = required.filter((id) => !idSet.has(id));
  assert.deepEqual(missing, []);
  assert.equal(ids.length, idSet.size, "Identifiants dupliqués");
  proof.ids = ids.length;
  proof.requiredIds = required.length;
});

test("les ressources CSS et les labels sont locaux et cohérents", () => {
  const links = [...html.matchAll(/<link\b([^>]*)>/g)].map((match) => attributes(match[1]));
  assert.equal(links.length, 1);
  assert.equal(links[0].rel, "stylesheet");
  assert.equal(links[0].href, "mission-4-cite-noire/css/mission-4.css");
  assert.equal(fs.existsSync(path.join(ROOT, links[0].href)), true);
  assert.equal(/@import|url\s*\(\s*["']?(?:https?:)?\/\//i.test(css), false);
  for (const match of html.matchAll(/<label\b([^>]*)>/g)) {
    const tag = attributes(match[1]);
    if (tag.for) assert.equal(idSet.has(tag.for), true, `Label orphelin: ${tag.for}`);
  }
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.equal(/^(?:https?:)?\/\//.test(match[1]), false, match[1]);
  }
});

test("les boutons ont un type explicite et les écrans secondaires sont masqués au départ", () => {
  const buttons = [...html.matchAll(/<button\b([^>]*)>/g)].map((match) => attributes(match[1]));
  assert.ok(buttons.length >= 25);
  assert.equal(buttons.every((tag) => tag.type === "button"), true);
  const sections = [...html.matchAll(/<section\b([^>]*)>/g)].map((match) => attributes(match[1]));
  sections.filter((tag) => tag.id && tag.id !== "boot-screen").forEach((tag) => {
    if (["hud", "touch-controls"].includes(tag.id) || tag.class && tag.class.split(/\s+/).includes("screen")) assert.equal(tag.hidden, true, tag.id);
  });
  const canvas = attributes(html.match(/<canvas\b([^>]*)>/)[1]);
  assert.equal(canvas.id, "game-canvas");
  assert.equal(canvas.tabindex, "0");
  assert.ok(canvas["aria-label"]);
});

test("les neuf actions tactiles correspondent exactement aux saisies et au journal", () => {
  const buttons = [...html.matchAll(/<button\b([^>]*)>/g)].map((match) => attributes(match[1]));
  const touch = buttons.filter((tag) => tag["data-touch-action"]);
  const actions = touch.map((tag) => tag["data-touch-action"]);
  const expected = ["attack", "parry", "dash", "jump", "heal", "interact", "lantern", "journal", "pause"];
  assert.deepEqual([...actions].sort(), [...expected].sort());
  assert.equal(new Set(actions).size, actions.length);
  actions.forEach((action) => assert.equal(Input.BINDABLE_ACTIONS.includes(action), true, action));
  assert.equal(idSet.has("joystick") && idSet.has("joystick-knob") && idSet.has("touch-controls"), true);
  proof.touchActions = actions;
});

test("les quatre quartiers et leurs états sont présents sans objectif supplémentaire", () => {
  const districts = [...html.matchAll(/data-district="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual([...districts].sort(), ["aqueduc", "caserne", "cathedrale", "marche"]);
  assert.equal((html.match(/data-district-state/g) || []).length, 4);
  assert.equal(idSet.has("new-game-confirm") && idSet.has("confirm-new-game") && idSet.has("cancel-new-game"), true);
  assert.equal(/window\s*\.\s*confirm\s*\(/.test(app), false);
});

test("la palette CSS reutilise uniquement les couleurs du monde et le Sang Noir reste #000000", () => {
  const paletteBlock = world.match(/const PALETTE = Object\.freeze\(\{([\s\S]*?)\}\);/);
  assert.ok(paletteBlock);
  const palette = new Set([...paletteBlock[1].matchAll(/"(#[0-9a-f]{6})"/g)].map((match) => match[1].toLowerCase()));
  const colors = [...new Set([...css.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((match) => match[0].toLowerCase()))];
  const unknown = colors.filter((color) => !palette.has(color));
  assert.deepEqual(unknown, []);
  assert.match(css, /--black:\s*#000000;/);
  assert.equal(palette.has("#000000"), true);
  proof.paletteColors = colors.length;
});

test("le CSS est structurellement équilibré et couvre mobile, safe-areas et confort", () => {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
  assert.equal((stripped.match(/\{/g) || []).length, (stripped.match(/\}/g) || []).length);
  assert.equal(/width:\s*100["']/.test(css), false);
  assert.match(css, /@media\s*\(max-width:\s*700px\)/);
  assert.match(css, /@media\s*\(max-height:\s*560px\)\s*and\s*\(orientation:\s*landscape\)/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /touch-action:\s*none/);
  assert.match(css, /body\[data-reduce-motion="true"\]/);
  assert.match(css, /\.menu-screen\s*\{[\s\S]*?background:\s*transparent;/);
  assert.match(css, /\.dialogue-panel\s*\{[\s\S]*?pointer-events:\s*auto;/);
});

test("le contrôleur et le bootstrap n’introduisent ni réseau ni confirmation native", () => {
  for (const [name, source] of [["app", app], ["bootstrap", bootstrap]]) {
    assert.equal(/\bfetch\s*\(/.test(source), false, name);
    assert.equal(/\b(?:XMLHttpRequest|WebSocket|importScripts)\b/.test(source), false, name);
    assert.equal(/https?:\/\//.test(source), false, name);
    assert.equal(/\bMath\.random\s*\(/.test(source), false, name);
    assert.equal(source.includes("—"), false, `${name}: tiret cadratin`);
  }
  assert.equal(html.includes("—"), false);
  assert.equal(css.includes("—"), false);
  assert.match(bootstrap, /DOMContentLoaded/);
  assert.match(bootstrap, /showBootError/);
  assert.match(app, /requestPointerLock/);
  assert.match(app, /resetPressed\(\)/);
});

const report = {
  suite: "mission-4-shell",
  passed,
  failed: failures.length,
  total: passed + failures.length,
  mode: "PASS_SOFTWARE_ONLY",
  proof,
  limits: [
    "Analyse statique du HTML, du CSS et compilation des scripts sous Node",
    "Aucune validation du layout réel, du WebGL, des lecteurs d’écran ou des navigateurs mobiles"
  ],
  failures
};
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "reports/shell.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ suite: report.suite, passed, failed: failures.length, total: report.total, mode: report.mode, proof: { scripts: scripts.length, ids: ids.length, requiredIds: proof.requiredIds, touchActions: proof.touchActions.length, paletteColors: proof.paletteColors } }, null, 2));
if (failures.length) process.exitCode = 1;
