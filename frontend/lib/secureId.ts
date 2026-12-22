const ALPHABET_64 = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
const SYMBOLS = ['$', '~', '_', '-'];
const DIGITS = '0123456789';
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ROUND_KEYS = [0xBEEF, 0xCAFE, 0x1337, 0x9876];

function roundFunction(val: number, key: number): number {
  const term1 = (Math.imul(val, 31337) + key) & 0xFFFF;
  const term2 = (val >>> 5) & 0xFFFF;
  const term3 = (val << 9) & 0xFFFF;
  return (term1 ^ term2 ^ term3) & 0xFFFF;
}

/**
 * Encodes an integer ID into a safe 10-character obfuscated string
 * containing letters, digits, and safe special symbols ($, ~, _, -).
 * Reversible with decodeSecureId.
 */
export function encodeSecureId(id?: number | null): string {
  if (!id || id <= 0) return '';

  let left = (id >>> 16) & 0xFFFF;
  let right = id & 0xFFFF;

  for (let i = 0; i < 4; i++) {
    const temp = (left ^ roundFunction(right, ROUND_KEYS[i])) & 0xFFFF;
    left = right;
    right = temp;
  }

  const scrambled = ((left << 16) | right) >>> 0;
  const checksum = (((Math.imul(id, 109) + 37) ^ (id >>> 4)) & 0xFF) >>> 0;

  const c1 = scrambled & 0x3F;
  const c2 = (scrambled >>> 6) & 0x3F;
  const c3 = (scrambled >>> 12) & 0x3F;
  const c5 = (scrambled >>> 18) & 0x3F;
  const c6 = (scrambled >>> 24) & 0x3F;
  const c8 = checksum & 0x3F;
  const c9 = (((checksum >>> 6) | ((scrambled >>> 30) << 2))) & 0x3F;

  const letterIdx = (Math.imul(id, 7) + 13) % 52;
  const symbolIdx = (Math.imul(id, 3) + checksum) % 4;
  const digitIdx = (Math.imul(id, 11) + 5) % 10;

  return (
    LETTERS[letterIdx] +
    ALPHABET_64[c1] +
    ALPHABET_64[c2] +
    ALPHABET_64[c3] +
    SYMBOLS[symbolIdx] +
    ALPHABET_64[c5] +
    ALPHABET_64[c6] +
    DIGITS[digitIdx] +
    ALPHABET_64[c8] +
    ALPHABET_64[c9]
  );
}

/**
 * Decodes a 10-character secure ID back to its original integer ID.
 * Returns null if invalid or checksum fails.
 */
export function decodeSecureId(hash?: string | null): number | null {
  if (!hash || typeof hash !== 'string') return null;
  const trimmed = hash.trim();
  if (trimmed.length !== 10) {
    if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
    return null;
  }

  const p1 = ALPHABET_64.indexOf(trimmed[1]);
  const p2 = ALPHABET_64.indexOf(trimmed[2]);
  const p3 = ALPHABET_64.indexOf(trimmed[3]);
  const p5 = ALPHABET_64.indexOf(trimmed[5]);
  const p6 = ALPHABET_64.indexOf(trimmed[6]);
  const p8 = ALPHABET_64.indexOf(trimmed[8]);
  const p9 = ALPHABET_64.indexOf(trimmed[9]);

  if (p1 === -1 || p2 === -1 || p3 === -1 || p5 === -1 || p6 === -1 || p8 === -1 || p9 === -1) {
    return null;
  }

  const highBits = (p9 >>> 2) & 0x3;
  const scrambled = (p1 | (p2 << 6) | (p3 << 12) | (p5 << 18) | (p6 << 24) | (highBits << 30)) >>> 0;
  const checksum = (p8 | ((p9 & 0x3) << 6)) >>> 0;

  let left = (scrambled >>> 16) & 0xFFFF;
  let right = scrambled & 0xFFFF;

  for (let i = 3; i >= 0; i--) {
    const temp = (right ^ roundFunction(left, ROUND_KEYS[i])) & 0xFFFF;
    right = left;
    left = temp;
  }

  const id = ((left << 16) | right) >>> 0;
  if (id <= 0) return null;

  const expectedChecksum = (((Math.imul(id, 109) + 37) ^ (id >>> 4)) & 0xFF) >>> 0;
  if (checksum !== expectedChecksum) return null;

  return id;
}

/**
 * Helper to get a secure ID for a record item, falling back to item.secure_id or encoded id.
 */
export function getRecordSecureId(item?: { id?: number; secure_id?: string } | null): string {
  if (!item) return '';
  if (item.secure_id && item.secure_id.length === 10) return item.secure_id;
  if (item.id) return encodeSecureId(item.id);
  return '';
}

export default encodeSecureId;
