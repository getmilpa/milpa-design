/**
 * Dependencias públicas directas del CSS de cada familia. En una regla
 * compartida, cada familia que figura en el selector usa las mismas variables.
 * Las dependencias de slots compuestos se consultan en su propio contrato.
 */
const families = {
  'mui-avatar': ['mui-avatar-group'],
  'mui-checkbox': ['mui-choice'],
  'mui-radio': ['mui-choice'],
  'mui-switch': ['mui-choice'],
  'mui-search': ['mui-search-trigger'],
  'mui-toast': ['mui-toast-viewport'],
  'mui-input': ['mui-input-group'],
  'mui-select': ['mui-select-wrap'],
  'mui-progress': ['mui-progress-group'],
  'mui-table': ['mui-table-wrap'],
  'mui-page': ['mui-section', 'mui-container'],
};

export function contractTokens(css, cls, defined) {
  const roots = [cls, ...(families[cls] ?? [])];
  const belongs = name => roots.some(root =>
    name === root || name.startsWith(root + '__') || name.startsWith(root + '--'));
  const found = new Set();
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (![...selectors.matchAll(/\.(mui-[\w-]+)/g)].some(m => belongs(m[1]))) continue;
    for (const [, name] of body.matchAll(/var\(\s*--([\w-]+)/g)) {
      if (defined.has(name)) found.add('--' + name);
    }
  }
  return found;
}
