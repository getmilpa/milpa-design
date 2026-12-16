#!/usr/bin/env node
/** Ejecuta el builder del consumidor sin modificar su árbol de trabajo. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = data => createHash('sha256').update(data).digest('hex');
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const parity = process.argv.includes('--require-theme-parity');
const args = process.argv.slice(2).filter(arg => arg !== '--require-theme-parity');
if (args.length > 2 || args.some(arg => arg.startsWith('--'))) {
  throw new Error('Uso · npm run verify:live-web -- [live-web] [design] [--require-theme-parity]');
}
const web = resolve(args[0] ?? join(root, '../getmilpa-live-web'));
const source = resolve(args[1] ?? root);
const tmp = mkdtempSync(join(tmpdir(), 'milpa-live-web-'));
const builder = join(tmp, 'scripts/build-component-styles.php');
const output = join(tmp, 'resources/design');
const read = file => readFileSync(file, 'utf8');
const php = (...args) => execFileSync('php', args, { encoding: 'utf8' });

try {
  mkdirSync(dirname(builder));
  mkdirSync(output, { recursive: true });
  copyFileSync(join(web, 'scripts/build-component-styles.php'), builder);
  const bundle = join(output, 'milpa-components.css');
  const metadata = join(output, 'milpa-components.source.json');
  php(builder, source);
  const [css, manifest] = [read(bundle), read(metadata)];
  php(builder, source);
  php(builder, source, '--check');
  assert.ok(css === read(bundle) && manifest === read(metadata), 'El resultado del builder cambió');
  const { name, version } = JSON.parse(read(join(source, 'package.json')));
  const provenance = JSON.parse(manifest);
  assert.equal(provenance.version, version);
  assert.equal(provenance.package, name);
  assert.equal(Object.keys(provenance.sha256).length, 5);
  for (const [path, expected] of Object.entries(provenance.sha256)) {
    assert.equal(sha(read(join(source, path))), expected, path);
  }
  console.log('live-web · ' + name + '@' + version + ' · SHA-256 ' + sha(css));

  const morph = join(web, 'vendor/milpa/live/src/Theme/SafeThemeMorph.php');
  if (!existsSync(morph)) {
    if (parity) throw new Error('Falta vendor/milpa/live para comparar los temas');
    console.warn('El builder pasó. Sin vendor/milpa/live se omite la comparación PHP de recetas.');
  } else {
    const path = join(source, 'dist/theme-reference.json');
    const cases = JSON.parse(read(path));
    const responses = JSON.parse(php('-r', String.raw`
      require $argv[1];
      $cases = json_decode(file_get_contents($argv[2]), true, 512, JSON_THROW_ON_ERROR);
      $responses = [];
      foreach ($cases as $case) {
          $m = Milpa\Live\Theme\SafeThemeMorph::fromArray($case['spec']);
          $responses[] = [$m->toArray(), $m->tokens()];
      }
      echo json_encode($responses, JSON_THROW_ON_ERROR);
    `, morph, path));
    assert.ok(cases.length > 0);
    assert.equal(responses.length, cases.length);
    const missing = new Set();
    const differences = new Map();
    for (const [i, { id, spec, tokens: reference }] of cases.entries()) {
      const [canonical, tokens] = responses[i];
      assert.deepEqual(canonical, spec, id);
      for (const key of ['--space-1', '--space-2', '--space-3', '--space-4', '--space-5', '--space-6', '--space-8']) {
        assert.equal(tokens[key], reference[key], key);
      }
      for (const [key, value] of Object.entries(reference)) {
        if (!Object.hasOwn(tokens, key)) missing.add(key);
        else if (tokens[key] !== value && !differences.has(key)) {
          differences.set(key, { id, token: key, design: value, php: tokens[key] });
        }
      }
    }
    console.log('SafeThemeMorph aceptó ' + cases.length + ' especificaciones. Ritmo compartido verificado.');
    console.log('Paridad de tokens · ' + missing.size + ' ausentes · ' + differences.size + ' con valores distintos');
    if (missing.size) console.log('Ausentes en este PHP · ' + [...missing].sort().join(' '));
    if (differences.size) console.log('Valores distintos · ' + [...differences.keys()].sort().join(' '));
    if (parity && (missing.size || differences.size)) {
      if (differences.size) console.table([...differences.values()]);
      throw new Error('SafeThemeMorph aún difiere de dist/theme-reference.json');
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
