@transitions
Feature: Negative testing — Transitions
  Negative-path validation for the Transitions endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @transitions @post_issue_key_transitions
  Scenario Outline: POST /rest/api/3/issue/{key}/transitions — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                            | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/api/3/issue/{key}/transitions | admin | 400    |
      | no Authorization header               | POST   | /rest/api/3/issue/{key}/transitions | none  | 401    |
      | nonexistent resource in path          | POST   | /rest/api/3/issue/{key}/transitions | admin | 404    |
      | invalid / nonexistent transition id   | POST   | /rest/api/3/issue/{key}/transitions | admin | 409    |

  @transitions @post_issue_key_transitions @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/transitions — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                            | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/transitions | 403    | env-free-plan |
