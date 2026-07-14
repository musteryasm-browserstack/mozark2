'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Generator (Plan §"How automation is generated from the tree").
//
//   canonical GROUPS  ──►  per-code PLANNERS  ──►  merge hand-authored TRIGGERS
//                     ──►  emit catalog.generated.js (JSON-serializable cases)
//
// Adding an endpoint = editing catalog/groups.js. No new code. Run: npm run generate
// ─────────────────────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');
const { GROUPS, normalizeState } = require('./groups');
const { PLANNERS } = require('./templates');
const { triggers } = require('./triggers');

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// Representative concrete endpoint for the shared 405 platform case.
const REP_405 = { method: 'DELETE', path: '/rest/api/3/myself', note: 'unsupported verb (DELETE) on /myself' };

function buildCases() {
  const cases = [];

  for (const [group, eps] of GROUPS) {
    const special = group === 'Shared platform behaviour' || group.startsWith('Config & schemes');

    for (const [method, epath, states] of eps) {
      const ep = { group, method, path: epath, key: `${method} ${epath}` };

      for (const rawState of states) {
        const { code, name, trigger } = normalizeState(rawState);
        const trig = triggers[`${code}@${ep.key}`];

        let directive;
        if (group.startsWith('Config & schemes')) {
          // Net-coverage only — schema-validation net, no hand-authored cases (Plan §Source of truth).
          directive = { method: 'POST', pathTemplate: epath, expected: code, pathParams: {},
            authRole: code === 401 ? 'none' : 'admin', body: null, runnable: false,
            skipReason: 'net-coverage', generic: true, note: 'net-coverage placeholder (no concrete endpoint)' };
        } else if (!PLANNERS[code]) {
          directive = { method, pathTemplate: epath, expected: code, pathParams: {}, authRole: 'admin',
            runnable: false, skipReason: 'no-planner', generic: true, note: `no planner for ${code}` };
        } else {
          directive = PLANNERS[code](ep, trig, REP_405);
        }

        cases.push({
          id: `${slug(group)}__${slug(ep.key)}__${code}`,
          group,
          endpoint: ep.key,
          code,
          name,
          trigger: directive.note || trigger,
          special,
          ...directive,
        });
      }
    }
  }
  return cases;
}

function summarize(cases) {
  const byRunnable = { runnable: 0, skipped: 0 };
  const bySkip = {};
  const byGroup = {};
  for (const c of cases) {
    byRunnable[c.runnable ? 'runnable' : 'skipped']++;
    if (!c.runnable) bySkip[c.skipReason] = (bySkip[c.skipReason] || 0) + 1;
    byGroup[c.group] = (byGroup[c.group] || 0) + 1;
  }
  return { total: cases.length, byRunnable, bySkip, byGroup };
}

function emit(cases, summary) {
  const outPath = path.join(__dirname, 'catalog.generated.js');
  const body = `'use strict';\n\nmodule.exports = {\n  summary: ${JSON.stringify(summary, null, 2)},\n  cases: ${JSON.stringify(cases, null, 2)},\n};\n`;
  fs.writeFileSync(outPath, body);
  return outPath;
}

// ── Feature-file emission (explicit, LCNC-style Gherkin, one row per case) ──

const GROUP_TAG = {
  'Issues': 'issues', 'Transitions': 'transitions', 'Comments': 'comments', 'Attachments': 'attachments',
  'Issue links': 'issuelinks', 'Worklogs': 'worklogs', 'Search': 'search', 'Projects': 'projects',
  'Users & groups': 'users', 'Permissions': 'permissions', 'Filters & dashboards': 'filters',
  'Entity properties': 'properties', 'Votes & watchers': 'votes', 'Notifications': 'notifications',
  'Remote links': 'remotelinks', 'Webhooks': 'webhooks', 'Agile (Software)': 'agile',
  'Project structure': 'structure', 'Shared platform behaviour': 'platform',
  'Config & schemes (net coverage only)': 'netcoverage',
};

const cellSafe = (s) => String(s == null ? '' : s).replace(/[|<>]/g, (m) => ({ '|': '/', '<': '(', '>': ')' }[m])).trim();

// A specific, greppable tag per endpoint, e.g. POST /rest/agile/1.0/sprint/{id} → @post_sprint_id.
function epTag(method, path) {
  const s = path
    .replace('/rest/api/3/', '').replace('/rest/agile/1.0/', '')
    .replace(/\{(\w+)\}/g, '$1')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')
    .toLowerCase().slice(0, 40);
  return `${String(method).toLowerCase()}_${s}`;
}

function table(headers, rows) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells) => '      | ' + cells.map((c, i) => String(c).padEnd(widths[i])).join(' | ') + ' |';
  return [line(headers), ...rows.map(line)].join('\n');
}

// A one-line scenario description — emitted ONLY when it genuinely explains the
// scenario (security-sensitive endpoints). Plain CRUD scenarios get none; the title
// already says everything.
const SECURITY_BLURB = {
  ssrf: 'it accepts a user-supplied URL, so this checks internal / localhost / cloud-metadata (SSRF) URLs are handled safely',
  injection: 'it accepts user-supplied text, so this checks HTML / script injection is not accepted or reflected unsafely',
  'business-logic': 'this checks a business-rule violation (self-reference / illegal state) is rejected, not silently allowed',
};
function epDescription(epCases) {
  const secs = [...new Set(epCases.map((c) => c.security).filter(Boolean))];
  if (!secs.length) return null;
  return 'Security-sensitive: ' + secs.map((s) => SECURITY_BLURB[s] || s).join('; ') + '.';
}

function emitFeatures(cases) {
  const featuresDir = path.join(__dirname, '..', 'features');
  fs.mkdirSync(featuresDir, { recursive: true });
  // Clear previously-generated features (idempotent regen).
  for (const f of fs.readdirSync(featuresDir)) if (f.endsWith('.feature')) fs.unlinkSync(path.join(featuresDir, f));

  const groups = [...new Set(cases.map((c) => c.group))];
  let files = 0;

  for (const group of groups) {
    const tag = GROUP_TAG[group] || slug(group);
    const gcases = cases.filter((c) => c.group === group);
    const runnable = gcases.filter((c) => c.runnable);
    const deferred = gcases.filter((c) => !c.runnable);

    const L = [];
    L.push(`@${tag}`);
    L.push(`Feature: Negative testing — ${group}`);
    L.push(`  Negative-path validation for the ${group} endpoints — each case asserts the API`);
    L.push(`  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).`);
    L.push('');

    // One Scenario Outline per (method, path) endpoint, tagged @<group> @<method_endpoint>
    // (+ @security when the endpoint carries an SSRF/injection/business-logic case).
    const endpoints = [...new Set(gcases.map((c) => `${c.method} ${c.pathTemplate}`))];
    for (const ep of endpoints) {
      const epCases = gcases.filter((c) => `${c.method} ${c.pathTemplate}` === ep);
      const [method, pathTemplate] = [epCases[0].method, epCases[0].pathTemplate];
      const isWrite = method === 'POST' || method === 'PUT';
      const etag = epTag(method, pathTemplate);
      const secTag = epCases.some((c) => c.security) ? ' @security' : '';
      const epRunnable = epCases.filter((c) => c.runnable);
      const epDeferred = epCases.filter((c) => !c.runnable);

      const desc = epDescription(epCases); // one line, only when it adds meaning

      if (epRunnable.length) {
        L.push(`  @${tag} @${etag}${secTag}`);
        L.push(`  Scenario Outline: ${method} ${pathTemplate} — "<case>" is rejected with HTTP <status>`);
        if (desc) { L.push(`    ${desc}`); L.push(''); }
        L.push(`    Given User sends a <method> request to Jira "<endpoint>"`);
        L.push(`    And the caller is authenticated as "<role>"`);
        L.push(`    And the request body is the "<case>" payload`);
        L.push(`    And a HTTP <status> rejection is expected`);
        L.push(`    When the response comes back`);
        L.push(`    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak`);
        if (isWrite) L.push(`    And nothing was created or modified`);
        L.push('');
        L.push(`    Examples:`);
        const rows = epRunnable.map((c) => [cellSafe(c.trigger || c.name), c.method, c.pathTemplate, c.authRole, c.expected]);
        L.push(table(['case', 'method', 'endpoint', 'role', 'status'], rows));
        L.push('');
      }

      if (epDeferred.length) {
        L.push(`  @${tag} @${etag} @deferred`);
        L.push(`  Scenario Outline: ${method} ${pathTemplate} — "<case>" (deferred, not run)`);
        L.push(`    Given User sends a <method> request to Jira "<endpoint>"`);
        L.push(`    And a HTTP <status> rejection is expected`);
        L.push(`    Then this case is deferred because "<reason>"`);
        L.push('');
        L.push(`    Examples:`);
        const rows = epDeferred.map((c) => [cellSafe(c.trigger || c.name), c.method, c.pathTemplate, c.expected, cellSafe(c.skipReason)]);
        L.push(table(['case', 'method', 'endpoint', 'status', 'reason'], rows));
        L.push('');
      }
    }

    fs.writeFileSync(path.join(featuresDir, `${tag}.feature`), L.join('\n'));
    files++;
  }
  return files;
}

function main() {
  const cases = buildCases();
  const summary = summarize(cases);
  const outPath = emit(cases, summary);
  const nFeatures = emitFeatures(cases);

  console.log('Catalog generated →', path.relative(process.cwd(), outPath));
  console.log(`Feature files generated → features/ (${nFeatures} files)`);
  console.log(`\nTotal cases: ${summary.total}`);
  console.log(`  runnable: ${summary.byRunnable.runnable}`);
  console.log(`  flagged:  ${summary.byRunnable.skipped}`);
  console.log('\nFlagged breakdown:');
  for (const [reason, n] of Object.entries(summary.bySkip)) console.log(`  ${reason.padEnd(14)} ${n}`);
  console.log('\nPer group:');
  for (const [g, n] of Object.entries(summary.byGroup)) console.log(`  ${String(n).padStart(3)}  ${g}`);
}

if (require.main === module) main();

module.exports = { buildCases, summarize };
