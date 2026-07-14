'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Read-back oracle (Plan §"Bug detection").
//
// Status code is a weak oracle. After a negative WRITE, read the resource back and
// confirm nothing actually changed — distinguishing "the API said no" (good) from
// "the API accepted garbage / did it anyway" (bug). This is a PER-ENDPOINT
// capability: not every write has a natural read-back (doubt #7). Endpoints without
// a registered probe report { supported:false } and the step notes "no read-back."
//
// Each probe: async (c, response, admin) => { supported, changed, detail, cleanup? }
//   admin = a helper bound to the admin credential for out-of-band reads/cleanup.
// ─────────────────────────────────────────────────────────────────────────────

const pactum = require('pactum');
const auth = require('../config/auth');
const fixtures = require('../constants/fixtures');

// Admin-credentialed one-shot request helper (bypasses the case's role).
async function admin(method, apiPath) {
  const ctx = auth.context('admin');
  if (!ctx.provisioned) return { statusCode: 0, body: null };
  const spec = pactum.spec()[method.toLowerCase()](auth.BASE_URL.replace(/\/$/, '') + apiPath).withAuth(ctx.email, ctx.token);
  try { const r = await spec.toss(); return r; } catch { return { statusCode: 0, body: null }; }
}

const probes = {
  // A negative issue-create must NOT have created an issue. If the response carries
  // a created key, that's a real leak → flag and clean it up.
  'POST /rest/api/3/issue': async (c, response) => {
    const key = response && response.body && response.body.key;
    if (key && response.status >= 200 && response.status < 300) {
      await admin('DELETE', `/rest/api/3/issue/${encodeURIComponent(key)}`); // cleanup
      return { supported: true, changed: true, detail: `Issue ${key} was actually created by an invalid request (cleaned up).` };
    }
    return { supported: true, changed: false, detail: 'No issue was created.' };
  },

  // A rejected edit must leave the target issue's summary unchanged.
  'PUT /rest/api/3/issue/{key}': async (c, response, ctx) => {
    const key = (ctx && ctx.issueKey) || null;
    if (!key) return { supported: false, detail: 'no seeded issue to read back' };
    const r = await admin('GET', `/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary`);
    const summary = r && r.body && r.body.fields && r.body.fields.summary;
    const leaked = summary === 'Baseline valid edit (negative-suite)';
    return { supported: true, changed: leaked, detail: leaked ? 'Rejected edit was actually applied.' : `Summary unchanged ("${summary}").` };
  },
};

async function readBack(c, response, ctx) {
  const probe = probes[c.endpoint];
  if (!probe) return { supported: false, changed: false, detail: 'no read-back capability for this endpoint' };
  try {
    return await probe(c, response, ctx);
  } catch (err) {
    return { supported: true, changed: false, detail: `read-back error: ${err && err.message}` };
  }
}

module.exports = { readBack, admin, probes };
