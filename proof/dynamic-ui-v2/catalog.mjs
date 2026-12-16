import { preview } from './preview.mjs';
import { curveLab } from './motion.mjs';
import { $, all, node, json, resource } from './ui.mjs';

let latest = 0;
const layers = { primitive: 'Primitiva', component: 'Componente', layout: 'Layout', artifact: 'Artefacto' };
const fold = text => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

async function inspect(entry, focus, relations) {
  const current = ++latest;
  const card = $('#contract');
  card.setAttribute('aria-busy', 'true');
  card.hidden = false;
  try {
    const info = await json('../' + entry.path);
    if (latest !== current) return;
    const title = $('#contract-title');
    title.textContent = info.name;
    $('#contract-summary').textContent = info.summary;
    const link = node('a', '', 'Ver JSON');
    link.href = resource('../' + entry.path);
    $('#contract-meta').replaceChildren(node('span', 'mui-badge mui-badge--accent', layers[info.layer]),
      node('code', 'mui-badge', info.class), node('span', 'mui-badge', 'v' + info.version), link);
    preview(entry.name, info.examples);
    const motions = $('#contract-motion');
    motions.hidden = !entry.motion.length;
    motions.replaceChildren(...entry.motion.map(id => {
      const link = node('a', 'mui-btn mui-btn--sm', id);
      link.href = '#curvas';
      link.setAttribute('aria-label', id + ' · Ver curva de movimiento');
      link.addEventListener('click', () => {
        $('#pattern').value = id;
        $('#pattern').dispatchEvent(new Event('change'));
      });
      return link;
    }));
    relations(entry);
    const fields = { 'Movimiento': info.motion, 'Accesibilidad': info.a11y, 'Anatomía': info.anatomy,
      'Notas de composición': info.compositionNotes,
      'Estados': info.states, 'Variantes': info.variants, 'Tokens': info.tokens };
    const region = $('#contract-fields');
    region.replaceChildren();
    for (const [name, value] of Object.entries(fields)) {
      if (!value || !Object.keys(value).length) continue;
      const details = node('details', 'mui-disclosure');
      const body = node('div', 'mui-disclosure__body');
      body.append(node('pre', '', JSON.stringify(value, null, 2)));
      details.append(node('summary', 'mui-disclosure__trigger', name), body);
      details.open = name === 'Movimiento';
      region.append(details);
    }
    for (const a of all('#contract-list a')) {
      if (a.dataset.name === entry.name) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    if (focus) {
      title.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'start' });
    }
  } catch (cause) {
    if (latest === current) {
      $('#contract-title').textContent = 'No se pudo abrir ' + entry.name;
      console.error(cause);
    }
  } finally {
    if (latest === current) card.setAttribute('aria-busy', 'false');
  }
}

export async function catalog() {
  const path = '../dist/component-catalog.json';
  const entries = await json(path);
  $('#contratos a[download]').href = resource(path);
  $('#contract-count').textContent = entries.length;
  const field = $('#contract-search');
  const names = new Map(entries.map(entry => [entry.name, entry]));
  const index = new Map(entries.map(item => [item, fold([
    item.name, item.class, item.layer, layers[item.layer], item.summary, ...item.motion,
  ].join(' '))]));
  function linkTo(item, related = false) {
    const link = node('a', 'mui-btn mui-btn--sm' + (related ? '' : ' mui-btn--ghost'), item.name);
    link.href = resource('../' + item.path);
    link.dataset.name = item.name;
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (related) {
        field.value = '';
        render(item);
      } else inspect(item, true, relations);
    });
    return link;
  }

  function relations(entry) {
    const box = $('#contract-relations');
    box.replaceChildren();
    for (const [label, items] of [
      ['Piezas sugeridas', entry.composes.map(name => names.get(name))],
      ['Se usa en', entries.filter(item => item.composes.includes(entry.name))],
    ]) {
      if (!items.length) continue;
      const details = node('details', 'mui-disclosure');
      const body = node('div', 'mui-disclosure__body mui-cluster mui-cluster--sm');
      body.append(...items.map(item => linkTo(item, true)));
      details.append(node('summary', 'mui-disclosure__trigger', label + ' · ' + items.length), body);
      box.append(details);
    }
  }

  function render(target) {
    const query = fold(field.value);
    const terms = query.split(/\s+/);
    const results = entries.filter(item => {
      if (query.startsWith('motion:')) return item.motion.includes(query.slice('motion:'.length));
      if (query.startsWith('usa:')) return item.composes.includes(query.slice('usa:'.length));
      return terms.every(term => index.get(item).includes(term));
    });
    $('#contract-results').textContent = results.length + ' de ' + entries.length + ' piezas';
    $('#contract-list').replaceChildren(...results.map(item => linkTo(item)));
    if (results.length) inspect(target ?? names.get(query || 'disclosure') ?? results[0], Boolean(target), relations);
    else {
      latest++;
      $('#contract').hidden = true;
    }
  }
  await curveLab(entries);
  // En la copia portátil los JSON se resuelven antes de que el documento
  // srcdoc del marco haya sustituido al documento inicial about:blank.
  const frame = $('#contract-preview');
  if (!frame.contentDocument?.doctype || !frame.contentDocument.body) {
    await new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
  }
  field.addEventListener('input', () => render());
  render();
}
