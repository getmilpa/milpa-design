/**
 * RFC 8785 JSON Canonicalization Scheme (JCS) — exact cross-language parity with
 * App\Marketplace\Jcs in PHP (milpahq/index@1).
 *
 * Refuses values that cannot be serialized identically in PHP and JavaScript:
 *   - non-integer numbers (floats, NaN, Infinity)
 *   - integers outside ±(2^53 - 1) (Number.MIN_SAFE_INTEGER .. Number.MAX_SAFE_INTEGER)
 *   - strings with unpaired UTF-16 surrogates (invalid UTF-8)
 *   - non-plain objects (Date, Map, Set, RegExp, functions, symbols, BigInt, undefined)
 *
 * Keys are sorted by UTF-16 code unit order (RFC 8785 §3.2.3).
 * Strings escape only ", \, \b, \t, \n, \f, \r, and other U+0000..U+001F as \u00xx;
 * U+2028, U+2029, "/", and all other valid Unicode scalar values are emitted raw.
 *
 * Apache-2.0 · © 2026 Milpa · created by Rodrigo Vicente · with TeamX Agency
 */

/**
 * Compare two strings by UTF-16 code unit order (RFC 8785 §3.2.3).
 * Never uses localeCompare.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareUtf16CodeUnits(a, b) {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const diff = a.charCodeAt(i) - b.charCodeAt(i);
    if (diff !== 0) {
      return diff;
    }
  }
  return a.length - b.length;
}

/**
 * Canonicalize a string according to RFC 8785, rejecting unpaired UTF-16 surrogates
 * (which cannot be represented as valid UTF-8).
 *
 * @param {string} value
 * @returns {string}
 */
function encodeString(value) {
  let out = '"';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);

    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= value.length) {
        throw new Error('a string with an unpaired high UTF-16 surrogate cannot be canonicalised as valid UTF-8');
      }
      const next = value.charCodeAt(i + 1);
      if (next < 0xdc00 || next > 0xdfff) {
        throw new Error('a string with an unpaired high UTF-16 surrogate cannot be canonicalised as valid UTF-8');
      }
      out += value[i] + value[i + 1];
      i += 1;
      continue;
    }

    if (code >= 0xdc00 && code <= 0xdfff) {
      throw new Error('a string with an unpaired low UTF-16 surrogate cannot be canonicalised as valid UTF-8');
    }

    switch (code) {
      case 0x22:
        out += '\\"';
        break;
      case 0x5c:
        out += '\\\\';
        break;
      case 0x08:
        out += '\\b';
        break;
      case 0x09:
        out += '\\t';
        break;
      case 0x0a:
        out += '\\n';
        break;
      case 0x0c:
        out += '\\f';
        break;
      case 0x0d:
        out += '\\r';
        break;
      default:
        if (code < 0x20) {
          out += '\\u' + code.toString(16).padStart(4, '0');
        } else {
          out += value[i];
        }
        break;
    }
  }
  return out + '"';
}

/**
 * Determine whether a value is a plain JSON object ({} or Object.create(null)).
 *
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Produce the canonical RFC 8785 UTF-8 string representation of a JSON value.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function jcsEncode(value) {
  if (value === null) {
    return 'null';
  }

  const type = typeof value;

  if (type === 'boolean') {
    return value ? 'true' : 'false';
  }

  if (type === 'number') {
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error(
        `a float cannot be canonicalised identically in PHP and JavaScript — say it as a string: ${String(value)}`
      );
    }
    if (!Number.isSafeInteger(value)) {
      throw new Error(
        `an integer beyond 2^53-1 cannot round-trip through a JavaScript verifier: ${String(value)}`
      );
    }
    return Object.is(value, -0) ? '0' : String(value);
  }

  if (type === 'string') {
    return encodeString(value);
  }

  if (Array.isArray(value)) {
    const items = new Array(value.length);
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value) || value[i] === undefined) {
        throw new Error(`array element at index ${i} is undefined and cannot be canonicalised`);
      }
      items[i] = jcsEncode(value[i]);
    }
    return '[' + items.join(',') + ']';
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort(compareUtf16CodeUnits);
    const parts = new Array(keys.length);
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      const v = value[k];
      if (v === undefined) {
        throw new Error(`object property "${k}" is undefined and cannot be canonicalised`);
      }
      parts[i] = encodeString(k) + ':' + jcsEncode(v);
    }
    return '{' + parts.join(',') + '}';
  }

  throw new Error(
    `only arrays, plain objects, strings, safe integers, booleans and null can be canonicalised, got ${type}`
  );
}

/**
 * Encode a JSON value to its canonical RFC 8785 UTF-8 byte sequence.
 *
 * @param {unknown} value
 * @returns {Uint8Array}
 */
export function jcsEncodeBytes(value) {
  return new TextEncoder().encode(jcsEncode(value));
}
