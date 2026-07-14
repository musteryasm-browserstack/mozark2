'use strict';

// Runtime fixtures — ids created during BeforeAll seeding (support/hooks.js) that
// the engine resolves for {key}/{id} path params on the happy-resource side.
// In-memory and process-local (Cucumber runs in one process). Static ids live in
// constants/fixtures.js; these are the ones that must exist *before* a case runs.

const runtime = {
  issueKey: null,   // a real issue in NEG (for {key})
  issueId: null,
  commentId: null,  // a real comment on that issue (for comment/{id})
  worklogId: null,  // a real worklog on that issue (for worklog/{id})
  versionId: null,  // a real version in NEG (for version/{id})
  seeded: false,
};

function setRuntime(patch) {
  Object.assign(runtime, patch);
}

module.exports = { runtime, setRuntime };
