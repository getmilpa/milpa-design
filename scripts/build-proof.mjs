#!/usr/bin/env node
/** Un HTML autocontenido para revisar el proof sin red ni servidor local. */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const proof = join(root, 'proof');
const out = join(root, 'build/dynamic-ui-v2.html');
const text = path => readFileSync(path, 'utf8');
const read = path => text(resolve(proof, path));
const uri = (mime, path) => 'data:' + mime + ';base64,' + readFileSync(resolve(proof, path)).toString('base64');
const serialize = data => JSON.stringify(data).replaceAll('<', '\\u003c');

// Mantener los módulos separados y compartir una sola instancia por archivo.
// Los módulos data: necesitan identificadores absolutos en el import map.
const imports = {};
function register(file) {
  const id = 'milpa-proof/' + relative(root, file).replaceAll('\\', '/');
  if (Object.hasOwn(imports, id)) return id;
  imports[id] = '';
  const source = text(file).replace(/\bfrom (['"])(\.\.?\/[^'"]+)\1/g, (_, quote, ref) =>
    'from ' + JSON.stringify(register(resolve(dirname(file), ref))));
  imports[id] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  return id;
}

const catalog = JSON.parse(read('../dist/component-catalog.json'));
const files = {
  '../dist/component-catalog.json': catalog,
  '../motion/contract.json': JSON.parse(read('../motion/contract.json')),
  '../theme.contract.json': JSON.parse(read('../theme.contract.json')),
};
for (const entry of catalog) files['../' + entry.path] = JSON.parse(read('../' + entry.path));
for (const mode of ['dark', 'light']) {
  const path = '../logo/wordmark/milpa-wordmark-color-' + mode + '.svg';
  files[path] = uri('image/svg+xml', path);
}

const html = read('dynamic-ui-v2.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => {
    const css = read(path).replace(/url\("(.+?\.woff2)"\)/g, (_, font) => 'url("' + uri('font/woff2', font) + '")');
    return '<style>\n' + css + '\n</style>';
  })
  .replace(/(href|src)="(\.\.\/logo\/[^"]+\.svg)"/g, (_, attr, path) => attr + '="' + uri('image/svg+xml', path) + '"')
  .replace(/<script type="module" src="([^"]+)"><\/script>/, (_, path) => {
    const main = register(resolve(proof, path));
    return [
      '<script type="application/json" id="milpa-files">' + serialize(files) + '</script>',
      '<script type="importmap">' + serialize({ imports }) + '</script>',
      '<script type="module">import "' + main + '"</script>',
      '<script type="text/plain" id="font-license">' + read('fonts/OFL.txt') + '</script>',
      '<script type="text/plain" id="milpa-license">' + read('../LICENSE') + '</script>',
    ].join('\n');
  });

mkdirSync(dirname(out), { recursive: true });
// Las comprobaciones en distintos motores pueden construir el mismo archivo en paralelo.
const temp = out + '.' + process.pid + '.tmp';
writeFileSync(temp, html);
renameSync(temp, out);
console.log(relative(root, out), Buffer.byteLength(html), 'bytes');
