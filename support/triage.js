'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Triage / allowlist layer (Plan §"Infrastructure that scales").
//
// Distinguishes KNOWN-ACCEPTABLE Jira quirks from genuine findings, so HIGH
// findings stay trustworthy. Each rule is a documented, verified behaviour — every
// entry cites WHY it's acceptable (see docs/observations.md). A matched anomaly is
// downgraded out of the gate and recorded as `triaged` with its reason; it still
// appears in the report (visible, not hidden).
//
// Rules are deliberately narrow (specific endpoint+codes) except the two systemic
// Jira behaviours (existence-hiding 404, speculative-code substitution) which are
// pattern rules. Add a rule only after verifying the behaviour by hand.
// ─────────────────────────────────────────────────────────────────────────────

// Speculative tree codes: 409/413/414/415 were best-guesses; Jira often rejects with a
// different (still-clean) 4xx (e.g. an invalid transition id → 400, not 409). A
// 4xx-for-a-4xx is an acceptable rejection.
const SPECULATIVE = new Set([409, 413, 414, 415]);

const rules = [
  // ── Systemic: existence-hiding ──
  {
    id: 'existence-hiding-404',
    match: (r) => (r.code === 401 || r.code === 403) && r.status === 404,
    reason: 'Jira returns 404 (not 401/403) to unauthorized callers to avoid leaking resource existence.',
    keepVisible: false,
  },
  // ── Systemic: speculative-code substitution ──
  {
    id: 'speculative-code-substitution',
    match: (r) => SPECULATIVE.has(r.code) && r.status >= 400 && r.status < 500 && r.status !== r.code,
    reason: 'Tree code (413/414/415) was speculative; Jira rejected with a different clean 4xx.',
    keepVisible: false,
  },
  // ── Public / permissionless reads: 200 to anon or empty input is not a validation error ──
  {
    id: 'public-search-jql',
    match: (r) => r.endpoint === 'POST /rest/api/3/search/jql' && r.status === 200 && (r.code === 401 || r.code === 413),
    reason: 'JQL search is a permissionless read: anonymous / oversized queries return 200 with the visible (empty) result set.',
    keepVisible: false,
  },
  {
    id: 'public-project-search',
    match: (r) => r.endpoint === 'GET /rest/api/3/project/search' && r.status === 200,
    reason: 'project/search is a permissionless read: returns 200 with the projects visible to the caller (empty for anon).',
    keepVisible: false,
  },
  {
    id: 'public-users-search',
    match: (r) => r.endpoint === 'GET /rest/api/3/users/search' && r.status === 200 && r.code === 400,
    reason: 'users/search with no/partial query returns 200 empty, not a 400.',
    keepVisible: false,
  },
  {
    id: 'permissions-check-public',
    match: (r) => r.endpoint === 'POST /rest/api/3/permissions/check' && r.status === 200 && (r.code === 400 || r.code === 401),
    reason: 'permissions/check returns 200 with empty permissions for anon / empty body (by design — leaks nothing).',
    keepVisible: false,
  },
  // ── Verified acceptable behaviours (kept VISIBLE as observations) ──
  {
    id: 'user-create-idempotent',
    match: (r) => r.endpoint === 'POST /rest/api/3/user' && r.code === 409 && (r.status === 200 || r.status === 201),
    reason: 'create-user is idempotent by email: a duplicate returns the EXISTING account (same accountId), not a conflict. Verified.',
    keepVisible: true,
  },
  {
    id: 'remotelink-not-fetched',
    match: (r) => r.endpoint === 'POST /rest/api/3/issue/{key}/remotelink' && r.code === 400 && r.status >= 200 && r.status < 300,
    reason: 'Remote links are display-only; Jira stores the URL and never server-fetches it, so an internal URL is not SSRF.',
    keepVisible: true,
  },
  {
    id: 'self-vote-not-enforced',
    match: (r) => r.endpoint === 'POST /rest/api/3/issue/{key}/votes' && r.code === 400 && (r.status === 204 || (r.status >= 200 && r.status < 300)),
    reason: 'Jira Cloud does not enforce the classic "cannot vote for your own reported issue" rule (returns 204). Business-logic observation.',
    keepVisible: true,
  },
];

// Returns { triaged:true, ruleId, reason, keepVisible } or { triaged:false }.
function triage(rec) {
  if (!rec.fired || rec.pass) return { triaged: false };
  for (const rule of rules) {
    try {
      if (rule.match(rec)) return { triaged: true, ruleId: rule.id, reason: rule.reason, keepVisible: rule.keepVisible };
    } catch { /* rule guard */ }
  }
  return { triaged: false };
}

module.exports = { triage, rules };
