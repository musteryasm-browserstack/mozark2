@comments
Feature: Negative testing — Comments
  Negative-path validation for the Comments endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @comments @post_issue_key_comment
  Scenario Outline: POST /rest/api/3/issue/{key}/comment — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                       | method | endpoint                        | role  | status |
      | plain-string ADF body (expects a doc node) | POST   | /rest/api/3/issue/{key}/comment | admin | 400    |
      | no Authorization header                    | POST   | /rest/api/3/issue/{key}/comment | none  | 401    |
      | nonexistent resource in path               | POST   | /rest/api/3/issue/{key}/comment | admin | 404    |
      | oversized comment body (~300KB)            | POST   | /rest/api/3/issue/{key}/comment | admin | 413    |

  @comments @post_issue_key_comment @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/comment — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                        | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/comment | 403    | env-free-plan |

  @comments @put_issue_key_comment_id
  Scenario Outline: PUT /rest/api/3/issue/{key}/comment/{id} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                             | role  | status |
      | generic invalid: empty/absent payload | PUT    | /rest/api/3/issue/{key}/comment/{id} | admin | 400    |
      | no Authorization header               | PUT    | /rest/api/3/issue/{key}/comment/{id} | none  | 401    |
      | nonexistent resource in path          | PUT    | /rest/api/3/issue/{key}/comment/{id} | admin | 404    |

  @comments @put_issue_key_comment_id @deferred
  Scenario Outline: PUT /rest/api/3/issue/{key}/comment/{id} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                             | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/issue/{key}/comment/{id} | 403    | env-free-plan |
