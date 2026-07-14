@platform
Feature: Negative testing — Shared platform behaviour
  Negative-path validation for the Shared platform behaviour endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @platform @delete_myself
  Scenario Outline: DELETE /rest/api/3/myself — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                                 | method | endpoint           | role  | status |
      | unsupported verb (DELETE) on /myself | DELETE | /rest/api/3/myself | admin | 405    |

  @platform @any_405_method_429_rate_limit_tested_once_no @deferred
  Scenario Outline: ANY 405 method + 429 rate-limit — tested once, not per endpoint — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                        | method | endpoint                                                    | status | reason      |
      | rate-limit is cost-budget based on Jira Cloud — non-deterministic, deferred | ANY    | 405 method + 429 rate-limit — tested once, not per endpoint | 429    | best-effort |
