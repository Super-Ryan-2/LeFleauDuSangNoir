// LeFléauDuSangNoir : missions 3 et 4. Helpers DA procéduraux.
// Pipeline docs/DA-PIPELINE.md : textures procédurales exclusivement via
// pixelTexture() puis px(), nearest-neighbor sans lissage ni mipmaps,
// palette existante uniquement, aucune nouvelle couleur sans révision du manifeste.
// Aucune frame préservée n'est modifiée ici : ce module ne touche pas aux assets
// de la mission 1, il ne fait que lire la liste des couleurs déjà existantes.

const GALLIA_EXISTING_COLORS = ["#000000","#050609","#05070a","#05080d","#050811","#070807","#07090d","#070a0f","#070a10","#08070a","#080a0e","#080b10","#080d12","#090b10","#090c11","#090c12","#090d12","#0a0b10","#0a0c11","#0a0d12","#0a0e14","#0b0d11","#0b0d12","#0b0e12","#0c0b12","#0c1016","#0d0b10","#0d0d0c","#0d1016","#0d111a","#0e1118","#100e13","#100f0d","#10151c","#10161b","#101820","#111217","#111318","#11131a","#111418","#11141b","#11151b","#11151c","#11151e","#111923","#121016","#121116","#121217","#121820","#130e13","#131119","#141217","#141416","#14171c","#151923","#151a22","#151a27","#16141c","#171219","#171316","#17131a","#17131b","#17151a","#171713","#17191b","#17191f","#171922","#171a22","#171c28","#171c29","#171d24","#181723","#1a1516","#1a1517","#1a1518","#1a1618","#1a1d28","#1b1117","#1b171e","#1b1815","#1b1d24","#1b1d25","#1b1e27","#1b2128","#1b252a","#1b2630","#1c161a","#1c171e","#1c1816","#1c191b","#1c1d25","#1c2935","#1d1c1a","#1d1e22","#1d2229","#1d2424","#201d22","#20241f","#211a18","#211c25","#221417","#222124","#22252a","#22272f","#231b1d","#23232a","#232831","#241a17","#241b17","#241c19","#241d1b","#241d1c","#241d29","#24231c","#242630","#24282f","#242a32","#242b34","#25282a","#252b34","#252b35","#252c37","#261f26","#26201c","#262c35","#272b35","#272b38","#281f1b","#292119","#29232d","#292a2d","#292e37","#293039","#29323b","#293330","#293842","#2a191a","#2a201c","#2a231d","#2a2629","#2b1c15","#2b201c","#2b211c","#2b2220","#2b2221","#2b2322","#2b2522","#2b2823","#2b3040","#2b383b","#2c2127","#2c2b2e","#2c2e34","#2d231e","#2d2928","#2d2c31","#2d333e","#2d3e4c","#30201d","#30231f","#302629","#302822","#302a30","#30343b","#30343d","#30353d","#303642","#30373f","#303741","#332720","#33292f","#33363d","#34282a","#342d28","#343132","#34363a","#34373e","#343942","#343a43","#352a3a","#353228","#353c47","#382a24","#38343d","#383b3c","#383c44","#383d46","#38453d","#392a22","#3a2a20","#3a2b22","#3a2d27","#3a3028","#3a332d","#3a332e","#3b2b22","#3b323e","#3b362e","#3b3742","#3b414b","#3b4c55","#3c2722","#3c292c","#3c424d","#3d3032","#3d3128","#3d3d42","#3d4148","#3d434b","#3d434d","#3d434e","#3e0a10","#3e3e44","#3f312c","#3f434b","#40342c","#403c3b","#41464e","#414852","#414c55","#423633","#42454b","#44382e","#453b40","#45404b","#454952","#454a52","#454c52","#465150","#465a68","#48322d","#484a4d","#493833","#494e56","#4a2b1a","#4a3527","#4a3528","#4a382b","#4a392e","#4a3b4c","#4a4038","#4a403f","#4a4440","#4a4536","#4a4640","#4a4e55","#4b3c2f","#4b4d53","#4b4d55","#4b505b","#4b5848","#4c3d34","#4c4539","#4c525d","#4e4034","#4e555b","#505254","#513c31","#513e36","#51434f","#51443d","#514a55","#53636a","#554137","#55463a","#554944","#55504a","#55565a","#555860","#555a62","#56504e","#565c60","#57504a","#575352","#581016","#584238","#58483a","#5a4638","#5a4a3c","#5b4a3f","#5d4e50","#5d5445","#5d5b4d","#5d5b5b","#5d626d","#5d6364","#603e39","#606b72","#614c3d","#615850","#616670","#625b49","#625e55","#626873","#626b55","#645043","#646b6a","#647680","#65515f","#665851","#666870","#666a70","#6a5540","#6b4a2c","#6b5a49","#6b6d6c","#6c7478","#6d6258","#6d6a68","#6e423a","#6e6351","#6f1518","#6f5040","#705445","#705d47","#72635a","#737780","#74181e","#747875","#756161","#75664d","#777d87","#796574","#796d60","#7a715b","#7a7978","#7a7e85","#7b8063","#7c746a","#7d351d","#7d715d","#7e2d18","#845548","#847668","#859098","#886a58","#8a6a3d","#8a8068","#8a8172","#8a8b85","#8b6a3e","#8b7470","#8e3c20","#90827e","#912326","#918172","#9b6956","#a3a29a","#a49792","#a94f27","#ac3030","#ac8368","#afafb5","#b0b7b8","#b2735a","#b52a2d","#b65b2b","#b86a32","#c78e71","#c84c1d","#c85b24","#d2d0d0","#d3bdae","#d66a28","#db9c78","#e2ad88","#e5a24f","#ed8735","#f05a44","#f07d28","#f0a34d","#f2b85e","#ffb34d","#ffc065","#ffe0a0","#fff0b0"];

const GALLIA_COLOR_SET = new Set(GALLIA_EXISTING_COLORS);

// Couleurs de travail puisées exclusivement dans l'existant.
const DA = Object.freeze({
  black: "#000000", night: "#050811", ink: "#11141b",
  basaltDark: "#23232a", basalt: "#383d46", basaltLight: "#565c60", basaltPale: "#747875",
  moss: "#293330", mossLight: "#38453d", mossPale: "#4b5848",
  fresco: "#65515f", frescoMid: "#796574", frescoPale: "#b0b7b8",
  rust: "#7e2d18", rustDark: "#4a2b1a", rustLight: "#8e3c20", rustPale: "#a94f27",
  wood: "#58483a", woodDark: "#302822", woodLight: "#6f5040",
  stone: "#454c52", stoneLight: "#646b6a", stonePale: "#90827e",
  water: "#1c2935", waterLight: "#293842", waterPale: "#3b4c55",
  bone: "#d3bdae", boneDark: "#ac8368", skin: "#ac8368", skinDark: "#886a58",
  cloth: "#4b5848", clothDark: "#293330", leather: "#44382e",
  metal: "#646b6a", metalLight: "#afafb5", metalDark: "#303741",
  gold: "#8a6a3d", goldLight: "#c85b24",
  white: "#d2d0d0", whiteDim: "#a49792",
  signalRed: "#b52a2d", signalRedDark: "#6f1518", signalRedBright: "#f05a44",
  fireDark: "#4a2b1a", fireMid: "#c84c1d", fire: "#f07d28", fireLight: "#ffb34d", firePale: "#ffe0a0",
  bloodBlack: "#000000"
});

function daAssertColor(color) {
  if (typeof color === "string" && color[0] === "#" && !GALLIA_COLOR_SET.has(color.toLowerCase())) {
    throw new Error("Couleur absente de la palette existante : " + color);
  }
  return color;
}

function px(context, color, x, y, width = 1, height = 1) {
  daAssertColor(color);
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

const DA_BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Tramage Bayer 4x4 entre deux couleurs déjà présentes dans la palette.
function pxDither(context, colorA, colorB, x, y, width, height, ratio = 0.5) {
  for (let yy = 0; yy < height; yy += 1) {
    for (let xx = 0; xx < width; xx += 1) {
      const threshold = (DA_BAYER_4[(y + yy) % 4][(x + xx) % 4] + 0.5) / 16;
      px(context, ratio > threshold ? colorB : colorA, x + xx, y + yy, 1, 1);
    }
  }
}

function pixelLine(context, color, x0, y0, x1, y1, width = 1) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const steps = Math.max(dx, dy, 1);
  for (let i = 0; i <= steps; i += 1) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    px(context, color, x, y, width, width);
  }
}

function daNoise(seed) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}


// Police pixel 5 x 7 minimale pour les enseignes et affiches (lettres utilisées
// par les textes canoniques : PORTEUR, ABATTOIR, CASERNE, CITERNE, GALLIA).
const DA_FONT_5X7 = {
  A: ["01110","10001","10001","11111","10001","10001","10001"],
  B: ["11110","10001","10001","11110","10001","10001","11110"],
  C: ["01111","10000","10000","10000","10000","10000","01111"],
  E: ["11111","10000","10000","11110","10000","10000","11111"],
  G: ["01111","10000","10000","10011","10001","10001","01111"],
  I: ["11111","00100","00100","00100","00100","00100","11111"],
  L: ["10000","10000","10000","10000","10000","10000","11111"],
  N: ["10001","11001","10101","10011","10001","10001","10001"],
  O: ["01110","10001","10001","10001","10001","10001","01110"],
  P: ["11110","10001","10001","11110","10000","10000","10000"],
  R: ["11110","10001","10001","11110","10100","10010","10001"],
  S: ["01111","10000","10000","01110","00001","00001","11110"],
  T: ["11111","00100","00100","00100","00100","00100","00100"],
  U: ["10001","10001","10001","10001","10001","10001","01110"],
  " ": ["00000","00000","00000","00000","00000","00000","00000"]
};

function daText(context, text, x, y, color, scale = 1) {
  let cursor = x;
  for (const letter of text.toUpperCase()) {
    const glyph = DA_FONT_5X7[letter] || DA_FONT_5X7[" "];
    glyph.forEach((row, yy) => {
      for (let xx = 0; xx < 5; xx += 1) {
        if (row[xx] === "1") px(context, color, cursor + xx * scale, y + yy * scale, scale, scale);
      }
    });
    cursor += 6 * scale;
  }
  return cursor;
}

const DA_TEXTURE_CACHE = new Map();

// Texture procédurale : dessin dans un canvas natif puis upload nearest-neighbor.
// Hors navigateur (tests Node), seule la fonction de dessin est exécutée sur un
// contexte factice ; aucun THREE n'est requis.
function pixelTexture(key, width, height, draw) {
  if (DA_TEXTURE_CACHE.has(key)) return DA_TEXTURE_CACHE.get(key);
  let canvas = null;
  if (typeof document !== "undefined") {
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.imageSmoothingEnabled = false;
    draw(context, width, height);
  } else {
    const noop = () => {};
    draw({ fillRect: noop, set fillStyle(v) {}, get fillStyle() { return ""; }, imageSmoothingEnabled: false }, width, height);
  }
  let texture = canvas;
  if (canvas && typeof THREE !== "undefined") {
    texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  const entry = { key, width, height, canvas, texture };
  DA_TEXTURE_CACHE.set(key, entry);
  return entry;
}

function daSurface(key, base, detail, light, seed = 1, density = 0.18) {
  return pixelTexture(key, 32, 32, (context) => {
    px(context, base, 0, 0, 32, 32);
    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const n = daNoise(seed * 71 + x * 13 + y * 7);
        if (n < density) px(context, detail, x, y, 1, 1);
        else if (n > 1 - density * 0.6) px(context, light, x, y, 1, 1);
      }
    }
    for (let i = 0; i < 4; i += 1) {
      const y = Math.floor(daNoise(seed * 31 + i) * 32);
      px(context, detail, 0, y, 32, 1);
    }
  });
}

// Bibliographie de textures des missions 3 et 4. Toutes procédurales, palette existante.
function daTextures() {
  return {
    basalt: daSurface("m34-basalt", DA.basaltDark, DA.basalt, DA.basaltLight, 3, 0.22),
    basaltFloor: daSurface("m34-basalt-floor", DA.basalt, DA.basaltDark, DA.stone, 7, 0.16),
    moss: daSurface("m34-moss", DA.moss, DA.mossLight, DA.mossPale, 11, 0.2),
    fresco: pixelTexture("m34-fresco", 48, 32, (context) => {
      px(context, DA.basaltDark, 0, 0, 48, 32);
      pxDither(context, DA.fresco, DA.frescoMid, 2, 2, 44, 28, 0.45);
      px(context, DA.frescoPale, 6, 20, 36, 2);
      for (let i = 0; i < 5; i += 1) px(context, DA.basaltDark, 8 + i * 7, 8, 3, 10);
    }),
    rust: daSurface("m34-rust", DA.rustDark, DA.rust, DA.rustLight, 17, 0.24),
    rustFloor: daSurface("m34-rust-floor", DA.stone, DA.rustDark, DA.basaltLight, 23, 0.14),
    wood: daSurface("m34-wood", DA.woodDark, DA.wood, DA.woodLight, 29, 0.2),
    stone: daSurface("m34-stone", DA.stone, DA.basaltDark, DA.stoneLight, 31, 0.18),
    water: pixelTexture("m34-water", 32, 32, (context) => {
      px(context, DA.water, 0, 0, 32, 32);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 1) {
          if (daNoise(x * 3 + y * 91) > 0.72) px(context, DA.waterLight, x, y, 2, 1);
        }
      }
    }),
    blackBlood: pixelTexture("m34-black-blood", 16, 16, (context) => {
      px(context, DA.black, 0, 0, 16, 16);
      for (let i = 0; i < 10; i += 1) {
        const x = Math.floor(daNoise(i * 17) * 16);
        px(context, DA.black, x, 0, 1, 16);
      }
    }),
    chain: pixelTexture("m34-chain", 8, 32, (context) => {
      px(context, DA.metalDark, 0, 0, 8, 32);
      for (let y = 0; y < 32; y += 4) {
        px(context, DA.metal, 2, y, 4, 3);
        px(context, DA.metalLight, 3, y, 1, 1);
      }
    }),
    fire: pixelTexture("m34-fire", 16, 24, (context) => {
      for (let y = 0; y < 24; y += 1) {
        const t = y / 24;
        const width = Math.max(1, Math.floor((1 - t) * 12 + daNoise(y * 7) * 3));
        const color = t > 0.66 ? DA.fireDark : t > 0.33 ? DA.fireMid : DA.fire;
        px(context, color, 8 - width / 2, y, width, 1);
        if (t > 0.5) px(context, DA.fireLight, 7, y, 2, 1);
      }
    }),
    glow: pixelTexture("m34-glow", 32, 32, (context) => {
      for (let y = 0; y < 32; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const d = Math.hypot(x - 15.5, y - 15.5);
          if (d < 15) {
            const band = Math.floor(d / 5);
            const color = [DA.fireLight, DA.fireMid, DA.fireDark, DA.rustDark][Math.min(3, band)];
            px(context, color, x, y, 1, 1);
          }
        }
      }
    }),
    // Le ratio 48/60 correspond à la sprite monde de 1,6 × 2 m. La largeur
    // laisse tenir les sept lettres de PORTEUR sans rogner le dernier R.
    poster: pixelTexture("m34-poster-porteur", 48, 60, (context) => {
      px(context, DA.boneDark, 0, 0, 48, 60);
      px(context, DA.woodDark, 2, 2, 44, 56);
      px(context, DA.black, 18, 6, 12, 16);
      px(context, DA.black, 14, 22, 20, 10);
      px(context, DA.signalRedDark, 21, 10, 2, 2);
      px(context, DA.signalRedDark, 26, 10, 2, 2);
      daText(context, "PORTEUR", 4, 44, DA.bone, 1);
    }),
    sign: (key, label) => pixelTexture(key, Math.max(16, label.length * 6 + 4), 12, (context) => {
      px(context, DA.woodDark, 0, 0, Math.max(16, label.length * 6 + 4), 12);
      daText(context, label, 2, 3, DA.bone, 1);
    }),
  };
}

// Sprite humanoïde procédural 16 bits. Les frames sont des déformations légères,
// pas de la capture de mouvement. Yeux rouges uniquement pour les infectés.
function daHumanoidTexture(key, options) {
  const o = Object.assign({
    skin: DA.skinDark, cloth: DA.cloth, clothDark: DA.clothDark, metal: DA.metal,
    eyes: null, bulk: 1, height: 40, width: 24, weapon: null, shield: false, hood: false
  }, options);
  const frames = {};
  ["idle", "walk", "announce", "attack", "stun", "dead"].forEach((frame, index) => {
    frames[frame] = pixelTexture(key + "-" + frame, o.width, o.height, (context) => {
      const w = o.width;
      const h = o.height;
      const cx = Math.floor(w / 2);
      const bob = frame === "walk" ? (index % 2) : 0;
      const lean = frame === "attack" ? 2 : frame === "stun" ? -2 : 0;
      if (frame === "dead") {
        px(context, o.clothDark, 2, h - 8, w - 4, 6);
        px(context, o.skin, w - 9, h - 10, 6, 6);
        px(context, o.cloth, 4, h - 12, w - 12, 4);
        if (o.eyes) { px(context, o.eyes, w - 8, h - 9, 1, 1); px(context, o.eyes, w - 6, h - 9, 1, 1); }
        return;
      }
      const top = 2 + bob;
      // Jambes.
      const stride = frame === "walk" ? 2 : 0;
      const legY = h - 12;
      px(context, o.clothDark, cx - 5 - stride, legY, 4, 11);
      px(context, o.clothDark, cx + 1 + stride, legY, 4, 11);
      px(context, DA.black, cx - 6 - stride, h - 2, 5, 2);
      px(context, DA.black, cx + 1 + stride, h - 2, 5, 2);
      // Torse. Sur les grands sprites, il rejoint les jambes au lieu de laisser
      // une bande transparente. Les frames natives 24 × 40 sont inchangées ici.
      const torsoW = Math.round(12 * o.bulk);
      const torsoY = top + 12;
      const torsoH = Math.max(14, legY - torsoY);
      px(context, o.cloth, cx - torsoW / 2 + lean, torsoY, torsoW, torsoH);
      px(context, o.clothDark, cx - torsoW / 2 + lean, torsoY + torsoH - 4, torsoW, 4);
      if (o.metal) px(context, o.metal, cx - torsoW / 2 + lean, torsoY, torsoW, 3);
      // Bras.
      const armY = frame === "announce" ? top + 2 : frame === "attack" ? top + 10 : top + 14;
      px(context, o.skin, cx - torsoW / 2 - 3 + lean, armY, 3, 10);
      px(context, o.skin, cx + torsoW / 2 + lean, frame === "attack" ? top + 8 : armY, 3, 10);
      // Tête et cou. Le cou supprime la ligne transparente entre la tête et le torse.
      px(context, o.skin, cx - 4 + lean, top + 3, 8, 8);
      px(context, o.skin, cx - 2 + lean, top + 11, 4, 1);
      if (o.hood) px(context, o.clothDark, cx - 5 + lean, top + 1, 10, 5);
      if (o.eyes) {
        px(context, o.eyes, cx - 3 + lean, top + 6, 2, 2);
        px(context, o.eyes, cx + 1 + lean, top + 6, 2, 2);
      } else {
        px(context, DA.black, cx - 3 + lean, top + 6, 2, 1);
        px(context, DA.black, cx + 1 + lean, top + 6, 2, 1);
      }
      if (o.shield) {
        px(context, o.metal, cx - torsoW / 2 - 7 + lean, top + 12, 5, 14);
        px(context, DA.metalLight, cx - torsoW / 2 - 6 + lean, top + 14, 2, 8);
      }
      if (o.weapon === "sword") {
        const sx = frame === "attack" ? cx + torsoW / 2 + 4 : cx + torsoW / 2 + 1;
        const sy = frame === "attack" ? top + 4 : top + 16;
        pixelLine(context, DA.metalLight, sx + lean, sy, sx + lean + (frame === "attack" ? 8 : 2), sy + (frame === "attack" ? 2 : 12), 2);
      }
      if (o.weapon === "cleaver") {
        px(context, DA.metalDark, cx + torsoW / 2 + lean, top + 2, 3, 18);
        px(context, DA.metalLight, cx + torsoW / 2 + 3 + lean, top + 2, 7, 8);
      }
      if (frame === "stun") {
        px(context, DA.white, cx - 6, top - 1, 2, 2);
        px(context, DA.white, cx + 4, top - 1, 2, 2);
        px(context, DA.whiteDim, cx - 1, top - 2, 2, 2);
      }
    });
  });
  return frames;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { GALLIA_EXISTING_COLORS, DA, px, pxDither, pixelLine, pixelTexture, daSurface, daTextures, daHumanoidTexture, daNoise, daAssertColor, daText, DA_FONT_5X7, DA_TEXTURE_CACHE };
}
