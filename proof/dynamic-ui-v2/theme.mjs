import { setPreviewTheme } from './preview.mjs';
import { axes, applyMorph, normalizeMorph } from '../../tokens/theme-morph.mjs';
import { reducedMotionFor } from '../../motion/milpa-motion.js';
import { $, all, node, button, setPressed, setNavigation, json, resource } from './ui.mjs';

const labels = {
  mode: 'Modo', density: 'Densidad', contrast: 'Contraste', accentHue: 'Matiz de acento',
  accentChroma: 'Intensidad', neutralTint: 'Neutros', radius: 'Esquinas', borderWeight: 'Bordes',
  fontPreset: 'Tipografía', scale: 'Escala', navStyle: 'Navegación', reducedMotion: 'Reducir movimiento',
};
const values = {
  dark: 'Oscuro', light: 'Claro', compact: 'Compacta', comfortable: 'Cómoda', spacious: 'Amplia',
  standard: 'Estándar · AA', high: 'Alto · AAA', muted: 'Suave', balanced: 'Media', vivid: 'Viva',
  warm: 'Cálidos', neutral: 'Neutros', cool: 'Fríos', none: 'Rectas', subtle: 'Sutiles',
  rounded: 'Redondas', pill: 'Píldora', hairline: 'Finos', regular: 'Normales', strong: 'Gruesos',
  'grotesk-mono': 'Grotesk + mono', 'system-sans': 'Sistema', 'editorial-serif': 'Editorial',
  sm: 'Pequeña', md: 'Mediana', lg: 'Grande', sidebar: 'Lateral', rail: 'Iconos', topbar: 'Superior',
};

const view = document.documentElement;
const settings = $('#settings');
const dialog = $('#theme');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let spec = normalizeMorph();
let recipes = [];

function showMotion() {
  const reduced = reducedMotionFor(view);
  $('#motion-summary').textContent = reduce.matches
    ? 'El sistema operativo ha reducido el movimiento. Esta preferencia tiene prioridad.'
    : reduced ? 'Movimiento reducido. Los estados se muestran de inmediato.'
      : 'Movimiento completo. Prueba la entrada, el reordenamiento y la espera.';
  const styles = getComputedStyle(view);
  const names = { fast: 'Pulsación', base: 'Despliegue', moderate: 'Entrada y orden', slow: 'Resalte', deliberate: 'Espera' };
  $('#timings').replaceChildren(...Object.entries(names).map(([key, label]) => {
    const row = node('div', 'mui-kv__row');
    const time = reduced ? 'Estático' : styles.getPropertyValue('--dur-' + key).trim();
    row.append(node('dt', 'mui-kv__label', label), node('dd', 'mui-kv__value', time));
    return row;
  }));
}

function apply(input) {
  spec = applyMorph($('#theme-tokens'), input);
  setPreviewTheme(spec);
  const { mode, chrome, palette } = spec;
  $('#wordmark').setAttribute('src', resource('../logo/wordmark/milpa-wordmark-color-' + mode + '.svg'));
  $('#mode-switch').setAttribute('aria-label', 'Cambiar a modo ' + (mode === 'dark' ? 'claro' : 'oscuro'));
  $('#motion-switch').checked = chrome.reducedMotion;
  const match = recipes.find(entry => JSON.stringify(normalizeMorph(entry.spec)) === JSON.stringify(spec));
  $('#skin-name').textContent = match?.name || 'A medida';
  for (const btn of all('[data-recipe]')) setPressed(btn, btn.dataset.recipe === match?.id);
  for (const el of all('select, input', settings)) {
    const value = el.dataset.group ? spec[el.dataset.group][el.name] : spec[el.name];
    if (el.type === 'checkbox') el.checked = value;
    else if (el.value !== String(value)) el.value = value;
  }
  $('#angle').value = palette.accentHue + '°';
  setNavigation(false);
  showMotion();
}

function addControl(key, options, group = '') {
  const label = node('label', 'mui-field');
  const caption = node('span', 'mui-field__label', labels[key]);
  let control;
  if (key === 'accentHue') {
    label.classList.add('wide');
    control = node('input');
    Object.assign(control, { type: 'range', min: options.min, max: options.max, step: 1 });
    const output = node('output');
    output.id = 'angle';
    output.htmlFor.add('axis-' + key);
    caption.append(' · ', output);
    label.append(caption, control);
  } else if (key === 'reducedMotion') {
    label.className = 'mui-choice wide';
    control = node('input', 'mui-switch');
    control.type = 'checkbox';
    control.setAttribute('role', 'switch');
    label.append(control, caption);
  } else {
    control = node('select', 'mui-select');
    const wrap = node('span', 'mui-select-wrap');
    for (const value of options) control.add(new Option(values[value], value));
    wrap.append(control);
    label.append(caption, wrap);
  }
  control.name = key;
  control.id = 'axis-' + key;
  control.dataset.group = group;
  control.addEventListener('input', () => {
    const value = control.type === 'checkbox' ? control.checked
      : control.type === 'range' ? control.valueAsNumber : control.value;
    if (group) spec[group][key] = value;
    else spec[key] = value;
    apply(spec);
  });
  settings.append(label);
}

export async function theme() {
  for (const [key, options] of Object.entries(axes)) {
    if (Array.isArray(options)) addControl(key, options);
    else for (const [subkey, values] of Object.entries(options)) addControl(subkey, values, key);
  }
  $('#customize').addEventListener('click', () => dialog.showModal());
  $('#done').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
  $('#mode-switch').addEventListener('click', () => apply({ ...spec, mode: spec.mode === 'dark' ? 'light' : 'dark' }));
  $('#motion-switch').addEventListener('change', event => {
    spec.chrome.reducedMotion = event.target.checked;
    apply(spec);
  });
  $('#export').addEventListener('click', () => {
    const el = node('a');
    el.href = URL.createObjectURL(new Blob([JSON.stringify(spec, null, 2) + '\n'], { type: 'application/json' }));
    el.download = 'milpa-theme.json';
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 1000);
  });
  reduce.addEventListener('change', showMotion);
  apply(spec);
  recipes = (await json('../theme.contract.json')).safeThemeMorph.recipes;
  for (const entry of recipes) {
    const btn = button('mui-btn mui-btn--sm', entry.name, () => apply(entry.spec));
    btn.dataset.recipe = entry.id;
    $('#presets').append(btn);
  }
  apply(spec);
}
