/**
 * contrast-pairs.mjs — los pares de contraste del quality floor COMO DATOS.
 * Única fuente de verdad: los consume verify-contrast.mjs (gate de CI) y
 * build-tokens.mjs (los emite dentro de theme.contract.json para que el
 * framework pueda validar themes inyectados). Formato:
 *   [ fg-role, bg-role, min, themes? ]   themes opcional restringe el par.
 */

// `themes` opcional restringe el par a ciertos temas. `text-on-accent/accent` = fill dorado, SOLO
// en dark: en light el primario es ghost (sin fill oro), cubierto por accent-text/bg + accent/bg.
export const PAIRS = [
  ['text', 'bg', 4.5], ['text-secondary', 'bg', 4.5], ['text-muted', 'bg', 4.5],
  ['text-secondary', 'surface', 4.5], ['text-muted', 'surface', 4.5],
  ['accent-text', 'bg', 4.5], ['text-on-accent', 'accent', 4.5, ['dark']],
  ['secondary-text', 'bg', 4.5], ['on-secondary', 'secondary', 4.5],
  ['success', 'bg', 4.5], ['warning', 'bg', 4.5], ['danger', 'bg', 4.5],
  ['on-danger', 'danger', 4.5], ['info', 'bg', 4.5],
  ['border', 'bg', 3], ['border-strong', 'bg', 3], ['focus', 'bg', 3], ['accent', 'bg', 3],
  // --- pares de componentes (primitives/components los consumen así) ---
  ['text-on-accent', 'accent-hover', 4.5, ['dark']], ['text-on-accent', 'accent-active', 4.5, ['dark']],
  ['on-secondary', 'secondary-hover', 4.5], ['on-secondary', 'secondary-active', 4.5],
  ['on-danger', 'danger-hover', 4.5], ['on-danger', 'danger-active', 4.5],
  ['border-strong', 'surface', 3], ['focus', 'surface', 3],
  ['text', 'surface', 4.5], // form-extras: textarea/select [readonly] (fondo surface) y texto sobre surface
  ['accent', 'surface', 3], // nav-bits: indicador de tab (subrayado oro) sobre surface
  ['accent-text', 'surface', 4.5], ['secondary-text', 'surface', 4.5],
  ['success', 'surface', 4.5], ['warning', 'surface', 4.5],
  ['danger', 'surface', 4.5], ['info', 'surface', 4.5],
  ['accent-text', 'accent-subtle', 4.5], ['secondary-text', 'secondary-subtle', 4.5],
  ['text', 'accent-subtle', 4.5], // data: fila seleccionada de .mui-table (tr[aria-selected] → td accent-subtle + text)
  ['accent', 'accent-subtle', 3], // data: borde de .mui-pagination__item[aria-current="page"] sobre su propio tinte
  ['text-secondary', 'surface-raised', 4.5], ['text', 'surface-raised', 4.5],
  // --- display-bits: Badge semántico (texto de color sobre su tinte *-bg) ---
  ['success', 'success-bg', 4.5], ['warning', 'warning-bg', 4.5],
  ['danger', 'danger-bg', 4.5], ['info', 'info-bg', 4.5],
  ['accent-active', 'accent-subtle', 3], // display-bits: borde de .mui-badge--accent sobre su tinte
  // --- display-bits: fill de .mui-progress sobre su track (surface-raised) ---
  ['accent', 'surface-raised', 3], ['success', 'surface-raised', 3],
  ['warning', 'surface-raised', 3], ['danger', 'surface-raised', 3],
  // --- feedback-overlays: Alert — cuerpo y acciones sobre los tintes *-bg
  //     (X/X-bg 4.5 ya cubierto arriba por display-bits: ícono/título del alert) ---
  ['text', 'success-bg', 4.5], ['text', 'warning-bg', 4.5],
  ['text', 'danger-bg', 4.5], ['text', 'info-bg', 4.5],
  ['text-secondary', 'success-bg', 4.5], ['text-secondary', 'warning-bg', 4.5],
  ['text-secondary', 'danger-bg', 4.5], ['text-secondary', 'info-bg', 4.5],
  ['border-strong', 'success-bg', 3], ['border-strong', 'warning-bg', 3], // boundary de .mui-btn outline en __actions
  ['border-strong', 'danger-bg', 3], ['border-strong', 'info-bg', 3],
  // --- feedback-overlays: Toast — texto, barra semántica y acciones sobre overlay ---
  ['text', 'overlay', 4.5], ['text-secondary', 'overlay', 4.5],
  ['success', 'overlay', 3], ['warning', 'overlay', 3],
  ['danger', 'overlay', 3], ['info', 'overlay', 3],
  ['secondary', 'overlay', 3], ['accent', 'overlay', 3], // boundary de --secondary/--primary en __action
  // --- artifacts: código y terminal (todo sobre --syntax-bg) ---
  ['syntax-text', 'syntax-bg', 4.5], ['syntax-keyword', 'syntax-bg', 4.5],
  ['syntax-string', 'syntax-bg', 4.5], ['syntax-comment', 'syntax-bg', 4.5],
  ['syntax-function', 'syntax-bg', 4.5], ['syntax-number', 'syntax-bg', 4.5],
  ['syntax-punctuation', 'syntax-bg', 4.5], ['syntax-variable', 'syntax-bg', 4.5],
  ['syntax-tag', 'syntax-bg', 4.5], ['syntax-attribute', 'syntax-bg', 4.5],
  ['text-secondary', 'syntax-bg', 4.5], ['text-muted', 'syntax-bg', 4.5], // header de mui-code
  ['secondary-text', 'syntax-bg', 4.5], // prompt del terminal (voz olivo)
  ['border-strong', 'syntax-bg', 3],   // boundary del bloque y del botón copiar
  ['success', 'syntax-bg', 4.5], ['danger', 'syntax-bg', 4.5], // líneas diff +/-
  ['focus', 'syntax-bg', 3],
  // --- artifacts: paleta categórica de charts (fills 3:1 sobre ambos fondos) ---
  ['viz-1', 'bg', 3], ['viz-2', 'bg', 3], ['viz-3', 'bg', 3],
  ['viz-4', 'bg', 3], ['viz-5', 'bg', 3], ['viz-6', 'bg', 3],
  ['viz-1', 'surface', 3], ['viz-2', 'surface', 3], ['viz-3', 'surface', 3],
  ['viz-4', 'surface', 3], ['viz-5', 'surface', 3], ['viz-6', 'surface', 3],
];

// Orden canónico de capas — módulo side-effect-free compartido por
// build-tokens.mjs (generador) y verify-governance.mjs (gate).
export const LAYER_ORDER =
  '@layer milpa.tokens, milpa.motion, milpa.primitives, milpa.components, milpa.artifacts, milpa.layouts;';

export const INVARIANTS = [
  'reduced-motion parity: every animated affordance has a non-animated equivalent (see motion/milpa-motion.css contract)',
  'focus-visible: interactive elements show a visible :focus-visible outline (--focus) >= 3:1 against its background',
  'data-theme: <html> always carries data-theme="dark" | "light", never absent',
  'gold is never a solid fill in light theme (light primary = ghost)',
  '--bg debe ser opaco (es la referencia de composición para superficies translúcidas / glass).',
];

// Las paletas paramétricas y el tema high cubren además los usos en superficies
// elevadas, estados activos y botones con tinta. Se mantienen los pares AA de
// las pieles L1 existentes, donde algunos bordes son sólo decorativos.
const additional = [];
function pairs(foregrounds, backgrounds, min) {
  for (const fg of foregrounds) for (const bg of backgrounds) {
    const current = PAIRS.find(p => p[0] === fg && p[1] === bg);
    if (!current || current[2] < min || current[3]) additional.push([fg, bg, min]);
  }
}
const surfaces = ['bg', 'surface', 'surface-raised', 'overlay'];
pairs(['text', 'text-secondary', 'text-muted', 'accent-text', 'secondary-text',
  'success', 'warning', 'danger', 'info'], surfaces, 4.5);
pairs(['border', 'border-strong', 'focus', 'accent', 'secondary'], surfaces, 3);
pairs(['text-on-accent'], ['accent', 'accent-hover', 'accent-active'], 4.5);
pairs(['text-secondary', 'text-muted'], ['accent-subtle', 'secondary-subtle'], 4.5);
pairs(['secondary-border'], ['secondary-subtle'], 3);
pairs(['focus'], ['accent-subtle', 'secondary-subtle'], 3);
for (const role of ['success', 'warning', 'danger', 'info']) {
  pairs([role + '-border', 'focus'], [role + '-bg'], 3);
}
for (let i = 1; i <= 6; i++) pairs(['viz-' + i, 'viz-' + i + '-active'], surfaces, 3);
export const MORPH_PAIRS = additional;

export function contrastRole(fg, min) {
  if (min === 3) return 'ui';
  return fg === 'text-muted' ? 'muted' : 'text';
}
