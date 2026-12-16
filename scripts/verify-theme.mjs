#!/usr/bin/env node
/**
 * Verifica un skin L1 parcial (CSS literal), una receta SafeThemeMorph (JSON)
 * o, sin ruta, las cinco recetas publicadas. Siempre en ambos modos.
 * npm run verify:theme -- [--contrast=standard|high] [skin.css|receta.json]
 */
import { readFileSync } from 'node:fs';
import { morphTokens, normalizeMorph } from '../tokens/theme-morph.mjs';
import { checkContrast, checkForm } from './theme-check.mjs';

const json = url => JSON.parse(readFileSync(url, 'utf8'));
const contract = json(new URL('../theme.contract.json', import.meta.url));
const dtcg = json(new URL('../tokens/milpa-tokens.json', import.meta.url));
let contrast, file;
for (const arg of process.argv.slice(2)) {
  if (arg === '--high-contrast') contrast = 'high';
  else if (/^--contrast=(standard|high)$/.test(arg)) contrast = arg.split('=')[1];
  else if (!file && !arg.startsWith('-')) file = arg;
  else {
    console.error('uso: node scripts/verify-theme.mjs [--high-contrast | --contrast=standard|high] [skin.css | receta.json]');
    process.exit(2);
  }
}

function defaults(mode, level) {
  if (level === 'high') return morphTokens({ mode, contrast: level });
  const result = {};
  for (const [name, token] of Object.entries(dtcg.theme[mode])) {
    if (name.startsWith('$')) continue;
    const [, ramp, step] = /^\{color\.([a-z]+)\.(\d+)\}$/.exec(token.$value);
    result['--' + name] = dtcg.color[ramp][step].$value;
  }
  return result;
}

// Lee bloques de tokens dentro o fuera de @layer, no reglas de componentes.
// Modelo L1: defaults < :root < modo < override explícito de contraste.
function parseSkin(css, mode, level) {
  const buckets = [{}, {}, {}, {}];
  const attr = (selector, key) => selector.match(new RegExp(`\\[data-${key}=["']?([a-z]+)["']?\\]`))?.[1];
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const selector of selectors.split(',')) {
      const theme = attr(selector, 'theme'), contrast = attr(selector, 'contrast');
      if (!theme && !contrast && !selector.includes(':root')) continue;
      if ((theme && theme !== mode) || (contrast && contrast !== level)) continue;
      const bucket = buckets[(theme ? 1 : 0) + (contrast ? 2 : 0)];
      for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]*)/g)) {
        bucket[name] = value.trim();
      }
    }
  }
  return Object.assign({}, ...buckets);
}

const { pairs, morphPairs } = contract.contrast;
const extended = [...pairs, ...morphPairs];
let total = 0, fails = 0;
function verify(name, spec, css) {
  const level = contrast ?? spec?.contrast ?? 'standard';
  for (const mode of contract.contrast.themes) {
    const label = `${name} · ${mode} · ${level}`;
    const input = spec ? morphTokens({ ...spec, mode, contrast: level }) : parseSkin(css, mode, level);
    const tokens = spec ? input : { ...defaults(mode, level), ...input };
    const checks = spec || level === 'high' ? extended : pairs;
    const { count, errors } = checkContrast(tokens, checks, mode, level);
    errors.push(...checkForm(input, contract));
    if (spec) {
      for (const key of contract.requiredTokens.color) {
        if (!input[key]) errors.push(`Falta ${key} en el morph`);
      }
    }
    total += count;
    fails += errors.length;
    console.log(`${errors.length ? 'FAIL' : 'PASS'}  ${label} · ${count} pares`);
    for (const message of errors) console.error('  ' + message);
  }
}

try {
  if (!file) {
    for (const { name, spec } of contract.safeThemeMorph.recipes) verify(name, normalizeMorph(spec));
  } else if (/\.json$/i.test(file)) {
    verify(file, normalizeMorph(json(file)));
  } else {
    verify(file, null, readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
  }
} catch (error) {
  console.error(error.message);
  process.exit(error.code === 'ENOENT' ? 2 : 1);
}
console.log(fails ? `${fails} FAILURES` : `ALL PASS ✓  (${total} checks de contraste)`);
process.exitCode = fails ? 1 : 0;
