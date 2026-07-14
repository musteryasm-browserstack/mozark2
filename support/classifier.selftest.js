'use strict';

// Offline self-test for the classifier — no network, no Jira. One case per class
// plus a clean pass. Mirrors the plan's "classifier 6/6" verification gate.
// Run: npm run selftest:classifier

const { classify } = require('./classifier');

const envelope = { errorMessages: ['Field is required'], errors: { summary: 'required' } };

const cases = [
  {
    name: 'clean rejection (PASS)',
    expected: 400,
    actual: { status: 400, body: envelope },
    want: { pass: true, anomaly: null },
  },
  {
    name: 'SERVER_ERROR — 5xx on garbage',
    expected: 400,
    actual: { status: 500, body: { message: 'Internal Server Error' } },
    want: { pass: false, anomaly: 'SERVER_ERROR', gate: true },
  },
  {
    name: 'ACCEPTED_INVALID — 2xx accepted garbage',
    expected: 400,
    actual: { status: 201, body: { id: '10001', key: 'KAN-2' } },
    want: { pass: false, anomaly: 'ACCEPTED_INVALID', gate: true },
  },
  {
    name: 'INFO_LEAK — stack trace in body',
    expected: 400,
    actual: { status: 400, body: { errorMessages: ['java.lang.NullPointerException\n\tat com.atlassian.jira.Foo(Foo.java:42)'] } },
    want: { pass: false, anomaly: 'INFO_LEAK' },
  },
  {
    name: 'ERROR_SCHEMA — 4xx missing envelope',
    expected: 400,
    actual: { status: 400, body: { message: 'nope' } },
    want: { pass: false, anomaly: 'ERROR_SCHEMA' },
  },
  {
    name: 'WRONG_CODE — rejected with unexpected code',
    expected: 403,
    actual: { status: 404, body: envelope },
    want: { pass: false, anomaly: 'WRONG_CODE' },
  },
];

function run() {
  let passed = 0;
  for (const c of cases) {
    const got = classify(c.expected, c.actual);
    const okAnomaly = got.anomaly === c.want.anomaly;
    const okPass = got.pass === c.want.pass;
    const okGate = c.want.gate === undefined || got.gate === c.want.gate;
    const ok = okAnomaly && okPass && okGate;
    if (ok) passed++;
    console.log(`${ok ? '✓' : '✗'}  ${c.name}`);
    if (!ok) {
      console.log(`     want anomaly=${c.want.anomaly} pass=${c.want.pass}${c.want.gate !== undefined ? ' gate=' + c.want.gate : ''}`);
      console.log(`     got  anomaly=${got.anomaly} pass=${got.pass} gate=${got.gate} severity=${got.severity} flags=[${got.flags}]`);
    }
  }
  console.log(`\n${passed}/${cases.length} passing`);
  return passed === cases.length;
}

// Guard so Cucumber's require-glob doesn't execute/exit this file.
if (require.main === module) process.exit(run() ? 0 : 1);
module.exports = { run };
