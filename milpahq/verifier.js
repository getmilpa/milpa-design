/**
 * Client-side and Node WebCrypto Ed25519 verifier for milpahq/index@1.
 *
 * Matches App\Marketplace\IndexSigner (bound signature header canon):
 *   - Signature covers RFC 8785 JCS UTF-8 bytes of the index document WITH
 *     `signature: { alg, keyId }` included and ONLY `signature.value` omitted.
 *   - Unexpected extra properties inside `signature` are rejected fail-closed.
 *   - Algorithm must be `"ed25519"`, detached 64-byte signature, 32-byte raw public key.
 *   - An index without a `signature` property is honestly reported as `"unsigned"` (never `"verified"`).
 *   - Any malformed, mismatched, expired, revoked, unknown-key, or invalid signature is `"failed"`
 *     with a concrete machine-readable `reason` and human-readable `message`.
 *
 * Zero external dependencies — pure ES module + WebCrypto (`crypto.subtle`).
 *
 * Apache-2.0 · © 2026 Milpa · created by Rodrigo Vicente · with TeamX Agency
 */

import { jcsEncode } from './jcs.js';

export const INDEX_SCHEMA = 'milpahq/index@1';
export const KEYS_SCHEMA = 'milpahq/keys@1';
export const ALGORITHM = 'ed25519';
export const ED25519_PUBLIC_KEY_BYTES = 32;
export const ED25519_SIGNATURE_BYTES = 64;

const STRICT_BASE64_RE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/**
 * Check whether a value is a plain JSON object.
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
 * Require canonical RFC 4648 base64, including padding and zero unused bits.
 *
 * @param {string} input
 * @returns {Uint8Array | null}
 */
export function decodeBase64Strict(input) {
  if (typeof input !== 'string') {
    return null;
  }
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length % 4 !== 0 || !STRICT_BASE64_RE.test(trimmed)) {
    return null;
  }
  try {
    const binary = atob(trimmed);
    if (btoa(binary) !== trimmed) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Compute lowercase hex SHA-256 of a Uint8Array using WebCrypto.
 *
 * @param {Uint8Array} bytes
 * @returns {Promise<string>}
 */
export async function sha256Hex(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto subtle API is unavailable in this context');
  }
  const digest = await subtle.digest('SHA-256', bytes);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Format a 32-byte public key SHA-256 fingerprint for human inspection.
 *
 * @param {Uint8Array} pubKeyBytes
 * @returns {Promise<{ sha256: string, short: string }>}
 */
export async function publicKeyFingerprint(pubKeyBytes) {
  const hex = await sha256Hex(pubKeyBytes);
  const pairs = hex.slice(0, 16).match(/.{2}/g) || [];
  return {
    sha256: hex,
    short: `sha256:${pairs.join(':')}`,
  };
}

const ALLOWED_SIGNATURE_KEYS = new Set(['alg', 'keyId', 'value']);

/**
 * Produce the canonical RFC 8785 string of an index document for signing/verification.
 *
 * When a signature header `{ alg, keyId }` is present, it is BOUND inside the signed payload
 * (only `signature.value` is excluded) so neither `alg` nor `keyId` can be relabelled without
 * invalidating the Ed25519 signature itself. For unsigned documents, the document is canonicalised
 * as-is without a `signature` property.
 *
 * @param {Record<string, unknown>} document
 * @returns {string}
 */
export function canonicalPayloadString(document) {
  if (!isPlainObject(document)) {
    throw new Error('Index document must be a plain JSON object');
  }
  // A JSON member named "__proto__" must remain part of the signed bytes.
  const copy = Object.create(null);
  for (const key of Object.keys(document)) {
    if (key === 'signature') {
      const sig = document.signature;
      if (!isPlainObject(sig) || sig.alg !== ALGORITHM || typeof sig.keyId !== 'string' ||
          !sig.keyId.trim() || Object.keys(sig).some((k) => !ALLOWED_SIGNATURE_KEYS.has(k))) {
        throw new Error('Invalid index signature header');
      }
      copy.signature = { alg: sig.alg, keyId: sig.keyId };
    } else {
      copy[key] = document[key];
    }
  }
  return jcsEncode(copy);
}

/**
 * Parse an RFC 3339 / ISO 8601 timestamp strictly.
 *
 * @param {unknown} value
 * @returns {number | null} epoch ms or null
 */
function parseTimestamp(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(value);
  if (!match) return null;
  // Date.parse silently normalises February 30 to a date in March.
  const day = new Date(match[1]);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== match[1]) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Verify a `milpahq/index@1` document against a `milpahq/keys@1` keyring (or an out-of-band pinned
 * public key) using WebCrypto Ed25519.
 *
 * Always returns a structured verdict with `state: 'verified' | 'unsigned' | 'failed'`.
 *
 * @param {unknown} document
 * @param {unknown} keysDocument
 * @param {{ now?: Date | string | number, pinnedPublicKey?: string, expectedKeyId?: string }} [options]
 * @returns {Promise<object>}
 */
export async function verifyIndex(document, keysDocument, options = {}) {
  if (!isPlainObject(document) || document.schema !== INDEX_SCHEMA ||
      !Array.isArray(document.entries) ||
      !document.entries.every((entry) => isPlainObject(entry) && typeof entry.package === 'string') ||
      [document.cannotSay, document.invisible].some((rows) =>
        rows !== undefined && (!Array.isArray(rows) || !rows.every(isPlainObject)))) {
    return {
      state: 'failed',
      reason: 'malformed_document',
      message: `Expected a ${INDEX_SCHEMA} document with a list of entries.`,
    };
  }

  // Absence of `signature` field is an honest unsigned build (never a placeholder, never verified).
  if (!Object.prototype.hasOwnProperty.call(document, 'signature')) {
    let canonicalText;
    let canonicalBytes;
    let payloadSha256 = null;
    try {
      canonicalText = canonicalPayloadString(document);
      canonicalBytes = new TextEncoder().encode(canonicalText);
      if (globalThis.crypto?.subtle) {
        payloadSha256 = await sha256Hex(canonicalBytes);
      }
    } catch (err) {
      return {
        state: 'failed',
        reason: 'canonicalisation_error',
        message: `Index payload cannot be canonicalised under RFC 8785 JCS: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    return {
      state: 'unsigned',
      reason: 'no_signature',
      message:
        'This index carries no signature field. An unsigned build makes no cryptographic provenance claim.',
      payloadSha256,
      canonicalBytesLength: canonicalBytes.byteLength,
    };
  }

  const signature = document.signature;
  if (!isPlainObject(signature)) {
    return {
      state: 'failed',
      reason: 'malformed_signature',
      message: 'The signature field is present but is not an object — placeholders or null signatures are rejected.',
    };
  }

  const extraSigKeys = Object.keys(signature).filter((k) => !ALLOWED_SIGNATURE_KEYS.has(k));
  if (extraSigKeys.length > 0) {
    return {
      state: 'failed',
      reason: 'unexpected_signature_fields',
      message: `Signature object carries unexpected field(s): ${extraSigKeys.join(', ')}.`,
      alg: typeof signature.alg === 'string' ? signature.alg : null,
      keyId: typeof signature.keyId === 'string' ? signature.keyId : null,
    };
  }

  if (signature.alg !== ALGORITHM) {
    return {
      state: 'failed',
      reason: 'unsupported_algorithm',
      message: `The signature must use "${ALGORITHM}".`,
      alg: typeof signature.alg === 'string' ? signature.alg : null,
      keyId: typeof signature.keyId === 'string' ? signature.keyId : null,
    };
  }

  if (typeof signature.keyId !== 'string' || signature.keyId.trim() === '') {
    return {
      state: 'failed',
      reason: 'missing_key_id',
      message: 'Signature is missing a non-empty keyId.',
      alg: ALGORITHM,
      keyId: null,
    };
  }

  const keyId = signature.keyId;

  // Canonicalize the bound signing payload (with `signature: { alg, keyId }` included, `value` omitted).
  let canonicalText;
  let canonicalBytes;
  let payloadSha256 = null;
  try {
    canonicalText = canonicalPayloadString(document);
    canonicalBytes = new TextEncoder().encode(canonicalText);
    if (globalThis.crypto?.subtle) {
      payloadSha256 = await sha256Hex(canonicalBytes);
    }
  } catch (err) {
    return {
      state: 'failed',
      reason: 'canonicalisation_error',
      message: `Index payload cannot be canonicalised under RFC 8785 JCS: ${err instanceof Error ? err.message : String(err)}`,
      alg: ALGORITHM,
      keyId,
    };
  }

  const baseInfo = {
    payloadSha256,
    canonicalBytesLength: canonicalBytes.byteLength,
  };

  if (options.expectedKeyId != null && keyId !== options.expectedKeyId) {
    return {
      state: 'failed',
      reason: 'key_id_mismatch',
      message: `The signature keyId "${keyId}" differs from the expected identifier.`,
      alg: ALGORITHM,
      keyId,
      ...baseInfo,
    };
  }

  if (typeof signature.value !== 'string' || signature.value.trim() === '') {
    return {
      state: 'failed',
      reason: 'missing_signature_value',
      message: `Signature for key "${keyId}" has no base64 signature value.`,
      alg: ALGORITHM,
      keyId,
      ...baseInfo,
    };
  }

  const sigBytes = decodeBase64Strict(signature.value);
  if (sigBytes === null || sigBytes.byteLength !== ED25519_SIGNATURE_BYTES) {
    return {
      state: 'failed',
      reason: 'invalid_signature_encoding',
      message: `Signature value for key "${keyId}" is not a valid 64-byte base64 Ed25519 signature.`,
      alg: ALGORITHM,
      keyId,
      ...baseInfo,
    };
  }

  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : typeof options.now === 'string'
          ? parseTimestamp(options.now)
          : Date.now();

  let pubKeyBase64 = null;
  let pubKeyBytes = null;
  let keySource = 'keys.json';
  let keyMeta = null;
  let expectedFingerprint;

  if (options.pinnedPublicKey != null) {
    keySource = 'pinned';
    pubKeyBase64 = typeof options.pinnedPublicKey === 'string' ? options.pinnedPublicKey.trim() : '';
    pubKeyBytes = decodeBase64Strict(pubKeyBase64);
    if (pubKeyBytes === null || pubKeyBytes.byteLength !== ED25519_PUBLIC_KEY_BYTES) {
      return {
        state: 'failed',
        reason: 'invalid_pinned_public_key',
        message: 'Pinned public key is not a valid 32-byte base64 Ed25519 public key.',
        alg: ALGORITHM,
        keyId,
        keySource,
        ...baseInfo,
      };
    }
  } else {
    if (
      !isPlainObject(keysDocument) ||
      keysDocument.schema !== KEYS_SCHEMA ||
      !Array.isArray(keysDocument.keys)
    ) {
      return {
        state: 'failed',
        reason: 'keys_unavailable',
        message: `Signing keyring (${KEYS_SCHEMA}) could not be loaded or has an invalid schema.`,
        alg: ALGORITHM,
        keyId,
        ...baseInfo,
      };
    }

    const matches = keysDocument.keys.filter(
      (entry) => isPlainObject(entry) && entry.keyId === keyId
    );

    if (matches.length === 0) {
      return {
        state: 'failed',
        reason: 'unknown_key_id',
        message: `Key "${keyId}" named by the signature was not found in keys.json.`,
        alg: ALGORITHM,
        keyId,
        ...baseInfo,
      };
    }

    if (matches.length > 1) {
      return {
        state: 'failed',
        reason: 'duplicate_key_id',
        message: `Multiple entries in keys.json share keyId "${keyId}". Each ID must be unique.`,
        alg: ALGORITHM,
        keyId,
        ...baseInfo,
      };
    }

    const keyEntry = matches[0];
    expectedFingerprint = keyEntry.sha256_fingerprint;
    keyMeta = {
      status: typeof keyEntry.status === 'string' ? keyEntry.status : null,
      validFrom: typeof keyEntry.validFrom === 'string' ? keyEntry.validFrom : null,
      validUntil: typeof keyEntry.validUntil === 'string' ? keyEntry.validUntil : null,
      revokedAt: typeof keyEntry.revokedAt === 'string' ? keyEntry.revokedAt : null,
      revocationReason:
        typeof keyEntry.revocationReason === 'string' ? keyEntry.revocationReason : null,
      purpose: typeof keyEntry.purpose === 'string' ? keyEntry.purpose : null,
    };

    if (keyEntry.alg !== ALGORITHM) {
      return {
        state: 'failed',
        reason: 'key_algorithm_mismatch',
        message: `Key "${keyId}" must use "${ALGORITHM}".`,
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }

    if (keyEntry.status === 'revoked' || keyEntry.revokedAt != null) {
      const detail = keyMeta.revocationReason ? ` (${keyMeta.revocationReason})` : '';
      return {
        state: 'failed',
        reason: 'key_revoked',
        message: `Key "${keyId}" is revoked in keys.json${detail}. Signatures from revoked keys are rejected.`,
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }

    if (keyEntry.status !== 'active') {
      return {
        state: 'failed',
        reason: 'key_inactive',
        message: `Key "${keyId}" must have active status.`,
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }

    if (!Number.isFinite(nowMs)) {
      return {
        state: 'failed',
        reason: 'invalid_verification_time',
        message: 'A valid verification time is required to check the key window.',
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }

    if (keyEntry.validFrom != null) {
      const fromMs = parseTimestamp(keyEntry.validFrom);
      if (fromMs === null) {
        return {
          state: 'failed',
          reason: 'invalid_key_window',
          message: `Key "${keyId}" has an unparseable validFrom timestamp.`,
          alg: ALGORITHM,
          keyId,
          keyMeta,
          ...baseInfo,
        };
      }
      if (nowMs < fromMs) {
        return {
          state: 'failed',
          reason: 'key_not_yet_valid',
          message: `Key "${keyId}" is not valid until ${keyEntry.validFrom}.`,
          alg: ALGORITHM,
          keyId,
          keyMeta,
          ...baseInfo,
        };
      }
    }

    if (keyEntry.validUntil != null) {
      const untilMs = parseTimestamp(keyEntry.validUntil);
      if (untilMs === null) {
        return {
          state: 'failed',
          reason: 'invalid_key_window',
          message: `Key "${keyId}" has an unparseable validUntil timestamp.`,
          alg: ALGORITHM,
          keyId,
          keyMeta,
          ...baseInfo,
        };
      }
      if (nowMs >= untilMs) {
        return {
          state: 'failed',
          reason: 'key_expired',
          message: `Key "${keyId}" expired at ${keyEntry.validUntil}.`,
          alg: ALGORITHM,
          keyId,
          keyMeta,
          ...baseInfo,
        };
      }
    }

    if (typeof keyEntry.publicKey !== 'string') {
      return {
        state: 'failed',
        reason: 'invalid_public_key',
        message: `Key "${keyId}" in keys.json has no publicKey string.`,
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }

    pubKeyBase64 = keyEntry.publicKey.trim();
    pubKeyBytes = decodeBase64Strict(pubKeyBase64);
    if (pubKeyBytes === null || pubKeyBytes.byteLength !== ED25519_PUBLIC_KEY_BYTES) {
      return {
        state: 'failed',
        reason: 'invalid_public_key',
        message: `Key "${keyId}" in keys.json is not a valid 32-byte base64 Ed25519 public key.`,
        alg: ALGORITHM,
        keyId,
        keyMeta,
        ...baseInfo,
      };
    }
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return {
      state: 'failed',
      reason: 'webcrypto_unavailable',
      message: 'WebCrypto subtle API is unavailable (requires a secure HTTPS/localhost context).',
      alg: ALGORITHM,
      keyId,
      keySource,
      keyMeta,
      ...baseInfo,
    };
  }

  let fp;
  let cryptoKey;
  let valid;
  try {
    fp = await publicKeyFingerprint(pubKeyBytes);
    if (expectedFingerprint !== undefined && expectedFingerprint !== fp.sha256) {
      return {
        state: 'failed',
        reason: 'fingerprint_mismatch',
        message: `The SHA-256 fingerprint in keys.json differs from the public key for "${keyId}".`,
        alg: ALGORITHM,
        keyId,
        keySource,
        keyMeta,
        ...baseInfo,
      };
    }
    cryptoKey = await subtle.importKey('raw', pubKeyBytes, { name: 'Ed25519' }, false, ['verify']);
    valid = await subtle.verify('Ed25519', cryptoKey, sigBytes, canonicalBytes);
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const detail = err instanceof Error ? err.message : String(err);
    const isUnsupported = name === 'NotSupportedError' || /not supported/i.test(detail);
    return {
      state: 'failed',
      reason: isUnsupported ? 'webcrypto_unsupported' : 'crypto_error',
      message: isUnsupported
        ? 'This browser does not support WebCrypto Ed25519 verification. Verify offline with php/sodium or upgrade the browser.'
        : `Cryptographic verification error: ${detail}`,
      alg: ALGORITHM,
      keyId,
      keySource,
      keyMeta,
      publicKeyBase64: pubKeyBase64,
      publicKeySha256: fp?.sha256,
      publicKeyFingerprint: fp?.short,
      ...baseInfo,
    };
  }

  if (!valid) {
    return {
      state: 'failed',
      reason: 'invalid_signature',
      message:
        keySource === 'pinned'
          ? `Ed25519 signature did NOT verify against your pinned key (signature claims keyId "${keyId}").`
          : `Ed25519 signature verification failed for key "${keyId}" — bytes were modified after signing or signed by a different key.`,
      alg: ALGORITHM,
      keyId,
      keySource,
      keyMeta,
      publicKeyBase64: pubKeyBase64,
      publicKeySha256: fp.sha256,
      publicKeyFingerprint: fp.short,
      ...baseInfo,
    };
  }

  return {
    state: 'verified',
    reason: 'ok',
    message:
      keySource === 'pinned'
        ? `Ed25519 signature verified against your pinned public key (keyId "${keyId}").`
        : `Ed25519 signature verified against active key "${keyId}" from keys.json.`,
    alg: ALGORITHM,
    keyId,
    keySource,
    keyMeta,
    publicKeyBase64: pubKeyBase64,
    publicKeySha256: fp.sha256,
    publicKeyFingerprint: fp.short,
    ...baseInfo,
  };
}

/**
 * Fetch `./index.json` and `./keys.json` with `cache: 'no-store'` and verify.
 *
 * @param {{ indexUrl?: string, keysUrl?: string, fetchImpl?: typeof fetch, now?: Date | string | number, pinnedPublicKey?: string, expectedKeyId?: string }} [options]
 */
export async function fetchAndVerifyIndex(options = {}) {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const indexUrl = options.indexUrl ?? './index.json';
  const keysUrl = options.keysUrl ?? './keys.json';

  async function load(url) {
    try {
      return await fetchFn(url, { cache: 'no-store' });
    } catch {
      return null;
    }
  }
  const [indexRes, keysRes] = await Promise.all([load(indexUrl), load(keysUrl)]);

  if (!indexRes || !indexRes.ok) {
    const status = indexRes ? `${indexRes.status} ${indexRes.statusText}`.trim() : 'network error';
    return {
      ok: false,
      error: `Could not fetch ${indexUrl} (${status}).`,
      document: null,
      keysDocument: null,
      verification: {
        state: 'failed',
        reason: 'fetch_failed',
        message: `Could not fetch ${indexUrl} (${status}).`,
      },
    };
  }

  let document;
  try {
    document = await indexRes.json();
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON returned from ${indexUrl}: ${err instanceof Error ? err.message : String(err)}`,
      document: null,
      keysDocument: null,
      verification: {
        state: 'failed',
        reason: 'invalid_json',
        message: `Response from ${indexUrl} is not valid JSON.`,
      },
    };
  }

  let keysDocument = null;
  if (keysRes && keysRes.ok) {
    try {
      keysDocument = await keysRes.json();
    } catch {
      keysDocument = null;
    }
  }

  const verification = await verifyIndex(document, keysDocument, {
    now: options.now,
    pinnedPublicKey: options.pinnedPublicKey,
    expectedKeyId: options.expectedKeyId,
  });

  return {
    ok: true,
    error: null,
    document,
    keysDocument,
    verification,
  };
}
