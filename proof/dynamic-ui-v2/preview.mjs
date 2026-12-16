import { applyMorph } from '../../tokens/theme-morph.mjs';
import { $, all } from './ui.mjs';

// El marco sólo recibe los ejemplos del paquete. El texto que introduce
// el usuario nunca se convierte en marcado. Tampoco se ejecutan scripts
// de ejemplo, se envían formularios ni se siguen destinos del fragmento.
function sample(doc, html) {
  const tpl = doc.createElement('template');
  tpl.innerHTML = html;
  for (const el of all('script, style, link, iframe, frame, object, embed, base, meta, template', tpl.content)) el.remove();
  for (const el of all('*', tpl.content)) {
    for (const key of el.getAttributeNames()) {
      if (/^(on|src|poster|action|formaction|autofocus|target|ping|download|xlink:)/i.test(key)) el.removeAttribute(key);
    }
    if (el.hasAttribute('href')) {
      el.removeAttribute('href');
      if (!el.hasAttribute('role')) el.setAttribute('role', 'link');
      el.setAttribute('aria-disabled', 'true');
    }
    if (el.localName === 'button') el.type = 'button';
  }
  // El contenido nativo sigue funcionando incluso con scripts deshabilitados.
  for (const form of all('form', tpl.content)) {
    const wrapper = doc.createElement('div');
    wrapper.className = form.className;
    wrapper.append(...form.childNodes);
    form.replaceWith(wrapper);
  }
  for (const img of all('img', tpl.content)) {
    // Ilustración del mismo proof para los recursos que pertenecen al host.
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 400 180');
    if (img.alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', img.alt);
    } else svg.setAttribute('aria-hidden', 'true');
    svg.append(...[...$('#court').children].map(node => doc.importNode(node, true)));
    img.replaceWith(svg);
  }
  const mixed = $('#sel-all', tpl.content);
  if (mixed) mixed.indeterminate = true;
  for (const dialog of all('dialog', tpl.content)) dialog.open = true;
  return tpl.content;
}

function connect(frame) {
  const doc = frame.contentDocument;
  doc.documentElement.lang = 'es-MX';
  const policy = doc.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  // Firefox no equipara 'self' de about:srcdoc con el origen del documento
  // anfitrión para las fuentes. La copia portátil sólo carga fuentes data:.
  const host = /^https?:$/.test(location.protocol) ? ' ' + location.origin : '';
  policy.content = "default-src 'none'; style-src 'unsafe-inline'; font-src data:" + host + "; form-action 'none'; base-uri 'none'";
  doc.head.append(policy);
  function style(css) {
    const tag = doc.createElement('style');
    tag.textContent = css;
    doc.head.append(tag);
    return tag;
  }

  for (const sheet of document.styleSheets) {
    if (sheet.ownerNode?.id === 'theme-tokens') continue;
    const rules = [...sheet.cssRules];
    const fonts = rules.filter(rule => rule.type === CSSRule.FONT_FACE_RULE);
    // El último archivo contiene las fuentes y la composición privada de la demo.
    style((fonts.length ? fonts : rules).map(rule => rule.cssText).join('\n'));
  }
  style(`
    html { color-scheme: dark; background: var(--bg); }
    html[data-theme="light"] { color-scheme: light; }
    body { margin: 0; padding: var(--space-4); color: var(--text); font: var(--text-base)/var(--leading-normal) var(--font-body); }
    :where(h1,h2,h3,h4,p,figure) { margin: 0; }
    :where(a) { color: var(--accent-text); }
    :where(img,svg) { max-width: 100%; }
    :where(body:has(.mui-tooltip)) { padding-block: var(--space-12); text-align: center; }
  `);
  recipe = style('');
  applyMorph(recipe, currentTheme);
  // Cambiar el tamaño del marco puede volver a dimensionar el contenido.
  // Agrupar las escrituras en el siguiente dibujo evita realimentar la
  // entrega de ResizeObserver al cambiar rápidamente de ejemplo o de tema.
  let pending = false;
  new ResizeObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (doc !== frame.contentDocument || !frame.getClientRects().length) return;
      const fixed = $('dialog, .mui-toast-viewport, .mui-menu, .mui-shell, .mui-sidebar', doc);
      const size = fixed ? 408 : Math.ceil(doc.body.getBoundingClientRect().height) + 4;
      if (frame.style.getPropertyValue('--sample-height') !== size + 'px') {
        frame.style.setProperty('--sample-height', size + 'px');
      }
    });
  }).observe(doc.body);
  return doc;
}

let doc, recipe, currentTheme;
export function setPreviewTheme(theme) {
  currentTheme = theme;
  if (recipe?.isConnected) applyMorph(recipe, currentTheme);
}

export function preview(name, examples) {
  const frame = $('#contract-preview');
  if (!doc || doc !== frame.contentDocument) doc = connect(frame);
  const picker = $('#contract-choice');
  picker.replaceChildren(...examples.map((ex, i) => new Option(ex.title, i)));
  picker.closest('label').hidden = examples.length === 1;
  function show() {
    const example = examples[picker.selectedIndex];
    frame.title = 'Vista previa de ' + name + ' · ' + example.title;
    doc.title = frame.title;
    doc.body.replaceChildren(sample(doc, example.html));
    doc.documentElement.scrollTop = 0;
    $('#contract-code').textContent = example.html;
  }
  picker.onchange = show;
  show();
}
