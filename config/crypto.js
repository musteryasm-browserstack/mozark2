'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Simple credential encryption (AES-256-CBC, key = SHA-256 of a password).
//
// Password defaults to "mozark" (overridable via env CREDS_KEY). Encrypted tokens
// live in config/secrets.enc.json and are decrypted on load by config/auth.js.
// This is light obfuscation-at-rest, not secret management — the default password
// is in the repo. Set CREDS_KEY to a private value if you want real protection.
//
//   blob format:  <iv b64>:<ciphertext b64>
// ─────────────────────────────────────────────────────────────────────────────

const crypto = require('crypto');

const DEFAULT_PASSWORD = 'mozark';
const password = () => process.env.CREDS_KEY || DEFAULT_PASSWORD;
const keyFrom = (pw) => crypto.createHash('sha256').update(String(pw)).digest(); // 32 bytes

function encryptString(plaintext, pw = password()) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', keyFrom(pw), iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  return `${iv.toString('base64')}:${ct.toString('base64')}`;
}

function decryptString(blob, pw = password()) {
  const [ivb, ctb] = String(blob).split(':');
  const decipher = crypto.createDecipheriv('aes-256-cbc', keyFrom(pw), Buffer.from(ivb, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ctb, 'base64')), decipher.final()]).toString('utf8');
}

// Our blobs are "<base64>:<base64>". Jira tokens contain '_' / '-' and no ':',
// so this cleanly distinguishes an encrypted value from a plaintext token.
const isEncrypted = (s) => typeof s === 'string' && /^[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/.test(s);

module.exports = { encryptString, decryptString, isEncrypted, DEFAULT_PASSWORD };
