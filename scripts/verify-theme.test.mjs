#!/usr/bin/env node
/**
 * verify-theme.test.mjs — regresión del form-gate Y del gate de contraste
 * translúcido (THEMING.md §6): el gate no tenía guarda de regresión, así
 * que un cambio que rompiera verify-theme.mjs podía pasar `npm test` en
 * silencio. Corre las fixtures de proof/skins/ contra el binario real
 * (spawn, no import) y afirma el exit code que documentan THEMING.md §6 y
 * los comentarios de cada fixture:
 *
 *   - broken-skin.css         → 3 tokens mal formados → exit 1 (FAIL)
 *   - valid-partial-skin.css  → skin parcial bien formado → exit 0 (PASS)
 *   - glass-broken-skin.css   → --surface translúcido oscuro compuesto
 *                               sobre --bg claro rompe AA en varios pares
 *                               reales del tema light → exit 1 (FAIL)
 *   - brutalist-skin.css      → 2º flavor de marca (L1, sin translucidez)
 *                               → exit 0 (PASS)
 *   - glass-skin.css          → 3er flavor de marca (L1, superficies
 *                               translúcidas + --surface-backdrop, --bg
 *                               opaco) → exit 0 (PASS)
 *   - effect-broken-skin.css  → --border-style/--blur-sm/--surface-backdrop
 *                               mal formados (grupo `effect`) → exit 1 (FAIL)
 *
 * Cero deps: child_process.spawnSync, mismo estilo que layer-guard.test.mjs.
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = join(root, 'scripts/verify-theme.mjs');

function run(skin) {
  const { status } = spawnSync(process.execPath, [bin, join(root, 'proof/skins', skin)], {
    encoding: 'utf8',
  });
  return status;
}

const cases = [
  { skin: 'broken-skin.css', expect: 1, why: '3 tokens mal formados debe fallar el gate' },
  { skin: 'valid-partial-skin.css', expect: 0, why: 'skin parcial bien formado debe pasar el gate' },
  { skin: 'glass-broken-skin.css', expect: 1, why: 'superficie translúcida compuesta sobre --bg rompe AA — debe fallar el gate' },
  { skin: 'brutalist-skin.css', expect: 0, why: '2º flavor de marca (L1) debe pasar el gate' },
  { skin: 'glass-skin.css', expect: 0, why: '3er flavor de marca (L1, translúcido, --bg opaco) debe pasar el gate' },
  { skin: 'effect-broken-skin.css', expect: 1, why: 'border-style/blur-sm/surface-backdrop mal formados debe fallar el gate' },
];

let failures = 0;
for (const { skin, expect, why } of cases) {
  const status = run(skin);
  if (status === expect) {
    console.log(`PASS — ${skin}: exit ${status} (${why})`);
  } else {
    failures++;
    console.error(`FAIL — ${skin}: exit ${status}, esperaba ${expect} (${why})`);
  }
}

if (failures > 0) {
  console.error(`verify-theme.test: ${failures} fixture(s) fuera de contrato`);
  process.exit(1);
}

// Probar las dos opciones contra el CLI real. Un pase sólo con las cinco
// recetas no detectaría un umbral ignorado ni una regla high descartada.
const dir = mkdtempSync(join(tmpdir(), 'milpa-theme-'));
try {
  const css = join(dir, 'test.css');
  const recipe = join(dir, 'test.json');
  const cli = (status, ...args) => {
    const result = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
    assert.equal(result.status, status, [args.join(' '), result.stdout, result.stderr].join('\n'));
    return result.stdout + result.stderr;
  };
  for (const [name, value, minimum] of [
    ['text', '#666666', 7], ['text-muted', '#666666', 5.5], ['border-strong', '#838383', 4.5],
  ]) {
    writeFileSync(css, `[data-theme="light"] { --${name}: ${value}; }`);
    cli(0, '--contrast=standard', css);
    const high = cli(1, '--contrast=high', css);
    assert.ok(high.includes('mín. ' + minimum + ')'));
    assert.equal(cli(1, css, '--high-contrast'), high);
  }
  writeFileSync(css, '@layer milpa.tokens { [data-theme="dark"][data-contrast="high"] { --text: #151515; } }');
  cli(0, css);
  assert.match(cli(1, '--high-contrast', css), /dark · high/);
  writeFileSync(css, ':root { --bg: #000000aa; }');
  assert.match(cli(1, css), /opaco/);
  writeFileSync(recipe, '{"contrast":"high","palette":{"accentHue":55}}');
  assert.match(cli(0, recipe), /light · high/);
  writeFileSync(recipe, '{"palette":{"accentHue":361}}');
  assert.match(cli(1, recipe), /accentHue/);
  cli(2, '--contrast=aaa');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('verify-theme.test: ALL PASS');
