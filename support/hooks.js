'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Lifecycle hooks — quiet Pactum logging, seed fixtures before the run, write the
// bug report + a run banner after.
// ─────────────────────────────────────────────────────────────────────────────

const path = require('path');
const { BeforeAll, AfterAll, Before, After } = require('@cucumber/cucumber');
const pactum = require('pactum');
const auth = require('../config/auth');
const fixtures = require('../constants/fixtures');
const { adf } = require('../constants/requestBodies');
const { setRuntime, runtime } = require('./runtime');
const reporter = require('./reporter');
const baseline = require('./baseline');

const nowIso = () => new Date().toISOString();

// ── Live console output ──────────────────────────────────────────────────────
let runStartedAt = Date.now();
let done = 0;
const C = { reset: '\x1b[0m', dim: '\x1b[2m', green: '\x1b[32m', yellow: '\x1b[33m',
  red: '\x1b[31m', cyan: '\x1b[36m', gray: '\x1b[90m' };
const trunc = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const grp = (g) => `${C.dim}${trunc(g, 14).padEnd(14)}${C.reset}`;

async function adminReq(method, apiPath, json) {
  const ctx = auth.context('admin');
  const spec = pactum.spec()[method.toLowerCase()](auth.BASE_URL.replace(/\/$/, '') + apiPath).withAuth(ctx.email, ctx.token);
  if (json !== undefined) spec.withJson(json);
  spec.withRequestTimeout(30000);
  return spec.toss();
}

BeforeAll(async function () {
  runStartedAt = Date.now();
  done = 0;
  // Pactum prints request/response by default — far too noisy for a big sweep.
  try { pactum.settings.setLogLevel('ERROR'); } catch { /* older pactum */ }

  const admin = auth.context('admin');
  if (!admin.provisioned) {
    console.warn('\n[seed] admin token not set — skipping fixture seeding; {key}/{id} cases will use fallbacks.\n');
    return;
  }

  // Seed a real issue in NEG + a comment + a worklog so {key}/{id} VALID params resolve.
  try {
    const issue = await adminReq('POST', '/rest/api/3/issue', {
      fields: { project: { key: fixtures.DEFAULT_PROJECT.key }, issuetype: { id: fixtures.issueTypeIds.Task },
        summary: 'NEG-SUITE fixture issue (safe to delete)' },
    });
    if (issue.statusCode === 201) {
      setRuntime({ issueKey: issue.body.key, issueId: issue.body.id });

      const comment = await adminReq('POST', `/rest/api/3/issue/${issue.body.key}/comment`, { body: adf('fixture comment') });
      if (comment.statusCode === 201) setRuntime({ commentId: comment.body.id });

      const worklog = await adminReq('POST', `/rest/api/3/issue/${issue.body.key}/worklog`,
        { timeSpent: '1h', comment: adf('fixture worklog'), started: '2026-01-01T09:00:00.000+0000' });
      if (worklog.statusCode === 201) setRuntime({ worklogId: worklog.body.id });
    }

    const version = await adminReq('POST', '/rest/api/3/version',
      { name: 'NEG-SUITE-v-' + Date.now(), projectId: Number(fixtures.DEFAULT_PROJECT.id) });
    if (version.statusCode === 201) setRuntime({ versionId: version.body.id });

    // Conflict fixtures for the 409 duplicate cases (idempotent — a 409/400 here just
    // means it already exists from a prior run, which is exactly what we want).
    await adminReq('POST', '/rest/api/3/group', { name: 'negsuite-conflict-grp' }).catch(() => {});
    await adminReq('POST', '/rest/api/3/issueLinkType',
      { name: 'NegSuite Conflict Link', inward: 'is blocked by', outward: 'blocks' }).catch(() => {});

    setRuntime({ seeded: true });
    console.log(`\n[seed] issue=${runtime.issueKey} comment=${runtime.commentId} worklog=${runtime.worklogId} version=${runtime.versionId}\n`);
  } catch (err) {
    console.warn(`[seed] fixture seeding failed (${err && err.message}) — continuing with fallbacks.`);
  }
  console.log(`\n  ${C.dim}live: ${C.green}✓${C.dim} clean  ${C.cyan}◐${C.dim} triaged  ${C.yellow}⚠${C.dim} low  ${C.red}✗${C.dim} HIGH  – skipped   (status = expected, or expected→actual)${C.reset}\n`);
});

// Time each scenario.
Before(function () { this.startedAt = Date.now(); });

// Live one-line result per scenario as it finishes.
After(function () {
  const secs = this.startedAt ? ((Date.now() - this.startedAt) / 1000).toFixed(2) : '?';
  const t = `${C.dim}${(secs + 's').padStart(6)}${C.reset}`;
  const n = `${C.dim}${String(++done).padStart(3)}${C.reset}`;
  const r = this.rec;

  if (r && r.fired) {
    const glyph = r.pass ? `${C.green}✓${C.reset}` : r.triaged ? `${C.cyan}◐${C.reset}`
      : r.gate ? `${C.red}✗${C.reset}` : `${C.yellow}⚠${C.reset}`;
    const st = r.status === r.code ? `${r.status}` : `${r.code}→${r.status}`;
    const outcome = r.pass ? 'clean' : r.triaged ? `triaged` : `${r.severity} ${r.anomaly}`;
    console.log(`  ${n} ${glyph} ${t}  ${grp(r.group)} ${trunc(r.endpoint, 46).padEnd(46)} ${st.padEnd(9)} ${outcome}`);
  } else {
    // not fired (skipped) or a deferred documentation scenario. `endpoint` already
    // carries the method (e.g. "POST /rest/api/3/issue").
    const src = r || this.case || {};
    const ep = src.endpoint || `${src.method || ''} ${src.pathTemplate || ''}`.trim();
    const reason = (r && r.skippedReason) || src.skipReason || 'skipped';
    console.log(`  ${n} ${C.gray}– ${t}  ${grp(src.group)} ${trunc(ep, 46).padEnd(46)} ${String(src.code || src.expected || '').padEnd(9)} ${reason}${C.reset}`);
  }
});

AfterAll(async function () {
  const outdir = path.join(process.cwd(), 'reports');
  const { md, json, counts } = reporter.writeReports(outdir, nowIso());

  // Drift diff vs committed baseline (if present).
  const d = baseline.diff(reporter.all());
  let driftLine = 'baseline: none (run `npm run baseline:save` to snapshot)';
  if (d.hasBaseline) {
    require('fs').writeFileSync(path.join(outdir, 'drift.json'), JSON.stringify(d, null, 2));
    driftLine = `baseline: ${d.baselineSize} cases · drift: ${d.drifts.length} · new: ${d.newCases.length}`;
    if (d.drifts.length) {
      console.log('\n⚠ BEHAVIOUR DRIFT vs baseline:');
      for (const x of d.drifts) console.log(`  • ${x.endpoint} [${x.id}] status ${x.was} → ${x.now}`);
    }
  }

  const { pathToFileURL } = require('url');
  const htmlUrl = pathToFileURL(path.join(outdir, 'cucumber-report.html')).href;
  const bugUrl = pathToFileURL(md).href;

  const totalSecs = ((Date.now() - runStartedAt) / 1000).toFixed(1);
  console.log('\n──────────────────────────────────────────────');
  console.log(`Negative sweep complete in ${totalSecs}s: ${counts.fired} fired · ${counts.pass} clean · ${counts.anomalies} genuine anomalies (HIGH ${counts.HIGH}, MED ${counts.MEDIUM}, LOW ${counts.LOW}) · ${counts.triaged} triaged (${counts.observations} obs) · ${counts.flagged} flagged`);
  console.log(driftLine);
  console.log('');
  console.log(`  📊 Cucumber report:  ${htmlUrl}`);
  console.log(`  🐛 Bug report:       ${bugUrl}`);
  console.log('  (Cmd/Ctrl-click the link, or run `npm run report`)');
  console.log('──────────────────────────────────────────────\n');
});
