/** Invariantes del contrato PHP, cobertura del espacio de color y regresión de las series. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axes, morphCss, morphTokens, normalizeMorph } from '../tokens/theme-morph.mjs';
import { linearRgb, parseColor } from '../tokens/color.mjs';
import { checkContrast } from './theme-check.mjs';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const contract = json('theme.contract.json');
const { recipes, defaults } = contract.safeThemeMorph;
assert.equal(recipes.length, 5);
assert.deepEqual(defaults, json('tokens/skins/tierra-oro.json'));
for (const { id, spec } of recipes) {
  assert.deepEqual(spec, json(`tokens/skins/${id}.json`));
  assert.match(morphCss(spec), /^@layer milpa\.tokens \{\n:root, \[data-theme="(dark|light)"\]/);
  assert.doesNotMatch(morphCss(spec), /url\s*\(|@import|!important/i);
}
assert.ok(parseColor(morphTokens(json('tokens/skins/cristal.json'))['--surface']).a < 1);
for (const spec of [
  [], null, { mode: null }, { palette: [] }, { css: 'body{}' }, { palette: { extra: true } },
  { geometry: { radius: '0;}' } }, { chrome: { reducedMotion: 1 } }, { density: 'tight' },
  { typography: { scale: 1 } }, { contrast: 'AAA' }, JSON.parse('{"__proto__":{}}'),
  ...[-1, 361, NaN, Infinity, '85', null].map(accentHue => ({ palette: { accentHue } })),
]) assert.throws(() => morphCss(spec), TypeError);

for (const [density, k] of Object.entries({ compact: 0.8, comfortable: 1, spacious: 1.25 })) {
  const t = morphTokens({ density });
  for (let i = 1; i <= 8; i++) assert.ok(Math.abs(parseFloat(t['--space-' + i]) - i * k / 4) < 1e-6);
}
for (const fontPreset of axes.typography.fontPreset) {
  for (const scale of axes.typography.scale) {
    const t = morphTokens({ typography: { fontPreset, scale } });
    for (const key of ['heading', 'body', 'mono', 'serif']) assert.ok(t['--font-' + key]);
    assert.equal(t['--text-base'], { sm: '0.92rem', md: '1rem', lg: '1.08rem' }[scale]);
  }
}
for (const navStyle of axes.chrome.navStyle) {
  const t = morphTokens({ chrome: { navStyle, reducedMotion: true } });
  assert.equal(t['--sidebar-w'], { sidebar: '16rem', rail: '4.5rem', topbar: '0rem' }[navStyle]);
  assert.equal(t['--dur-deliberate'], '0ms');
}

// Machado, Oliveira y Fernandes (2009), severidad 1 en sRGB lineal.
// https://doi.org/10.1109/TVCG.2009.113 · protanopía, deuteranopía, tritanopía.
// La distancia mínima en OKLab es un guard de regresión, no certifica percepción.
const simulations = [
  null,
  [0.152286,1.052583,-0.204868, 0.114503,0.786281,0.099216, -0.003882,-0.048116,1.051998],
  [0.367322,0.860646,-0.227968, 0.280085,0.672501,0.047413, -0.011820,0.042940,0.968881],
  [1.255528,-0.076749,-0.178779, -0.078411,0.930809,0.147602, 0.004733,0.691367,0.303900],
];
function lab(color, matrix) {
  const rgb = linearRgb(parseColor(color));
  const channel = i => matrix[i] * rgb[0] + matrix[i + 1] * rgb[1] + matrix[i + 2] * rgb[2];
  const [r, g, b] = matrix ? [0, 3, 6].map(i => Math.max(0, Math.min(1, channel(i)))) : rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function hue(value) {
  const [, a, b] = lab(value);
  return Math.atan2(b, a) * 180 / Math.PI;
}
function checkSeries(t) {
  for (const simulation of simulations) {
    const colors = Array.from({ length: 6 }, (_, i) =>
      ['', '-active'].map(suffix => lab(t['--viz-' + (i + 1) + suffix], simulation)));
    colors.forEach((pair, i) => {
      for (const other of colors.slice(0, i)) for (const v of pair) for (const w of other) {
        assert.ok(Math.hypot(...v.map((x, k) => x - w[k])) >= 0.07, 'series demasiado próximas');
      }
    });
  }
}

// El perfil high acepta 5.5 en muted para pieles de terceros. Las paletas
// que publicamos protegen también el texto pequeño con la meta de 7.
const pairs = [...contract.contrast.pairs, ...contract.contrast.morphPairs]
  .map(pair => pair.fg === '--text-muted' ? { ...pair, high: 7 } : pair);
let count = 0;
for (const mode of axes.mode) for (const contrast of axes.contrast) {
  checkSeries(morphTokens({ mode, contrast }));
  for (const accentChroma of axes.palette.accentChroma) {
    for (const neutralTint of axes.palette.neutralTint) {
      const step = process.argv.includes('--full') ? 1 : 15;
      const hues = new Set([54, 55, 85, 105, 106, 149.5, 359.99]);
      for (let h = 0; h <= 360; h += step) hues.add(h);
      for (const accentHue of hues) {
        const palette = { accentHue, accentChroma, neutralTint };
        for (const borderWeight of neutralTint === 'cool' ? ['regular', 'hairline'] : ['regular']) {
          const t = morphTokens({ mode, contrast, palette, geometry: { borderWeight } });
          const delta = Math.abs(hue(t['--secondary']) - hue(t['--success']));
          assert.ok(Math.min(delta, 360 - delta) >= 30);
          if (accentHue === 85) checkSeries(t);
          const { errors } = checkContrast(t, pairs, mode, contrast);
          assert.deepEqual(errors, [], JSON.stringify({ mode, contrast, palette, borderWeight, errors }));
          count++;
        }
      }
    }
  }
}
console.log(`theme-morph: PASS · ${count} paletas · series, forma y ejes cerrados`);
