const PROLOGUE_TEXTS = [
  "Le royaume de Gallia est au bord de l’effondrement, frappé par un fléau mystérieux nommé le Fléau du Sang Noir. Ce mal corrompt le sang des habitants et les condamne à une lente agonie, plongeant le royaume dans la famine et le désespoir.",
  "Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants.",
  "Dans un dernier acte de foi, le roi de Gallia a envoyé son chevalier le plus loyal, Sir Lucian, pour enquêter sur ce mal et en éradiquer la source. Mais même la lumière vacille face à l’obscurité qui s’étend."
];

const PROLOGUE_DURATIONS = Object.freeze([16.5, 11.5, 17.5]);
const PROLOGUE_BLACKOUT_SECONDS = 1.15;
const PROLOGUE_RASTER_CACHE = [];

function getPrologueRaster(panelIndex) {
  if (PROLOGUE_RASTER_CACHE[panelIndex]) return PROLOGUE_RASTER_CACHE[panelIndex];
  const frame = PROLOGUE_FRAMES[panelIndex];
  if (!frame) throw new Error("Planche de prologue absente : " + panelIndex);
  const canvas = document.createElement("canvas");
  canvas.width = frame.width;
  canvas.height = frame.height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  let offset = 0;
  frame.rle.forEach(([colorIndex, count]) => {
    let remaining = count;
    const color = PROLOGUE_PALETTE[colorIndex];
    while (remaining > 0) {
      const x = offset % frame.width;
      const y = Math.floor(offset / frame.width);
      const run = Math.min(remaining, frame.width - x);
      px(context, color, x, y, run, 1);
      offset += run;
      remaining -= run;
    }
  });
  if (offset !== frame.width * frame.height) throw new Error("RLE de prologue incomplet : " + panelIndex);
  PROLOGUE_RASTER_CACHE[panelIndex] = canvas;
  return canvas;
}

function drawPrologueEmbers(context, panelIndex, time, reducedFlicker) {
  const count = reducedFlicker ? 6 : 16;
  for (let index = 0; index < count; index += 1) {
    const speed = 5 + index % 5;
    const x = Math.floor((noise(index * 17 + 3) * 384 + time * (2 + index % 3)) % 384);
    const y = Math.floor(216 - ((noise(index * 29 + 7) * 216 + time * speed) % 216));
    const color = index % 3 === 0 ? "#ffb34d" : index % 3 === 1 ? "#c84c1d" : "#7e2d18";
    const size = index % 5 === 0 ? 2 : 1;
    px(context, color, x, y, size, size);
    if (panelIndex === 2 && index % 4 === 0) px(context, "#ffe0a0", x, y, 1, 1);
  }
}

function drawPrologueFrame(canvas, panelIndex, time, reducedFlicker) {
  const frame = PROLOGUE_FRAMES[panelIndex];
  if (!frame) throw new Error("Index de prologue invalide : " + panelIndex);
  if (canvas.width !== frame.width) canvas.width = frame.width;
  if (canvas.height !== frame.height) canvas.height = frame.height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  const duration = PROLOGUE_DURATIONS[panelIndex];
  const progress = clampNumber(time / duration, 0, 1);
  const zoom = panelIndex === 0
    ? 1.025 + progress * 0.085
    : panelIndex === 1
      ? 1.11 - progress * 0.075
      : 1.02 + progress * 0.10;
  const sourceWidth = frame.width / zoom;
  const sourceHeight = frame.height / zoom;
  const panX = panelIndex === 1 ? 0.18 + progress * 0.64 : 0.5 + Math.sin(progress * Math.PI) * 0.08;
  const panY = 0.46 + Math.sin(progress * Math.PI * 1.4) * 0.08;
  const sx = clampNumber((frame.width - sourceWidth) * panX, 0, frame.width - sourceWidth);
  const sy = clampNumber((frame.height - sourceHeight) * panY, 0, frame.height - sourceHeight);
  context.drawImage(getPrologueRaster(panelIndex), sx, sy, sourceWidth, sourceHeight, 0, 0, frame.width, frame.height);

  // Aucun tracé noir arbitraire en surimpression : les rasters, le lent recadrage
  // et les braises portent seuls l’animation pour éviter des lignes incohérentes.
  drawPrologueEmbers(context, panelIndex, time, reducedFlicker);

  const flicker = reducedFlicker ? 0.025 : noise(Math.floor(time * 12) + panelIndex * 31) * 0.075;
  const fadeIn = clampNumber(time / 0.32, 0, 1);
  const fadeOut = clampNumber((duration - time) / 0.24, 0, 1);
  const darkness = Math.max(flicker, 1 - Math.min(fadeIn, fadeOut));
  if (darkness > 0) px(context, `rgba(0, 0, 0, ${darkness.toFixed(3)})`, 0, 0, frame.width, frame.height);
}
