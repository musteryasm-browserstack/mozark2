'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Bug reporter — accumulates per-case results and writes reports/bug-report.{md,json}.
// The build gate is HIGH-severity anomalies (SERVER_ERROR / ACCEPTED_INVALID).
// ─────────────────────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');

const results = [];

function record(r) { results.push(r); }
function reset() { results.length = 0; }
function all() { return results; }

function counts() {
  const c = { total: results.length, fired: 0, flagged: 0, pass: 0,
    anomalies: 0, HIGH: 0, MEDIUM: 0, LOW: 0, triaged: 0, observations: 0,
    byAnomaly: {}, bySkip: {} };
  for (const r of results) {
    if (!r.fired) { c.flagged++; c.bySkip[r.skippedReason] = (c.bySkip[r.skippedReason] || 0) + 1; continue; }
    c.fired++;
    if (r.pass) { c.pass++; continue; }
    if (r.triaged) { c.triaged++; if (r.keepVisible) c.observations++; continue; }
    c.anomalies++;
    c[r.severity] = (c[r.severity] || 0) + 1;
    c.byAnomaly[r.anomaly] = (c.byAnomaly[r.anomaly] || 0) + 1;
  }
  return c;
}

// Genuine (non-triaged) gate failures.
function highFindings() {
  return results.filter((r) => r.fired && !r.pass && !r.triaged && r.gate);
}
function triagedRecords() { return results.filter((r) => r.fired && !r.pass && r.triaged); }
function realAnomalies() { return results.filter((r) => r.fired && !r.pass && !r.triaged); }

function md(stamp) {
  const c = counts();
  const L = [];
  L.push(`# Jira negative-test — bug report`);
  L.push(`\n_Generated ${stamp}_\n`);
  L.push(`## Summary`);
  L.push(`| metric | count |`);
  L.push(`|---|---|`);
  L.push(`| cases total | ${c.total} |`);
  L.push(`| fired | ${c.fired} |`);
  L.push(`| clean rejections (pass) | ${c.pass} |`);
  L.push(`| genuine anomalies | ${c.anomalies} |`);
  L.push(`| &nbsp;&nbsp;HIGH (gate) | ${c.HIGH} |`);
  L.push(`| &nbsp;&nbsp;MEDIUM | ${c.MEDIUM} |`);
  L.push(`| &nbsp;&nbsp;LOW | ${c.LOW} |`);
  L.push(`| triaged (known-acceptable) | ${c.triaged} |`);
  L.push(`| &nbsp;&nbsp;of which observations | ${c.observations} |`);
  L.push(`| flagged / deferred | ${c.flagged} |`);

  const highs = highFindings();
  L.push(`\n## HIGH-severity findings (fail the gate) — ${highs.length}`);
  if (!highs.length) {
    L.push(`\n_None — no genuine 5xx/accepted-invalid defects._`);
  } else {
    L.push(`\n| endpoint | expected | actual | anomaly | read-back | detail |`);
    L.push(`|---|---|---|---|---|---|`);
    for (const r of highs) {
      const rb = r.readback && r.readback.supported ? (r.readback.changed ? '⚠ CHANGED' : 'unchanged') : '—';
      L.push(`| \`${r.method} ${r.endpoint}\` | ${r.code} | ${r.status} | **${r.anomaly}** | ${rb} | ${r.detail} |`);
    }
  }

  const others = realAnomalies().filter((r) => !r.gate);
  L.push(`\n## Other genuine anomalies (triage) — ${others.length}`);
  if (!others.length) L.push(`\n_None._`);
  else {
    L.push(`\n| endpoint | expected | actual | anomaly | detail |`);
    L.push(`|---|---|---|---|---|`);
    for (const r of others) L.push(`| \`${r.method} ${r.endpoint}\` | ${r.code} | ${r.status} | ${r.anomaly} | ${r.detail} |`);
  }

  // Verified-acceptable behaviours kept visible as observations.
  const obs = triagedRecords().filter((r) => r.keepVisible);
  L.push(`\n## Observations (verified-acceptable, kept visible) — ${obs.length}`);
  if (!obs.length) L.push(`\n_None._`);
  else {
    L.push(`\n| endpoint | expected | actual | rule | why acceptable |`);
    L.push(`|---|---|---|---|---|`);
    for (const r of obs) L.push(`| \`${r.method} ${r.endpoint}\` | ${r.code} | ${r.status} | ${r.triageRuleId} | ${r.triageReason} |`);
  }

  // Rolled-up triage rules (systemic quirks).
  const triaged = triagedRecords();
  const byRule = {};
  for (const r of triaged) byRule[r.triageRuleId] = (byRule[r.triageRuleId] || 0) + 1;
  L.push(`\n## Triaged as known-acceptable — ${triaged.length}`);
  L.push(`\n| rule | count |`);
  L.push(`|---|---|`);
  for (const [k, v] of Object.entries(byRule)) L.push(`| ${k} | ${v} |`);

  L.push(`\n## Flagged / deferred (not fired) — ${c.flagged}`);
  L.push(`\n| reason | count |`);
  L.push(`|---|---|`);
  for (const [k, v] of Object.entries(c.bySkip)) L.push(`| ${k} | ${v} |`);

  return L.join('\n') + '\n';
}

function writeReports(outdir, stamp) {
  fs.mkdirSync(outdir, { recursive: true });
  const c = counts();
  fs.writeFileSync(path.join(outdir, 'bug-report.md'), md(stamp));
  fs.writeFileSync(path.join(outdir, 'bug-report.json'),
    JSON.stringify({ generatedAt: stamp, summary: c, results }, null, 2));
  return { md: path.join(outdir, 'bug-report.md'), json: path.join(outdir, 'bug-report.json'), counts: c };
}

module.exports = { record, reset, all, counts, highFindings, writeReports };
