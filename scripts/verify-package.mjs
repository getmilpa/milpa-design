#!/usr/bin/env node
/** Empaqueta localmente y comprueba el contenido que recibirá el consumidor. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const target = join(root, 'build');
const app = mkdtempSync(join(tmpdir(), 'milpa-consumer-'));
try {
  mkdirSync(target, { recursive: true });
  const args = ['pack', '--pack-destination', target, '--ignore-scripts', '--json'];
  const [pack] = JSON.parse(process.env.npm_execpath
    ? execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: root, encoding: 'utf8' })
    : execFileSync('npm', args, { cwd: root, encoding: 'utf8' }));
  for (const { path } of pack.files) {
    assert.doesNotMatch(path, /(^|\/)(?:\.|node_modules\/|scripts\/|build\/|proof\/)/);
  }
  const dir = join(app, 'node_modules', '@milpa', 'design');
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xzf', join(target, pack.filename), '-C', dir, '--strip-components=1']);
  const entry = join(app, 'consumer.mjs');
  copyFileSync(join(root, 'scripts/fixtures/consumer.mjs'), entry);
  execFileSync(process.execPath, [entry], { cwd: app, stdio: 'inherit' });
  console.log('build/' + pack.filename + ' · ' + pack.entryCount + ' archivos · ' + pack.size + ' bytes');
} finally {
  rmSync(app, { recursive: true, force: true });
}
