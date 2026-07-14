'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Credential store (mirrors LCNC config/auth.js — ENV-keyed, role-bucketed,
// encrypted-at-rest).
//
// Token source, in priority order:
//   1. config/secrets.enc.json (AES-256-CBC) decrypted with password "mozark"    ← default
//      (override the password via env CREDS_KEY for real protection)
//   2. plaintext tokens in .env (JIRA_<ROLE>_TOKEN)                               ← dev
//
// Encrypt your tokens once:  npm run creds:encrypt
// Runs then decrypt transparently — no env var needed (password defaults to "mozark").
// The rest of the framework only ever calls auth.context(role).
// ─────────────────────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');
const { ENV } = require('./env');
const crypto = require('./crypto');

const SECRETS_PATH = path.join(__dirname, 'secrets.enc.json');

// Decrypt the committed secrets file if present (password defaults to "mozark").
function loadEncryptedSecrets() {
  if (!fs.existsSync(SECRETS_PATH)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(SECRETS_PATH, 'utf8'));
    const out = {};
    for (const [role, v] of Object.entries(data.roles || {})) {
      out[role] = { email: v.email || '', token: crypto.isEncrypted(v.token) ? crypto.decryptString(v.token) : (v.token || '') };
    }
    return out;
  } catch (e) {
    throw new Error(`[auth] failed to decrypt config/secrets.enc.json — wrong password/CREDS_KEY? (${e.message})`);
  }
}

const SECRETS = loadEncryptedSecrets();

// Resolve one role's credential: encrypted secrets win, else plaintext env, else default.
function credFor(role, envEmail, envToken, defaultEmail) {
  if (SECRETS && SECRETS[role]) {
    return { email: SECRETS[role].email || process.env[envEmail] || defaultEmail, token: SECRETS[role].token || '' };
  }
  return { email: process.env[envEmail] || defaultEmail, token: process.env[envToken] || '' };
}

const auth = {
  dev: {
    BASE_URL: process.env.JIRA_BASE_URL || 'https://musteryashivam.atlassian.net',
    REST: '/rest/api/3',
    AGILE: '/rest/agile/1.0',

    // token === '' means "not provisioned" → the engine marks that role's cases
    // pending-creds instead of failing.
    roles: {
      admin: credFor('admin', 'JIRA_ADMIN_EMAIL', 'JIRA_ADMIN_TOKEN', 'musteryashivam@gmail.com'),
      member: credFor('member', 'JIRA_MEMBER_EMAIL', 'JIRA_MEMBER_TOKEN', 'musteryashivam+member@gmail.com'),
      noaccess: credFor('noaccess', 'JIRA_NOACCESS_EMAIL', 'JIRA_NOACCESS_TOKEN', 'musteryashivam+noaccess@gmail.com'),
    },
  },
};

const cfg = auth[ENV];
if (!cfg) {
  throw new Error(`No auth block for ENV="${ENV}". Known: ${Object.keys(auth).join(', ')}`);
}

// Synthetic (credential-free) contexts the engine builds without an account:
//  none = no Authorization header · bad = wrong token · malformed = non-base64 scheme.
const SYNTHETIC = new Set(['none', 'bad', 'malformed']);

function context(role) {
  if (SYNTHETIC.has(role)) {
    return { role, kind: role, email: null, token: null, provisioned: true };
  }
  const r = cfg.roles[role];
  if (!r) throw new Error(`Unknown auth role "${role}". Known: ${Object.keys(cfg.roles).join(', ')}, ${[...SYNTHETIC].join(', ')}`);
  return { role, kind: 'basic', email: r.email, token: r.token, provisioned: Boolean(r.token) };
}

module.exports = {
  ENV,
  BASE_URL: cfg.BASE_URL,
  REST: cfg.REST,
  AGILE: cfg.AGILE,
  SYNTHETIC,
  context,
  roles: cfg.roles,
  encrypted: Boolean(SECRETS),
};
