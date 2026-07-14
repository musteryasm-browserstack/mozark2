'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Generic engine steps — LCNC house style. Each negative scenario reads as an
// explicit test: make the request → set the auth context → set the body → expect a
// status → receive the response → validate it's a safe rejection → (writes) confirm
// nothing was persisted. The routing/payload detail lives here + in the catalog;
// the Gherkin stays readable.
// ─────────────────────────────────────────────────────────────────────────────

const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const { cases } = require('../catalog/catalog.generated');
const { fireCase } = require('../support/engine');
const { classify } = require('../support/classifier');
const { readBack } = require('../support/readback');
const { triage } = require('../support/triage');
const { runtime } = require('../support/runtime');
const reporter = require('../support/reporter');

// Resolve a catalog case by (method, endpoint template, expected status) — unique per case.
const INDEX = new Map();
for (const c of cases) INDEX.set(`${c.method} ${c.pathTemplate} ${c.expected}`, c);

Given('User sends a {word} request to Jira {string}', function (method, endpoint) {
  this.method = method.toUpperCase();
  this.endpoint = endpoint;
});

Given('the caller is authenticated as {string}', function (role) {
  this.role = role;
});

Given('the request body is the {string} payload', function (caseDesc) {
  this.caseDesc = caseDesc; // documented in the scenario; payload resolves from the catalog
});

Given('a HTTP {int} rejection is expected', function (status) {
  this.expected = status;
  this.case = INDEX.get(`${this.method} ${this.endpoint} ${status}`);
  if (!this.case) {
    throw new Error(`No catalog case for ${this.method} ${this.endpoint} expecting ${status} — regenerate (npm run generate).`);
  }
});

When('the response comes back', { timeout: 60 * 1000 }, async function () {
  // Honour the Gherkin-declared credential context (generation keeps it == the case's role).
  const c = { ...this.case, authRole: this.role || this.case.authRole };

  const fired = await fireCase(c);
  if (!fired.fired) {
    this.rec = { id: c.id, group: c.group, endpoint: c.endpoint, method: c.method, code: c.code,
      name: c.name, trigger: c.trigger, fired: false, skippedReason: fired.reason, role: c.authRole };
    reporter.record(this.rec);
    if (this.attach) this.attach(`SKIPPED (${fired.reason}) — ${c.method} ${c.endpoint} [expected ${c.code}]`, 'text/plain');
    return 'skipped'; // deferred / pending-creds — not a failure (mirrors LCNC `return 'skipped'`)
  }

  const verdict = classify(c.expected, { status: fired.status, body: fired.body });
  let readback = null;
  if (c.method === 'POST' || c.method === 'PUT') {
    readback = await readBack(c, { status: fired.status, body: fired.body }, runtime);
  }

  const rec = { id: c.id, group: c.group, endpoint: c.endpoint, method: c.method, code: c.code,
    name: c.name, trigger: c.trigger, role: c.authRole, fired: true, status: fired.status, ...verdict, readback };

  const t = triage(rec);
  if (t.triaged) {
    rec.triaged = true; rec.triageRuleId = t.ruleId; rec.triageReason = t.reason;
    rec.keepVisible = t.keepVisible; rec.gate = false;
  }

  this.rec = rec;
  this.response = fired;
  reporter.record(rec);

  // Attach a request/response summary so it shows in the Cucumber HTML report.
  if (this.attach) {
    const outcome = rec.pass ? 'CLEAN rejection'
      : rec.triaged ? `triaged (${rec.triageRuleId})`
      : `${rec.severity} ${rec.anomaly}`;
    const rb = rec.readback && rec.readback.supported
      ? ` | read-back: ${rec.readback.changed ? 'CHANGED' : 'unchanged'}` : '';
    this.attach(
      `${c.method} ${c.endpoint}\n` +
      `auth: ${c.authRole} | expected: ${c.code} | actual: ${rec.status}\n` +
      `outcome: ${outcome}${rb}\n` +
      `detail: ${rec.detail}`,
      'text/plain'
    );
  }
});

Then('it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak', function () {
  if (!this.rec || !this.rec.fired) return 'skipped';
  const r = this.rec;

  // HIGH gate: 5xx on invalid input, or 2xx accepting garbage (un-triaged).
  if (!r.pass && r.gate && !r.triaged) {
    const rb = r.readback && r.readback.supported ? ` | read-back: ${r.readback.changed ? 'CHANGED — ' + r.readback.detail : 'unchanged'}` : '';
    throw new Error(`${r.anomaly}: expected a ${r.code} rejection, got ${r.status}. ${r.detail}${rb}`);
  }

  // Otherwise it must be a rejection (4xx) — either the expected code, a triaged
  // acceptable substitution, or a clean pass.
  assert.ok(
    r.status >= 400 && r.status < 500 || r.triaged || r.pass,
    `Expected a 4xx rejection (or triaged-acceptable), got ${r.status} for ${r.method} ${r.endpoint}.`
  );
});

Then('nothing was created or modified', function () {
  if (!this.rec || !this.rec.fired) return 'skipped';
  const rb = this.rec.readback;
  if (rb && rb.supported && rb.changed) {
    throw new Error(`Read-back oracle: the rejected write actually changed state — ${rb.detail}`);
  }
});

// Documentation step for cases that cannot be exercised truthfully yet (see docs/flagged-cases.md).
Then('this case is deferred because {string}', function (reason) {
  // Recorded for the report; passes as documentation.
  reporter.record({ endpoint: this.endpoint, method: this.method, code: this.expected,
    fired: false, skippedReason: (reason || 'deferred').split(':')[0].trim() });
  return 'skipped';
});
