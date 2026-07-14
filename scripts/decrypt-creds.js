'use strict';

// Verify decryption of config/secrets.enc.json (password defaults to "mozark").
// Usage:  npm run creds:decrypt              (masked)
//         npm run creds:decrypt -- --full    (show full tokens)
//         CREDS_KEY='private-pw' npm run creds:decrypt   (override password)

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { decryptString, isEncrypted } = require('../config/crypto');

const src = path.join(__dirname, '..', 'config', 'secrets.enc.json');
if (!fs.existsSync(src)) { console.error('No config/secrets.enc.json — run `npm run creds:encrypt` first.'); process.exit(1); }

const full = process.argv.includes('--full');
const mask = (t) => (!t ? '(none)' : full ? t : `${t.slice(0, 8)}…${t.slice(-6)} (${t.length} chars)`);

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
console.log('Decrypting config/secrets.enc.json:\n');
let ok = true;
for (const [role, v] of Object.entries(data.roles || {})) {
  try {
    const token = isEncrypted(v.token) ? decryptString(v.token) : v.token;
    console.log(`  ${role.padEnd(9)} ${v.email || '(no email)'}  →  ${mask(token)}`);
  } catch (e) {
    ok = false;
    console.log(`  ${role.padEnd(9)} DECRYPT FAILED — wrong CREDS_KEY? (${e.message})`);
  }
}
process.exit(ok ? 0 : 1);
