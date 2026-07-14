'use strict';

// Cucumber profiles. `require` loads support (world, hooks, engine, etc.) and the
// generic step definitions. The classifier self-test is guarded (require.main) so
// this glob doesn't execute it.
module.exports = {
  default: {
    require: ['support/**/*.js', 'step_definitions/**/*.js'],
    paths: ['features/**/*.feature'],
    // One stdout formatter (progress) + file formatters. The HTML report is the
    // per-scenario Cucumber report; JSON is for CI. Our own bug-report.{md,json}
    // (written in the AfterAll hook) is the bug-focused view — the two complement.
    // No stdout dots — the Before/After hooks stream a live per-scenario line.
    // `summary` prints only the final tally + any failures; html/json are files.
    format: [
      'summary',
      'html:reports/cucumber-report.html',
      'json:reports/cucumber-report.json',
    ],
  },
};
