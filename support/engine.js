'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Engine — resolves one declarative catalog case into a real Pactum request,
// fires it (role-aware), and returns a normalized response for the classifier.
// No assertions here: the engine only *executes*; classifier.js *judges*.
// ─────────────────────────────────────────────────────────────────────────────

const pactum = require('pactum');
const auth = require('../config/auth');
const { baselines } = require('../constants/requestBodies');
const fixtures = require('../constants/fixtures');
const { runtime } = require('./runtime');

let seq = 0;
const rand = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.floor(Math.random() * 1e4)}`;

// Resolve template tokens inside strings (deep).
function subst(v) {
  if (typeof v === 'string') {
    return v
      .replace(/\{\{RANDOM\}\}/g, rand())
      .replace(/\{\{ISSUE_KEY\}\}/g, runtime.issueKey || (fixtures.DEFAULT_PROJECT.key + '-1'))
      .replace(/\{\{PROJECT\}\}/g, fixtures.DEFAULT_PROJECT.key);
  }
  if (Array.isArray(v)) return v.map(subst);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = subst(val);
    return out;
  }
  return v;
}

// Resolve a path param name → concrete value. `{id}` is overloaded (comment /
// worklog / version / sprint), so we disambiguate by the segment preceding it.
function resolveParam(name, kind, pathTemplate = '') {
  if (kind === 'MISSING') {
    if (name === 'key') return fixtures.MISSING.issueKey;
    if (name === 'propKey') return fixtures.MISSING.propKey;
    if (name === 'moveTo') return fixtures.MISSING.versionId;
    if (name === 'id') {
      if (/\/comment\/\{id\}/.test(pathTemplate)) return fixtures.MISSING.commentId;
      if (/\/worklog\/\{id\}/.test(pathTemplate)) return fixtures.MISSING.worklogId;
      if (/\/version\/\{id\}/.test(pathTemplate)) return fixtures.MISSING.versionId;
      if (/\/sprint\/\{id\}/.test(pathTemplate)) return fixtures.MISSING.sprintId;
    }
    return fixtures.MISSING.issueId;
  }
  // VALID — prefer runtime-seeded ids, fall back to a sensible default.
  switch (name) {
    case 'key': return runtime.issueKey || (fixtures.DEFAULT_PROJECT.key + '-1');
    case 'propKey': return 'negsuite-prop';
    case 'moveTo': return runtime.versionId || fixtures.MISSING.versionId;
    case 'id':
      if (/\/comment\/\{id\}/.test(pathTemplate)) return runtime.commentId || '10000';
      if (/\/worklog\/\{id\}/.test(pathTemplate)) return runtime.worklogId || '10000';
      if (/\/version\/\{id\}/.test(pathTemplate)) return runtime.versionId || '10000';
      if (/\/sprint\/\{id\}/.test(pathTemplate)) return runtime.sprintId || fixtures.MISSING.sprintId;
      return runtime.commentId || runtime.worklogId || runtime.versionId || '10000';
    default: return '10000';
  }
}

function buildUrl(c) {
  let p = c.pathTemplate;
  for (const [name, kind] of Object.entries(c.pathParams || {})) {
    // An explicit pathValues override (e.g. a deliberately-invalid propKey) wins
    // over the VALID/MISSING fixture resolution.
    const val = (c.pathValues && c.pathValues[name] !== undefined)
      ? c.pathValues[name]
      : resolveParam(name, kind, c.pathTemplate);
    p = p.replace(`{${name}}`, encodeURIComponent(val));
  }
  let url = auth.BASE_URL.replace(/\/$/, '') + p;
  if (c.query) url += c.query;
  return url;
}

function resolveBody(c) {
  if (c.body === null || c.body === undefined) return { kind: 'none' };
  let body = c.body === 'BASELINE' ? baselines[c.endpoint] : c.body;
  if (body === undefined) return { kind: 'none' }; // no baseline defined
  body = subst(body);
  // Non-JSON content type → raw text body (415 cases).
  if (c.contentType && !/json/i.test(c.contentType)) {
    return { kind: 'raw', value: typeof body === 'string' ? body : JSON.stringify(body), contentType: c.contentType };
  }
  return { kind: 'json', value: body };
}

function applyAuth(spec, role) {
  const ctx = auth.context(role);
  if (ctx.kind === 'basic') {
    spec.withAuth(ctx.email, ctx.token);
  } else if (ctx.kind === 'bad') {
    spec.withAuth(auth.roles.admin.email, 'DEFINITELY-NOT-A-VALID-TOKEN');
  } else if (ctx.kind === 'malformed') {
    spec.withHeaders('Authorization', 'Basic %%%not-base64%%%');
  } // 'none' → attach nothing
  return ctx;
}

/**
 * Fire one case. Returns:
 *   { fired:true, status, body, headers, ctx } on execution
 *   { fired:false, reason } when skipped (not-runnable or unprovisioned role)
 */
async function fireCase(c) {
  if (!c.runnable) return { fired: false, reason: c.skipReason || 'flagged' };

  const ctx = auth.context(c.authRole);
  if (ctx.kind === 'basic' && !ctx.provisioned) {
    return { fired: false, reason: 'pending-creds', role: c.authRole };
  }

  const spec = pactum.spec();
  const method = (c.method || 'GET').toLowerCase();
  spec[method](buildUrl(c));
  applyAuth(spec, c.authRole);

  if (c.headers && c.headers._drop) {
    // (attachments) nothing to drop on a fresh spec — recorded for reporting only.
  }

  const body = resolveBody(c);
  if (body.kind === 'json') {
    // Pactum's withJson treats a STRING arg as a filename — only objects/arrays are safe.
    // Bare-JSON bodies (e.g. watchers = a quoted accountId) go through withBody.
    if (body.value !== null && typeof body.value === 'object') spec.withJson(body.value);
    else { spec.withHeaders('Content-Type', 'application/json'); spec.withBody(JSON.stringify(body.value)); }
  } else if (body.kind === 'raw') {
    spec.withHeaders('Content-Type', body.contentType);
    spec.withBody(body.value);
  }

  spec.withRequestTimeout(30000);

  const res = await tossWithBackoff(() => rebuild(c), spec);
  if (res.__networkError) {
    return { fired: true, status: 0, body: { _error: res.__networkError }, headers: {}, ctx };
  }

  return {
    fired: true,
    status: res.statusCode,
    body: res.json !== undefined ? res.json : res.body,
    headers: res.headers || {},
    ctx,
  };
}

// Build a fresh spec for a case (specs are single-use, so retries need a rebuild).
function rebuild(c) {
  const spec = pactum.spec();
  spec[(c.method || 'GET').toLowerCase()](buildUrl(c));
  applyAuth(spec, c.authRole);
  const body = resolveBody(c);
  if (body.kind === 'json') {
    if (body.value !== null && typeof body.value === 'object') spec.withJson(body.value);
    else { spec.withHeaders('Content-Type', 'application/json'); spec.withBody(JSON.stringify(body.value)); }
  } else if (body.kind === 'raw') {
    spec.withHeaders('Content-Type', body.contentType);
    spec.withBody(body.value);
  }
  spec.withRequestTimeout(30000);
  return spec;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Retry on transient rate-limit / gateway errors so the full sweep doesn't flake.
// A deliberate 429 case is deferred (never runnable), so retrying 429 is safe here.
const TRANSIENT = new Set([429, 502, 503, 504]);
async function tossWithBackoff(makeSpec, firstSpec, maxRetries = 2) {
  let spec = firstSpec;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await spec.toss();
      if (TRANSIENT.has(res.statusCode) && attempt < maxRetries) {
        const retryAfter = Number(res.headers && res.headers['retry-after']);
        await sleep(Number.isFinite(retryAfter) ? retryAfter * 1000 : 500 * Math.pow(3, attempt));
        spec = makeSpec();
        continue;
      }
      return res;
    } catch (err) {
      if (attempt >= maxRetries) return { __networkError: String((err && err.message) || err) };
      await sleep(500 * Math.pow(3, attempt));
      spec = makeSpec();
    }
  }
  return { __networkError: 'exhausted retries' };
}

module.exports = { fireCase, buildUrl, resolveBody };
