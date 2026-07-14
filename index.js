'use strict';

// Aggregator (mirrors the LCNC `config.constants.constants` convenience import).
// Lets any module pull the whole surface from one place: require('../index').

module.exports = {
  auth: require('./config/auth'),
  fixtures: require('./constants/fixtures'),
  requestBodies: require('./constants/requestBodies'),
  groups: require('./catalog/groups'),
  get catalog() { return require('./catalog/catalog.generated'); },
  classifier: require('./support/classifier'),
};
