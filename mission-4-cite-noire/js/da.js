/* Pipeline DA mission 4 : palettes fixes, Bayer 4x4 et textures nearest-neighbor. */
(function attachMission4DA(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Mission4DA = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4DA(root) {
  "use strict";

  const MANIFEST = {
    version: "1.0.0-m4-da1",
    mission: 4,
    visualRevision: "2026-12-28-M4-DA1",
    status: "PROPOSITIONS PROCÉDURALES EN ATTENTE DE VALIDATION VISUELLE PAR RYAN",
    pipeline: [
      "Source procédurale et empreinte SHA-256 enregistrées dans docs/da-manifest.json",
      "Résolution native déclarée par texture",
      "Contraste, luminosité et désaturation paramétrés par famille",
      "Quantification vers une palette fixe existante",
      "Dithering ordonné Bayer 4x4, jamais de bruit coloré aléatoire",
      "Dessin exclusif via pixelTexture() puis px()",
      "NearestFilter, generateMipmaps=false et image-rendering:pixelated",
      "Planche extraite des textures effectivement instanciées et inspectée avant publication"
    ],
    bayer4x4: Object.freeze([
      Object.freeze([0, 8, 2, 10]),
      Object.freeze([12, 4, 14, 6]),
      Object.freeze([3, 11, 1, 9]),
      Object.freeze([15, 7, 13, 5])
    ]),
    ditherStrength: 14,
    families: {
      surface: {
        saturation: 0.72,
        contrast: 1.08,
        brightness: 0.92,
        palette: Object.freeze(["#000000", "#050811", "#090d12", "#11141b", "#171922", "#1c1d25", "#23232a", "#293039", "#303741", "#383d46", "#3d4148", "#454c52", "#565c60", "#646b6a", "#747875", "#90827e", "#afafb5", "#d2d0d0", "#1c1816", "#302822", "#44382e", "#58483a", "#6f5040", "#886a58", "#ac8368", "#d3bdae", "#1d2424", "#293330", "#38453d", "#4b5848", "#626b55", "#7b8063"])
      },
      fire: {
        saturation: 0.9,
        contrast: 1.05,
        brightness: 1.0,
        palette: Object.freeze(["#000000", "#1b1d24", "#2b1c15", "#4a2b1a", "#7e2d18", "#c84c1d", "#f07d28", "#ffb34d", "#ffe0a0", "#fff0b0", "#6b4a2c", "#d66a28"])
      },
      signal: {
        saturation: 1,
        contrast: 1,
        brightness: 1,
        palette: Object.freeze(["#000000", "#6f1518", "#b52a2d", "#d2d0d0", "#f07d28", "#ffb34d"])
      },
      interface: {
        saturation: 1,
        contrast: 1,
        brightness: 1,
        palette: Object.freeze(["#000000", "#100f0d", "#1c1816", "#58483a", "#8a8068", "#a49792", "#d2d0d0", "#6f1518", "#b52a2d"])
      }
    },
    selection: {
      fireKeyPattern: "^fire-",
      signalKeyPattern: "^signal-",
      defaultFamily: "surface",
      strictBlackKeyPattern: "blood|puddle"
    },
    preservedAssets: {
      mission1: "Les frames, palettes et assets gelés de la mission 1 ne sont ni importés ni modifiés par ce module.",
      blackBlood: "#000000",
      humanBlood: "Aucun sang humain rouge dans la mission 4 ; les Sentinelles utilisent un impact neutre #d2d0d0.",
      redSignals: "Les rouges #6f1518 et #b52a2d sont réservés aux yeux infectés et signaux de gameplay, jamais au Sang Noir."
    },
    assets: [],
    geometryAssets: []
  };

  const PALETTE_RGB = {};
  Object.keys(MANIFEST.families).forEach((family) => {
    PALETTE_RGB[family] = {};
    MANIFEST.families[family].palette.forEach((hex) => {
      PALETTE_RGB[family][hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    });
  });

  function familyForKey(key, manifest = MANIFEST) {
    if (!key) return null;
    if (new RegExp(manifest.selection.strictBlackKeyPattern).test(key)) return null;
    if (new RegExp(manifest.selection.fireKeyPattern).test(key)) return "fire";
    if (new RegExp(manifest.selection.signalKeyPattern).test(key)) return "signal";
    return manifest.selection.defaultFamily;
  }

  function clampNumber(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function parseColor(color) {
    if (typeof color !== "string") return null;
    const value = color.trim();
    let match = /^#([0-9a-f]{6})$/i.exec(value);
    if (match) {
      const hex = `#${match[1].toLowerCase()}`;
      return { r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16), a: 1, hex };
    }
    match = /^#([0-9a-f]{3})$/i.exec(value);
    if (match) {
      const hex = `#${match[1].split("").map((part) => part + part).join("").toLowerCase()}`;
      return { r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16), a: 1, hex };
    }
    match = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*(?:,\s*([0-9.]+)\s*)?\)$/i.exec(value);
    if (!match) return null;
    const r = clampNumber(Math.round(Number(match[1])), 0, 255);
    const g = clampNumber(Math.round(Number(match[2])), 0, 255);
    const b = clampNumber(Math.round(Number(match[3])), 0, 255);
    const a = match[4] === undefined ? 1 : clampNumber(Number(match[4]), 0, 1);
    const hex = `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
    return { r, g, b, a, hex };
  }

  class DAPipeline {
    constructor(options = {}) {
      this.THREE = options.THREE || root.THREE;
      this.document = options.document || root.document;
      this.manifest = options.manifest || MANIFEST;
      this.cache = new Map();
      this.activeTextureKey = null;
      this.operations = 0;
      this.textureStats = [];
    }

    familyForKey(key) {
      return familyForKey(key, this.manifest);
    }

    paletteRGB(family, hex) {
      if (!PALETTE_RGB[family] || !PALETTE_RGB[family][hex]) {
        PALETTE_RGB[family] = PALETTE_RGB[family] || {};
        PALETTE_RGB[family][hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
      }
      return PALETTE_RGB[family][hex];
    }

    mapParsedColor(parsed, x, y, family) {
      const config = this.manifest.families[family];
      const palette = config.palette;
      if (palette.includes(parsed.hex)) return parsed.a < 1 ? `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${parsed.a})` : parsed.hex;
      const luma = parsed.r * 0.2126 + parsed.g * 0.7152 + parsed.b * 0.0722;
      let r = luma + (parsed.r - luma) * config.saturation;
      let g = luma + (parsed.g - luma) * config.saturation;
      let b = luma + (parsed.b - luma) * config.saturation;
      r = (r - 128) * config.contrast + 128;
      g = (g - 128) * config.contrast + 128;
      b = (b - 128) * config.contrast + 128;
      r *= config.brightness;
      g *= config.brightness;
      b *= config.brightness;
      const bayerX = ((x % 4) + 4) % 4;
      const bayerY = ((y % 4) + 4) % 4;
      const threshold = (this.manifest.bayer4x4[bayerY][bayerX] - 7.5) / 7.5 * this.manifest.ditherStrength;
      r += threshold;
      g += threshold;
      b += threshold;
      let best = palette[0];
      let bestDistance = Infinity;
      palette.forEach((hex) => {
        const candidate = this.paletteRGB(family, hex);
        const dr = r - candidate[0];
        const dg = g - candidate[1];
        const db = b - candidate[2];
        const distance = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = hex;
        }
      });
      if (parsed.a < 1) {
        const rgb = this.paletteRGB(family, best);
        return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${parsed.a})`;
      }
      return best;
    }

    rawFill(context, color, x, y, width, height) {
      this.operations += 1;
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    }

    pixelTexture(key, width, height, draw) {
      if (this.cache.has(key)) return this.cache.get(key);
      if (!this.document || !this.THREE) throw new Error("pixelTexture nécessite document et THREE");
      const canvas = this.document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error(`Contexte 2D indisponible pour ${key}`);
      context.imageSmoothingEnabled = false;
      const previousKey = this.activeTextureKey;
      const before = this.operations;
      this.activeTextureKey = key;
      try {
        draw(context, width, height, this);
      } finally {
        this.activeTextureKey = previousKey;
      }
      const texture = new this.THREE.CanvasTexture(canvas);
      texture.magFilter = this.THREE.NearestFilter;
      texture.minFilter = this.THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.encoding = this.THREE.sRGBEncoding;
      texture.needsUpdate = true;
      this.cache.set(key, texture);
      this.textureStats.push({ key, width, height, family: this.familyForKey(key), operations: this.operations - before });
      return texture;
    }

    px(context, color, x, y, width = 1, height = 1) {
      const left = Math.round(x);
      const top = Math.round(y);
      const w = Math.round(width);
      const h = Math.round(height);
      if (w <= 0 || h <= 0) return;
      const family = this.familyForKey(this.activeTextureKey);
      const parsed = family ? parseColor(color) : null;
      if (!family || !parsed || this.manifest.families[family].palette.includes(parsed.hex)) {
        this.rawFill(context, color, left, top, w, h);
        return;
      }
      for (let row = 0; row < h; row += 1) {
        let runStart = 0;
        let runColor = this.mapParsedColor(parsed, left, top + row, family);
        for (let column = 1; column <= w; column += 1) {
          const next = column < w ? this.mapParsedColor(parsed, left + column, top + row, family) : null;
          if (next === runColor) continue;
          this.rawFill(context, runColor, left + runStart, top + row, column - runStart, 1);
          runStart = column;
          runColor = next;
        }
      }
    }

    pixelLine(context, color, x0, y0, x1, y1, size = 1) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let index = 0; index <= steps; index += 1) {
        const amount = index / steps;
        this.px(context, color, x0 + (x1 - x0) * amount - size / 2, y0 + (y1 - y0) * amount - size / 2, size, size);
      }
    }

    pixelCircle(context, color, centerX, centerY, radius) {
      for (let y = -radius; y <= radius; y += 1) {
        const half = Math.floor(Math.sqrt(Math.max(0, radius * radius - y * y)));
        this.px(context, color, centerX - half, centerY + y, half * 2 + 1, 1);
      }
    }

    getStats() {
      return {
        textures: this.textureStats.map((entry) => ({ ...entry })),
        textureCount: this.cache.size,
        operations: this.operations
      };
    }
  }

  const defaultPipeline = new DAPipeline();

  function declareAssets(assets) {
    assets.forEach((asset) => {
      const index = MANIFEST.assets.findIndex((entry) => entry.key === asset.key);
      if (index >= 0) MANIFEST.assets[index] = asset;
      else MANIFEST.assets.push(asset);
    });
  }

  function declareGeometryAssets(assets) {
    assets.forEach((asset) => {
      const index = MANIFEST.geometryAssets.findIndex((entry) => entry.key === asset.key);
      if (index >= 0) MANIFEST.geometryAssets[index] = asset;
      else MANIFEST.geometryAssets.push(asset);
    });
  }

  return {
    MANIFEST,
    DAPipeline,
    defaultPipeline,
    familyForKey,
    parseColor,
    declareAssets,
    declareGeometryAssets,
    pixelTexture: (...args) => defaultPipeline.pixelTexture(...args),
    px: (...args) => defaultPipeline.px(...args),
    pixelLine: (...args) => defaultPipeline.pixelLine(...args),
    pixelCircle: (...args) => defaultPipeline.pixelCircle(...args),
    getStats: () => defaultPipeline.getStats()
  };
});
