'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline VALID payloads (mirrors LCNC envRequestBody).
//
// These are the "known-good" bodies. The generic templates mutate a baseline to
// produce oversized (413) / wrong-content-type (415) variants; the 401/403/404
// cases send the baseline unchanged (the rejection comes from auth/path, not body).
// Keyed by the endpoint's catalog key (method + path template).
// ─────────────────────────────────────────────────────────────────────────────

const { DEFAULT_PROJECT, issueTypeIds } = require('./fixtures');

// Minimal valid Atlassian Document Format paragraph.
const adf = (text) => ({
  type: 'doc',
  version: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

const baselines = {
  'POST /rest/api/3/issue': {
    fields: {
      project: { key: DEFAULT_PROJECT.key },
      issuetype: { id: issueTypeIds.Task },
      summary: 'Baseline valid issue (negative-suite)',
    },
  },
  'PUT /rest/api/3/issue/{key}': {
    fields: { summary: 'Baseline valid edit (negative-suite)' },
  },
  'POST /rest/api/3/issue/bulk': {
    issueUpdates: [
      { fields: { project: { key: DEFAULT_PROJECT.key }, issuetype: { id: issueTypeIds.Task }, summary: 'bulk 1' } },
    ],
  },
  'POST /rest/api/3/issue/{key}/transitions': {
    transition: { id: '11' },
  },
  'POST /rest/api/3/issue/{key}/comment': {
    body: adf('Baseline valid comment.'),
  },
  'PUT /rest/api/3/issue/{key}/comment/{id}': {
    body: adf('Baseline valid comment edit.'),
  },
  'POST /rest/api/3/issueLink': {
    type: { name: 'Blocks' },
    inwardIssue: { key: DEFAULT_PROJECT.key + '-1' },
    outwardIssue: { key: DEFAULT_PROJECT.key + '-1' },
  },
  'POST /rest/api/3/issueLinkType': {
    name: 'NegSuite Link ' + '{{RANDOM}}',
    inward: 'is blocked by',
    outward: 'blocks',
  },
  'POST /rest/api/3/issue/{key}/worklog': {
    timeSpent: '1h',
    comment: adf('Baseline worklog.'),
    started: '2026-01-01T09:00:00.000+0000',
  },
  'PUT /rest/api/3/issue/{key}/worklog/{id}': {
    timeSpent: '2h',
    comment: adf('Baseline worklog edit.'),
  },
  'POST /rest/api/3/search/jql': {
    jql: 'project = ' + DEFAULT_PROJECT.key + ' ORDER BY created DESC',
    maxResults: 10,
  },
  'POST /rest/api/3/project': {
    key: 'NEGX{{RANDOM}}',
    name: 'NegSuite Project {{RANDOM}}',
    projectTypeKey: 'software',
    projectTemplateKey: 'com.pyxis.greenhopper.jira:gh-scrum-template',
    leadAccountId: require('./fixtures').accounts.admin,
    assigneeType: 'UNASSIGNED',
  },
  'PUT /rest/api/3/project/{key}': {
    description: 'Baseline valid project update (negative-suite).',
  },
  'POST /rest/api/3/component': {
    name: 'NegSuite Component {{RANDOM}}',
    project: DEFAULT_PROJECT.key,
  },
  'POST /rest/api/3/version': {
    name: 'NegSuite Version {{RANDOM}}',
    projectId: Number(DEFAULT_PROJECT.id),
  },
  'POST /rest/api/3/user': {
    emailAddress: 'musteryashivam+negsuite{{RANDOM}}@gmail.com',
    products: [],
  },
  'POST /rest/api/3/group': {
    name: 'negsuite-group-{{RANDOM}}',
  },
  'POST /rest/api/3/permissions/check': {
    projectPermissions: [{ permissions: ['BROWSE_PROJECTS'], projects: [Number(DEFAULT_PROJECT.id)] }],
  },
  'POST /rest/api/3/filter': {
    name: 'NegSuite Filter {{RANDOM}}',
    jql: 'project = ' + DEFAULT_PROJECT.key,
  },
  'PUT /rest/api/3/filter/{id}/permission': {
    type: 'group',
    groupname: 'jira-software-users',
  },
  'POST /rest/api/3/dashboard': {
    name: 'NegSuite Dashboard {{RANDOM}}',
    sharePermissions: [],
  },
  'PUT /rest/api/3/issue/{key}/properties/{propKey}': { value: 'baseline' },
  'PUT /rest/api/3/comment/{id}/properties/{propKey}': { value: 'baseline' },
  'PUT /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey}': { value: 'baseline' },
  'POST /rest/api/3/issue/{key}/votes': {},
  // watchers takes a bare JSON string (the accountId) as the whole body.
  'POST /rest/api/3/issue/{key}/watchers': require('./fixtures').accounts.admin,
  'POST /rest/api/3/issue/{key}/notify': {
    subject: 'NegSuite notification',
    textBody: 'Baseline notification body.',
    to: { voters: false, watchers: false, reporter: true },
  },
  'POST /rest/api/3/issue/{key}/remotelink': {
    object: { url: 'https://example.com/', title: 'NegSuite remote link' },
  },
  'POST /rest/api/3/webhook': {
    url: 'https://example.com/negsuite-hook',
    webhooks: [{ jqlFilter: 'project = ' + DEFAULT_PROJECT.key, events: ['jira:issue_created'] }],
  },
  'POST /rest/agile/1.0/board': {
    name: 'NegSuite Board {{RANDOM}}',
    type: 'scrum',
    filterId: 0, // resolved/overridden at runtime if a filter is seeded
  },
  'POST /rest/agile/1.0/sprint': {
    name: 'NegSuite Sprint {{RANDOM}}',
    originBoardId: Number(DEFAULT_PROJECT.boardId),
  },
  'POST /rest/agile/1.0/sprint/{id}': { state: 'closed' },
  'POST /rest/agile/1.0/sprint/{id}/issue': { issues: [DEFAULT_PROJECT.key + '-1'] },
  'PUT /rest/api/3/version/{id}/move': { position: 'First' },
  'POST /rest/api/3/version/{id}/mergeto/{moveTo}': {},
};

module.exports = { baselines, adf };
