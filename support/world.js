'use strict';

// Custom Cucumber World — carries per-scenario case results so the Then step can
// assert on them, while the global reporter accumulates across the whole run.

const { setWorldConstructor, setDefaultTimeout } = require('@cucumber/cucumber');

// Negative sweeps hit the network for every case — a group can be dozens of calls.
setDefaultTimeout(10 * 60 * 1000);

class NegWorld {
  constructor({ attach, log, parameters }) {
    // Capture Cucumber's built-ins so steps can attach request/response detail to
    // the HTML report.
    this.attach = attach;
    this.log = log;
    this.parameters = parameters;
    this.groupResults = [];
  }
}

setWorldConstructor(NegWorld);
