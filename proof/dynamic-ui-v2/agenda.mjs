import { animateMorph } from '../../motion/milpa-motion.js';
import { $, all, button, node, pressed, setPressed, signal } from './ui.mjs';

// Una academia, un solo huso. La fecha civil se recorre en UTC incluso si el
// navegador está en otro huso o cambia al horario de verano durante la prueba.
const zone = 'America/Mexico_City';
const civil = Object.fromEntries(new Intl.DateTimeFormat('es-MX', {
  timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric',
}).formatToParts(Date.now()).map(({ type, value }) => [type, Number(value)]));
const today = new Date(Date.UTC(civil.year, civil.month - 1, civil.day));
const format = (day, options) => day.toLocaleDateString('es-MX', { timeZone: 'UTC', ...options });
const weekRange = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
});
const longDate = day => format(day, { dateStyle: 'full' });
const iso = date => date.toISOString().slice(0, 10);
const offset = date => (date.getUTCDay() + 6) % 7;
function addDays(date, count) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + count);
  return next;
}
function addMonth(day, step) {
  const next = new Date(day);
  next.setUTCMonth(next.getUTCMonth() + step, 1);
  const last = new Date(next);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  next.setUTCDate(Math.min(day.getUTCDate(), last.getUTCDate()));
  return next;
}
const numberOf = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);
const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const sports = {
  Tenis: { coach: 'Eva Solís', venue: 'Cancha 2', media: 'court' },
  Atletismo: { coach: 'Inés Mora', venue: 'Pista', media: 'track' },
  Natación: { coach: 'Luis Rey', venue: 'Alberca', media: 'pool' },
};
const program = [
  ['07:00', 'Tenis', 'Técnica de saque', 8, 12],
  ['08:30', 'Atletismo', 'Velocidad y relevos', 16, 16],
  ['10:00', 'Natación', 'Estilo libre', 6, 10],
  ['16:00', 'Tenis', 'Dobles · Intermedio', 7, 8],
  ['18:00', 'Natación', 'Resistencia', 12, 14],
  ['19:30', 'Atletismo', 'Iniciación', 0, 12, true],
];
const records = new Map();
let date = today;
let selected;
let serial = 0;

function session(time, sport, title, count, capacity, cancelled = false) {
  return { id: ++serial, time, sport, title, count, capacity, cancelled, ...sports[sport] };
}
function sessions(day) {
  const key = iso(day);
  if (!records.has(key)) {
    const sample = (day.getTime() - today.getTime()) / 86400000;
    records.set(key, program.slice(0, 6 - Math.abs(sample % 4)).map(row => session(...row)));
  }
  return records.get(key);
}
const activeSessions = day => sessions(day).filter(item => !item.cancelled);

function dayButton(day) {
  const el = button('mui-calendar__day', null, () => selectDate(day, true));
  el.dataset.date = iso(day);
  if (+day === +today) el.setAttribute('aria-current', 'date');
  const number = node('span', '', day.getUTCDate());
  number.append(node('span', 'mui-sr-only', ' de ' + format(day, { month: 'long', year: 'numeric' }) + ', '));
  el.append(number, ' ', node('span', 'mui-calendar__count'));
  return el;
}

function calendar(focus) {
  const month = $('#calendar').dataset.view === 'month';
  const start = addDays(date, month ? 1 - date.getUTCDate() : 0);
  const from = addDays(start, -offset(start));
  const length = month ? Math.ceil((addDays(addMonth(start, 1), -1).getUTCDate() + offset(start)) / 7) : 1;
  const period = month ? format(date, { month: 'long', year: 'numeric' }) : weekRange.formatRange(from, addDays(from, 6));
  if ($('#period').textContent !== period) $('#period').textContent = period;
  $('#date-heading').textContent = longDate(date);
  const days = $('#days');
  // Conservar los botones al cambiar de selección dentro del mismo periodo.
  // Así sólo la nueva fecha recibe el énfasis y el lector mantiene el contexto.
  while (days.rows.length > length) days.deleteRow(-1);
  let current;
  for (let row = 0; row < length; row++) {
    const tr = days.rows[row] || days.insertRow();
    for (let i = 0; i < 7; i++) {
      const day = addDays(from, row * 7 + i);
      const cell = tr.cells[i] || tr.insertCell();
      if (cell.firstElementChild?.dataset.date !== iso(day)) cell.replaceChildren(dayButton(day));
      const el = cell.firstElementChild;
      const count = activeSessions(day).length;
      const total = el.lastElementChild;
      if (total.firstChild?.nodeValue !== String(count)) {
        total.replaceChildren(String(count), node('span', 'mui-sr-only', count === 1 ? ' sesión activa' : ' sesiones activas'));
      }
      const active = +day === +date;
      el.tabIndex = active ? 0 : -1;
      setPressed(el, active);
      if (active) current = el;
      if (month && day.getUTCMonth() !== date.getUTCMonth()) el.dataset.outsideMonth = 'true';
      else delete el.dataset.outsideMonth;
    }
  }
  if (focus) current.focus({ preventScroll: true });
  const viewport = days.closest('.mui-calendar__viewport');
  const delta = current.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
  if (delta < 0 || delta + current.offsetWidth > viewport.clientWidth) {
    viewport.scrollLeft += delta + (current.offsetWidth - viewport.clientWidth) / 2;
  }
}

function metrics() {
  const active = activeSessions(date);
  const occupied = active.reduce((n, item) => n + item.count, 0);
  const available = active.reduce((n, item) => n + item.capacity, 0) - occupied;
  const waiting = active.filter(item => item.waiting).length;
  const pct = active.length ? Math.round(100 * occupied / (available + occupied)) : 0;
  $('#sessions').textContent = active.length;
  $('#locations').textContent = numberOf(new Set(active.map(item => item.venue)).size, 'espacio', 'espacios');
  $('#attendees').textContent = occupied;
  const delta = occupied - activeSessions(addDays(date, -7)).reduce((n, item) => n + item.count, 0);
  const trend = $('#trend');
  trend.className = 'mui-stat__delta mui-stat__delta--' + (delta > 0 ? 'up mui-stat__delta--positive'
    : delta < 0 ? 'down mui-stat__delta--negative' : 'flat');
  trend.textContent = (delta > 0 ? '+' : '') + delta + ' vs. semana pasada';
  $('#occupancy').textContent = pct + '%';
  $('#occupancy-progress').setAttribute('aria-valuenow', pct);
  $('#occupancy-progress .mui-progress__bar').style.width = pct + '%';
  $('#places').textContent = available;
  $('#waitlisted').textContent = waiting + ' en espera';
}

function activity(actor, text, tone = 'info') {
  const item = node('li', 'mui-timeline__item');
  const dot = node('span', 'mui-timeline__node');
  dot.dataset.tone = tone;
  dot.setAttribute('aria-hidden', 'true');
  const body = node('div', 'mui-timeline__content');
  const now = new Date();
  const time = node('time', 'mui-timeline__time', now.toLocaleTimeString('es-MX', {
    hour: '2-digit', minute: '2-digit', timeZone: zone, hourCycle: 'h23',
  }));
  time.dateTime = now.toISOString();
  body.append(node('span', 'mui-timeline__actor', actor), ' ' + text, time);
  item.append(dot, body);
  $('#activity').prepend(item);
  if ($('#activity').childElementCount > 4) $('#activity').lastElementChild.remove();
  signal(item, 'enter');
}

function availability(item) {
  if (item.cancelled) return ['Cancelada', 'danger'];
  if (item.waiting) return ['En espera', 'warning'];
  if (item.booked) return ['Reservada', 'info'];
  if (item.count === item.capacity) return ['Completa', 'warning'];
  return ['Con cupo', 'success'];
}

function detail() {
  if (!selected) return;
  const item = selected;
  const [name, tone] = availability(item);
  $('#selected-media').setAttribute('href', '#' + item.media);
  $('#selected-status').className = 'mui-badge mui-badge--dot mui-badge--' + tone;
  $('#selected-status').textContent = name;
  $('#selected-title').textContent = item.title;
  $('#selected-schedule').textContent = item.sport + ' · ' + item.time + ' h · CDMX';
  $('#coach').textContent = item.coach;
  $('#venue').textContent = item.venue;
  $('#capacity').textContent = item.cancelled ? 'Suspendido' : item.count + ' de ' + item.capacity;
  const meter = $('#capacity-meter');
  meter.hidden = item.cancelled;
  meter.max = item.capacity;
  meter.value = item.count;
  meter.className = 'mui-meter' + (item.count === item.capacity ? ' mui-meter--warning' : '');
  const book = $('#book');
  book.disabled = item.cancelled;
  book.textContent = item.cancelled ? 'Sesión cancelada' : item.waiting ? 'Salir de la lista'
    : item.booked ? 'Cancelar reserva' : item.count === item.capacity ? 'Entrar en espera' : 'Reservar lugar';
  book.setAttribute('aria-busy', String(Boolean(item.busy)));
}

function filterTags() {
  const active = $('#filter-tags');
  const filters = [$('#query'), $('#sport')].map(control => [control, control.value.trim()]);
  const values = JSON.stringify(filters.map(([, value]) => value));
  if (active.dataset.values === values) return;
  active.dataset.values = values;
  active.replaceChildren();
  for (const [control, value] of filters) {
    if (!value) continue;
    const chip = button('mui-chip mui-chip--remove', value, () => {
      control.value = '';
      filter();
      control.focus();
    });
    chip.setAttribute('aria-label', 'Quitar filtro ' + value);
    active.append(chip);
  }
}
// Conservar cada botón mientras su sesión siga a la vista. Una respuesta
// tardía puede retirar una fila sin sustituir la ficha que se está leyendo.
function sessionRow(item) {
  const li = node('li', 'mui-agenda__item');
  li.dataset.milpaKey = item.id;
  if (item.cancelled) li.dataset.state = 'cancelled';
  const time = node('time', 'mui-agenda__time', item.time + ' h');
  time.dateTime = iso(date) + 'T' + item.time + ':00-06:00';
  const content = node('div');
  content.append(node('h3', 'mui-agenda__title', item.title),
    node('p', 'mui-agenda__meta', [item.venue, item.coach].join(' · ')));
  const actions = node('div', 'mui-agenda__actions');
  const pick = button('mui-btn mui-btn--sm', 'Ficha', () => {
    selected = item;
    $('#book-status').textContent = '';
    for (const btn of all('#classes button')) setPressed(btn, btn === pick);
    detail();
    signal($('#ficha'));
    if (matchMedia('(width < 768px)').matches) {
      $('#ficha').focus({ preventScroll: true });
      $('#ficha').scrollIntoView({ block: 'start' });
    }
  });
  pick.setAttribute('aria-label', 'Ficha de ' + item.title + ', ' + item.time);
  pick.setAttribute('aria-controls', 'ficha');
  actions.append(node('span', 'mui-badge'), pick);
  li.append(time, content, actions);
  return li;
}

function updateRows(items) {
  const list = $('#classes');
  list.setAttribute('aria-label', longDate(date) + ', hora de Ciudad de México');
  const keep = new Set(items.map(item => String(item.id)));
  const active = document.activeElement;
  const focusedRow = list.contains(active);
  animateMorph(list, () => {
    for (const row of [...list.children]) if (!keep.has(row.dataset.milpaKey)) row.remove();
    // Las sesiones de una fecha mantienen orden cronológico. Insertar sólo
    // las filas nuevas evita desmontar el nodo enfocado al quitar un filtro.
    let cursor = list.firstElementChild;
    for (const item of items) {
      const retained = cursor?.dataset.milpaKey === String(item.id);
      const row = retained ? cursor : list.insertBefore(sessionRow(item), cursor);
      cursor = row.nextElementSibling;
      const [name, tone] = availability(item);
      const badge = $('.mui-badge', row);
      const label = name === 'Con cupo' ? numberOf(item.capacity - item.count, 'libre', 'libres') : name;
      if (badge.textContent !== label) {
        badge.className = 'mui-badge mui-badge--sm mui-badge--' + tone;
        badge.textContent = label;
        if (retained) signal(badge);
      }
      setPressed($('button', row), selected === item);
    }
  });
  if (focusedRow && !active.isConnected) {
    ($('#classes [aria-pressed="true"]') || $('#available')).focus();
  }
}

function filter() {
  const text = fold($('#query').value.trim());
  const sport = $('#sport').value;
  const available = pressed($('#available'));
  const items = sessions(date).filter(item =>
    (!sport || item.sport === sport) && (!available || (!item.cancelled && item.count < item.capacity))
    && fold([item.title, item.coach, item.sport, item.venue].join(' ')).includes(text));
  const previous = selected;
  if (!items.includes(selected)) selected = items[0];
  if (previous !== selected) $('#book-status').textContent = '';
  updateRows(items);
  const cancelled = items.filter(item => item.cancelled).length;
  const results = numberOf(items.length, 'resultado', 'resultados');
  $('#result-count').textContent = cancelled ? results + ' · ' + numberOf(cancelled, 'cancelada', 'canceladas') : results;
  $('#no-results').hidden = Boolean(items.length);
  $('#ficha').hidden = !selected;
  filterTags();
  detail();
}

function selectDate(next, focus = false) {
  date = next;
  calendar(focus);
  metrics();
  filter();
  $('#book-status').textContent = '';
}

async function book() {
  const item = selected;
  if (!item || item.busy || item.cancelled) return;
  item.busy = true;
  const target = date;
  detail();
  await new Promise(resolve => setTimeout(resolve, 650));
  let message;
  if (item.booked) {
    item.booked = false;
    item.count--;
    message = 'Cancelaste tu reserva';
  } else if (item.waiting) {
    item.waiting = false;
    message = 'Saliste de la lista';
  } else if (item.count === item.capacity) {
    item.waiting = true;
    message = 'Entraste en espera';
  } else {
    item.booked = true;
    item.count++;
    message = 'Reservaste un lugar';
  }
  item.busy = false;
  const text = message + ' en ' + item.title + ' (' + format(target, { day: 'numeric', month: 'short' }) + ').';
  activity('Tú', text, item.waiting ? 'warning' : 'success');
  if (+target !== +date) return;
  metrics();
  const sameSession = item === selected;
  const focus = document.activeElement === $('#book');
  filter();
  if (sameSession) {
    $('#book-status').textContent = text;
    if (focus && item !== selected) ($('#classes [aria-pressed="true"]') || $('#available')).focus();
    signal($('#attendees'));
  }
}

function create(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const { time, title, sport, capacity } = Object.fromEntries(new FormData(form));
  const taken = sessions(date).some(item => item.sport === sport && item.time === time && !item.cancelled);
  if (taken) {
    form.elements.time.setCustomValidity('Ya hay una sesión de esta disciplina a esa hora.');
    form.reportValidity();
    return;
  }
  selected = session(time, sport, title.trim(), 0, Number(capacity));
  sessions(date).push(selected);
  sessions(date).sort((a, b) => a.time.localeCompare(b.time));
  $('#filters').reset();
  setPressed($('#available'), false);
  selectDate(date);
  $('#create').close();
  const text = 'Agregaste ' + selected.title + ' a las ' + selected.time + ' h.';
  activity('Tú', text, 'success');
  $('#book-status').textContent = text;
  signal($('#ficha'), 'enter');
  form.reset();
}

export function agenda() {
  for (const control of all('[name="view"]')) control.addEventListener('change', () => {
    $('#calendar').dataset.view = control.value;
    calendar(false);
  });
  function page(step) {
    selectDate($('#calendar').dataset.view === 'week' ? addDays(date, 7 * step) : addMonth(date, step));
  }
  $('#today').addEventListener('click', () => selectDate(today));
  $('#previous').addEventListener('click', () => page(-1));
  $('#next').addEventListener('click', () => page(1));
  $('#days').addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const days = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -offset(date), End: 6 - offset(date) };
    if (Object.hasOwn(days, event.key)) selectDate(addDays(date, days[event.key]), true);
    else if (event.key === 'PageUp' || event.key === 'PageDown') selectDate(addMonth(date, event.key === 'PageUp' ? -1 : 1), true);
    else return;
    event.preventDefault();
  });
  $('#filters').addEventListener('submit', event => event.preventDefault());
  $('#filters').addEventListener('input', filter);
  $('#available').addEventListener('click', event => {
    setPressed(event.currentTarget, !pressed(event.currentTarget));
    filter();
  });
  $('#book').addEventListener('click', book);
  $('#new-session').addEventListener('click', () => {
    $('#new-date').textContent = longDate(date) + ' · CDMX';
    $('#session-form').elements.time.setCustomValidity('');
    $('#create').showModal();
  });
  $('#session-form').addEventListener('input', event => event.currentTarget.elements.time.setCustomValidity(''));
  $('#session-form').addEventListener('submit', create);
  selectDate(today);
  activity('Coordinación', 'publicó el horario semanal.');
  activity('Eva Solís', 'confirmó la cancha 2.', 'success');
}
