'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Anomaly classifier (Plan §"Bug detection").
//
// For a NEGATIVE case, a clean 4xx rejection = PASS. Anything else is an anomaly.
// Status code alone is a weak oracle, so this is paired with the read-back oracle
// (support/readback.js) at the engine layer — this module only judges the response.
//
//   CLASS            meaning                                   severity  gate
//   SERVER_ERROR     5xx on invalid input (should be 4xx)      HIGH      fails build
//   ACCEPTED_INVALID 2xx — API accepted garbage               HIGH      fails build
//   INFO_LEAK        stack trace / internal path in body       MEDIUM    triage
//   ERROR_SCHEMA     4xx missing Jira errorMessages/errors     LOW       triage
//   WRONG_CODE       rejected, but not the expected code       LOW       triage
// ─────────────────────────────────────────────────────────────────────────────

const SEVERITY = { HIGH: 3, MEDIUM: 2, LOW: 1, NONE: 0 };

// HTTP codes where Jira guarantees the errorMessages/errors envelope.
const ENVELOPE_CODES = new Set([400, 403, 404, 409, 422]);

const CLASS = {
  SERVER_ERROR:     { severity: 'HIGH',   gate: true  },
  ACCEPTED_INVALID: { severity: 'HIGH',   gate: true  },
  INFO_LEAK:        { severity: 'MEDIUM', gate: false },
  ERROR_SCHEMA:     { severity: 'LOW',    gate: false },
  WRONG_CODE:       { severity: 'LOW',    gate: false },
};

// Markers that betray an internal stack trace / server path leaking into a body.
const LEAK_MARKERS = [
  'java.lang.', 'java.util.', 'com.atlassian', 'javax.', 'sun.reflect',
  'Exception:', 'Caused by:', '\tat ', ' at com.', ' at org.', ' at java.',
  'SQLException', 'NullPointerException', 'stacktrace', 'Stack trace',
  '/opt/', '/home/', '/usr/local/', '.java:', 'Traceback (most recent call last)',
];

function bodyToText(body) {
  if (body == null) return '';
  if (typeof body === 'string') return body;
  try { return JSON.stringify(body); } catch { return String(body); }
}

function hasJiraErrorEnvelope(body) {
  if (!body || typeof body !== 'object') return false;
  const msgs = body.errorMessages;
  const errs = body.errors;
  const hasMsgs = Array.isArray(msgs) && msgs.length > 0;
  const hasErrs = errs && typeof errs === 'object' && Object.keys(errs).length > 0;
  return Boolean(hasMsgs || hasErrs);
}

function detectInfoLeak(body) {
  const text = bodyToText(body);
  return LEAK_MARKERS.some((m) => text.includes(m));
}

/**
 * Classify one response for a negative case.
 * @param {number} expectedCode  the code the tree expects for this case
 * @param {{status:number, body?:any}} actual
 * @returns {{
 *   pass:boolean, anomaly:string|null, severity:string, gate:boolean,
 *   expected:number, actual:number, flags:string[], detail:string
 * }}
 */
function classify(expectedCode, actual) {
  const status = actual && typeof actual.status === 'number' ? actual.status : 0;
  const body = actual ? actual.body : undefined;
  const flags = [];

  // Highest severity first — these two fail the gate outright.
  if (status >= 500) {
    return verdict('SERVER_ERROR', expectedCode, status, flags,
      `Server returned ${status} on invalid input (expected a ${expectedCode} rejection).`);
  }
  if (status >= 200 && status < 300) {
    return verdict('ACCEPTED_INVALID', expectedCode, status, flags,
      `API accepted invalid input with ${status} (expected a ${expectedCode} rejection).`);
  }

  // From here it's a 4xx (or an odd 3xx/0). Collect all applicable lower flags.
  const leak = detectInfoLeak(body);
  // The Jira errorMessages/errors envelope is only guaranteed on application-level
  // 4xx (400/403/404/409/422). 401s are plain text ("Client must be authenticated"),
  // and 405/413/414/415 come from the gateway without the envelope — flagging those
  // would be noise, not a defect.
  const missingEnvelope = ENVELOPE_CODES.has(status) && !hasJiraErrorEnvelope(body);
  const wrongCode = status !== expectedCode;

  if (leak) flags.push('INFO_LEAK');
  if (missingEnvelope) flags.push('ERROR_SCHEMA');
  if (wrongCode) flags.push('WRONG_CODE');

  // Primary anomaly = highest-severity flag present (INFO_LEAK > ERROR_SCHEMA/WRONG_CODE).
  if (leak) {
    return verdict('INFO_LEAK', expectedCode, status, flags,
      'Error body appears to leak an internal stack trace or server path.');
  }
  if (missingEnvelope) {
    return verdict('ERROR_SCHEMA', expectedCode, status, flags,
      `4xx body is missing the Jira errorMessages/errors envelope.`);
  }
  if (wrongCode) {
    return verdict('WRONG_CODE', expectedCode, status, flags,
      `Rejected with ${status}, but the expected code was ${expectedCode}.`);
  }

  // Clean, well-formed rejection with the expected code.
  return {
    pass: true, anomaly: null, severity: 'NONE', gate: false,
    expected: expectedCode, actual: status, flags: [], detail: 'Clean rejection.',
  };
}

function verdict(anomaly, expected, actual, flags, detail) {
  const meta = CLASS[anomaly];
  if (!flags.includes(anomaly)) flags.unshift(anomaly);
  return {
    pass: false, anomaly, severity: meta.severity, gate: meta.gate,
    expected, actual, flags, detail,
  };
}

module.exports = { classify, CLASS, SEVERITY, hasJiraErrorEnvelope, detectInfoLeak };
