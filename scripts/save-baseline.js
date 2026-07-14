'use strict';

// Snapshot the most recent run's per-case statuses into baseline.json.
// Run a sweep first (npm test), then: npm run baseline:save
const fs = require('fs');
const path = require('path');
const baseline = require('../support/baseline');

const reportPath = path.join(process.cwd(), 'reports', 'bug-report.json');
if (!fs.existsSync(reportPath)) {
  console.error('No reports/bug-report.json — run a sweep first (npm test).');
  process.exit(1);
}
const { results } = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const n = baseline.save(results);
console.log(`Baseline saved: ${n} cases → ${path.relative(process.cwd(), baseline.BASELINE_PATH)}`);
