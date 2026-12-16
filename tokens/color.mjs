/** Color compartido entre el generador paramétrico, el proof y los gates.
 * Las medidas usan los bytes sRGB publicados, nunca el OKLCH sin cuantizar. */
export function parseColor(value) {
  const s = String(value).trim();
  if (/^#[\da-f]{6}([\da-f]{2})?$/i.test(s)) {
    const [r, g, b, a = 255] = s.slice(1).match(/../g).map(v => parseInt(v, 16));
    return { r, g, b, a: a / 255 };
  }
  const m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+)(%?))?\s*\)$/i.exec(s);
  if (!m) return null;
  const [r, g, b] = m.slice(1, 4).map(Number);
  const a = m[4] === undefined ? 1 : Number(m[4]) / (m[5] ? 100 : 1);
  if (![r, g, b].every(v => v >= 0 && v <= 255) || !(a >= 0 && a <= 1)) return null;
  return { r, g, b, a };
}

export function compose(color, base) {
  if (color.a === 1) return color;
  const byte = k => Math.round(color[k] * color.a + base[k] * (1 - color.a));
  return { r: byte('r'), g: byte('g'), b: byte('b'), a: 1 };
}

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const linearRgb = ({ r, g, b }) => [r, g, b].map(v => linear(v / 255));
export function luminance(color) {
  const [r, g, b] = linearRgb(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// Mismas matrices y reducción de croma en 16 pasos que SafeThemeMorph::oklchToHex.
export function oklchToHex(lightness, chroma, hue) {
  const angle = (hue % 360) * Math.PI / 180;
  const x = Math.cos(angle), y = Math.sin(angle);
  function rgb(c) {
    const a = c * x, b = c * y;
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ];
  }
  const inGamut = channels => channels.every(v => v >= 0 && v <= 1);
  let channels = rgb(chroma);
  if (!inGamut(channels)) {
    let lo = 0, hi = chroma;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(rgb(mid))) lo = mid;
      else hi = mid;
    }
    channels = rgb(lo);
  }
  return '#' + channels.map(v => {
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.round(255 * Math.max(0, Math.min(1, srgb))).toString(16).padStart(2, '0');
  }).join('');
}
