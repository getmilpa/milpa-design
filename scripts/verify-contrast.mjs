#!/usr/bin/env node
/**
 * verify-contrast.mjs — quality gate: comprueba WCAG AA de todos los pares texto/UI del sistema,
 * leyendo los valores reales de tokens/milpa-tokens.json (DTCG). Sin dependencias.
 * Sale con código 1 si algún par falla → sirve como test de CI.
 */
import { luminance, parseColor, ratio } from '../tokens/color.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tok = JSON.parse(readFileSync(join(root, 'tokens/milpa-tokens.json'), 'utf8'));

// --- resolver DTCG: theme.<t>.<role> = "{color.ramp.step}" -> hex primitivo ---
const prim = (ref) => {
  const m = /^\{color\.([a-z]+)\.(\d+)\}$/.exec(ref);
  if (!m) throw new Error(`ref no soportada: ${ref}`);
  return tok.color[m[1]][m[2]].$value;
};
const role = (theme, name) => prim(tok.theme[theme][name].$value);

// --- WCAG ---
const CR = (f, b) => ratio(luminance(parseColor(f)), luminance(parseColor(b)));

// [ fg-role, bg-role, min, themes? ]  (bg-role resuelto desde el mismo tema)
// Los pares viven en contrast-pairs.mjs — datos compartidos con theme.contract.json.
import { PAIRS } from './contrast-pairs.mjs';

let fails = 0, n = 0;
for (const theme of ['dark', 'light']) {
  for (const [fg, bg, min, themes] of PAIRS) {
    if (themes && !themes.includes(theme)) continue;
    const c = CR(role(theme, fg), role(theme, bg));
    const ok = c >= min; n++; if (!ok) fails++;
    console.log(`  [${theme[0].toUpperCase()}] ${ok ? 'PASS' : 'FAIL'} ${c.toFixed(2)} (>=${min})  ${fg} / ${bg}`);
  }
}
console.log(`\n${fails === 0 ? `ALL PASS ✓  (${n} checks)` : `${fails} FAILURES / ${n}`}`);
process.exit(fails === 0 ? 0 : 1);
