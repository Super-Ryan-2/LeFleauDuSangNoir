/* Textures procédurales natives de la mission 4. Tout dessin passe par pixelTexture/px. */
(function attachMission4Textures(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const da = isNode ? require("./da.js") : root.Mission4DA;
  const api = factory(da);
  if (isNode) module.exports = api;
  if (root) root.Mission4Textures = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Textures(DA) {
  "use strict";

  const SURFACE = DA.MANIFEST.families.surface.palette;
  const FIRE = DA.MANIFEST.families.fire.palette;
  const SIGNAL = DA.MANIFEST.families.signal.palette;
  const S = (index) => SURFACE[index];
  const F = (index) => FIRE[index];
  const G = (index) => SIGNAL[index];

  function hash(x, y, seed = 0) {
    let value = Math.imul((x | 0) + 101 + seed * 17, 374761393) + Math.imul((y | 0) + 173 + seed * 31, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
  }

  function rgb(r, g, b) {
    const channel = (value) => Math.max(0, Math.min(255, Math.round(value)));
    return `rgb(${channel(r)}, ${channel(g)}, ${channel(b)})`;
  }

  function parse(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }

  function mix(a, b, amount) {
    const ca = parse(a);
    const cb = parse(b);
    return rgb(ca[0] + (cb[0] - ca[0]) * amount, ca[1] + (cb[1] - ca[1]) * amount, ca[2] + (cb[2] - ca[2]) * amount);
  }

  function shade(color, factor) {
    const c = parse(color);
    return rgb(c[0] * factor, c[1] * factor, c[2] * factor);
  }

  function line(p, context, color, x0, y0, x1, y1, size = 1) {
    p.pixelLine(context, color, x0, y0, x1, y1, size);
  }

  function circle(p, context, color, x, y, radius) {
    p.pixelCircle(context, color, x, y, radius);
  }

  const FONT_3X5 = Object.freeze({
    P: ["110", "101", "110", "100", "100"],
    O: ["111", "101", "101", "101", "111"],
    R: ["110", "101", "110", "101", "101"],
    T: ["111", "010", "010", "010", "010"],
    E: ["111", "100", "110", "100", "111"],
    U: ["101", "101", "101", "101", "111"]
  });

  function tinyText(p, context, text, x, y, color) {
    [...text].forEach((letter, index) => {
      const glyph = FONT_3X5[letter];
      if (!glyph) return;
      glyph.forEach((row, rowIndex) => {
        [...row].forEach((cell, columnIndex) => {
          if (cell === "1") p.px(context, color, x + index * 4 + columnIndex, y + rowIndex, 1, 1);
        });
      });
    });
  }

  const DEFINITIONS = Object.freeze([
    {
      key: "m4-ground-cobbles", width: 64, height: 64,
      draw(context, width, height, p) {
        p.px(context, mix(S(7), S(8), 0.45), 0, 0, width, height);
        for (let row = 0; row < 16; row += 1) {
          const offset = row % 2 ? -4 : 0;
          for (let column = -1; column < 9; column += 1) {
            const x = column * 8 + offset;
            const y = row * 4;
            const variation = hash(column, row, 1);
            p.px(context, mix(S(8), S(12), 0.18 + variation * 0.34), x + 1, y + 1, 6, 2);
            p.px(context, mix(S(12), S(14), variation * 0.35), x + 2, y + 1, 4, 1);
            p.px(context, S(5), x, y + 3, 8, 1);
            if (variation > 0.72) line(p, context, S(6), x + 3, y + 1, x + 5, y + 2, 1);
          }
        }
        for (let index = 0; index < 90; index += 1) {
          const x = Math.floor(hash(index, 2, 3) * width);
          const y = Math.floor(hash(index, 7, 4) * height);
          p.px(context, mix(S(6), S(10), hash(index, 9, 5)), x, y, 1, 1);
        }
      }
    },
    {
      key: "m4-ground-mud", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(18), S(19), 0.42), 0, 0, width, height);
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const noise = hash(x, y, 11);
            if (noise > 0.82) p.px(context, mix(S(19), S(21), noise - 0.6), x, y, 1, 1);
            else if (noise < 0.12) p.px(context, S(18), x, y, 1, 1);
          }
        }
        line(p, context, mix(S(18), S(20), 0.25), 3, 7, 28, 5, 2);
        line(p, context, mix(S(18), S(20), 0.25), 1, 23, 25, 27, 2);
        for (let index = 0; index < 12; index += 1) {
          const x = Math.floor(hash(index, 1, 12) * 30);
          const y = Math.floor(hash(index, 4, 13) * 30);
          p.px(context, S(10), x, y, 2, 1);
          p.px(context, S(12), x, y, 1, 1);
        }
      }
    },
    {
      key: "m4-stone-wall", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, S(5), 0, 0, width, height);
        for (let row = 0; row < 8; row += 1) {
          const offset = row % 2 ? -8 : 0;
          for (let column = -1; column < 4; column += 1) {
            const x = column * 16 + offset;
            const y = row * 4;
            const value = hash(column, row, 21);
            p.px(context, mix(S(8), S(12), 0.2 + value * 0.35), x + 1, y + 1, 14, 2);
            p.px(context, mix(S(11), S(13), value * 0.4), x + 2, y + 1, 11, 1);
            if (value > 0.67) line(p, context, S(6), x + 5, y + 1, x + 8, y + 3, 1);
          }
        }
      }
    },
    {
      key: "m4-brick-wall", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(18), S(19), 0.35), 0, 0, width, height);
        for (let row = 0; row < 8; row += 1) {
          const offset = row % 2 ? -4 : 0;
          for (let column = -1; column < 5; column += 1) {
            const x = column * 8 + offset;
            const y = row * 4;
            const value = hash(column, row, 22);
            p.px(context, mix(S(19), S(21), 0.15 + value * 0.42), x + 1, y + 1, 6, 2);
            p.px(context, mix(S(20), S(22), value * 0.35), x + 1, y + 1, 5, 1);
          }
        }
      }
    },
    {
      key: "m4-plaster-wall", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(13), S(15), 0.42), 0, 0, width, height);
        for (let index = 0; index < 65; index += 1) {
          const x = Math.floor(hash(index, 3, 23) * width);
          const y = Math.floor(hash(index, 8, 24) * height);
          p.px(context, mix(S(11), S(15), hash(index, 2, 25)), x, y, 1 + (index % 2), 1);
        }
        p.px(context, mix(S(18), S(19), 0.4), 4, 0, 3, 32);
        p.px(context, mix(S(18), S(19), 0.4), 25, 0, 3, 32);
        p.px(context, S(19), 0, 27, 32, 3);
        line(p, context, S(19), 4, 3, 27, 25, 2);
        line(p, context, S(10), 17, 8, 13, 15, 1);
        line(p, context, S(10), 13, 15, 16, 20, 1);
        p.px(context, S(8), 7, 22, 5, 4);
        p.px(context, S(12), 8, 22, 3, 1);
      }
    },
    {
      key: "m4-wood", width: 16, height: 16,
      draw(context, width, height, p) {
        p.px(context, mix(S(19), S(20), 0.55), 0, 0, width, height);
        for (let x = 0; x < 16; x += 4) {
          p.px(context, mix(S(20), S(22), 0.2 + hash(x, 1, 31) * 0.35), x + 1, 0, 2, 16);
          p.px(context, S(18), x, 0, 1, 16);
          line(p, context, mix(S(19), S(22), 0.35), x + 2, 2, x + 2, 13, 1);
          p.px(context, S(10), x + 1, 3, 1, 1);
          p.px(context, S(10), x + 1, 12, 1, 1);
        }
        circle(p, context, S(18), 10, 8, 2);
        p.px(context, S(20), 10, 8, 1, 1);
      }
    },
    {
      key: "m4-roof-tiles", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, S(5), 0, 0, width, height);
        for (let row = 0; row < 8; row += 1) {
          const offset = row % 2 ? -4 : 0;
          for (let column = -1; column < 5; column += 1) {
            const x = column * 8 + offset;
            const y = row * 4;
            const value = hash(column, row, 32);
            p.px(context, mix(S(7), S(10), 0.25 + value * 0.35), x + 1, y, 6, 3);
            p.px(context, mix(S(10), S(12), value * 0.4), x + 2, y, 4, 1);
            p.px(context, S(6), x, y + 3, 8, 1);
            if (value > 0.8) p.px(context, mix(S(27), S(28), 0.4), x + 1, y + 2, 3, 1);
          }
        }
      }
    },
    {
      key: "m4-cathedral-stone", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, S(6), 0, 0, width, height);
        for (let row = 0; row < 4; row += 1) {
          for (let column = 0; column < 2; column += 1) {
            const x = column * 16;
            const y = row * 8;
            p.px(context, mix(S(9), S(13), 0.25 + hash(column, row, 33) * 0.3), x + 1, y + 1, 14, 6);
            p.px(context, S(12), x + 2, y + 1, 11, 1);
          }
        }
        p.px(context, S(7), 14, 4, 4, 24);
        p.px(context, S(7), 7, 12, 18, 4);
        p.px(context, S(13), 15, 4, 2, 24);
        p.px(context, S(13), 7, 12, 18, 2);
        p.px(context, S(5), 15, 7, 2, 18);
      }
    },
    {
      key: "m4-metal", width: 16, height: 16,
      draw(context, width, height, p) {
        p.px(context, mix(S(9), S(11), 0.55), 0, 0, width, height);
        for (let index = 0; index < 22; index += 1) {
          const x = Math.floor(hash(index, 1, 34) * 16);
          const y = Math.floor(hash(index, 5, 35) * 16);
          line(p, context, mix(S(10), S(15), hash(index, 7, 36)), x, y, Math.min(15, x + 2 + index % 4), y, 1);
        }
        [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => {
          circle(p, context, S(6), x, y, 1);
          p.px(context, S(14), x, y, 1, 1);
        });
        p.px(context, mix(S(20), S(21), 0.45), 5, 11, 4, 2);
      }
    },
    {
      key: "m4-fabric", width: 16, height: 16,
      draw(context, width, height, p) {
        p.px(context, mix(S(7), S(9), 0.5), 0, 0, width, height);
        for (let y = 0; y < 16; y += 2) p.px(context, mix(S(8), S(10), 0.45), 0, y, 16, 1);
        for (let x = 0; x < 16; x += 2) p.px(context, mix(S(7), S(9), 0.65), x, 0, 1, 16);
        line(p, context, S(4), 11, 3, 8, 9, 1);
        line(p, context, S(4), 8, 9, 10, 14, 1);
        p.px(context, S(9), 2, 12, 4, 1);
      }
    },
    {
      key: "m4-door", width: 16, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(18), S(20), 0.35), 1, 1, 14, 30);
        for (let x = 3; x < 15; x += 4) {
          p.px(context, S(18), x, 1, 1, 30);
          line(p, context, mix(S(20), S(22), 0.35), x + 1, 3, x + 1, 28, 1);
        }
        p.px(context, mix(S(7), S(9), 0.4), 1, 6, 14, 3);
        p.px(context, mix(S(7), S(9), 0.4), 1, 23, 14, 3);
        [[3, 7], [12, 7], [3, 24], [12, 24]].forEach(([x, y]) => p.px(context, S(13), x, y, 1, 1));
        circle(p, context, S(11), 11, 16, 2);
        p.px(context, S(15), 11, 15, 1, 1);
        p.px(context, S(5), 0, 30, 16, 2);
      }
    },
    {
      key: "m4-window", width: 16, height: 16,
      draw(context, width, height, p) {
        p.px(context, S(18), 0, 0, 16, 16);
        p.px(context, mix(F(10), S(7), 0.45), 2, 2, 12, 12);
        p.px(context, mix(F(7), S(8), 0.55), 3, 3, 4, 4);
        p.px(context, S(19), 7, 2, 2, 12);
        p.px(context, S(19), 2, 7, 12, 2);
        p.px(context, mix(S(19), S(21), 0.4), 1, 11, 15, 3);
        p.px(context, S(20), 2, 12, 13, 1);
      }
    },
    {
      key: "m4-poster-porteur", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(24), S(25), 0.55), 1, 1, 30, 30);
        p.px(context, S(20), 1, 1, 30, 2);
        p.px(context, S(20), 1, 29, 30, 2);
        tinyText(p, context, "PORTEUR", 2, 4, S(18));
        circle(p, context, S(0), 16, 14, 3);
        p.px(context, S(0), 12, 17, 9, 8);
        line(p, context, S(0), 12, 18, 8, 23, 2);
        line(p, context, S(0), 20, 18, 24, 23, 2);
        p.px(context, S(0), 13, 25, 3, 4);
        p.px(context, S(0), 18, 25, 3, 4);
        p.px(context, S(19), 4, 27, 24, 1);
        p.px(context, mix(S(20), S(22), 0.4), 27, 8, 2, 8);
      }
    },
    {
      key: "m4-bell", width: 16, height: 16,
      draw(context, width, height, p) {
        circle(p, context, S(8), 8, 2, 2);
        p.px(context, mix(S(8), S(12), 0.45), 5, 4, 6, 3);
        p.px(context, mix(S(8), S(12), 0.35), 4, 7, 8, 4);
        p.px(context, mix(S(9), S(13), 0.45), 3, 11, 10, 2);
        p.px(context, S(13), 5, 5, 2, 5);
        p.px(context, S(6), 3, 13, 10, 1);
        circle(p, context, S(7), 8, 14, 1);
        p.px(context, mix(S(20), S(21), 0.5), 11, 9, 2, 3);
      }
    },
    {
      key: "m4-banner-royal", width: 16, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(1), S(3), 0.55), 2, 1, 12, 27);
        p.px(context, S(5), 2, 1, 1, 27);
        p.px(context, S(5), 13, 1, 1, 27);
        p.px(context, S(2), 2, 28, 4, 3);
        p.px(context, S(2), 10, 28, 4, 3);
        p.px(context, mix(S(12), S(15), 0.45), 5, 7, 6, 2);
        p.px(context, mix(S(12), S(15), 0.45), 5, 9, 2, 5);
        p.px(context, mix(S(12), S(15), 0.45), 9, 9, 2, 5);
        p.px(context, mix(S(12), S(15), 0.45), 7, 9, 2, 7);
        circle(p, context, S(13), 8, 5, 1);
        line(p, context, S(8), 4, 18, 11, 23, 1);
      }
    },
    {
      key: "m4-sewer-water", width: 32, height: 32,
      draw(context, width, height, p) {
        p.px(context, mix(S(0), S(2), 0.32), 0, 0, width, height);
        for (let y = 2; y < 32; y += 5) {
          line(p, context, mix(S(3), S(7), 0.35), 1, y, 12, y + 1, 1);
          line(p, context, mix(S(3), S(7), 0.25), 18, y + 2, 30, y + 1, 1);
        }
        line(p, context, S(0), 4, 0, 9, 12, 2);
        line(p, context, S(0), 9, 12, 7, 25, 2);
        line(p, context, S(0), 22, 4, 27, 17, 2);
        line(p, context, S(0), 27, 17, 24, 31, 2);
      }
    },
    {
      key: "m4-black-puddle", width: 32, height: 32,
      draw(context, width, height, p) {
        for (let y = 0; y < height; y += 1) {
          const dy = (y - 16) / 10;
          const half = Math.floor(Math.sqrt(Math.max(0, 1 - dy * dy)) * (12 + Math.floor(hash(y, 1, 44) * 3)));
          if (half > 0) p.px(context, S(0), 16 - half, y, half * 2, 1);
        }
        p.px(context, S(0), 3, 19, 5, 2);
        p.px(context, S(0), 25, 12, 4, 2);
      }
    },
    {
      key: "m4-blood-particle", width: 8, height: 8,
      draw(context, width, height, p) {
        p.px(context, S(0), 3, 0, 2, 5);
        p.px(context, S(0), 2, 4, 4, 3);
        p.px(context, S(0), 3, 7, 2, 1);
      }
    },
    {
      key: "m4-flesh-node", width: 16, height: 16,
      draw(context, width, height, p) {
        circle(p, context, mix(S(19), S(22), 0.42), 8, 8, 7);
        circle(p, context, mix(S(20), S(23), 0.38), 8, 8, 5);
        p.px(context, mix(S(21), S(24), 0.45), 5, 5, 5, 4);
        line(p, context, S(0), 8, 1, 8, 6, 2);
        line(p, context, S(0), 8, 9, 8, 15, 2);
        line(p, context, S(0), 1, 8, 6, 8, 2);
        line(p, context, S(0), 10, 8, 15, 8, 2);
        line(p, context, S(0), 4, 4, 12, 12, 1);
        circle(p, context, S(0), 8, 8, 2);
        p.px(context, G(2), 7, 7, 2, 2);
      }
    },
    {
      key: "signal-node", width: 8, height: 8,
      draw(context, width, height, p) {
        p.px(context, G(1), 0, 0, 8, 8);
        p.px(context, G(2), 1, 1, 6, 6);
        p.px(context, G(3), 2, 2, 4, 4);
        p.px(context, G(0), 3, 0, 2, 8);
        p.px(context, G(0), 0, 3, 8, 2);
      }
    },
    ...[0, 1, 2].map((frame) => ({
      key: `fire-${frame}`, width: 16, height: 24,
      draw(context, width, height, p) {
        for (let y = 2; y < 24; y += 1) {
          const ratio = (24 - y) / 22;
          const sway = Math.round(Math.sin((y + frame * 3) * 0.55) * (1 + ratio * 2));
          const half = Math.max(0, Math.floor((1 - ratio) * 6 + ratio * 1.5));
          const center = 8 + sway;
          if (half > 0) p.px(context, F(4), center - half, y, half * 2, 1);
          if (half > 2 && y > 8) p.px(context, F(5), center - half + 2, y, half * 2 - 4, 1);
          if (half > 3 && y > 13) p.px(context, F(6), center - 2, y, 4, 1);
          if (half > 4 && y > 18) p.px(context, F(7), center - 1, y, 2, 1);
        }
        p.px(context, F(2), 3, 22, 10, 2);
        p.px(context, F(6), 6, 21, 4, 1);
      }
    })),
    {
      key: "fire-lantern", width: 24, height: 32,
      draw(context, width, height, p) {
        circle(p, context, F(10), 12, 3, 3);
        p.px(context, F(1), 10, 5, 4, 3);
        p.px(context, F(10), 5, 8, 14, 3);
        p.px(context, F(6), 7, 11, 10, 15);
        p.px(context, F(7), 9, 13, 6, 10);
        p.px(context, F(8), 11, 15, 2, 6);
        p.px(context, F(1), 5, 11, 2, 17);
        p.px(context, F(1), 17, 11, 2, 17);
        p.px(context, F(10), 7, 11, 2, 15);
        p.px(context, F(10), 15, 11, 2, 15);
        p.px(context, F(1), 4, 26, 16, 3);
        p.px(context, F(10), 6, 26, 12, 1);
        p.px(context, F(2), 3, 29, 18, 2);
      }
    }
  ]);

  function declareAssets() {
    DA.declareAssets(DEFINITIONS.map((definition) => ({
      key: definition.key,
      source: "Dessin procédural original dans mission-4-cite-noire/js/textures.js",
      raster: [definition.width, definition.height],
      family: DA.familyForKey(definition.key),
      palette: DA.familyForKey(definition.key),
      status: "PROPOSITION PROCÉDURALE M4 EN ATTENTE DE VALIDATION VISUELLE PAR RYAN",
      encoding: "pixelTexture/px, Bayer 4x4, NearestFilter, sans mipmaps"
    })));
  }

  declareAssets();

  function createTextures(pipeline = DA.defaultPipeline) {
    const textures = {};
    DEFINITIONS.forEach((definition) => {
      textures[definition.key] = pipeline.pixelTexture(definition.key, definition.width, definition.height, definition.draw);
    });
    return textures;
  }

  return { DEFINITIONS, createTextures, declareAssets, hash, mix, shade, tinyText };
});
