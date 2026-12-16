/* Milpa motion config — for GSAP / ScrollTrigger. Mirrors milpa-tokens.css. */
export const motion = {
  duration: { instant: 0, fast: 0.12, base: 0.2, moderate: 0.32, slow: 0.48, deliberate: 0.72 }, // seconds
  ease:     { standard: 'power2.out', settle: 'power3.out', grano: 'expo.out', in: 'power2.in', linear: 'none' },
  easeCSS:  { standard: [0.4,0,0.2,1], settle: [0.2,0.8,0.2,1], grano: [0.16,1,0.3,1], in: [0.4,0,1,1] },
  stagger:  { tight: 0.04, base: 0.07, loose: 0.12 },
  rise:     { sm: 8, base: 16, lg: 32 },
  scrollTrigger: { start: 'top 80%', end: 'bottom 60%', toggleActions: 'play none none reverse' },
};

export const prefersReducedMotion =
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/* Signature — the grano kernels assembling into the M:
gsap.from('.grano', {
  y: motion.rise.base, opacity: 0,
  duration: motion.duration.slow, ease: motion.ease.grano,
  stagger: motion.stagger.base,
  scrollTrigger: { trigger: '#hero', ...motion.scrollTrigger },
}); */

/** Lee ambas preferencias en cada cambio, sin depender de la instantánea de arranque. */
export function reducedMotionFor(element) {
  const view = element?.ownerDocument?.defaultView;
  return Boolean(element?.closest?.('[data-reduced-motion="true"]') ||
    view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Aplica sólo el orden de una lista entrante, sin desconectar la fila
 * enfocada. Útil antes de un morph que reubica nodos con insertBefore:
 * al perder el foco, el renderer podría sobrescribir un borrador local.
 * Devuelve false sin mutar ante claves ausentes/repetidas, altas, bajas,
 * cambios de elemento o contenido mixto. El host decide esos conflictos.
 */
export function reorderKeyed(list, incoming) {
  if (!list?.children?.length || list.children.length !== incoming?.children?.length) return false;
  const rows = new Map();
  const spaces = [];
  const whitespace = node => node.nodeType === 3 && /^[\t\n\r ]*$/.test(node.nodeValue);
  for (const node of list.childNodes) {
    if (whitespace(node)) { spaces.push(node); continue; }
    const key = node.getAttribute?.('data-milpa-key');
    if (!key?.trim() || rows.has(key)) return false;
    rows.set(key, node);
  }

  // Alinear también la sangría. Un renderer puede avanzar por childNodes
  // y mover por error la fila activa si delante queda un nodo de texto.
  const order = [];
  let indent = 0;
  for (const node of incoming.childNodes) {
    if (whitespace(node)) {
      order.push(spaces[indent++] ?? list.ownerDocument.createTextNode(node.nodeValue));
      continue;
    }
    const key = node.getAttribute?.('data-milpa-key');
    const row = rows.get(key);
    if (!row || row.tagName !== node.tagName || row.namespaceURI !== node.namespaceURI) return false;
    rows.delete(key);
    order.push(row);
  }
  const focus = list.getRootNode().activeElement;
  const fixed = order.find(node => node.contains(focus)) ?? list.firstElementChild;
  const pivot = order.indexOf(fixed);
  for (const extra of spaces.slice(indent)) extra.remove();
  for (let i = pivot - 1; i >= 0; i--) {
    const right = order[i + 1];
    if (right.previousSibling !== order[i]) list.insertBefore(order[i], right);
  }
  for (let i = pivot + 1; i < order.length; i++) {
    const right = order[i - 1].nextSibling;
    if (right !== order[i]) list.insertBefore(order[i], right);
  }
  return true;
}

const moving = new WeakMap();
const keyedItems = root => Array.from(root.children).filter(el =>
  !el.hidden && el.getAttribute('data-milpa-key') && el.getClientRects().length);

/**
 * FLIP opcional para una colección o para varias listas del mismo documento.
 * Conserva la identidad al pasar un nodo de una columna a otra.
 * El callback síncrono conserva toda la responsabilidad sobre DOM, foco y estado.
 * Devuelve el resultado del callback incluso sin soporte para Web Animations.
 */
export function animateMorph(container, mutate) {
  const roots = Array.isArray(container) ? container : [container];
  const [root] = roots;
  const view = root?.ownerDocument?.defaultView;
  const skip = el => !el?.isConnected || el.ownerDocument !== root.ownerDocument || reducedMotionFor(el);
  if (!view?.Element?.prototype.animate || !view.matchMedia || !view.CSS?.supports('translate', '1px')
    || roots.some(skip)) return mutate();

  // Medir todo antes de cancelar. Si llega otra actualización a mitad del
  // recorrido, la posición pintada es el origen de la siguiente transición.
  const before = new Map(roots.flatMap(keyedItems).map(el => [el, {
    key: el.getAttribute('data-milpa-key'), rect: el.getBoundingClientRect(),
  }]));
  for (const el of before.keys()) moving.get(el)?.cancel();
  const result = mutate();
  if (!before.size || roots.some(skip)) return result;

  const style = view.getComputedStyle(root);
  const time = style.getPropertyValue('--dur-moderate').trim();
  const duration = /^\d*\.?\d+m?s$/.test(time) ? parseFloat(time) * (time.endsWith('ms') ? 1 : 1000) : 0;
  const easing = style.getPropertyValue('--ease-settle').trim();
  if (!duration || !view.CSS.supports('animation-timing-function', easing)) return result;
  const animations = [];
  const after = roots.flatMap(keyedItems)
    .filter(el => before.get(el)?.key === el.getAttribute('data-milpa-key') && !reducedMotionFor(el))
    .map(el => [el, el.getBoundingClientRect()]);
  for (const [el, rect] of after) {
    const first = before.get(el).rect;
    const x = first.left - rect.left, y = first.top - rect.top;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
    let animation;
    try {
      animation = el.animate(
        [{ translate: `${x}px ${y}px` }, { translate: 'none' }],
        { duration, easing },
      );
    } catch {
      // CSS acepta listas de curvas, WAAPI sólo una. Un tema externo no
      // debe convertir una mutación ya aplicada en una acción fallida.
      continue;
    }
    moving.set(el, animation);
    animations.push(animation);
  }
  if (!animations.length) return result;

  // Un cambio a movimiento reducido durante el viaje también detiene WAAPI.
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  const cancelIfReduced = () => {
    for (const animation of animations) {
      if (reducedMotionFor(animation.effect?.target ?? root)) animation.cancel();
    }
  };
  const observer = new view.MutationObserver(cancelIfReduced);
  const observed = new Set();
  for (const list of roots) {
    for (let el = list; el && !observed.has(el); el = el.parentElement) {
      observer.observe(el, { attributes: true, subtree: roots.includes(el), attributeFilter: ['data-reduced-motion'] });
      observed.add(el);
    }
  }
  preference.addEventListener('change', cancelIfReduced);
  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    preference.removeEventListener('change', cancelIfReduced);
    observer.disconnect();
    for (const animation of animations) {
      const el = animation.effect?.target;
      if (moving.get(el) === animation) moving.delete(el);
    }
  });
  return result;
}
