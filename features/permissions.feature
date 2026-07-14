@permissions
Feature: Negative testing — Permissions
  Negative-path validation for the Permissions endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @permissions @get_mypermissions
  Scenario Outline: GET /rest/api/3/mypermissions — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                    | method | endpoint                  | role  | status |
      | unknown permission key  | GET    | /rest/api/3/mypermissions | admin | 400    |
      | no Authorization header | GET    | /rest/api/3/mypermissions | none  | 401    |

  @permissions @post_permissions_check
  Scenario Outline: POST /rest/api/3/permissions/check — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                      | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/api/3/permissions/check | admin | 400    |
      | no Authorization header               | POST   | /rest/api/3/permissions/check | none  | 401    |

  @permissions @post_permissions_check @deferred
  Scenario Outline: POST /rest/api/3/permissions/check — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                      | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/permissions/check | 403    | env-free-plan |
