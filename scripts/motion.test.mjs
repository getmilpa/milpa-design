/** Comprueba la API opcional sin DOM. La interpolación real se prueba en verify-proof.mjs. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { animateMorph, motion, prefersReducedMotion, reducedMotionFor } from '../motion/milpa-motion.js';
import { morphTokens } from '../tokens/theme-morph.mjs';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const source = json('tokens/milpa-tokens.json');
const contract = json('motion/contract.json');
for (const group of ['duration', 'stagger', 'rise']) {
  const base = group === 'rise' ? 1 : 1000;
  const unit = group === 'rise' ? 'px' : 'ms';
  assert.deepEqual(Object.keys(motion[group]), Object.keys(source[group]));
  for (const [name, value] of Object.entries(motion[group])) {
    assert.equal(value * base + unit, source[group][name].$value, group + '.' + name);
  }
}
for (const [name, curve] of Object.entries(motion.easeCSS)) {
  assert.deepEqual(curve, source.easing[name].$value);
}
const reduced = morphTokens({ chrome: { reducedMotion: true } });
for (const [id, pattern] of Object.entries(contract.patterns)) {
  assert.equal(reduced[pattern.duration], '0ms', id);
  if (pattern.delay) assert.equal(reduced[pattern.delay], '0ms', id);
  assert.ok(pattern.reducedMotion && pattern.trigger, id);
}
const index = json('dist/component-catalog.json');
for (const entry of index) {
  assert.deepEqual(entry.motion, json(entry.path).motion.patterns);
}
assert.deepEqual(new Set(index.flatMap(entry => entry.motion)), new Set(Object.keys(contract.patterns)));

assert.equal(prefersReducedMotion, false);
assert.equal(reducedMotionFor(null), false);
assert.equal(reducedMotionFor({ closest: () => ({}) }), true);
assert.equal(reducedMotionFor({ ownerDocument: { defaultView: { matchMedia: () => ({ matches: true }) } } }), true);
for (const root of [null, {}, [], [null], { ownerDocument: { defaultView: {} } }]) {
  let calls = 0;
  assert.equal(animateMorph(root, () => ++calls), 1);
  assert.equal(calls, 1);
  assert.throws(() => animateMorph(root, () => { throw new Error('mutate'); }), /mutate/);
}
console.log('motion: PASS · ' + Object.keys(contract.patterns).length + ' patrones · tokens, catálogo, SSR y modo reducido');
