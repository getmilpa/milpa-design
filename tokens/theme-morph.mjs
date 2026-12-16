/**
 * Referencia de SafeThemeMorph para el build, los gates y la demostración.
 * Derivación sin DOM ni I/O. Sólo applyMorph actualiza el documento del host.
 */
import { compose, luminance, oklchToHex as hex, parseColor, ratio } from './color.mjs';

export const thresholds = {
  standard: { text: 4.5, muted: 4.5, ui: 3 },
  high: { text: 7, muted: 5.5, ui: 4.5 },
};

// La primera opción de cada lista coincide con SafeThemeMorph::defaults().
export const axes = {
  mode: ['dark', 'light'],
  density: ['comfortable', 'compact', 'spacious'],
  contrast: ['standard', 'high'],
  palette: {
    accentHue: { min: 0, max: 360, default: 85 },
    accentChroma: ['balanced', 'muted', 'vivid'],
    neutralTint: ['warm', 'neutral', 'cool'],
  },
  geometry: {
    radius: ['subtle', 'none', 'rounded', 'pill'],
    borderWeight: ['regular', 'hairline', 'strong'],
  },
  typography: {
    fontPreset: ['grotesk-mono', 'system-sans', 'editorial-serif'],
    scale: ['md', 'sm', 'lg'],
  },
  chrome: { navStyle: ['sidebar', 'rail', 'topbar'], reducedMotion: [false, true] },
};

export function normalizeMorph(spec = {}) {
  function section(data, schema, path) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new TypeError(`${path} debe ser un objeto`);
    }
    for (const key of Object.keys(data)) {
      if (!Object.hasOwn(schema, key)) throw new TypeError(`Clave desconocida: ${path}.${key}`);
    }
    const result = {};
    for (const [key, rule] of Object.entries(schema)) {
      const present = Object.hasOwn(data, key);
      if (Array.isArray(rule)) {
        result[key] = present ? data[key] : rule[0];
        if (rule.includes(result[key])) continue;
      } else if (key === 'accentHue') {
        const hue = present ? data[key] : rule.default;
        if (Number.isFinite(hue) && hue >= rule.min && hue <= rule.max) {
          result[key] = hue;
          continue;
        }
      } else {
        result[key] = section(present ? data[key] : {}, rule, `${path}.${key}`);
        continue;
      }
      throw new TypeError(`Valor inválido: ${path}.${key}`);
    }
    return result;
  }
  return section(spec, axes, 'theme');
}

const rem = value => `${Number(value.toFixed(4))}rem`;

export function densityTokens(density) {
  const k = { compact: 0.8, comfortable: 1, spacious: 1.25 }[density];
  const tokens = { '--control-min': `max(${40 * k}px, ${rem(2.5 * k)})` };
  for (const step of [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8]) {
    tokens['--space-' + String(step).replace('.', '_')] = rem(k * step / 4);
  }
  return tokens;
}

function geometryTokens({ radius, borderWeight }) {
  const steps = {
    none:    [0, 0, 0, 0, 0, 0, 0],
    subtle:  [0.25, 0.375, 0.5, 0.625, 0.875, 1.25, 1.75],
    rounded: [0.375, 0.5, 0.75, 1, 1.25, 1.75, 2.25],
    pill:    [0.5, 0.75, '9999px', 1.25, 1.75, 2.25, 2.75],
  }[radius];
  const tokens = { '--border-width': { hairline: '0.5px', regular: '1px', strong: '2px' }[borderWeight] };
  ['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl'].forEach((size, i) => {
    tokens['--radius-' + size] = typeof steps[i] === 'string' ? steps[i] : steps[i] ? rem(steps[i]) : '0';
  });
  return tokens;
}

function typeTokens({ fontPreset, scale }) {
  const grotesk = fontPreset === 'grotesk-mono', editorial = fontPreset === 'editorial-serif';
  const body = grotesk ? "'Space Grotesk', system-ui, sans-serif"
    : 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const serif = editorial ? 'Georgia, "Iowan Old Style", "Times New Roman", serif' : body;
  const tokens = {
    '--font-heading': editorial ? serif : body,
    '--font-body': body,
    '--font-serif': serif,
    '--font-mono': grotesk ? "'Space Mono', ui-monospace, monospace"
      : 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  };
  const factor = { sm: 0.92, md: 1, lg: 1.08 }[scale];
  const px = { '2xs': 11, xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 38, '5xl': 48, '6xl': 60 };
  for (const [name, size] of Object.entries(px)) tokens['--text-' + name] = rem(size * factor / 16);
  return tokens;
}

function chromeTokens({ navStyle, reducedMotion }) {
  const tokens = { '--sidebar-w': { sidebar: '16rem', rail: '4.5rem', topbar: '0rem' }[navStyle] };
  if (reducedMotion) {
    for (const key of ['fast', 'base', 'moderate', 'slow', 'deliberate']) tokens['--dur-' + key] = '0ms';
    for (const key of ['tight', 'base', 'loose']) tokens['--stagger-' + key] = '0ms';
  }
  return tokens;
}

// Los seis matices conservan su separación al cambiar de marca. Rota la serie
// para empezar por el más próximo al acento, sin teñir todos los datos de marca.
function series(hue, dark, paint) {
  // Anclas compartidas para no permutar las series al cambiar de modo.
  const anchors = [85, 255, 170, 350, 215, 45];
  const colors = dark ? [
    [0.895, 0.2, 100], [0.645, 0.175, 270], [0.895, 0.15, 175],
    [0.665, 0.175, 5], [0.775, 0.1, 230], [0.765, 0.125, 60],
  ] : [
    [0.51, 0.2, 90], [0.52, 0.2, 270], [0.41, 0.175, 180],
    [0.53, 0.2, 345], [0.29, 0.175, 230], [0.3, 0.15, 30],
  ];
  const distance = h => Math.abs(((h - hue + 540) % 360) - 180);
  const first = anchors.reduce((i, h, j) => distance(h) < distance(anchors[i]) ? j : i, 0);
  const tokens = {};
  for (let i = 0; i < colors.length; i++) {
    const [l, c, h] = colors[(i + first) % colors.length];
    const key = '--viz-' + (i + 1);
    tokens[key] = paint(l, c, h);
    tokens[key + '-active'] = paint(l + (dark ? 0.045 : -0.045), c, h);
  }
  return tokens;
}

function colors({ mode, contrast, palette, geometry }) {
  const { accentHue: hue, accentChroma, neutralTint } = palette;
  const dark = mode === 'dark', high = contrast === 'high';
  const target = thresholds[contrast];
  const [nh, nc] = { warm: [65, 0.014], neutral: [0, 0], cool: [250, 0.015] }[neutralTint];
  const chroma = { muted: 0.09, balanced: 0.145, vivid: 0.2 }[accentChroma];
  const neutral = (d, l, saturation = 1) => hex(dark ? d : l, nc * saturation, nh);
  const bg = neutral(high ? 0.13 : 0.17, high ? 0.99 : 0.965, dark ? 1 : 0.6);
  const surface = neutral(high ? 0.18 : 0.22, high ? 0.96 : 0.99, dark ? 1 : 0.4);
  const raised = neutral(high ? 0.24 : 0.28, 1, dark ? 1 : 0);
  // Cristal se expresa con ejes existentes. --bg siempre queda opaco.
  const glass = neutralTint === 'cool' && geometry.borderWeight === 'hairline';
  const secondaryHue = 115 + 3 * Math.sin(hue * Math.PI / 180);
  const status = { success: [150, 0.14], warning: [60, 0.15], danger: [25, 0.17], info: [245, 0.14] };
  const tint = h => hex(dark ? 0.235 : 0.94, Math.min(0.045, chroma * 0.35), h);
  const t = {
    '--bg': bg,
    '--surface': surface + (glass ? 'cc' : ''),
    '--surface-raised': raised + (glass ? 'd9' : ''),
    '--overlay': raised + (glass ? 'ee' : ''),
    '--accent-subtle': tint(hue),
    '--secondary-subtle': tint(secondaryHue),
  };
  for (const [key, [h]] of Object.entries(status)) t[`--${key}-bg`] = tint(h);

  // El peor fondo incluye tintes, superficies elevadas y vidrio compuesto.
  // Para los fills la tinta también es un fondo en la prueba simétrica.
  const lum = color => luminance(compose(parseColor(color), parseColor(bg)));
  const worst = (dark ? Math.max : Math.min)(...Object.values(t).map(lum));
  const ink = dark ? '#0b0a09' : '#ffffff';
  function paint(l, c, h, min = target.ui, fill = false) {
    const ok = color => {
      const y = lum(color);
      return ratio(y, worst) >= min && (!fill || ratio(y, lum(ink)) >= target.text);
    };
    // Mantener H y buscar el cambio de L más pequeño que pasa ya en sRGB.
    const initial = hex(l, c, h);
    if (ok(initial)) return initial;
    let good = dark ? 1 : 0, bad = l;
    for (let i = 0; i < 16; i++) {
      const mid = (good + bad) / 2;
      if (ok(hex(mid, c, h))) good = mid;
      else bad = mid;
    }
    return hex(good, c, h);
  }
  const text = (d, l, c, h) => paint(dark ? d : l, c, h, target.text);
  Object.assign(t, {
    '--text': text(0.95, 0.2, nc * 0.5, nh),
    '--text-secondary': text(0.84, 0.32, nc * 0.6, nh),
    // También hay texto pequeño sobre tintes. El generador reserva 7:1
    // incluso para muted en high aunque un skin L1 admite el piso de 5.5.
    '--text-muted': text(0.75, 0.42, nc * 0.6, nh),
    '--border-subtle': neutral(high ? 0.45 : 0.34, high ? 0.69 : 0.86),
    '--border': paint(dark ? 0.46 : 0.55, nc, nh),
    '--border-strong': paint(dark ? 0.64 : 0.43, nc, nh, high ? 5.5 : 4),
    '--text-on-accent': ink, '--on-secondary': ink, '--on-danger': ink,
    '--accent-text': text(0.8, 0.46, chroma, hue),
    '--secondary-text': text(0.77, 0.46, 0.12, secondaryHue),
    '--secondary-border': paint(dark ? 0.45 : 0.68, 0.085, secondaryHue),
  });
  for (const [key, [h, c]] of Object.entries(status)) {
    t['--' + key] = text(key === 'warning' ? 0.8 : 0.76, 0.46, c, h);
    t[`--${key}-border`] = paint(dark ? 0.42 : 0.76, 0.09, h);
  }
  for (const [key, h, c, lightness] of [
    ['accent', hue, chroma, dark ? (high ? 0.8 : 0.76) : (high ? 0.42 : 0.52)],
    ['secondary', secondaryHue, 0.12, dark ? 0.72 : 0.44],
    ['danger', status.danger[0], status.danger[1], dark ? 0.76 : 0.46],
  ]) {
    const base = '--' + key;
    const min = key === 'danger' ? target.text : target.ui;
    const step = dark ? 0.06 : -0.06;
    t[base] = paint(lightness, c, h, min, true);
    t[base + '-hover'] = paint(lightness + step, c, h, min, true);
    t[base + '-active'] = paint(lightness + (dark ? -step : 2 * step), c, h, min, true);
  }
  t['--focus'] = t['--accent-text'];
  const syntax = {
    bg: 'bg', text: 'text', keyword: 'accent-text', string: 'secondary-text',
    comment: 'text-muted', function: 'warning', number: 'info', punctuation: 'text-secondary',
    variable: 'text', tag: 'danger', attribute: 'success',
  };
  for (const [name, key] of Object.entries(syntax)) t['--syntax-' + name] = t['--' + key];
  return { ...t, ...series(hue, dark, paint), '--surface-backdrop': glass ? 'blur(14px) saturate(1.2)' : 'none' };
}

export function morphTokens(spec = {}) {
  const theme = normalizeMorph(spec);
  return {
    ...colors(theme), ...densityTokens(theme.density), ...geometryTokens(theme.geometry),
    ...typeTokens(theme.typography), ...chromeTokens(theme.chrome),
  };
}

// Sustituir el bloque completo en cada morph para retirar overrides anteriores.
export function morphCss(spec = {}) {
  const theme = normalizeMorph(spec);
  const body = Object.entries(morphTokens(theme)).map(([name, value]) => `  ${name}: ${value};`).join('\n');
  return `@layer milpa.tokens {\n:root, [data-theme="${theme.mode}"] {\n${body}\n}\n}\n`;
}

/**
 * Adaptador optativo para un documento con una etiqueta <style> reservada.
 * El host puede darle su propio nonce. Validar todo antes de tocar el DOM.
 */
export function applyMorph(style, spec = {}) {
  if (style?.localName !== 'style' || !style.isConnected) {
    throw new TypeError('Se requiere un elemento style conectado al documento');
  }
  const theme = normalizeMorph(spec);
  const css = morphCss(theme);
  const root = style.ownerDocument.documentElement;
  const { mode, contrast, density, chrome } = theme;
  const invert = root.dataset.theme !== mode && !chrome.reducedMotion;

  // Resolver fondo y texto juntos al invertir la polaridad. Interpolarlos
  // por separado produce un instante sin contraste. Los cambios del ancho
  // del shell en el mismo modo sí se asientan con la duración habitual.
  Object.assign(root.dataset, {
    theme: mode, contrast, density, navStyle: chrome.navStyle,
    reducedMotion: String(invert || chrome.reducedMotion),
  });
  style.textContent = css;
  if (invert) {
    root.getBoundingClientRect();
    root.dataset.reducedMotion = 'false';
  }
  return theme;
}
