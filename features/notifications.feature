@notifications
Feature: Negative testing — Notifications
  Negative-path validation for the Notifications endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @notifications @post_issue_key_notify @security
  Scenario Outline: POST /rest/api/3/issue/{key}/notify — "<case>" is rejected with HTTP <status>
    Security-sensitive: it accepts user-supplied text, so this checks HTML / script injection is not accepted or reflected unsafely.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                                     | method | endpoint                       | role  | status |
      | HTML/script injection in notification subject + htmlBody | POST   | /rest/api/3/issue/{key}/notify | admin | 400    |
      | no Authorization header                                  | POST   | /rest/api/3/issue/{key}/notify | none  | 401    |
      | nonexistent resource in path                             | POST   | /rest/api/3/issue/{key}/notify | admin | 404    |

  @notifications @post_issue_key_notify @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/notify — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                       | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/notify | 403    | env-free-plan |
