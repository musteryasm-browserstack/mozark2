'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// CANONICAL SCOPE — single source of truth for the negative-test surface.
//
// Lifted verbatim from docs/error-state-tree.html so the generator and the tree
// renderer consume the same data (Plan §"How automation is generated" — docs and
// tests never drift). The tree HTML should ultimately be *rendered from* this
// module rather than carrying its own copy.
//
// Shape:
//   D:      HTTP code -> [short-name, default-trigger]
//   GROUPS: [ groupName, [ [method, path, states[] ], ... ] ]
//           where a state is either a bare code (use D's default trigger)
//           or [code, 'specific trigger text'].
// ─────────────────────────────────────────────────────────────────────────────

const D = {
  400: ['validation', 'malformed / invalid payload'],
  401: ['authentication', 'no / malformed token'],
  403: ['authorization', 'insufficient permission'],
  404: ['not-found', 'resource does not exist'],
  405: ['method', 'unsupported HTTP verb'],
  409: ['conflict', 'invalid state / duplicate'],
  413: ['payload', 'oversized field or body'],
  414: ['URI too long', 'oversized URL'],
  415: ['content-type', 'wrong Content-Type'],
  429: ['rate limit', 'burst beyond throttle'],
};

const GROUPS = [
  ['Issues', [
    ['POST', '/rest/api/3/issue', [[400, 'missing summary, plain-string ADF'], 401, 403, [404, 'project key does not exist'], [415, 'text/plain body'], [413, 'oversized field']]],
    ['GET', '/rest/api/3/issue/{key}', [401, 403, [404, 'issue key not found']]],
    ['PUT', '/rest/api/3/issue/{key}', [400, 401, 403, 404, [409, 'stale version / concurrent edit'], 413]],
    ['DELETE', '/rest/api/3/issue/{key}', [401, 403, 404]],
    ['POST', '/rest/api/3/issue/bulk', [400, 401, 403, 404, [413, 'over ~50-item cap']]],
  ]],
  ['Transitions', [
    ['POST', '/rest/api/3/issue/{key}/transitions', [[400, 'missing screen-required fields'], 401, 403, 404, [409, 'invalid transition id']]],
  ]],
  ['Comments', [
    ['POST', '/rest/api/3/issue/{key}/comment', [[400, 'plain-string ADF body'], 401, 403, 404, 413]],
    ['PUT', '/rest/api/3/issue/{key}/comment/{id}', [400, 401, 403, [404, 'comment id (IDOR)']]],
  ]],
  ['Attachments', [
    ['POST', '/rest/api/3/issue/{key}/attachments', [[400, 'missing X-Atlassian-Token header'], 401, 403, 404, [413, 'oversized file'], [415, 'disallowed MIME type']]],
    ['DELETE', '/rest/api/3/attachment/{id}', [401, 403, [404, 'attachment IDOR']]],
  ]],
  ['Issue links', [
    ['POST', '/rest/api/3/issueLink', [[400, 'self-link / circular link'], 401, 403, 404]],
    ['POST', '/rest/api/3/issueLinkType', [400, 401, 403, [409, 'duplicate link-type name']]],
  ]],
  ['Worklogs', [
    ['POST', '/rest/api/3/issue/{key}/worklog', [[400, 'negative time, bad date'], 401, 403, 404]],
    ['PUT', '/rest/api/3/issue/{key}/worklog/{id}', [400, 401, 403, [404, 'worklog id (IDOR)']]],
  ]],
  ['Search', [
    ['POST', '/rest/api/3/search/jql', [[400, 'invalid JQL / bad pagination'], 401, [413, 'oversized JQL'], [414, 'URL too long']]],
  ]],
  ['Projects', [
    ['POST', '/rest/api/3/project', [[400, 'invalid key format'], 401, 403, [409, 'duplicate project key']]],
    ['GET', '/rest/api/3/project/search', [[400, 'bad query params'], 401]],
    ['PUT', '/rest/api/3/project/{key}', [400, 401, 403, 404]],
    ['POST', '/rest/api/3/component', [400, 401, 403, 404]],
    ['POST', '/rest/api/3/version', [400, 401, 403, 404]],
  ]],
  ['Users & groups', [
    ['GET', '/rest/api/3/user', [[400, 'missing accountId'], 401, 403, 404]],
    ['POST', '/rest/api/3/user', [400, 401, 403, [409, 'user already exists']]],
    ['GET', '/rest/api/3/users/search', [400, 401, 403]],
    ['POST', '/rest/api/3/group', [400, 401, 403, [409, 'group already exists']]],
  ]],
  ['Permissions', [
    ['GET', '/rest/api/3/mypermissions', [[400, 'unknown permission key'], 401]],
    ['POST', '/rest/api/3/permissions/check', [400, 401, 403]],
  ]],
  ['Filters & dashboards', [
    ['POST', '/rest/api/3/filter', [[400, 'invalid JQL'], 401, 403]],
    ['PUT', '/rest/api/3/filter/{id}/permission', [[400, 'share to invalid group / project'], 401, 403, 404]],
    ['POST', '/rest/api/3/dashboard', [400, 401, 403]],
  ]],
  ['Entity properties', [
    ['PUT', '/rest/api/3/issue/{key}/properties/{propKey}', [[400, 'oversized value, invalid key'], 401, 403, 404, [413, 'value over size cap']]],
    ['PUT', '/rest/api/3/comment/{id}/properties/{propKey}', [[400, 'oversized value, invalid key'], 401, 403, 404, 413]],
    ['PUT', '/rest/api/3/issue/{key}/worklog/{id}/properties/{propKey}', [400, 401, 403, 404, 413]],
  ]],
  ['Votes & watchers', [
    ['POST', '/rest/api/3/issue/{key}/votes', [[400, 'voting on own issue'], 401, 403, 404]],
    ['POST', '/rest/api/3/issue/{key}/watchers', [[400, 'invalid accountId'], 401, [403, 'add others without permission'], 404]],
  ]],
  ['Notifications', [
    ['POST', '/rest/api/3/issue/{key}/notify', [[400, 'invalid recipients, HTML-body injection'], 401, 403, 404]],
  ]],
  ['Remote links', [
    ['POST', '/rest/api/3/issue/{key}/remotelink', [[400, 'SSRF: internal / localhost URL'], 401, 403, 404]],
  ]],
  ['Webhooks', [
    ['POST', '/rest/api/3/webhook', [[400, 'SSRF: localhost / internal URL'], 401, 403, 413]],
    ['DELETE', '/rest/api/3/webhook', [400, 401, 403]],
  ]],
  ['Agile (Software)', [
    ['POST', '/rest/agile/1.0/board', [400, 401, 403]],
    ['POST', '/rest/agile/1.0/sprint', [400, 401, 403]],
    ['POST', '/rest/agile/1.0/sprint/{id}', [400, 401, 403, 404, [409, 'sprint already closed']]],
    ['POST', '/rest/agile/1.0/sprint/{id}/issue', [400, 401, 403, 404]],
  ]],
  ['Project structure', [
    ['PUT', '/rest/api/3/version/{id}/move', [400, 401, 403, 404]],
    ['POST', '/rest/api/3/version/{id}/mergeto/{moveTo}', [[400, 'merge into self'], 401, 403, 404, [409, 'version conflict']]],
  ]],
  ['Shared platform behaviour', [
    ['ANY', '405 method + 429 rate-limit — tested once, not per endpoint', [[405, 'unsupported verb on any path'], [429, 'burst beyond throttle, assert Retry-After']]],
  ]],
  ['Config & schemes (net coverage only)', [
    ['NET', 'workflow · permission · notification · security · field-config · screens · enumerations · instance …', [[400, 'schema-validation net only — no hand-authored semantic cases'], 401, 403]],
  ]],
];

// Normalize a state entry to { code, trigger }.
function normalizeState(entry) {
  const code = Array.isArray(entry) ? entry[0] : entry;
  const trigger = Array.isArray(entry) ? entry[1] : D[code][1];
  return { code, name: D[code] ? D[code][0] : String(code), trigger };
}

module.exports = { D, GROUPS, normalizeState };
