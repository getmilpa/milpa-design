import { animateMorph, reducedMotionFor, reorderKeyed } from '../../motion/milpa-motion.js';
import { $, button, json, resource, signal } from './ui.mjs';

export function motionLab() {
  const list = $('#order');
  const note = $('#order-status');
  const agent = $('#agent-update');
  const title = row => $('.mui-badge', row).textContent;
  function promote(row) {
    if (row === list.firstElementChild) return;
    delete list.dataset.motion;
    const next = list.cloneNode(true);
    next.prepend([...next.children].find(el => el.dataset.milpaKey === row.dataset.milpaKey));
    animateMorph(list, () => reorderKeyed(list, next));
  }
  $('#reorder').addEventListener('click', () => {
    promote(list.lastElementChild);
    note.textContent = 'Primera sesión · ' + title(list.firstElementChild);
  });
  $('#replay').addEventListener('click', () => signal(list, 'stagger'));
  agent.addEventListener('click', () => {
    if (agent.getAttribute('aria-busy') === 'true') return;
    const row = list.lastElementChild;
    agent.setAttribute('aria-busy', 'true');
    note.textContent = 'El agente subirá ' + title(row) + ' en 3 s. Sigue escribiendo.';
    $('input', row).focus();
    setTimeout(() => {
      promote(row);
      agent.setAttribute('aria-busy', 'false');
      note.textContent = 'Agente · ' + title(row) + ' pasó al primer lugar. Puedes seguir escribiendo.';
    }, 3000);
  });

  const send = $('#send');
  const card = $('#sync');
  const status = $('#sync-status');
  const error = $('#sync-error');
  const sending = $('#sending');
  const bar = $('#review');
  function progress(percent) {
    bar.setAttribute('aria-valuenow', percent);
    $('.mui-progress__bar', bar).style.width = percent + '%';
    $('#percent').textContent = percent + '%';
  }
  async function simulate(trigger, fail) {
    if (card.getAttribute('aria-busy') === 'true') return;
    if (error.contains(trigger)) {
      send.focus();
      trigger = send;
    }
    error.replaceChildren();
    progress(68);
    const busy = [trigger, card, status, $('#motion-tabs')];
    for (const el of busy) el.setAttribute('aria-busy', 'true');
    status.textContent = 'Enviando los cambios…';
    sending.hidden = false;
    await new Promise(resolve => setTimeout(resolve, 1800));
    sending.hidden = true;
    for (const el of busy) el.setAttribute('aria-busy', 'false');
    if (fail) {
      status.textContent = 'El borrador sigue disponible.';
      error.append('Sin conexión. No se publicó la agenda.',
        button('mui-btn mui-btn--sm', 'Reintentar', event => simulate(event.currentTarget, false)));
    } else {
      progress(100);
      status.textContent = 'Agenda publicada en la simulación.';
      signal(card);
    }
  }
  send.addEventListener('click', () => simulate(send, false));
  $('#fail').addEventListener('click', event => simulate(event.currentTarget, true));
}

/** La curva usa dos ejes independientes. X avanza linealmente, Y aplica la
 * misma función temporal que el componente, sin un bucle de JavaScript. */
export async function curveLab(entries) {
  const path = '../motion/contract.json';
  const { patterns } = await json(path);
  $('#pattern-download').href = resource(path);
  const picker = $('#pattern');
  const graph = $('#curve');
  const play = $('#play-curve');
  const slow = $('#slow-curve');
  const link = $('#pattern-pieces');
  const names = {
    press: 'Pulsación', enter: 'Entrada', stagger: 'Secuencia', change: 'Resalte', expand: 'Despliegue',
    select: 'Selección', busy: 'Espera', indeterminate: 'Progreso indeterminado', reorder: 'Reordenamiento',
    feedback: 'Énfasis', reveal: 'Aparición', confirm: 'Confirmación', progress: 'Progreso',
    spin: 'Giro', navigation: 'Navegación', modal: 'Diálogo', slide: 'Panel lateral',
    dismiss: 'Cierre', showcase: 'Portada', amount: 'Importe', menu: 'Menú', toast: 'Notificación',
    hint: 'Ayuda', skeleton: 'Carga de contenido', cursor: 'Cursor', chart: 'Gráfica',
    advance: 'Cambio de etapa', zoom: 'Ampliación', surface: 'Superficie', header: 'Cabecera',
  };
  for (const id of Object.keys(patterns)) picker.add(new Option((names[id] || id) + ' · ' + id, id));
  picker.value = 'enter';

  function render() {
    delete graph.dataset.play;
    const pattern = patterns[picker.value];
    const style = getComputedStyle(graph);
    const token = name => style.getPropertyValue(name).trim();
    const easing = token(pattern.easing);
    const curve = easing.match(/^cubic-bezier\((.+)\)$/);
    if (curve) {
      const [x1, y1, x2, y2] = curve[1].split(',').map(Number);
      $('#curve-line').setAttribute('d', 'M16 80 C' + [16 + x1 * 160, 80 - y1 * 64, 16 + x2 * 160, 80 - y2 * 64, 176, 16].join(' '));
    } else $('#curve-line').setAttribute('d', 'M16 80 L176 16');
    const time = token(pattern.duration);
    const ms = Math.round(parseFloat(time) * (time.endsWith('ms') ? 1 : 1000) * (pattern.durationFactor ?? 1));
    play.disabled = slow.disabled = !ms || reducedMotionFor(graph);
    graph.style.setProperty('--preview-ease', easing);
    graph.style.setProperty('--preview-duration', (slow.checked ? 4 : 1) * ms + 'ms');
    $('#pattern-trigger').textContent = pattern.trigger;
    $('#pattern-time').textContent = play.disabled ? 'Estático' : ms + ' ms'
      + (pattern.delay ? ' · Demora de ' + token(pattern.delay) : '');
    $('#pattern-curve').textContent = pattern.easing + ' · ' + easing;
    $('#pattern-fallback').textContent = pattern.reducedMotion;
    const count = entries.filter(entry => entry.motion.includes(picker.value)).length;
    link.textContent = 'Ver ' + count + (count === 1 ? ' pieza' : ' piezas');
  }

  link.addEventListener('click', () => {
    const field = $('#contract-search');
    field.value = 'motion:' + picker.value;
    field.dispatchEvent(new Event('input'));
  });
  play.addEventListener('click', () => {
    render();
    if (play.disabled) return;
    graph.getBoundingClientRect();
    graph.dataset.play = '';
  });
  slow.addEventListener('change', render);
  picker.addEventListener('change', render);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', render);
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  render();
}
