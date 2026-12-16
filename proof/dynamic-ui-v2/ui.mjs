export const $ = (selector, root = document) => root.querySelector(selector);
export const all = (selector, root = document) => [...root.querySelectorAll(selector)];
export function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

export function button(className, text, action) {
  const el = node('button', className, text);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}

export const pressed = el => el.getAttribute('aria-pressed') === 'true';
export function setPressed(el, value) {
  el.setAttribute('aria-pressed', String(value));
}

// La exportación portátil incluye los mismos JSON y vectores que sirve el repositorio.
const bundle = document.getElementById('milpa-files');
const files = bundle ? JSON.parse(bundle.textContent) : null;
const links = new Map();
export function resource(path) {
  if (!files) return path;
  if (!Object.hasOwn(files, path)) throw new Error('Falta el recurso ' + path);
  if (typeof files[path] === 'string') return files[path];
  if (!links.has(path)) {
    const blob = new Blob([JSON.stringify(files[path], null, 2)], { type: 'application/json' });
    links.set(path, URL.createObjectURL(blob));
  }
  return links.get(path);
}

export async function json(path) {
  if (files && Object.hasOwn(files, path)) return files[path];
  const response = await fetch(resource(path));
  if (!response.ok) throw new Error(path + ' · ' + response.status);
  return response.json();
}

// Repetir una intención explícita, sin sustituir controles ni perder el foco.
export function signal(el, motion = 'change') {
  if (el.dataset.motion === motion) {
    delete el.dataset.motion;
    el.getBoundingClientRect();
  }
  el.dataset.motion = motion;
}

export function tabs() {
  for (const list of all('[role="tablist"]')) {
    const tabs = all('[role="tab"]', list);
    const vertical = list.getAttribute('aria-orientation') === 'vertical';
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    function select(target) {
      for (const tab of tabs) {
        const active = target === tab;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      }
      target.focus();
    }
    for (const [index, tab] of tabs.entries()) {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        const offset = { Home: 0, End: tabs.length - 1, [next]: index + 1, [previous]: index - 1 }[event.key];
        if (offset == null) return;
        event.preventDefault();
        select(tabs[(offset + tabs.length) % tabs.length]);
      });
    }
  }
}

const mobile = matchMedia('(max-width: 960px)');
const isDrawer = () => mobile.matches && document.documentElement.dataset.navStyle !== 'topbar';
export function setNavigation(open) {
  const shown = isDrawer() && open;
  $('#shell').dataset.navOpen = String(shown);
  $('.mui-topbar__nav-toggle').setAttribute('aria-expanded', String(shown));
  $('#nav').inert = isDrawer() && !shown;
  for (const el of all('#main, .mui-shell__skip, .mui-topbar')) el.inert = shown;
  if (shown) $('#nav-close').focus();
}

export function navigation() {
  const toggle = $('.mui-topbar__nav-toggle');
  const close = () => {
    setNavigation(false);
    toggle.focus();
  };
  toggle.addEventListener('click', () => setNavigation(true));
  $('#nav-close').addEventListener('click', close);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#shell').dataset.navOpen === 'true') close();
  });
  document.addEventListener('click', event => {
    if ($('#shell').dataset.navOpen === 'true' && !event.target.closest('#nav, .mui-topbar')) close();
  });
  mobile.addEventListener('change', () => setNavigation(false));
  function route(initial = false) {
    const anchor = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const screen = anchor?.closest('[data-screen]') || $('#agenda');
    setNavigation(false);
    for (const el of all('[data-screen]')) el.hidden = screen !== el;
    for (const link of all('.mui-sidebar__item')) {
      if (link.hash === '#' + screen.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    document.title = $('h1', screen).textContent + ' · Milpa Dynamic UI';
    const target = anchor && screen.contains(anchor) && anchor.getClientRects().length
      && anchor.hasAttribute('tabindex') ? anchor : $('#main');
    if (!initial || anchor) {
      target.focus({ preventScroll: true });
      if (target === $('#main')) window.scrollTo(0, 0);
      else target.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', () => route());
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]');
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (a.hash === '#main') {
      event.preventDefault();
      $('#main').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else if (a.hash === location.hash) {
      event.preventDefault();
      route();
    }
  });
  route(true);
}
