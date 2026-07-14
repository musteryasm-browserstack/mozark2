@agile
Feature: Negative testing — Agile (Software)
  Negative-path validation for the Agile (Software) endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @agile @post_board
  Scenario Outline: POST /rest/agile/1.0/board — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint              | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/agile/1.0/board | admin | 400    |
      | no Authorization header               | POST   | /rest/agile/1.0/board | none  | 401    |

  @agile @post_board @deferred
  Scenario Outline: POST /rest/agile/1.0/board — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint              | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/agile/1.0/board | 403    | env-free-plan |

  @agile @post_sprint
  Scenario Outline: POST /rest/agile/1.0/sprint — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint               | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/agile/1.0/sprint | admin | 400    |
      | no Authorization header               | POST   | /rest/agile/1.0/sprint | none  | 401    |

  @agile @post_sprint @deferred
  Scenario Outline: POST /rest/agile/1.0/sprint — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint               | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/agile/1.0/sprint | 403    | env-free-plan |

  @agile @post_sprint_id
  Scenario Outline: POST /rest/agile/1.0/sprint/{id} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                    | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/agile/1.0/sprint/{id} | admin | 400    |
      | no Authorization header               | POST   | /rest/agile/1.0/sprint/{id} | none  | 401    |
      | nonexistent resource in path          | POST   | /rest/agile/1.0/sprint/{id} | admin | 404    |

  @agile @post_sprint_id @deferred
  Scenario Outline: POST /rest/agile/1.0/sprint/{id} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                    | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/agile/1.0/sprint/{id} | 403    | env-free-plan |
      | conflict needs a pre-existing/stale resource — deferred                                                  | POST   | /rest/agile/1.0/sprint/{id} | 409    | needs-fixture |

  @agile @post_sprint_id_issue
  Scenario Outline: POST /rest/agile/1.0/sprint/{id}/issue — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                          | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/agile/1.0/sprint/{id}/issue | admin | 400    |
      | no Authorization header               | POST   | /rest/agile/1.0/sprint/{id}/issue | none  | 401    |
      | nonexistent resource in path          | POST   | /rest/agile/1.0/sprint/{id}/issue | admin | 404    |

  @agile @post_sprint_id_issue @deferred
  Scenario Outline: POST /rest/agile/1.0/sprint/{id}/issue — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                          | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/agile/1.0/sprint/{id}/issue | 403    | env-free-plan |
