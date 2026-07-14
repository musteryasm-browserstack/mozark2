'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline / drift diff (Plan §"Infrastructure that scales").
//
// Jira Cloud ships continuously with no version bump. We snapshot each case's
// observed status into a committed baseline.json; on every run we diff actual vs
// baseline so a *behaviour change* becomes a visible signal (not silent rot or a
// masked regression). Snapshot with: npm run baseline:save
// ─────────────────────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');

const BASELINE_PATH = path.join(process.cwd(), 'baseline.json');

function load() {
  try { return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')); } catch { return null; }
}

// Snapshot { caseId: status } for every fired case.
function save(results) {
  const map = {};
  for (const r of results) if (r.fired) map[r.id] = r.status;
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(map, null, 2));
  return Object.keys(map).length;
}

// Compare a run's results against the committed baseline.
function diff(results) {
  const base = load();
  if (!base) return { hasBaseline: false, drifts: [], newCases: [], baselineSize: 0 };
  const drifts = [];
  const newCases = [];
  for (const r of results) {
    if (!r.fired) continue;
    if (base[r.id] === undefined) { newCases.push(r.id); continue; }
    if (base[r.id] !== r.status) {
      drifts.push({ id: r.id, endpoint: r.endpoint, expected: r.code, was: base[r.id], now: r.status });
    }
  }
  return { hasBaseline: true, drifts, newCases, baselineSize: Object.keys(base).length };
}

module.exports = { load, save, diff, BASELINE_PATH };
