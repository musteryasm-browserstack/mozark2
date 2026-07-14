'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Generic case templating + runnability policy (Plan §"How automation is generated"
// step 1). One planner per HTTP code stamps a declarative case directive from
// {method, path, code}. The directive is JSON-serializable data — the engine
// interprets it at run time (no closures in the emitted catalog).
//
// Policy encodes what recon proved about THIS site so we never emit false passes:
//   • project-resource 403 → needs-scheme (site default scheme is permissive)
//   • global-admin 403      → runnable via the `member` role (lacks global ADMINISTER)
//   • hard 409/413 without a hand-authored trigger → deferred (best-effort)
// (See docs/recon-findings.md and docs/flagged-cases.md.)
// ─────────────────────────────────────────────────────────────────────────────

const fixtures = require('../constants/fixtures');

// Endpoints where the `member` role produces a genuine 403 (global-admin actions
// member lacks — confirmed: global ADMINISTER = false).
const GLOBAL_ADMIN = new Set([
  'POST /rest/api/3/project',
  'PUT /rest/api/3/project/{key}',
  'POST /rest/api/3/user',
  'POST /rest/api/3/group',
  'POST /rest/api/3/webhook',
  'DELETE /rest/api/3/webhook',
]);

function pathParams(path) {
  return (path.match(/\{(\w+)\}/g) || []).map((s) => s.slice(1, -1));
}

// For 404 the missing resource must be a genuine LOOKUP param. `propKey` is a
// client-chosen UPSERT key (a missing one is normal → 201, not 404), so it is
// never the miss target. Among the real lookups, the last one is missed:
//   /issue/{key}                       → key MISSING
//   /issue/{key}/comment/{id}          → id MISSING  (IDOR), key valid
//   /issue/{key}/properties/{propKey}  → key MISSING, propKey valid
//   /issue/{key}/worklog/{id}/properties/{propKey} → id MISSING (worklog), others valid
function paramPlan(path, code) {
  const params = pathParams(path);
  const plan = {};
  const lookups = params.filter((p) => p !== 'propKey');
  const missTarget = code === 404 ? (lookups[lookups.length - 1] ?? params[params.length - 1]) : null;
  params.forEach((p) => { plan[p] = (p === missTarget) ? 'MISSING' : 'VALID'; });
  return plan;
}

const base = (ep, code, extra) => ({
  method: ep.method,
  pathTemplate: ep.path,
  expected: code,
  pathParams: paramPlan(ep.path, code),
  authRole: 'admin',
  body: null,
  headers: null,
  contentType: null,
  query: null,
  runnable: true,
  skipReason: null,
  generic: true,
  ...extra,
});

// Per-code planners. `trig` is the merged hand-authored trigger (or undefined).
const PLANNERS = {
  400: (ep, trig) => trig
    ? base(ep, 400, { authRole: 'admin', body: trig.body ?? null, query: trig.query ?? null,
        pathValues: trig.pathValues ?? null,
        contentType: trig.contentType ?? null, headers: trig.dropHeaders ? { _drop: trig.dropHeaders } : null,
        multipart: trig.multipart ?? false, note: trig.note, security: trig.security, generic: false })
    : base(ep, 400, { body: ep.method === 'GET' ? null : {}, query: ep.method === 'GET' ? '' : null,
        note: 'generic invalid: empty/absent payload' }),

  401: (ep) => base(ep, 401, { authRole: 'none', body: writeBody(ep), note: 'no Authorization header' }),

  403: (ep) => {
    // Global-admin actions: member lacks global ADMINISTER → clean 403 today.
    if (GLOBAL_ADMIN.has(ep.key)) {
      return base(ep, 403, { authRole: 'member', body: writeBody(ep), note: 'global-admin action as member' });
    }
    // Project WRITE 403: runnable via member ONLY when a restrictive scheme is applied
    // (member browses but can't write). Blocked on the Jira Free plan (schemes locked).
    const isWrite = ['POST', 'PUT', 'DELETE'].includes(ep.method);
    if (fixtures.RESTRICTIVE_SCHEME && isWrite) {
      return base(ep, 403, { authRole: 'member', body: writeBody(ep), note: 'project write forbidden for member (restrictive scheme)' });
    }
    return base(ep, 403, { authRole: 'member', body: writeBody(ep), runnable: false, skipReason: 'env-free-plan',
      note: 'project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b)' });
  },

  // Body/query-driven 404 (no path param to miss) MUST use a hand-authored trigger,
  // else a valid baseline would actually CREATE a resource. Path-param 404s use MISSING.
  404: (ep, trig) => trig
    ? base(ep, 404, { body: trig.body ?? writeBody(ep), query: trig.query ?? null, note: trig.note, generic: false })
    : base(ep, 404, { body: writeBody(ep), note: 'nonexistent resource in path' }),

  405: (ep, trig, rep) => base(ep, 405, { method: rep.method, pathTemplate: rep.path, pathParams: {},
    note: rep.note, generic: true }),

  409: (ep, trig) => trig
    ? base(ep, 409, { body: trig.body ?? null, note: trig.note, generic: false })
    : base(ep, 409, { runnable: false, skipReason: 'needs-fixture',
        note: 'conflict needs a pre-existing/stale resource — deferred' }),

  413: (ep, trig) => trig
    ? base(ep, 413, { body: trig.body ?? null, query: trig.query ?? null, note: trig.note, generic: false })
    : base(ep, 413, { runnable: false, skipReason: 'needs-trigger',
        note: 'oversize payload is endpoint-specific — deferred (no hand-authored trigger)' }),

  414: (ep, trig) => trig
    ? base(ep, 414, { body: writeBody(ep), query: trig.query ?? null, note: trig.note, generic: false })
    : base(ep, 414, { runnable: false, skipReason: 'needs-trigger', note: 'URL-length case deferred' }),

  415: (ep, trig) => trig
    ? base(ep, 415, { contentType: trig.contentType, body: trig.body, note: trig.note, generic: false })
    : base(ep, 415, { contentType: 'text/plain', body: 'this is not json', note: 'generic text/plain body' }),

  429: (ep) => base(ep, 429, { runnable: false, skipReason: 'best-effort',
    note: 'rate-limit is cost-budget based on Jira Cloud — non-deterministic, deferred' }),
};

// Whether a valid baseline body should accompany the request (writes yes, GET/DELETE no).
function writeBody(ep) {
  return (ep.method === 'POST' || ep.method === 'PUT') ? 'BASELINE' : null;
}

module.exports = { PLANNERS, GLOBAL_ADMIN, pathParams };
