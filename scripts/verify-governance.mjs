#!/usr/bin/env node
/**
 * verify-governance.mjs — quality gate estructural (complementa verify-contrast.mjs).
 * Verifica que el CSS publicado respete el molde (DESIGN §6 + header de
 * milpa-primitives.css) y que cada contrato sea JSON válido y coherente.
 * Sin dependencias. Sale con código 1 si algo falla → test de CI.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { contractTokens } from './contract-tokens.mjs';
import { LAYER_ORDER } from './contrast-pairs.mjs';
import { firstUnlayeredRule } from './layer-guard.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS_FILES = ['primitives/milpa-primitives.css', 'components/milpa-components.css', 'artifacts/milpa-artifacts.css', 'layouts/milpa-layouts.css'];
const CONTRACT_DIRS = ['primitives', 'components', 'artifacts', 'layouts'];

// Regla @layer: todo CSS publicado declara el orden canónico completo y envuelve
// sus reglas en su propia capa (THEMING.md). dist/ lo garantiza el generador+drift.
const LAYERED = {
  'motion/milpa-motion.css': 'milpa.motion',
  'primitives/milpa-primitives.css': 'milpa.primitives',
  'components/milpa-components.css': 'milpa.components',
  'artifacts/milpa-artifacts.css': 'milpa.artifacts',
  'layouts/milpa-layouts.css': 'milpa.layouts',
};

let fails = 0;
const fail = (msg) => { fails++; console.log(`  FAIL ${msg}`); };
const pass = (msg) => console.log(`  PASS ${msg}`);

// tokens definidos (la fuente CSS consumible)
const tokensCss = readFileSync(join(root, 'dist/milpa-tokens.css'), 'utf8');
const defined = new Set([...tokensCss.matchAll(/--([\w-]+)\s*:/g)].map((m) => m[1]));

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

for (const file of CSS_FILES) {
  const raw = readFileSync(join(root, file), 'utf8');
  const css = stripComments(raw);
  console.log(`\n${file}`);

  // llaves balanceadas (sanidad de sintaxis)
  const open = (css.match(/{/g) || []).length, close = (css.match(/}/g) || []).length;
  open === close ? pass(`llaves balanceadas (${open})`) : fail(`llaves desbalanceadas ${open}/${close}`);

  // token-purity: sin colores literales
  const hex = css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g);
  hex ? fail(`color literal: ${[...new Set(hex)].join(', ')}`) : pass('sin hex/rgb/hsl literales');

  // sin rampas primitivas (los componentes consumen SOLO semánticos)
  const ramp = css.match(/var\(--(?:tierra|oro|olivo|cielo|success|warning|danger)-\d+/g);
  ramp ? fail(`token de rampa primitiva: ${[...new Set(ramp)].join(', ')}`) : pass('sin rampas primitivas');

  // sin !important ni z-index crudo ni duraciones hardcodeadas
  css.includes('!important') ? fail('usa !important') : pass('sin !important');
  const zRaw = css.match(/z-index:\s*-?\d+/g);
  zRaw ? fail(`z-index crudo: ${[...new Set(zRaw)].join(', ')}`) : pass('z-index solo por tokens');
  const durRaw = css.match(/(?:animation|transition)[^;{]*\b\d+(?:\.\d+)?m?s\b/g);
  durRaw ? fail(`duración hardcodeada: ${[...new Set(durRaw)].join(' | ')}`) : pass('motion solo por tokens');

  const rawGeometry = css.match(/\bborder[\w-]*\s*:\s*[^;{}]*?\b\d+(?:\.\d+)?px\b|\bborder[\w-]*radius\s*:[^;{}]*?\b\d+(?:\.\d+)?(?:rem|em|%)\b/g);
  if (rawGeometry) fail(`geometría literal: ${rawGeometry.join(', ')}`);
  if (!css.includes('[hidden] { display: none; }')) fail('falta el guard de visibilidad');

  // toda var() usada existe (en tokens, definida localmente, o privada --_)
  const local = new Set([...css.matchAll(/--([\w-]+)\s*:/g)].map((m) => m[1]));
  const missing = new Set();
  for (const m of css.matchAll(/var\(--([\w-]+)/g)) {
    const t = m[1];
    if (!defined.has(t) && !local.has(t) && !t.startsWith('_')) missing.add(t);
  }
  missing.size ? fail(`var() inexistentes: ${[...missing].join(', ')}`) : pass('todas las var() existen');
}

// @layer: declaración canónica + wrap propio en cada CSS publicado
const motion = JSON.parse(readFileSync(join(root, 'motion/contract.json'), 'utf8'));
const published = Object.keys(LAYERED).map(file => stripComments(readFileSync(join(root, file), 'utf8'))).join('\n');
const keyframes = new Set([...published.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)].map(m => m[1]));
console.log('\n@layer');
for (const [file, layer] of Object.entries(LAYERED)) {
  const raw = readFileSync(join(root, file), 'utf8');
  if (/@import|url\s*\(/i.test(raw)) fail(`${file}: dependencia no admitida por live-web`);
  if (layer === 'milpa.motion') {
    const css = stripComments(raw);
    const outside = css.replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
    if (/!\s*important/i.test(outside)) fail(`${file}: !important fuera de reduced-motion`);
    for (const [name, pattern] of Object.entries(motion.patterns)) {
      if (!pattern.reducedMotion) fail(`motion.${name}: falta reducedMotion`);
      if (pattern.keyframes && !keyframes.has(pattern.keyframes)) fail(`motion.${name}: faltan keyframes`);
      for (const key of ['duration', 'easing', 'distance', 'delay']) {
        if (pattern[key] && !defined.has(pattern[key].slice(2))) fail(`motion.${name}: token desconocido ${pattern[key]}`);
      }
    }
  }
  raw.includes(LAYER_ORDER) ? pass(`${file}: declara el orden canónico`) : fail(`${file}: falta la declaración @layer canónica`);
  const leftover = firstUnlayeredRule(raw, layer);
  leftover === '' ? pass(`${file}: toda regla vive dentro de @layer ${layer}`)
                  : fail(`${file}: regla FUERA de @layer ${layer} → ${leftover.slice(0, 80)}…`);
}

// contratos: JSON válido + campos requeridos + tokens declarados existentes
const schema = JSON.parse(readFileSync(join(root, 'lat/schemas/component-contract.v1.json'), 'utf8'));
const names = new Set();
const guidance = value => [value].flat().some(item => typeof item === 'string' && item.trim());
let nContracts = 0;
for (const dir of CONTRACT_DIRS) {
  const css = stripComments(readFileSync(join(root, dir, `milpa-${dir}.css`), 'utf8'));
  for (const f of readdirSync(join(root, dir)).filter((f) => f.endsWith('.contract.json'))) {
    nContracts++;
    const path = `${dir}/${f}`;
    let c;
    try { c = JSON.parse(readFileSync(join(root, dir, f), 'utf8')); }
    catch (e) { fail(`${path}: JSON inválido — ${e.message}`); continue; }
    const missing = schema.required.filter((k) => !(k in c));
    if (missing.length) { fail(`${path}: faltan campos ${missing.join(', ')}`); continue; }
    if (c.$schema !== schema.$id || c.layer + 's' !== dir || f !== `milpa-${c.name}.contract.json`) fail(`${path}: identidad incoherente`);
    if (names.has(c.name)) fail(`${path}: nombre duplicado`);
    names.add(c.name);
    for (const key of ['name', 'version', 'class']) {
      if (!new RegExp(schema.properties[key].pattern).test(c[key])) fail(`${path}: ${key} inválido`);
    }
    if (!guidance(c.a11y?.keyboard) || !guidance(c.a11y?.aria) || !guidance(c.motion?.reducedMotion)) fail(`${path}: faltan instrucciones de teclado, ARIA o movimiento reducido`);
    const patterns = c.motion?.patterns;
    if (!Array.isArray(patterns) || new Set(patterns).size !== patterns.length) fail(`${path}: lista de motion.patterns inválida`);
    else for (const name of patterns) {
      if (!Object.hasOwn(motion.patterns, name)) fail(`${path}: motion.patterns desconocido ${name}`);
    }
    if (!c.examples?.length || !c.examples.every(e => e.title && e.html?.includes(c.class))) fail(`${path}: ejemplo incompleto`);
    if (!Array.isArray(c.tokens)) { fail(`${path}: tokens debe ser una lista`); continue; }
    if (new Set(c.tokens).size !== c.tokens.length) fail(`${path}: tokens repetidos`);
    const refs = contractTokens(css, c.class, defined);
    if (!refs.size) fail(`${path}: familia sin reglas con tokens`);
    if ([...refs].some(t => t.startsWith('--dur-')) && !patterns?.length) {
      fail(`${path}: usa tiempos de animación sin declarar motion.patterns`);
    }
    const absent = [...refs].filter(t => !c.tokens.includes(t));
    const extra = c.tokens.filter(t => !refs.has(t));
    if (absent.length) fail(`${path}: tokens sin declarar ${absent.join(', ')}`);
    if (extra.length) fail(`${path}: tokens no consumidos ${extra.join(', ')}`);
  }
}
console.log(`\ncontratos: ${nContracts} revisados`);

console.log(`\n${fails === 0 ? 'ALL PASS ✓  (governance)' : `${fails} FAILURES (governance)`}`);
process.exit(fails === 0 ? 0 : 1);
