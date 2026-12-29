// Exporte les vraies textures procédurales d'une mission dans DA_TEXTURE_CACHE.
// Le canvas est instrumenté avant require(da.js). Aucun THREE, DOM navigateur,
// WebGL ou renderer n'est simulé : les pixels sont produits par les appels px().
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const mission = process.argv[2];
const output = process.argv[3];
if (!['mission-3', 'mission-4'].includes(mission) || !output) {
  throw new Error("Usage : node native-sheet.js mission-3|mission-4 sortie.json");
}
const root = path.join(__dirname, "..", "..");
const folder = mission === "mission-3" ? "mission-3-45min" : "mission-4-50min";
const js = path.join(root, folder, "js");

function colorRgba(color) {
  const match = /^#([0-9a-fA-F]{6})$/.exec(color);
  if (!match) throw new Error("Couleur non gérée par le canvas instrumenté : " + color);
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

class InstrumentedContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.imageSmoothingEnabled = false;
    this.operations = 0;
    this.colors = new Set();
    this.fillStyle = "#000000";
  }
  fillRect(x, y, width, height) {
    this.operations += 1;
    const rgba = colorRgba(this.fillStyle);
    this.colors.add(this.fillStyle.toLowerCase());
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const w = Math.round(width);
    const h = Math.round(height);
    for (let yy = Math.max(0, y0); yy < Math.min(this.canvas.height, y0 + h); yy += 1) {
      for (let xx = Math.max(0, x0); xx < Math.min(this.canvas.width, x0 + w); xx += 1) {
        const offset = (yy * this.canvas.width + xx) * 4;
        this.canvas.pixels[offset] = rgba[0];
        this.canvas.pixels[offset + 1] = rgba[1];
        this.canvas.pixels[offset + 2] = rgba[2];
        this.canvas.pixels[offset + 3] = rgba[3];
      }
    }
  }
}

class InstrumentedCanvas {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.pixels = new Uint8Array(0);
    this.context = new InstrumentedContext(this);
  }
  getContext(kind) {
    if (kind !== "2d") throw new Error("Contexte demandé non instrumenté : " + kind);
    if (this.pixels.length !== this.width * this.height * 4) {
      this.pixels = new Uint8Array(this.width * this.height * 4);
    }
    return this.context;
  }
}

global.document = { createElement: (name) => {
  if (name !== "canvas") throw new Error("Élément demandé non instrumenté : " + name);
  return new InstrumentedCanvas();
} };
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
delete global.THREE;

const da = require(path.join(js, "da.js"));
Object.assign(global, {
  DA: da.DA,
  px: da.px,
  pxDither: da.pxDither,
  pixelLine: da.pixelLine,
  pixelTexture: da.pixelTexture,
  daTextures: da.daTextures,
  daHumanoidTexture: da.daHumanoidTexture,
  daNoise: da.daNoise,
  GalliaLogic: require(path.join(js, "logic.js"))
});
const GalliaEngine = require(path.join(js, "engine.js"));
const GalliaRuntime = require(path.join(js, "runtime.js"));
const content = require(path.join(js, mission + "-content.js"));

// Instancie la bibliothèque réelle puis le monde réel. Les appels de boss, Rovan
// et pantins ci-dessous couvrent les textures créées après le build initial.
da.daTextures();
const game = GalliaEngine.createGame(content);
GalliaRuntime.create(game);
game.startMission(null);
if (mission === "mission-3") {
  ["galerie", "archive", "chaussee"].forEach((id) => content.onVisionEnd(id, game.api));
  game.spawnBoss("boss3");
} else {
  game.completeObjective("caserne");
  game.processEvents();
  game.completeObjective("aqueduc");
  game.processEvents();
  game.spawnBoss("boss4");
  game.completeObjective("rite");
  game.processEvents();
  content.restore(game.api);
}

const sha256 = (body) => crypto.createHash("sha256").update(body).digest("hex");
const sourceNames = ["da.js", "logic.js", "engine.js", "runtime.js", "audio.js", "ui.js", "boot.js", mission + "-content.js"];
const sources = {};
sourceNames.forEach((name) => {
  const body = fs.readFileSync(path.join(js, name));
  sources[name] = { sha256: sha256(body), bytes: body.length };
});
const entries = Array.from(da.DA_TEXTURE_CACHE.values()).map((entry) => {
  const canvas = entry.canvas;
  if (!canvas || !(canvas instanceof InstrumentedCanvas)) throw new Error("Canvas absent pour " + entry.key);
  const expected = entry.width * entry.height * 4;
  if (canvas.pixels.length !== expected) throw new Error("Raster incomplet pour " + entry.key);
  const rgba = Buffer.from(canvas.pixels.buffer, canvas.pixels.byteOffset, canvas.pixels.byteLength);
  let opaquePixels = 0;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 0) opaquePixels += 1;
  return {
    key: entry.key,
    width: entry.width,
    height: entry.height,
    operations: canvas.context.operations,
    colors: Array.from(canvas.context.colors).sort(),
    opaquePixels,
    rgbaSha256: sha256(rgba),
    rgbaBase64: rgba.toString("base64")
  };
});
const blackBlood = entries.find((entry) => entry.key === "m34-black-blood");
let regressionCheckCount = 0;
function check(condition, message) {
  regressionCheckCount += 1;
  if (!condition) throw new Error(message);
}
check(blackBlood && blackBlood.colors.length === 1 && blackBlood.colors[0] === "#000000",
  "Le Sang Noir procedural n'est pas strictement #000000");

const rasters = new Map(entries.map((entry) => [entry.key, Buffer.from(entry.rgbaBase64, "base64")]));
function pixel(entry, x, y) {
  if (x < 0 || y < 0 || x >= entry.width || y >= entry.height) {
    throw new Error("Pixel hors raster pour " + entry.key + " : " + x + "," + y);
  }
  const offset = (y * entry.width + x) * 4;
  const rgba = rasters.get(entry.key);
  return { rgba: [rgba[offset], rgba[offset + 1], rgba[offset + 2]], alpha: rgba[offset + 3] };
}
function hex(pixelValue) {
  return "#" + pixelValue.rgba.map((value) => value.toString(16).padStart(2, "0")).join("");
}

// Régression visuelle logicielle : le dernier R de PORTEUR doit être présent.
const poster = entries.find((entry) => entry.key === "m34-poster-porteur");
check(poster && poster.width === 48 && poster.height === 60,
  "L'affiche PORTEUR doit conserver le ratio 48 × 60 de sa sprite monde");
const lastR = da.DA_FONT_5X7.R;
const posterPixelsOk = lastR.every((row, yy) => Array.from(row).every((cell, xx) => {
  if (cell !== "1") return true;
  const value = pixel(poster, 40 + xx, 44 + yy);
  return value.alpha === 255 && hex(value) === da.DA.bone;
}));
check(posterPixelsOk, "Le dernier R de PORTEUR est rogné ou altéré");

// Régression visuelle logicielle : cou présent et aucune rupture entre torse,
// jambes et chaussures. Les étoiles de stun au-dessus de la tête sont exclues.
entries.forEach((entry) => {
  const match = /^(.*)-(idle|walk|announce|attack|stun|dead)$/.exec(entry.key);
  if (!match || match[2] === "dead") return;
  const frame = match[2];
  const top = 2 + (frame === "walk" ? 1 : 0);
  const lean = frame === "attack" ? 2 : frame === "stun" ? -2 : 0;
  const cx = Math.floor(entry.width / 2);
  const neckOk = [0, 1, 2, 3].every((dx) => pixel(entry, cx - 2 + lean + dx, top + 11).alpha !== 0);
  check(neckOk, "Cou transparent pour " + entry.key);
  const brokenRows = [];
  for (let y = top + 12; y < entry.height; y += 1) {
    let occupied = false;
    for (let x = 0; x < entry.width; x += 1) {
      if (pixel(entry, x, y).alpha !== 0) { occupied = true; break; }
    }
    if (!occupied) brokenRows.push(y);
  }
  check(brokenRows.length === 0, "Rupture du corps pour " + entry.key + " aux lignes " + brokenRows.join(","));
});

const report = {
  schema: "m34-native-textures-v1",
  mission,
  folder,
  mode: "PASS_LOGICIEL_SEULEMENT",
  browserWebglValidated: false,
  sources,
  entryCount: entries.length,
  operationCount: entries.reduce((sum, entry) => sum + entry.operations, 0),
  regressionCheckCount,
  regressionScope: "Sang Noir, dernier R de PORTEUR, cou et continuité torse/jambes sur les rasters réels; aucune validation navigateur ou artistique",
  entries
};
fs.writeFileSync(output, JSON.stringify(report));
console.log(JSON.stringify({ mission, entries: report.entryCount, operations: report.operationCount, regressionChecks: regressionCheckCount, output }));
