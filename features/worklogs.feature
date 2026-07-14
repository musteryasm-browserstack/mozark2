@worklogs
Feature: Negative testing — Worklogs
  Negative-path validation for the Worklogs endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @worklogs @post_issue_key_worklog
  Scenario Outline: POST /rest/api/3/issue/{key}/worklog — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                   | method | endpoint                        | role  | status |
      | negative time + malformed started date | POST   | /rest/api/3/issue/{key}/worklog | admin | 400    |
      | no Authorization header                | POST   | /rest/api/3/issue/{key}/worklog | none  | 401    |
      | nonexistent resource in path           | POST   | /rest/api/3/issue/{key}/worklog | admin | 404    |

  @worklogs @post_issue_key_worklog @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/worklog — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                        | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/worklog | 403    | env-free-plan |

  @worklogs @put_issue_key_worklog_id
  Scenario Outline: PUT /rest/api/3/issue/{key}/worklog/{id} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                                                     | method | endpoint                             | role  | status |
      | negative time + malformed started date (empty {} would be a valid no-op) | PUT    | /rest/api/3/issue/{key}/worklog/{id} | admin | 400    |
      | no Authorization header                                                  | PUT    | /rest/api/3/issue/{key}/worklog/{id} | none  | 401    |
      | nonexistent resource in path                                             | PUT    | /rest/api/3/issue/{key}/worklog/{id} | admin | 404    |

  @worklogs @put_issue_key_worklog_id @deferred
  Scenario Outline: PUT /rest/api/3/issue/{key}/worklog/{id} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                             | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/issue/{key}/worklog/{id} | 403    | env-free-plan |
