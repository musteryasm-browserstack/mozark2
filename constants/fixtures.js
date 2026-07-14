'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Fixtures — the seed layer the generic templates resolve against (doubt #6).
//
// STATIC ids were discovered during recon (docs/recon-findings.md) and are stable.
// RUNTIME ids (a seeded issue, its comment/worklog) are created by the BeforeAll
// hook and written into support/runtime.js — the engine reads those for {key}/{id}
// path params on the happy-resource side, and the MISSING.* values for 404 cases.
// ─────────────────────────────────────────────────────────────────────────────

const projects = {
  // Team-managed (next-gen) — open access.
  KAN: { key: 'KAN', id: '10000', style: 'next-gen', boardId: 1, boardType: 'kanban' },
  // Company-managed (classic) — richer surface: components, versions, schemes, scrum board.
  NEG: { key: 'NEG', id: '10001', style: 'classic', boardId: 2, boardType: 'scrum' },
};

// Default project the write cases target. NEG (company-managed) exposes the widest
// negative-test surface, so it is the primary. Some cases explicitly use KAN.
const DEFAULT_PROJECT = projects.NEG;

// Project-resource 403 readiness flag. FALSE here because the target site is on the
// Jira FREE plan, which forbids creating/editing permission schemes — so a member
// cannot be reduced to browse-only, and project writes can't return a clean 403.
// Flip to TRUE once the site is on a Standard/paid plan with a restrictive scheme
// applied (member: BROWSE granted, writes denied). That single change makes the 34
// project-write 403 cases runnable via the `member` role. See docs/flagged-cases.md #1b.
const RESTRICTIVE_SCHEME = false;

// Issue-type ids are PER PROJECT (each project's issue-type scheme differs).
// Company-managed NEG (the default write target) has its own ids — distinct from KAN's.
const issueTypeIds = { // NEG (company-managed) — the DEFAULT_PROJECT
  Epic: '10000', Story: '10007', Task: '10008', Subtask: '10009', Bug: '10010',
};
const kanIssueTypeIds = { // KAN (team-managed) — kept for reference / KAN-specific cases
  Epic: '10001', Subtask: '10002', Task: '10003', Story: '10004', Feature: '10005', Bug: '10006',
};

const accounts = {
  admin:    '712020:9cdf2a2c-3e3f-4f08-9d63-28e8c798d49d',
  member:   '712020:b2699162-95ee-4053-bcfc-876bd8b114c7',
  noaccess: '712020:cf68112e-5b21-4e6c-910e-80dbcc54f8ce',
};

// Deliberately-nonexistent identifiers for 404 / not-found cases. Chosen to be
// well-formed (so they pass shape validation and reach the not-found path) but
// guaranteed absent.
const MISSING = {
  issueKey:     'NEG-999999',
  issueId:      '9999999',
  commentId:    '9999999999',
  worklogId:    '9999999999',
  attachmentId: '9999999999',
  projectKey:   'ZZZZZZ',
  versionId:    '9999999',
  sprintId:     '9999999',
  filterId:     '9999999',
  boardId:      '9999999',
  // Valid-shaped but absent accountId (Atlassian GDPR-style id).
  accountId:    '000000:00000000-0000-0000-0000-000000000000',
  propKey:      'this-property-key-does-not-exist',
};

module.exports = { projects, DEFAULT_PROJECT, RESTRICTIVE_SCHEME, issueTypeIds, kanIssueTypeIds, accounts, MISSING };
