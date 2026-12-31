#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = process.env.LEFLEAU_ROOT
  ? path.resolve(process.env.LEFLEAU_ROOT)
  : path.resolve(__dirname, '../..');
const CSS_PATH = path.join(ROOT, 'mission-1-30min/css/menu-prologue-style.css');
const css = fs.readFileSync(CSS_PATH, 'utf8');
const checks = [];

function check(name, condition, details = null) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', details });
  return Boolean(condition);
}

function near(actual, expected, tolerance = 1e-9) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}

function numberAfter(pattern, source) {
  const match = source.match(pattern);
  return match ? Number(match[1]) : NaN;
}

const canvasBlock = css.match(/\.game canvas\.webgl-canvas\s*\{([\s\S]*?)\}/);
const vignetteBlock = css.match(/\.vignette\s*\{([\s\S]*?)\}/);
check('bloc canvas WebGL présent', Boolean(canvasBlock));
check('bloc vignette présent', Boolean(vignetteBlock));
const canvas = canvasBlock ? canvasBlock[1] : '';
const vignette = vignetteBlock ? vignetteBlock[1] : '';
const filter = canvas.match(/filter:\s*contrast\(([\d.]+)\)\s*saturate\(([\d.]+)\)\s*brightness\(([\d.]+)\)/);
check('filtre canvas contrast/saturate/brightness lisible', Boolean(filter), canvas.match(/filter:[^;]+;/));
const contrast = filter ? Number(filter[1]) : NaN;
const saturation = filter ? Number(filter[2]) : NaN;
const brightness = filter ? Number(filter[3]) : NaN;
check('contraste limité à 1.02', near(contrast, 1.02), contrast);
check('saturation portée à 0.72', near(saturation, 0.72), saturation);
check('luminosité portée à 0.94', near(brightness, 0.94), brightness);

const radial = vignette.match(/radial-gradient\(ellipse at 50% 44%, transparent ([\d.]+)%, rgba\(0,0,0,([\d.]+)\) 100%\)/);
check('vignette radiale lisible', Boolean(radial), vignette);
const radialStart = radial ? Number(radial[1]) : NaN;
const radialAlpha = radial ? Number(radial[2]) : NaN;
check('centre sans vignette jusqu’à 32 %', near(radialStart, 32), radialStart);
check('bord radial limité à 0.62', near(radialAlpha, 0.62), radialAlpha);
const lateralAlphas = Array.from(vignette.matchAll(/linear-gradient\(90deg, rgba\(0,0,0,([\d.]+)\), transparent 12%, transparent 88%, rgba\(0,0,0,([\d.]+)\)\)/g));
const lateralMax = lateralAlphas.length === 1
  ? Math.max(Number(lateralAlphas[0][1]), Number(lateralAlphas[0][2]))
  : NaN;
check('assombrissement latéral limité à 0.16', near(lateralMax, 0.16), lateralMax);

function channels(hex) {
  return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
}

function applyFilter(hex, values) {
  const input = channels(hex);
  const contrastRows = input.map(value => value * values.contrast + 0.5 * (1 - values.contrast));
  const afterContrast = contrastRows.map(value => Math.max(0, Math.min(1, value)));
  const luminance = 0.213 * afterContrast[0] + 0.715 * afterContrast[1] + 0.072 * afterContrast[2];
  const saturationRows = afterContrast.map(value => luminance + (value - luminance) * values.saturation);
  const afterSaturation = saturationRows.map(value => Math.max(0, Math.min(1, value)));
  const output = afterSaturation.map(value => Math.max(0, Math.min(1, value * values.brightness)));
  return {
    input,
    contrastRows,
    afterContrast,
    saturationRows,
    afterSaturation,
    output,
    bytes: output.map(value => Math.round(value * 255)),
    clamped: contrastRows.some((value, index) => value !== afterContrast[index]) || saturationRows.some((value, index) => value !== afterSaturation[index])
  };
}

const oldFilter = { contrast: 1.24, saturation: 0.52, brightness: 0.86 };
const currentFilter = { contrast, saturation, brightness };
const oldBackground = applyFilter('#050811', oldFilter);
check('contre-test: ancien filtre écrase les trois canaux du fond', oldBackground.bytes.every(value => value === 0), oldBackground);

const sampleColors = ['#050811', '#303741', '#383d46', '#454c52', '#565c60', '#646b6a', '#747875'];
const samples = sampleColors.map(hex => {
  const filtered = applyFilter(hex, currentFilter);
  const remaining = (1 - radialAlpha) * (1 - lateralMax);
  const edge = filtered.output.map(value => value * remaining);
  return { hex, ...filtered, edge, edgeBytes: edge.map(value => Math.round(value * 255)) };
});
for (const sample of samples) {
  check(`${sample.hex}: aucun canal écrêté par le filtre`, !sample.clamped && sample.output.every(value => value > 0), {
    contrastRows: sample.contrastRows,
    saturationRows: sample.saturationRows,
    output: sample.output
  });
  check(`${sample.hex}: fond et sol non nuls au pire bord de vignette`, sample.edgeBytes.every(value => value > 0), {
    edge: sample.edge,
    edgeBytes: sample.edgeBytes,
    remaining: (1 - radialAlpha) * (1 - lateralMax)
  });
}

check('filtre du prologue inchangé', css.includes('filter: contrast(1.12) saturate(0.58) brightness(0.94);'));
check('vignette du prologue inchangée', css.includes('radial-gradient(ellipse at 50% 38%, transparent 24%, rgba(0,0,0,0.72) 100%)'));
check('aucune couleur hexadécimale ajoutée au filtre ou à la vignette', !/#[0-9a-fA-F]{3,8}/.test(canvas.match(/filter:[^;]+;/)?.[0] || '') && !/#/ .test(vignette));

const passed = checks.filter(entry => entry.status === 'PASS').length;
const failed = checks.length - passed;
const report = {
  schema: 'mission-1-css-ground-20261231-v1',
  mode: failed === 0 ? 'PASS_SOFTWARE_ONLY' : 'FAIL_SOFTWARE_ONLY',
  root: '.',
  cssSha256: crypto.createHash('sha256').update(css).digest('hex'),
  realBrowser: false,
  realCssCompositor: false,
  realWebGL: false,
  gpuCapture: false,
  humanPlaytest: false,
  passed,
  failed,
  total: checks.length,
  filter: currentFilter,
  vignette: { radialStart, radialAlpha, lateralMax },
  oldBackground,
  samples,
  checks,
  limits: [
    'Calcul des fonctions CSS et inspection statique seulement.',
    'Aucun navigateur, compositeur CSS, WebGL, GPU ou playtest humain.',
    'La disparition perçue du vide et la qualité du sol restent à valider sur captures réelles.'
  ]
};
if (process.env.LEFLEAU_CSS_REPORT) {
  const reportPath = path.resolve(process.env.LEFLEAU_CSS_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ passed, failed, total: checks.length, mode: report.mode, report: process.env.LEFLEAU_CSS_REPORT || null }));
for (const entry of checks.filter(item => item.status === 'FAIL')) console.error(JSON.stringify(entry));
if (failed > 0) process.exitCode = 1;
