@votes
Feature: Negative testing — Votes & watchers
  Negative-path validation for the Votes & watchers endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @votes @post_issue_key_votes @security
  Scenario Outline: POST /rest/api/3/issue/{key}/votes — "<case>" is rejected with HTTP <status>
    Security-sensitive: this checks a business-rule violation (self-reference / illegal state) is rejected, not silently allowed.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                              | method | endpoint                      | role  | status |
      | voting on your own reported issue | POST   | /rest/api/3/issue/{key}/votes | admin | 400    |
      | no Authorization header           | POST   | /rest/api/3/issue/{key}/votes | none  | 401    |
      | nonexistent resource in path      | POST   | /rest/api/3/issue/{key}/votes | admin | 404    |

  @votes @post_issue_key_votes @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/votes — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                      | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/votes | 403    | env-free-plan |

  @votes @post_issue_key_watchers
  Scenario Outline: POST /rest/api/3/issue/{key}/watchers — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                         | method | endpoint                         | role  | status |
      | invalid accountId in body    | POST   | /rest/api/3/issue/{key}/watchers | admin | 400    |
      | no Authorization header      | POST   | /rest/api/3/issue/{key}/watchers | none  | 401    |
      | nonexistent resource in path | POST   | /rest/api/3/issue/{key}/watchers | admin | 404    |

  @votes @post_issue_key_watchers @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/watchers — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                         | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/watchers | 403    | env-free-plan |
