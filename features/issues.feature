@issues
Feature: Negative testing — Issues
  Negative-path validation for the Issues endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @issues @post_issue
  Scenario Outline: POST /rest/api/3/issue — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                         | method | endpoint          | role  | status |
      | missing required summary                     | POST   | /rest/api/3/issue | admin | 400    |
      | no Authorization header                      | POST   | /rest/api/3/issue | none  | 401    |
      | project key does not exist (must not create) | POST   | /rest/api/3/issue | admin | 404    |
      | text/plain body on a JSON endpoint           | POST   | /rest/api/3/issue | admin | 415    |
      | oversized summary field (~300KB)             | POST   | /rest/api/3/issue | admin | 413    |

  @issues @post_issue @deferred
  Scenario Outline: POST /rest/api/3/issue — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint          | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue | 403    | env-free-plan |

  @issues @get_issue_key
  Scenario Outline: GET /rest/api/3/issue/{key} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                         | method | endpoint                | role  | status |
      | no Authorization header      | GET    | /rest/api/3/issue/{key} | none  | 401    |
      | nonexistent resource in path | GET    | /rest/api/3/issue/{key} | admin | 404    |

  @issues @get_issue_key @deferred
  Scenario Outline: GET /rest/api/3/issue/{key} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | GET    | /rest/api/3/issue/{key} | 403    | env-free-plan |

  @issues @put_issue_key
  Scenario Outline: PUT /rest/api/3/issue/{key} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                | role  | status |
      | generic invalid: empty/absent payload | PUT    | /rest/api/3/issue/{key} | admin | 400    |
      | no Authorization header               | PUT    | /rest/api/3/issue/{key} | none  | 401    |
      | nonexistent resource in path          | PUT    | /rest/api/3/issue/{key} | admin | 404    |
      | oversized summary on edit (~300KB)    | PUT    | /rest/api/3/issue/{key} | admin | 413    |

  @issues @put_issue_key @deferred
  Scenario Outline: PUT /rest/api/3/issue/{key} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/issue/{key} | 403    | env-free-plan |
      | conflict needs a pre-existing/stale resource — deferred                                                  | PUT    | /rest/api/3/issue/{key} | 409    | needs-fixture |

  @issues @delete_issue_key
  Scenario Outline: DELETE /rest/api/3/issue/{key} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                         | method | endpoint                | role  | status |
      | no Authorization header      | DELETE | /rest/api/3/issue/{key} | none  | 401    |
      | nonexistent resource in path | DELETE | /rest/api/3/issue/{key} | admin | 404    |

  @issues @delete_issue_key @deferred
  Scenario Outline: DELETE /rest/api/3/issue/{key} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | DELETE | /rest/api/3/issue/{key} | 403    | env-free-plan |

  @issues @post_issue_bulk
  Scenario Outline: POST /rest/api/3/issue/bulk — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                                         | method | endpoint               | role  | status |
      | generic invalid: empty/absent payload                        | POST   | /rest/api/3/issue/bulk | admin | 400    |
      | no Authorization header                                      | POST   | /rest/api/3/issue/bulk | none  | 401    |
      | project key does not exist (must not create)                 | POST   | /rest/api/3/issue/bulk | admin | 404    |
      | over the ~50-item bulk cap (invalid project → cannot create) | POST   | /rest/api/3/issue/bulk | admin | 413    |

  @issues @post_issue_bulk @deferred
  Scenario Outline: POST /rest/api/3/issue/bulk — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint               | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/bulk | 403    | env-free-plan |
