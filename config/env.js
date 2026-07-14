'use strict';

// Environment resolution — mirrors the LCNC `ENV = process.env.ENV || ...` idiom.
// `dev` is the disposable Jira Cloud site the plan mandates for negative runs.
require('dotenv').config();

const ENV = process.env.ENV || 'dev';

module.exports = { ENV };
