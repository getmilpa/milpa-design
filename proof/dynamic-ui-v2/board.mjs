import { animateMorph } from '../../motion/milpa-motion.js';
import { $, node, button, signal } from './ui.mjs';

const stages = ['Solicitud', 'Prueba', 'Inscripción'];
const initial = [
  ['Luisa Díaz', 'Natación', 0], ['Omar Vega', 'Tenis', 0],
  ['Inés Palma', 'Atletismo', 1], ['Sofía Torres', 'Tenis', 1],
];

function progress(current) {
  $('#steps').replaceChildren(...stages.map((title, i) => {
    const el = node('li', 'mui-state-track__step', title);
    if (i < current) el.dataset.state = 'completed';
    if (i === current) el.setAttribute('aria-current', 'step');
    if (i === current + 1) el.dataset.state = 'available';
    if (i === stages.length - 1) el.dataset.terminal = 'true';
    if (el.dataset.state) el.append(node('span', 'mui-sr-only', i < current ? ' completada' : ' disponible'));
    return el;
  }));
}

function column(stage, index) {
  const el = node('section', 'mui-board__column');
  const header = node('header', 'mui-board__header');
  const heading = node('h2', 'mui-board__title', stage);
  heading.id = 'stage-' + index;
  el.setAttribute('aria-labelledby', heading.id);
  const count = node('span', 'mui-board__count mui-badge');
  header.append(heading, count);
  const cards = node('ul', 'mui-board__cards');
  const empty = node('p', 'mui-board__empty', 'Sin solicitudes');
  el.append(header, cards, empty);
  return { el, cards, update() {
    count.textContent = cards.childElementCount;
    empty.hidden = Boolean(cards.childElementCount);
  } };
}

export function board() {
  const columns = stages.map(column);
  $('#board').replaceChildren(...columns.map(col => col.el));
  const table = $('#requests');

  function request([name, sport, initialStage], id) {
    let stage = initialStage;
    const cardAction = button('mui-btn mui-btn--sm', '', advance);
    const tableAction = button('mui-btn mui-btn--sm', '', advance);
    const li = node('li');
    li.dataset.milpaKey = 'request-' + id;
    const card = node('article', 'mui-card');
    const body = node('div', 'mui-card__body mui-stack mui-stack--sm');
    body.append(node('h3', 'mui-card__title', name), node('p', 'mui-stat__subtitle', sport), cardAction);
    card.append(body);
    li.append(card);
    const row = table.insertRow();
    const heading = node('th', null, name);
    heading.scope = 'row';
    row.append(heading);
    row.insertCell().textContent = sport;
    const state = row.insertCell();
    row.insertCell().append(tableAction);

    function render() {
      const terminal = stage === stages.length - 1;
      const label = terminal ? 'Inscripción completa' : stage === 0 ? 'Pasar a prueba' : 'Inscribir';
      for (const control of [cardAction, tableAction]) {
        control.textContent = label;
        control.dataset.request = id;
        control.setAttribute('aria-label', label + ' · ' + name);
        // Sigue siendo el destino del foco al llegar al estado terminal.
        control.setAttribute('aria-disabled', String(terminal));
      }
      state.textContent = stages[stage];
      columns[stage].cards.append(li);
    }

    function advance(event) {
      if (stage === stages.length - 1) return;
      const origin = columns[stage], destination = columns[stage + 1];
      const control = event.currentTarget;
      animateMorph([origin.cards, destination.cards], () => {
        stage++;
        render();
        origin.update();
        destination.update();
        control.focus({ preventScroll: true });
        control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
      if (control === tableAction) signal(state);
      progress(stage);
      $('#steps').setAttribute('aria-label', 'Etapas de ' + name);
      $('#request-status').textContent = name + ' · ' + stages[stage];
    }
    render();
  }

  function reset() {
    table.replaceChildren();
    for (const col of columns) col.cards.replaceChildren();
    initial.forEach(request);
    for (const col of columns) col.update();
    progress(initial[0][2]);
    $('#steps').setAttribute('aria-label', 'Etapas de ' + initial[0][0]);
    $('#request-status').textContent = 'La secuencia muestra la solicitud de ' + initial[0][0] + '.';
  }
  $('#reset-board').addEventListener('click', reset);
  reset();
}
