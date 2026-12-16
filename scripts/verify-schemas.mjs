#!/usr/bin/env node
/** Validación opcional con JSON Schema 2020-12. Acepta un paquete anterior extraído. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const Ajv = createRequire(import.meta.url)('ajv/dist/2020');
const ajv = new Ajv({ strict: true, allErrors: true });
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const schema = name => ajv.compile(read(join(root, 'lat/schemas', name + '.v1.json')));
const component = schema('component-contract');
const theme = schema('safe-theme-morph');

function checkPieces(dir, current) {
  let count = 0;
  let rejected = 0;
  for (const layer of ['primitives', 'components', 'layouts', 'artifacts']) {
    for (const file of readdirSync(join(dir, layer)).filter(f => f.endsWith('.contract.json'))) {
      const spec = read(join(dir, layer, file));
      assert.ok(component(spec), file + ' · ' + ajv.errorsText(component.errors));
      count++;
      if (!current) continue;
      assert.ok(Array.isArray(spec.motion.patterns), file);
      for (const change of [
        obj => { delete obj.a11y.keyboard; },
        obj => { delete obj.a11y.aria; },
        obj => { delete obj.motion.reducedMotion; },
        obj => { obj.composes = ['badge (aviso)']; },
      ]) {
        const invalid = structuredClone(spec);
        change(invalid);
        assert.equal(component(invalid), false, file);
        rejected++;
      }
    }
  }
  assert.ok(count > 0);
  const pkg = read(join(dir, 'package.json'));
  console.log(pkg.name + '@' + pkg.version + ' · ' + count + ' contratos válidos · ' + rejected + ' controles negativos');
}

checkPieces(root, true);
if (process.argv[2]) checkPieces(resolve(process.argv[2]), false);
const vectors = read(join(root, 'dist/theme-reference.json'));
for (const { id, spec } of vectors) assert.ok(theme(spec), id + ' · ' + ajv.errorsText(theme.errors));
for (const partial of [{}, { palette: { accentHue: 0.5 } }, { chrome: { reducedMotion: true } }]) {
  assert.ok(theme(partial), ajv.errorsText(theme.errors));
}
for (const invalid of [
  { palette: { accentHue: '1' } }, { palette: { accentHue: 361 } }, { geometry: { css: '' } },
  { density: 'high' }, { rawCss: 'css' }, { chrome: { reducedMotion: 1 } },
]) assert.equal(theme(invalid), false);
console.log('SafeThemeMorph · ' + vectors.length + ' casos de paridad, entradas parciales y controles negativos · PASS');
