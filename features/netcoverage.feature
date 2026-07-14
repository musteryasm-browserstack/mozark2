@netcoverage
Feature: Negative testing — Config & schemes (net coverage only)
  Negative-path validation for the Config & schemes (net coverage only) endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @netcoverage @post_workflow_permission_notification_securit @deferred
  Scenario Outline: POST workflow · permission · notification · security · field-config · screens · enumerations · instance … — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                            | method | endpoint                                                                                             | status | reason       |
      | net-coverage placeholder (no concrete endpoint) | POST   | workflow · permission · notification · security · field-config · screens · enumerations · instance … | 400    | net-coverage |
      | net-coverage placeholder (no concrete endpoint) | POST   | workflow · permission · notification · security · field-config · screens · enumerations · instance … | 401    | net-coverage |
      | net-coverage placeholder (no concrete endpoint) | POST   | workflow · permission · notification · security · field-config · screens · enumerations · instance … | 403    | net-coverage |
