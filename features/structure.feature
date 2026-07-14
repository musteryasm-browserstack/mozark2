@structure
Feature: Negative testing — Project structure
  Negative-path validation for the Project structure endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @structure @put_version_id_move
  Scenario Outline: PUT /rest/api/3/version/{id}/move — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                      | role  | status |
      | generic invalid: empty/absent payload | PUT    | /rest/api/3/version/{id}/move | admin | 400    |
      | no Authorization header               | PUT    | /rest/api/3/version/{id}/move | none  | 401    |
      | nonexistent resource in path          | PUT    | /rest/api/3/version/{id}/move | admin | 404    |

  @structure @put_version_id_move @deferred
  Scenario Outline: PUT /rest/api/3/version/{id}/move — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                      | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/version/{id}/move | 403    | env-free-plan |

  @structure @post_version_id_mergeto_moveto @security
  Scenario Outline: POST /rest/api/3/version/{id}/mergeto/{moveTo} — "<case>" is rejected with HTTP <status>
    Security-sensitive: this checks a business-rule violation (self-reference / illegal state) is rejected, not silently allowed.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                        | method | endpoint                                  | role  | status |
      | merge a version into itself (id === moveTo) | POST   | /rest/api/3/version/{id}/mergeto/{moveTo} | admin | 400    |
      | no Authorization header                     | POST   | /rest/api/3/version/{id}/mergeto/{moveTo} | none  | 401    |
      | nonexistent resource in path                | POST   | /rest/api/3/version/{id}/mergeto/{moveTo} | admin | 404    |

  @structure @post_version_id_mergeto_moveto @deferred
  Scenario Outline: POST /rest/api/3/version/{id}/mergeto/{moveTo} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                                  | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/version/{id}/mergeto/{moveTo} | 403    | env-free-plan |
      | conflict needs a pre-existing/stale resource — deferred                                                  | POST   | /rest/api/3/version/{id}/mergeto/{moveTo} | 409    | needs-fixture |
