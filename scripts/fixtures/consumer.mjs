/** Consumer exercise. Run in an empty directory against the extracted package. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import preset from '@milpa/design/tailwind';
import { animateMorph, reducedMotionFor, reorderKeyed } from '@milpa/design/motion';
import { applyMorph, morphCss, morphTokens, normalizeMorph } from '@milpa/design/theme-morph';

const require = createRequire(import.meta.url);
const pkg = require('@milpa/design/package.json');
const json = path => require('@milpa/design/' + path);
const text = path => readFileSync(require.resolve(path), 'utf8');
assert.deepEqual(require('@milpa/design/tailwind'), preset);
assert.deepEqual(preset.darkMode, ['selector', '[data-theme="dark"]']);
assert.equal(text('@milpa/design'), text('@milpa/design/css'));
for (const bundle of ['css', 'motion.css', 'primitives.css', 'components.css', 'artifacts.css', 'layouts.css']) {
  assert.match(text('@milpa/design/' + bundle), /@layer milpa\.tokens,/);
}
assert.equal(animateMorph(null, () => 17), 17);
assert.equal(reorderKeyed(null, null), false);
assert.equal(reducedMotionFor(null), false);
assert.equal(typeof applyMorph, 'function');
const motion = json('motion/contract');
assert.equal(motion.version, pkg.version);
const catalog = json('catalog');
const schema = json('schemas/component-contract.v1.json');
for (const entry of catalog) {
  const contract = json(entry.path);
  assert.equal(contract.$schema, schema.$id);
  assert.equal(contract.name, entry.name);
  assert.equal(contract.summary, entry.summary);
  assert.deepEqual(contract.composes ?? [], entry.composes);
  for (const child of entry.composes) assert.ok(catalog.some(c => c.name === child));
  for (const id of entry.motion) assert.ok(Object.hasOwn(motion.patterns, id), id);
}
const theme = json('theme');
const vectors = json('theme-reference');
assert.equal(pkg.exports['./theme-reference'], './' + theme.safeThemeMorph.derivation.vectors);
assert.equal(vectors.length, 4 * theme.safeThemeMorph.recipes.length + 1);
assert.equal(new Set(vectors.map(entry => entry.id)).size, vectors.length);
for (const { spec, tokens } of vectors) assert.deepEqual(morphTokens(spec), tokens);
assert.ok(json('tokens').theme.dark);
assert.equal(json('schemas/safe-theme-morph.v1.json').$id, theme.safeThemeMorph.schema);
for (const { id, spec } of theme.safeThemeMorph.recipes) {
  const recipe = json('skins/' + id + '.json');
  assert.deepEqual(normalizeMorph(recipe), spec);
  assert.ok(morphTokens(recipe)['--on-secondary']);
  assert.match(morphCss(recipe), /^@layer milpa\.tokens/);
}
for (const example of ['words/status-label', 'words/training-session', 'words/membership-summary', 'screens/training', 'screens/membership']) {
  assert.ok(json('examples/' + example + '.json').name, example);
}
console.log(pkg.name + '@' + pkg.version + ' · ' + catalog.length + ' contratos, CSS, Tailwind ESM/CommonJS, temas, ejemplos y movimiento · PASS');
