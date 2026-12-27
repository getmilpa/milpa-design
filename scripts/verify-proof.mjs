#!/usr/bin/env node
/**
 * Prueba opcional del DOM real. Se ejecuta sin servidor y sin tráfico externo.
 * Requiere Playwright y un navegador. Con --audit también usa axe-core.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const origin = 'http://milpa.test';
const engine = process.argv.includes('--firefox') ? 'firefox' : process.argv.includes('--webkit') ? 'webkit' : 'chromium';
const web = process.argv.find(arg => arg.startsWith('--live-web='))?.slice('--live-web='.length);
const audit = process.argv.includes('--audit');
const offline = process.argv.includes('--offline');
const proofUrl = offline ? pathToFileURL(join(root, 'build/dynamic-ui-v2.html')).href : origin + '/proof/dynamic-ui-v2.html';
if (offline) await import('./build-proof.mjs');
const browser = await require('playwright')[engine].launch();
const page = await browser.newPage({ offline, timezoneId: 'Asia/Tokyo', viewport: { width: 1366, height: 900 } });
const errors = [];
const screens = ['agenda', 'tablero', 'revista', 'galeria', 'planes', 'movimiento', 'contratos'];
const file = path => readFileSync(join(root, path), 'utf8');
const catalog = JSON.parse(file('dist/component-catalog.json'));
const recipes = JSON.parse(file('theme.contract.json')).safeThemeMorph.recipes;
const select = selector => page.locator(selector);
const click = selector => select(selector).click();
const visit = async name => {
  await page.evaluate(value => { location.hash = value; }, name);
  await select('#' + name).waitFor({ state: 'visible' });
};
async function skin(id) {
  await page.evaluate(value => document.querySelector('[data-recipe="' + value + '"]').click(), id);
  await page.evaluate(() => document.fonts.ready);
}
page.setDefaultTimeout(5000);
page.on('pageerror', err => errors.push(err.message));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
if (!offline) await page.route('**/*', async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) {
    errors.push('Solicitud externa en el proof · ' + url.origin);
    return route.abort();
  }
  const path = join(root, url.pathname);
  await route.fulfill({ path, ...(path.endsWith('.mjs') && { contentType: 'text/javascript' }) });
});

async function agenda() {
  assert.equal(await select('#days button').count(), 7);
  assert.equal(await select('#sessions').textContent(), '5');
  assert.equal(await select('#result-count').textContent(), '6 resultados · 1 cancelada');
  const unchanged = await page.evaluate(() => {
    const days = [...document.querySelectorAll('#days button')];
    const heading = document.querySelector('#period').firstChild;
    const first = days.findIndex(day => day.getAttribute('aria-pressed') === 'true');
    const neighbor = days[first === 6 ? first - 1 : first + 1];
    neighbor.click();
    const focused = document.activeElement === neighbor;
    days[first].click();
    return focused && document.activeElement === days[first] && heading.isConnected && days.every(day => day.isConnected);
  });
  assert.ok(unchanged, 'Cambiar de día conserva los botones y el encabezado de la semana');
  const week = await select('#period').textContent();
  await click('#next');
  assert.notEqual(await select('#period').textContent(), week);
  await click('#today');
  await select('#days [aria-pressed=true]').press('ArrowRight');
  assert.equal(await select('#days [aria-pressed=true]:focus').count(), 1);
  await click('[name=view][value=month]');
  assert.ok([28, 35, 42].includes(await select('#days button').count()));
  await click('#next');
  await click('#previous');
  await click('#today');
  assert.equal(await select('#days [aria-current=date][aria-pressed=true]').count(), 1);
  await click('[name=view][value=week]');

  await select('#query').fill('natacion');
  assert.equal(await select('#classes li').count(), 2);
  await click('#filter-tags button');
  await click('#available');
  assert.equal(await select('#classes li').count(), 4);
  assert.equal(await select('#result-count').textContent(), '4 resultados');
  await click('#available');
  const original = Number(await select('#attendees').textContent());
  await click('#book');
  await select('#classes button').nth(1).click();
  await page.waitForFunction(n => Number(document.querySelector('#attendees').textContent) === n + 1, original);
  assert.equal(await select('#book').textContent(), 'Entrar en espera');
  await click('#book');
  await page.waitForFunction(() => document.querySelector('#book').textContent === 'Salir de la lista');
  assert.equal(Number(await select('#attendees').textContent()), original + 1);
  // La última plaza se ocupa mientras el usuario consulta otra sesión.
  await click('#available');
  await select('#classes button[aria-label*="Dobles"]').click();
  await page.evaluate(() => {
    document.getElementById('book').click();
    const next = document.querySelector('#classes button[aria-label*="Resistencia"]');
    next.focus();
    next.click();
  });
  await select('#classes button[aria-label*="Dobles"]').waitFor({ state: 'detached' });
  assert.equal(await select('#classes button[aria-label*="Resistencia"]:focus').count(), 1);
  assert.equal(await select('#selected-title').textContent(), 'Resistencia');
  await click('#available');
  const date = await select('#days [aria-pressed=true]').getAttribute('data-date');
  await page.evaluate(() => {
    document.getElementById('book').click();
    document.getElementById('book').click();
    document.getElementById('next').click();
  });
  await page.waitForFunction(() => document.querySelector('#activity').textContent.includes('Resistencia'));
  assert.notEqual(await select('#days [aria-pressed=true]').getAttribute('data-date'), date);
  assert.equal(await select('#book-status').textContent(), '');
  await click('#today');
  assert.equal(Number(await select('#attendees').textContent()), original + 3);

  await click('#new-session');
  await select('[name=title]').fill('<b>Sesión de ejemplo</b>');
  await select('[name=time]').fill('07:00');
  await click('[form=session-form]');
  assert.ok(await select('[name=time]').evaluate(el => el.validity.customError));
  await select('[name=time]').fill('17:00');
  await click('[form=session-form]');
  assert.equal(await select('#selected-title').textContent(), '<b>Sesión de ejemplo</b>');
  assert.equal(await select('#selected-title b').count(), 0);
  assert.equal(await select('#sessions').textContent(), '6');
  assert.equal(await select('#result-count').textContent(), '7 resultados · 1 cancelada');
  assert.equal(await select('#days [aria-current=date] .mui-calendar__count').textContent(), '6 sesiones activas');
}

async function calendarBoundaries() {
  // Ya es 1 de enero tanto en Tokio como en UTC, pero la sede sigue en diciembre.
  // Fijar sólo la lectura del día en la página principal. El marco del catálogo
  // bloquea scripts y el reloj de las animaciones debe seguir avanzando.
  await page.addInitScript(() => {
    if (window === window.top) Date.now = () => Date.parse('2027-01-01T04:30:00Z');
  });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(proofUrl);
  const day = select('#days [aria-pressed=true]');
  const check = async expected => assert.equal(await day.getAttribute('data-date'), expected);
  await check('2026-12-31');
  const heading = await select('#period').textContent();
  await day.press('ArrowRight');
  await check('2027-01-01');
  assert.equal(await select('#period').textContent(), heading);
  await day.press('Home');
  await check('2026-12-28');
  await day.press('End');
  await check('2027-01-03');
  await click('[name=view][value=month]');
  await day.press('Home');
  await check('2026-12-28');
  await day.press('PageDown');
  for (let i = 0; i < 3; i++) await day.press('ArrowRight');
  await check('2027-01-31');
  await day.press('PageDown');
  await check('2027-02-28');
  assert.equal(await select('#days button').count(), 28);
  for (let i = 0; i < 12; i++) await day.press('PageDown');
  await day.press('ArrowRight');
  await check('2028-02-29');
  assert.equal(await select('#days button').count(), 35);
  await day.press('ArrowRight');
  await check('2028-03-01');
  await click('#today');
  await check('2026-12-31');
}

async function forcedColors() {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme, forcedColors: 'active', reducedMotion: 'reduce' });
    await page.waitForFunction(() => matchMedia('(forced-colors: active)').matches);
    const signals = await page.evaluate(() => {
      const css = (s, pseudo) => getComputedStyle(document.querySelector(s), pseudo);
      const progress = css('#occupancy-progress');
      const fill = css('#occupancy-progress .mui-progress__bar');
      const busy = document.querySelector('#book');
      busy.setAttribute('aria-busy', 'true');
      const ink = css('#book', '::after').backgroundColor;
      busy.setAttribute('aria-busy', 'false');
      return {
        progress: progress.outlineStyle === 'solid' && progress.backgroundColor !== fill.backgroundColor,
        selected: css('#days [aria-pressed=true]').borderStyle === 'dashed',
        action: css('#classes [aria-pressed=true]').textDecorationLine.includes('underline'),
        section: css('#nav [aria-current=page]', '::before').backgroundColor !== css('#nav').backgroundColor,
        busy: ink !== css('#book').backgroundColor && ink !== 'rgba(0, 0, 0, 0)',
        toggle: css('#motion-switch', '::before').backgroundColor !== css('#motion-switch').backgroundColor,
      };
    });
    for (const [name, visible] of Object.entries(signals)) {
      assert.ok(visible, 'Colores forzados · ' + colorScheme + ' · ' + name);
    }
  }
}

async function content() {
  await visit('tablero');
  const move = await page.evaluate(() => {
    const button = document.querySelector('#board button');
    const row = button.closest('[data-milpa-key]');
    const list = row.parentElement;
    button.click();
    return [button === document.activeElement, row.parentElement !== list,
      row.isConnected, row.getAnimations().some(anim => anim.effect.getTiming().duration === 320)];
  });
  assert.deepEqual(move, [true, true, true, true]);
  assert.equal(await select('#steps [aria-current]').textContent(), 'Prueba');
  assert.equal(await select('#board button:focus').count(), 1);
  await select('#board-tab').press('ArrowRight');
  assert.ok(await select('#table-panel').isVisible());
  assert.equal(await select('#requests tr').count(), 4);
  await select('#requests button').first().click();
  assert.equal(await select('#steps [aria-current]').textContent(), 'Inscripción');
  assert.equal(await select('#requests button:focus').getAttribute('aria-disabled'), 'true');
  assert.equal(await select('#board .mui-board__count').last().textContent(), '1');
  await select('.mui-shell__skip').press('Enter');
  assert.equal(await select('#main:focus').count(), 1);
  assert.ok(await select('#tablero').isVisible());
  await click('#reset-board');
  await visit('revista');
  await click('#helpful');
  assert.equal(await select('#helpful').getAttribute('aria-pressed'), 'true');
  await visit('galeria');
  await select('#prints select').first().selectOption('180');
  await select('#prints .mui-chip').first().click();
  await click('#saved-only');
  assert.equal(await select('#prints article:visible').count(), 1);
  await select('#prints .mui-btn:visible').click();
  assert.match(await select('#print-price').textContent(), /400 MXN/);
  await page.keyboard.press('Escape');
  await click('#saved-only');
  await visit('planes');
  await click('[name=billing][value=year]');
  await select('.mui-pricing__cta button').first().click();
  assert.match(await select('#plan-status').textContent(), /4,500 MXN al año/);
  await visit('contratos');
  assert.equal(await select('#contract-list a').count(), catalog.length);
  // El marco tiene scripts deshabilitados. Leerlo desde el documento
  // padre evita inyectar el runtime de prueba dentro del ejemplo.
  const sample = () => select('#contract-preview').evaluate(frame => {
    const doc = frame.contentDocument;
    return [doc.documentElement.dataset.theme, doc.querySelector('details')?.open,
      Boolean(doc.querySelector('details.mui-disclosure--card')), doc.scripts.length];
  });
  await select('#contract-preview').evaluate(frame => frame.contentDocument.querySelector('summary').click());
  assert.deepEqual(await sample(), ['dark', true, false, 0]);
  await click('#mode-switch');
  assert.deepEqual(await sample(), ['light', true, false, 0]);
  await click('#mode-switch');
  await select('#contract-choice').selectOption('1');
  assert.deepEqual(await sample(), ['dark', true, true, 0]);
  const search = select('#contract-search');
  for (const [query, name] of [
    ['calendario', 'calendar'], ['precios', 'pricing'], ['foro', 'thread'], ['galeria', 'media-grid'],
  ]) {
    await search.fill(query);
    assert.ok(await select('#contract-list [data-name="' + name + '"]').isVisible());
  }
  await search.fill('sinresultados');
  assert.ok(await select('#contract').isHidden());
  await search.fill('usa:badge');
  assert.deepEqual(await select('#contract-list a').allTextContents(), catalog.filter(e => e.composes.includes('badge')).map(e => e.name));
  await click('#contract-list [data-name=thread]');
  await page.waitForFunction(() => document.getElementById('contract-title').textContent === 'thread');
  await select('#contract-relations summary').first().click();
  await click('#contract-relations [data-name=byline]');
  await page.waitForFunction(() => document.getElementById('contract-title').textContent === 'byline');
  assert.equal(await select('#contract-title:focus').count(), 1);
  assert.equal(await select('#contract-relations [data-name=avatar]').count(), 1);
  assert.equal(await select('#contract-relations [data-name=thread]').count(), 1);
  await search.fill('motion:busy');
  assert.deepEqual(await select('#contract-list a').allTextContents(), catalog.filter(e => e.motion.includes('busy')).map(e => e.name));
  await select('#contract-list a').last().click();
  await page.waitForFunction(() => document.querySelector('#contract-title').textContent === 'tabs');
  await select('#contract-search').clear();
  await select('#contract[aria-busy=false]').waitFor();
  await select('#contract-motion a').filter({ hasText: 'expand' }).click();
  await select('#curvas').waitFor({ state: 'visible' });
  assert.equal(await select('#pattern').inputValue(), 'expand');
}

async function movement() {
  await visit('movimiento');
  const patterns = Object.keys(JSON.parse(file('motion/contract.json')).patterns);
  assert.deepEqual(await select('#pattern option').evaluateAll(els => els.map(option => option.value)), patterns);
  await select('#pattern').selectOption('reorder');
  await click('#slow-curve');
  const duration = await page.evaluate(() => {
    document.getElementById('play-curve').click();
    return document.getElementById('curve').getAnimations({ subtree: true }).map(a => a.effect.getTiming().duration);
  });
  assert.deepEqual(duration, [1280, 1280]);
  await click('#pattern-pieces');
  await select('#contratos').waitFor({ state: 'visible' });
  assert.deepEqual(await select('#contract-list a').allTextContents(), catalog.filter(e => e.motion.includes('reorder')).map(e => e.name));
  await visit('movimiento');
  await select('#timing-tab').press('ArrowDown');
  assert.ok(await select('#notices').isVisible());
  await select('#notices-tab').press('End');
  await select('#details summary').first().press('Enter');
  assert.ok(await select('#details details').first().evaluate(el => el.open));
  await select('#details summary').last().click();
  assert.equal(await select('#details details[open]').count(), 1);
  await click('#timing-tab');
  await click('#agent-update');
  const draft = await select('#order input:focus').elementHandle();
  await page.keyboard.type('Nota ya escrita');
  await draft.evaluate(el => el.setSelectionRange(2, 6));
  await select('#agent-update[aria-busy=false]').waitFor();
  assert.deepEqual(await draft.evaluate(el => [
    el === document.activeElement, el.closest('li') === document.querySelector('#order').firstElementChild,
    el.value, el.selectionStart, el.selectionEnd,
  ]), [true, true, 'Nota ya escrita', 2, 6]);
  await keyedRows();
  await page.waitForFunction(() => document.getElementById('order').getAnimations({ subtree: true }).length === 0);
  const animation = await page.evaluate(async () => {
    const { animateMorph } = await import(document.querySelector('#milpa-files') ? 'milpa-proof/motion/milpa-motion.js' : '../motion/milpa-motion.js');
    const list = document.querySelector('#order');
    const last = list.lastElementChild;
    const result = animateMorph(list, () => { list.prepend(last); return 17; });
    const animations = [...list.children].flatMap(row => row.getAnimations());
    return [result, last === list.firstElementChild, animations.length, animations[0]?.effect.getTiming().duration];
  });
  assert.deepEqual(animation, [17, true, 3, 320]);
  // Interrumpir y reducir durante una transición, sin esperar a que termine.
  await page.evaluate(() => {
    document.querySelector('#reorder').click();
    document.querySelector('#motion-switch').click();
  });
  assert.equal(await select('#order').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  await click('#reorder');
  assert.equal(await select('#order').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  // WebKit desplaza la ventana para evitar la cabecera sticky al pulsar.
  // El salto de diseño se mide en coordenadas del documento.
  const position = () => select('#fail').evaluate(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x: x + scrollX, y: y + scrollY, width, height };
  });
  const before = await position();
  assert.ok(await select('#play-curve').isDisabled());
  await click('#fail');
  assert.ok(await select('#sending').isVisible());
  assert.deepEqual(await position(), before);
  assert.equal(await select('#sending .mui-progress__bar').evaluate(el => getComputedStyle(el).animationName), 'none');
  await click('#sync-error button');
  await page.waitForFunction(() => document.querySelector('#review').getAttribute('aria-valuenow') === '100');
  await click('#motion-switch');
  const delays = await page.evaluate(() => {
    document.querySelector('#replay').click();
    return [...document.querySelector('#order').children].map(el => getComputedStyle(el).animationDelay);
  });
  assert.deepEqual(delays, ['0s', '0.04s', '0.08s']);
  const stagger = await page.evaluate(() => {
    const list = document.createElement('ol');
    list.dataset.motion = 'stagger';
    document.body.append(list);
    for (let i = 0; i < 7; i++) {
      const item = document.createElement('li');
      if (i === 1) item.hidden = true;
      if (i !== 3) item.dataset.milpaKey = String(i);
      list.append(item);
    }
    const delays = [...list.children].map(el => getComputedStyle(el).animationDelay);
    list.remove();
    return delays;
  });
  assert.deepEqual(stagger, ['0s', '0s', '0.04s', '0s', '0.08s', '0.12s', '0.12s']);
  await click('#send');
  assert.equal(await select('#sending .mui-progress__bar').evaluate(el => getComputedStyle(el).animationName), 'milpa-indeterminate');
  await page.evaluate(() => {
    const list = document.getElementById('order');
    list.style.setProperty('--dur-moderate', '30s');
    document.getElementById('reorder').click();
  });
  assert.equal(await select('#order').evaluate(el => el.getAnimations({ subtree: true }).length), 3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.getElementById('order').getAnimations({ subtree: true }).length === 0);
  await select('#order').evaluate(el => el.style.removeProperty('--dur-moderate'));
  assert.ok(await select('#play-curve').isDisabled());
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#sending .mui-progress__bar')).animationName === 'none');
  await click('#reorder');
  assert.equal(await select('#order').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  await select('#sync[aria-busy=false]').waitFor();
}

// Permutaciones de tres filas, con y sin sangría. Ningún nodo enfocado
// debe desconectarse, ni siquiera de manera transitoria.
async function keyedRows() {
  const result = await page.evaluate(async () => {
    const { reorderKeyed } = await import(document.querySelector('#milpa-files') ? 'milpa-proof/motion/milpa-motion.js' : '../motion/milpa-motion.js');
    function make(order, spaced) {
      const list = document.createElement('ol');
      for (const key of order) {
        const row = document.createElement('li');
        row.dataset.milpaKey = key;
        row.append(document.createElement('input'));
        if (spaced) list.append('\n  ');
        list.append(row);
      }
      return list;
    }
    let count = 0;
    let blurs = 0;
    for (const spaced of [false, true]) for (const incoming of [false, true]) {
      for (const order of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) for (const idx of [-1, 0, 1, 2]) {
        const list = make('abc', spaced);
        document.body.append(list);
        const field = list.children[idx]?.firstChild;
        const blur = () => blurs++;
        if (field) {
          field.focus({ preventScroll: true });
          field.addEventListener('blur', blur);
        }
        const next = make(order, incoming);
        const success = reorderKeyed(list, next);
        if (!success || list.innerHTML !== next.innerHTML || (field && field !== document.activeElement)) {
          return { spaced, incoming, order, idx, html: list.innerHTML };
        }
        field?.removeEventListener('blur', blur);
        list.remove();
        count++;
      }
    }
    const list = make('abc', true);
    const before = list.innerHTML;
    const mixed = make('bac', false);
    mixed.append('conservar');
    const changed = make('bca', true);
    const box = document.createElement('div');
    box.dataset.milpaKey = 'a';
    changed.lastElementChild.replaceWith(box);
    for (const next of [make('ab', false), make('abca', true), make('baa', false), make('bcd', true), mixed, changed]) {
      if (reorderKeyed(list, next) || list.innerHTML !== before) return { rejected: next.innerHTML };
    }
    return { count, blurs };
  });
  assert.deepEqual(result, { count: 96, blurs: 0 });
}

async function settings() {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const flips = await page.evaluate(() => {
    const button = document.querySelector('#send');
    return [1, 2].map(() => {
      document.querySelector('#mode-switch').click();
      const background = getComputedStyle(button).backgroundColor;
      const blending = button.getAnimations().some(a => a.transitionProperty?.includes('color'));
      return [document.documentElement.dataset.theme, background === 'rgba(0, 0, 0, 0)', blending];
    });
  });
  assert.deepEqual(flips, [['light', true, false], ['dark', false, false]]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('#customize');
  assert.equal(await select('#settings input, #settings select').count(), 12);
  for (const { id, spec } of recipes) {
    await skin(id);
    const { chrome, contrast, density, mode } = spec;
    const attrs = await page.evaluate(() => ({ ...document.documentElement.dataset }));
    assert.deepEqual(attrs, { theme: mode, density, contrast, navStyle: chrome.navStyle, reducedMotion: String(chrome.reducedMotion) });
    const height = await select('#send').evaluate(el => el.getBoundingClientRect().height);
    assert.ok(height >= { compact: 32, comfortable: 40, spacious: 50 }[density]);
  }
  await skin('tierra-oro');
  await select('#axis-navStyle').selectOption('rail');
  await page.keyboard.press('Escape');
  assert.equal(await select('#customize:focus').count(), 1);
  assert.equal(await select('#nav').evaluate(el => el.offsetWidth), 72);
  await select('a[href="#movimiento"]').hover();
  assert.ok(await select('a[href="#movimiento"] .mui-sidebar__item-label').evaluate(el => el.offsetWidth > 10));
  await click('.mui-sidebar__more summary');
  assert.ok(await select('a[href="#ficha"]').isVisible());
  assert.equal(await select('.mui-sidebar__chevron').evaluate(el => getComputedStyle(el).rotate), '180deg');
  await click('.mui-sidebar__more summary');
  await page.setViewportSize({ width: 375, height: 820 });
  await page.waitForFunction(() => document.getElementById('nav').inert);
  await click('.mui-topbar__nav-toggle');
  assert.ok(await select('#nav').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await select('.mui-topbar__nav-toggle:focus').count(), 1);
  await skin('tierra-oro');
}

async function components() {
  const result = await page.evaluate(classes => {
    const holder = document.createElement('section');
    document.body.append(holder);
    const el = (cls, tag = 'div') => {
      const node = document.createElement(tag);
      node.className = cls;
      holder.append(node);
      return node;
    };
    const visible = classes.filter(cls => {
      const item = el('fixture ' + cls);
      item.hidden = true;
      return getComputedStyle(item).display !== 'none';
    });
    const shifts = ['mui-btn', 'mui-card', 'mui-table-wrap', 'mui-tabs', 'mui-tabs__panel'].filter(cls => {
      const item = el(cls);
      item.textContent = 'Prueba';
      const before = item.getBoundingClientRect();
      item.setAttribute('aria-busy', 'true');
      const after = item.getBoundingClientRect();
      return before.width !== after.width || before.height !== after.height || getComputedStyle(item, '::after').content === 'none';
    });
    const stack = el('mui-stack');
    stack.dataset.dividers = 'true';
    stack.innerHTML = '<div hidden></div><script type="application/milpa+xhtml"></script><div>A</div><div hidden></div><div>B</div>';
    const borders = [2, 4].map(i => getComputedStyle(stack.children[i]).borderTopWidth);
    const sizes = ['none', 'xs', 'sm', '', 'lg', 'xl'].map(mod => {
      stack.className = 'mui-stack' + (mod ? ' mui-stack--' + mod : '');
      return getComputedStyle(stack).rowGap;
    });
    stack.dataset.align = 'baseline';
    stack.dataset.justify = 'evenly';
    const alignment = [getComputedStyle(stack).alignItems, getComputedStyle(stack).justifyContent];
    const grid = el('mui-grid');
    grid.innerHTML = '<div></div>'.repeat(4);
    grid.style.setProperty('--min-col', '2rem');
    const columns = [1, 2, 3, 4].map(n => {
      grid.dataset.cols = n;
      return getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    });
    const progress = ['sm', 'lg'].map(size => el('mui-progress mui-progress--' + size).offsetHeight);
    const badgeStack = el('mui-stack');
    badgeStack.style.width = '320px';
    badgeStack.innerHTML = '<span class="mui-badge">v1</span>';
    const badgeEl = badgeStack.firstElementChild;
    const badgeDefault = badgeEl.getBoundingClientRect().width < 160;
    badgeStack.dataset.align = 'center';
    const stackBox = badgeStack.getBoundingClientRect();
    const centerBox = badgeEl.getBoundingClientRect();
    const badgeCenter = Math.abs((centerBox.left + centerBox.right) / 2 - (stackBox.left + stackBox.right) / 2) < 2;
    badgeStack.dataset.align = 'end';
    const endBox = badgeEl.getBoundingClientRect();
    const badgeEnd = Math.abs(endBox.right - stackBox.right) < 2;
    const badge = [badgeDefault, badgeCenter, badgeEnd];
    holder.remove();
    return { visible, shifts, borders, sizes, alignment, columns, progress, badge };
  }, catalog.map(entry => entry.class));
  assert.deepEqual(result, { visible: [], shifts: [], borders: ['0px', '1px'],
    alignment: ['baseline', 'space-evenly'], sizes: ['0px', '4px', '8px', '16px', '24px', '32px'], columns: [1, 2, 3, 4], progress: [4, 10], badge: [true, true, true] });
}

async function liveWeb(directory) {
  const fragment = execFileSync('php', [join(root, 'scripts/fixtures/live-web.php'), directory], { encoding: 'utf8' });
  for (const name of ['milpa-live.js', 'milpa-live-remote.js']) {
    await page.addScriptTag({ path: join(directory, 'resources', name) });
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const report = await page.evaluate(async html => {
    const { animateMorph, reorderKeyed } = await import(document.querySelector('#milpa-files') ? 'milpa-proof/motion/milpa-motion.js' : '../motion/milpa-motion.js');
    const root = document.createElement('div');
    document.body.append(root);
    root.innerHTML = html;
    const css = selector => getComputedStyle(root.querySelector(selector));
    const success = document.createElement('div');
    success.className = 'mui-callout mui-callout--success';
    root.append(success);
    const result = {
      stack: css('.mui-stack').rowGap, cluster: css('.mui-cluster').alignItems,
      badge: css('.mui-badge').display, progress: css('.mui-progress__bar').animationName,
      callout: css('.mui-callout').backgroundColor === getComputedStyle(success).backgroundColor,
      inactive: css('[role=tabpanel][hidden]').display, open: root.querySelector('details').open,
    };
    const order = document.querySelector('#order');
    delete order.dataset.motion;
    const field = order.lastElementChild.querySelector('input');
    field.focus({ preventScroll: true });
    field.value = 'Texto sin enviar';
    field.setSelectionRange(2, 7);
    const next = order.cloneNode(true);
    next.lastElementChild.querySelector('input').setAttribute('value', 'Versión remota');
    next.prepend(next.lastElementChild);
    const item = order.lastElementChild;
    animateMorph(order, () => {
      result.aligned = reorderKeyed(order, next);
      window.MilpaLive.morph(order, next);
    });
    result.retained = item === order.firstElementChild;
    result.moving = [...order.children].flatMap(el => el.getAnimations()).length;
    result.draft = [field === document.activeElement, field.value, field.selectionStart, field.selectionEnd];
    const disclosure = root.querySelector('details');
    const closed = disclosure.cloneNode(true);
    closed.open = false;
    closed.removeAttribute('data-milpa-controlled');
    window.MilpaLive.morph(disclosure, closed);
    result.local = disclosure.open;
    closed.dataset.milpaControlled = 'true';
    window.MilpaLive.morph(disclosure, closed);
    result.controlled = disclosure.open;
    root.remove();
    return result;
  }, fragment);
  assert.ok(report.callout);
  assert.deepEqual(report, { stack: '8px', cluster: 'center', badge: 'inline-flex',
    progress: 'milpa-indeterminate', callout: true, inactive: 'none', open: true, retained: true, moving: 3,
    aligned: true, draft: [true, 'Texto sin enviar', 2, 7], local: true, controlled: false });
  console.log('live-web · seis primitivas, foco, selección, disclosure y reordenamiento con MilpaLive.morph');
}

try {
  await page.goto(proofUrl);
  await select('#contract-list a').first().waitFor({ state: 'attached' });
  await agenda();
  await content();
  await movement();
  await settings();
  await components();
  if (web) await liveWeb(resolve(web));
  if (audit) {
    const { auditProof } = await import('./audit-proof.mjs');
    const { auditExamples } = await import('./audit-examples.mjs');
    if (!offline) {
      const { auditLegacy } = await import('./audit-legacy.mjs');
      await auditLegacy(browser, root);
    }
    const axe = require.resolve('axe-core/axe.min.js');
    await auditProof(page, recipes, screens, axe);
    await auditExamples(browser, file, catalog, axe);
  }
  await calendarBoundaries();
  await forcedColors();
  assert.deepEqual(errors, []);
  console.log(engine + ' · Dynamic UI v2 · PASS');
} finally {
  await browser.close();
}
