/** Mismo cómputo para un skin L1 y para los tokens resueltos de un morph. */
import { compose, luminance, parseColor, ratio } from '../tokens/color.mjs';

export function checkContrast(tokens, pairs, mode, contrast) {
  const errors = [];
  const colors = new Map();
  const get = key => {
    if (!colors.has(key)) colors.set(key, parseColor(tokens[key]));
    return colors.get(key);
  };
  const bg = get('--bg');
  if (!bg || bg.a !== 1) return { count: 0, errors: ['--bg debe ser un color opaco'] };
  let count = 0;
  for (const p of pairs) {
    if (p.themes && !p.themes.includes(mode)) continue;
    count++;
    const fg = get(p.fg), surface = get(p.bg);
    if (!fg || !surface) {
      errors.push(`Color ilegible en ${p.fg}=${tokens[p.fg]} / ${p.bg}=${tokens[p.bg]}`);
      continue;
    }
    const base = compose(surface, bg);
    const value = ratio(luminance(compose(fg, base)), luminance(base));
    const min = contrast === 'high' ? p.high : p.min;
    if (!(value >= min)) errors.push(`${p.fg} / ${p.bg} = ${value.toFixed(3)} (mín. ${min})`);
  }
  return { count, errors };
}

// --- form validators por grupo (Task 1 del contrato: validation.form.types) ---
const LEN = /^-?(\d*\.?\d+)(px|rem|em|ch|vw|vh|%)$|^0$/;
const TIME = /^(\d*\.?\d+)(ms|s)$/;
const NUM = /^-?\d*\.?\d+$/;
const FUNC = /^(calc|min|max|clamp)\(.*\)$/;
const isLen = (v) => { v = v.trim(); return FUNC.test(v) || v.split(/\s+/).every((p) => LEN.test(p)); };
const groupOf = (tokName, contract) => {
  for (const [g, list] of Object.entries(contract.requiredTokens)) {
    if (g === 'color') continue;
    if (list.includes(tokName)) return g;
  }
  return null;
};
const wellFormed = (g, name, v) => {
  if (v === '' ) return false;
  if (g === 'type') {
    if (name.startsWith('font-')) return v.length > 0;               // familia no-vacía
    if (name.startsWith('leading-')) return NUM.test(v);
    if (name.startsWith('weight-')) return NUM.test(v) && +v >= 1 && +v <= 1000;
    return isLen(v);                                                  // text-*, tracking-*
  }
  if (g === 'space' || g === 'radius' || g === 'size') return isLen(v);
  if (g === 'zIndex') return /^-?\d+$/.test(v);
  if (g === 'motion') {
    if (name.startsWith('dur-') || name.startsWith('stagger-')) return TIME.test(v);
    if (name.startsWith('ease-')) return /^(linear|cubic-bezier\(|steps\()/.test(v);
    return isLen(v);                                                  // rise-*
  }
  if (g === 'elevation') return v.length > 0;
  if (g === 'effect') {
    if (name === 'border-style') return /^(solid|dashed|dotted|double|none|groove|ridge|inset|outset|hidden)$/.test(v);
    if (name.startsWith('blur-')) return isLen(v);
    if (name === 'surface-backdrop') return v === 'none' || v.trim().split(/\s+/).every((p) => /^[a-z-]+\(.*\)$/.test(p));
  }
  return true;
};

export function checkForm(tokens, contract) {
  const errors = [];
  for (const [name, value] of Object.entries(tokens)) {
    const group = groupOf(name, contract);
    if (group && !wellFormed(group, name.slice(2), value.trim())) {
      errors.push(`FORM FAIL  ${name}: ${value.trim()}  (grupo ${group})`);
    }
  }
  return errors;
}
