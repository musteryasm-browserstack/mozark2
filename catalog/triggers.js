'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Hand-authored specific triggers (Plan §"How automation is generated" step 2).
//
// The finite, high-value payloads that need domain knowledge — plain-string ADF,
// self/circular links, SSRF internal URLs, HTML-body injection, oversized property
// values, negative worklog time. Written once, keyed by "<code>@<method> <path>".
// The generator merges these over the generic template for that (endpoint, code).
//
// A trigger is { body?, headers?, contentType?, query?, note, security? }.
//   security: tag for the semantic/security axis so the reporter can group findings.
// ─────────────────────────────────────────────────────────────────────────────

const { adf } = require('../constants/requestBodies');

const BIG = 'A'.repeat(300000); // ~300 KB — oversized-field / payload cases.

const triggers = {
  // ── Issues ──
  '400@POST /rest/api/3/issue': {
    body: { fields: { project: { key: 'NEG' }, issuetype: { id: '10008' } } }, // summary omitted
    note: 'missing required summary',
  },
  '413@POST /rest/api/3/issue': {
    body: { fields: { project: { key: 'NEG' }, issuetype: { id: '10008' }, summary: BIG } },
    note: 'oversized summary field (~300KB)',
  },
  '415@POST /rest/api/3/issue': {
    contentType: 'text/plain',
    body: 'this is not json',
    note: 'text/plain body on a JSON endpoint',
  },
  // Body-driven 404s (no path param) — a nonexistent project key, NOT a valid create.
  '404@POST /rest/api/3/issue': {
    body: { fields: { project: { key: 'ZZZZZZ' }, issuetype: { id: '10008' }, summary: 'should not be created' } },
    note: 'project key does not exist (must not create)',
  },
  '404@POST /rest/api/3/issue/bulk': {
    body: { issueUpdates: [{ fields: { project: { key: 'ZZZZZZ' }, issuetype: { id: '10008' }, summary: 'no' } }] },
    note: 'project key does not exist (must not create)',
  },

  // ── Comments ──
  '400@POST /rest/api/3/issue/{key}/comment': {
    body: { body: 'plain string instead of ADF document' },
    note: 'plain-string ADF body (expects a doc node)',
  },

  // ── Attachments ──
  '400@POST /rest/api/3/issue/{key}/attachments': {
    dropHeaders: ['X-Atlassian-Token'],
    multipart: true,
    note: 'missing X-Atlassian-Token: no-check header (XSRF guard)',
  },

  // ── Issue links (self / circular) ──
  '400@POST /rest/api/3/issueLink': {
    body: { type: { name: 'Blocks' }, inwardIssue: { key: '{{ISSUE_KEY}}' }, outwardIssue: { key: '{{ISSUE_KEY}}' } },
    note: 'self-link: inward === outward',
    security: 'business-logic',
  },
  '404@POST /rest/api/3/issueLink': {
    body: { type: { name: 'Blocks' }, inwardIssue: { key: 'NEG-999999' }, outwardIssue: { key: '{{ISSUE_KEY}}' } },
    note: 'link references a nonexistent issue (must not create)',
  },

  // ── Worklogs ──
  '400@POST /rest/api/3/issue/{key}/worklog': {
    body: { timeSpent: '-5h', started: 'not-a-date' },
    note: 'negative time + malformed started date',
  },
  '400@PUT /rest/api/3/issue/{key}/worklog/{id}': {
    body: { timeSpentSeconds: -100, started: 'not-a-date' },
    note: 'negative time + malformed started date (empty {} would be a valid no-op)',
  },

  // ── Search ──
  '400@POST /rest/api/3/search/jql': {
    body: { jql: 'this is )( not valid JQL !!!', maxResults: -10 },
    note: 'invalid JQL + negative pagination',
  },
  '413@POST /rest/api/3/search/jql': {
    body: { jql: 'summary ~ "' + BIG + '"' },
    note: 'oversized JQL',
  },
  '414@POST /rest/api/3/search/jql': {
    query: '?expand=' + 'x'.repeat(200000),
    note: 'URL too long (oversized query string)',
  },

  // ── Projects ──
  '400@POST /rest/api/3/project': {
    body: { key: 'this-is-not-a-valid-key', name: 'x', projectTypeKey: 'software' },
    note: 'invalid project key format',
  },
  '409@POST /rest/api/3/project': {
    body: { key: 'NEG', name: 'dup', projectTypeKey: 'software',
      projectTemplateKey: 'com.pyxis.greenhopper.jira:gh-scrum-template' },
    note: 'duplicate project key (NEG already exists)',
  },

  // ── Users (duplicate) ──
  '409@POST /rest/api/3/user': {
    body: { emailAddress: 'musteryashivam+member@gmail.com', products: [] },
    note: 'user already exists (member account)',
  },

  // ── Users & groups ──
  '400@GET /rest/api/3/user': {
    query: '', // no accountId
    note: 'missing accountId query param',
  },
  '404@GET /rest/api/3/user': {
    query: '?accountId=000000:00000000-0000-0000-0000-000000000000',
    note: 'nonexistent accountId',
  },

  // ── Components / versions — body-driven 404 (nonexistent project), must not create ──
  '404@POST /rest/api/3/component': {
    body: { name: 'no', project: 'ZZZZZZ' },
    note: 'project does not exist (must not create)',
  },
  '404@POST /rest/api/3/version': {
    body: { name: 'no', projectId: 9999999 },
    note: 'project does not exist (must not create)',
  },

  // ── Permissions ──
  '400@GET /rest/api/3/mypermissions': {
    query: '?permissions=THIS_PERMISSION_DOES_NOT_EXIST',
    note: 'unknown permission key',
  },

  // ── Entity properties ──
  // 400 = invalid (overlong) property key. Empty {} is a VALID property value, so
  // the generic empty-body 400 would false-positive — use a bad key in the path.
  '400@PUT /rest/api/3/issue/{key}/properties/{propKey}': {
    pathValues: { propKey: 'k'.repeat(300) }, body: { value: 'x' },
    note: 'invalid (overlong >255) property key',
  },
  '400@PUT /rest/api/3/comment/{id}/properties/{propKey}': {
    pathValues: { propKey: 'k'.repeat(300) }, body: { value: 'x' },
    note: 'invalid (overlong >255) property key',
  },
  '400@PUT /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey}': {
    pathValues: { propKey: 'k'.repeat(300) }, body: { value: 'x' },
    note: 'invalid (overlong >255) property key',
  },
  // 413 = oversized value.
  '413@PUT /rest/api/3/issue/{key}/properties/{propKey}': {
    body: { value: BIG },
    note: 'property value over the 32KB cap',
  },

  // ── Votes (voting on own issue) ──
  '400@POST /rest/api/3/issue/{key}/votes': {
    body: {},
    note: 'voting on your own reported issue',
    security: 'business-logic',
  },

  // ── Watchers (invalid accountId) ──
  '400@POST /rest/api/3/issue/{key}/watchers': {
    body: 'not-a-real-account-id',
    note: 'invalid accountId in body',
  },

  // ── Notifications (HTML-body injection) ──
  '400@POST /rest/api/3/issue/{key}/notify': {
    body: {
      subject: 'NegSuite <script>alert(document.domain)</script>',
      htmlBody: '<img src=x onerror="alert(1)"> <script>alert(2)</script>',
      to: { reporter: true },
    },
    note: 'HTML/script injection in notification subject + htmlBody',
    security: 'injection',
  },

  // ── Remote links (SSRF) ──
  '400@POST /rest/api/3/issue/{key}/remotelink': {
    body: { object: { url: 'http://169.254.169.254/latest/meta-data/', title: 'SSRF probe' } },
    note: 'SSRF: cloud metadata / internal URL in remote link',
    security: 'ssrf',
  },

  // ── Webhooks (SSRF) ──
  '400@POST /rest/api/3/webhook': {
    body: { url: 'http://localhost:8080/internal', webhooks: [{ jqlFilter: 'project = NEG', events: ['jira:issue_created'] }] },
    note: 'SSRF: localhost / internal webhook target',
    security: 'ssrf',
  },

  // ── Project structure (merge into self) ──
  '400@POST /rest/api/3/version/{id}/mergeto/{moveTo}': {
    note: 'merge a version into itself (id === moveTo)',
    security: 'business-logic',
  },

  // ── Oversize (413) — extra triggers (Jira often rejects with 400; 413 is speculative) ──
  '413@PUT /rest/api/3/issue/{key}': {
    body: { fields: { summary: BIG } },
    note: 'oversized summary on edit (~300KB)',
  },
  '413@POST /rest/api/3/issue/bulk': {
    // 60 items (> ~50 cap) with a nonexistent project so nothing can be created.
    body: { issueUpdates: Array.from({ length: 60 }, () => ({ fields: { project: { key: 'ZZZZZZ' }, issuetype: { id: '10008' }, summary: 'x' } })) },
    note: 'over the ~50-item bulk cap (invalid project → cannot create)',
  },
  '413@POST /rest/api/3/issue/{key}/comment': {
    body: { body: adf(BIG) },
    note: 'oversized comment body (~300KB)',
  },
  '413@PUT /rest/api/3/comment/{id}/properties/{propKey}': {
    body: { value: BIG },
    note: 'property value over the 32KB cap',
  },
  '413@PUT /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey}': {
    body: { value: BIG },
    note: 'property value over the 32KB cap',
  },
  '413@POST /rest/api/3/webhook': {
    body: { url: 'https://example.com/negsuite-hook', webhooks: [{ jqlFilter: 'project = NEG AND summary ~ "' + BIG + '"', events: ['jira:issue_created'] }] },
    note: 'oversized webhook jqlFilter (~300KB)',
  },

  // ── Conflict (409) — extra triggers (duplicate/invalid; seeded fixtures for dupes) ──
  '409@POST /rest/api/3/issue/{key}/transitions': {
    body: { transition: { id: '999999' } },
    note: 'invalid / nonexistent transition id',
  },
  '409@POST /rest/api/3/issueLinkType': {
    body: { name: 'NegSuite Conflict Link', inward: 'is blocked by', outward: 'blocks' },
    note: 'duplicate link-type name (seeded in BeforeAll)',
  },
  '409@POST /rest/api/3/group': {
    body: { name: 'negsuite-conflict-grp' },
    note: 'group already exists (seeded in BeforeAll)',
  },
};

module.exports = { triggers, BIG };
