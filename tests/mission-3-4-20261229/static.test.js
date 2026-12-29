// Contrôles statiques des pages et copies autonomes M3/M4. Aucun navigateur.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.join(__dirname, "..", "..");
const folders = ["mission-3-45min", "mission-4-50min"];
const pages = ["LeFleauDuSangNoir-Mission3.html", "LeFleauDuSangNoir-Mission4.html"];
let passed = 0;
let failed = 0;
function ok(condition, label) {
  if (condition) passed += 1;
  else { failed += 1; console.error("ECHEC: " + label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, label + " (attendu=" + JSON.stringify(expected) + " reçu=" + JSON.stringify(actual) + ")");
}
function read(relative) { return fs.readFileSync(path.join(root, relative), "utf8"); }
function gitBlobSha(relative) {
  const body = fs.readFileSync(path.join(root, relative));
  return crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob " + body.length + "\0"), body])).digest("hex");
}

const ui = read("mission-3-45min/js/ui.js");
const boot3 = read("mission-3-45min/js/boot.js");
const referencedIds = new Set();
for (const source of [ui, boot3]) {
  for (const match of source.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)) referencedIds.add(match[1]);
  for (const match of source.matchAll(/getElementById\("([A-Za-z0-9_-]+)"\)/g)) referencedIds.add(match[1]);
  for (const match of source.matchAll(/bindClick\("([A-Za-z0-9_-]+)"/g)) referencedIds.add(match[1]);
}
["toggle-sound", "toggle-lantern", "toggle-shake", "toggle-flicker", "toggle-counter-assist", "toggle-damage-reduction", "subtitle-size", "fov-range", "fov-value", "remap-list", "close-options"].forEach((id) => referencedIds.add(id));

pages.forEach((page, index) => {
  const folder = folders[index];
  const html = read(page);
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
  const unique = new Set(ids);
  eq(ids.length, unique.size, page + " : identifiants DOM uniques");
  referencedIds.forEach((id) => ok(unique.has(id), page + " : DOM requis #" + id));
  ok(!unique.has("help"), page + " : ancien overlay #help mort supprimé");

  const expectedScripts = [
    folder + "/js/three.r128.min.js", folder + "/js/da.js", folder + "/js/logic.js",
    folder + "/js/audio.js", folder + "/js/engine.js", folder + "/js/runtime.js",
    folder + "/js/ui.js", folder + "/js/" + (index === 0 ? "mission-3-content.js" : "mission-4-content.js"),
    folder + "/js/boot.js"
  ];
  const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g), (match) => match[1]);
  eq(JSON.stringify(scripts), JSON.stringify(expectedScripts), page + " : ordre des neuf scripts classiques");
  const inlineScripts = html.match(/<script\b(?![^>]*\bsrc=)[^>]*>/g) || [];
  eq(inlineScripts.length, 0, page + " : aucun JavaScript inline");
  ok(html.includes("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"), page + " : CSP restrictive présente");
  ok(!/\bF3\b/.test(html), page + " : pas de mode développement F3");

  const links = Array.from(html.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g), (match) => match[1]);
  const localReferences = scripts.concat(links);
  localReferences.forEach((reference) => {
    ok(!/^(?:https?:)?\/\//.test(reference) && !reference.startsWith("data:"), page + " : référence locale " + reference);
    ok(fs.existsSync(path.join(root, reference)), page + " : fichier référencé présent " + reference);
  });
});

const sharedJs = ["audio.js", "da.js", "engine.js", "logic.js", "runtime.js", "ui.js", "three.r128.min.js"];
sharedJs.forEach((name) => {
  eq(read(folders[0] + "/js/" + name), read(folders[1] + "/js/" + name), "copie JS identique : " + name);
});
["mission.css", "pixel-font.css"].forEach((name) => {
  eq(read(folders[0] + "/css/" + name), read(folders[1] + "/css/" + name), "copie CSS identique : " + name);
});

const expectedVendor = {
  "mission-3-45min/js/three.r128.min.js": "b14f47c0908bab15e890b468d53bb07db0be3a18",
  "mission-4-50min/js/three.r128.min.js": "b14f47c0908bab15e890b468d53bb07db0be3a18",
  "mission-3-45min/css/pixel-font.css": "a18da048c114e8f7a556737fe894eac4a5f28115",
  "mission-4-50min/css/pixel-font.css": "a18da048c114e8f7a556737fe894eac4a5f28115"
};
Object.entries(expectedVendor).forEach(([file, sha]) => eq(gitBlobSha(file), sha, "blob Git du vendor préservé : " + file));

const da = require(path.join(root, "mission-3-45min/js/da.js"));
const palette = new Set(da.GALLIA_EXISTING_COLORS);
eq(da.DA.black, "#000000", "noir DA strict");
eq(da.DA.bloodBlack, "#000000", "Sang Noir strict #000000");
const firstParty = [];
folders.forEach((folder, index) => {
  ["audio.js", "da.js", "engine.js", "logic.js", "runtime.js", "ui.js", "boot.js", index === 0 ? "mission-3-content.js" : "mission-4-content.js"].forEach((name) => firstParty.push(folder + "/js/" + name));
  firstParty.push(folder + "/css/mission.css");
});
firstParty.push(...pages);
firstParty.forEach((file) => {
  const source = read(file);
  const hexes = source.match(/#[0-9a-fA-F]{6}\b/g) || [];
  hexes.forEach((hex) => ok(palette.has(hex.toLowerCase()), file + " : couleur déclarée dans le helper " + hex));
  ok(!source.includes("fetch(") && !source.includes("XMLHttpRequest"), file + " : aucun chargement réseau impératif");
  ok(!/\bF3\b/.test(source), file + " : pas de F3");
});

const daSource = read("mission-3-45min/js/da.js");
ok(daSource.includes("texture.magFilter = THREE.NearestFilter"), "filtre magnitude nearest-neighbor");
ok(daSource.includes("texture.minFilter = THREE.NearestFilter"), "filtre minification nearest-neighbor");
ok(daSource.includes("texture.generateMipmaps = false"), "mipmaps désactivés");
ok(daSource.includes("context.imageSmoothingEnabled = false"), "lissage Canvas désactivé");
eq((daSource.match(/new THREE\.CanvasTexture/g) || []).length, 1, "CanvasTexture uniquement dans pixelTexture");
firstParty.filter((file) => file.endsWith(".js") && !file.endsWith("/da.js")).forEach((file) => {
  ok(!read(file).includes("new THREE.CanvasTexture"), file + " : pas de texture créée hors pixelTexture");
});
ok(ui.includes("context.imageSmoothingEnabled = false"), "visions sans lissage");
ok(ui.includes("renderer.domElement.requestPointerLock()"), "pointer lock PC présent");
ok(ui.includes("if (game.tactile || !renderer) { updateStartOverlay(); return; }"), "pointer lock jamais imposé au tactile");
ok(/bindClick\("reset-position",[\s\S]*?if \(game\.tactile && dom\.touch\) dom\.touch\.classList\.remove\("hidden"\);[\s\S]*?updateStartOverlay\(\);[\s\S]*?if \(!game\.tactile\) requestControl\(\);/.test(ui), "retour au checkpoint tactile réaffiché");
ok(!ui.includes("help: $(\"help\")"), "référence dom.help supprimée");

const css = read("mission-3-45min/css/mission.css");
eq((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, "accolades CSS équilibrées");
ok(css.includes("@media (max-height: 620px)"), "media query petite hauteur présente");
ok(css.includes(".touch-actions { bottom: 58px; }"), "sélecteur .touch-actions correct à petite hauteur");
ok(!/^\s*-actions\s*\{/m.test(css), "aucun sélecteur CSS tronqué -actions");
ok(!css.includes(".help"), "ancienne CSS #help supprimée");

if (failed) {
  console.error("STATIC " + passed + "/" + (passed + failed) + " · " + failed + " échec(s)");
  process.exitCode = 1;
} else {
  console.log("STATIC " + passed + "/" + (passed + failed));
}
