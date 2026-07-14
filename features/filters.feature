@filters
Feature: Negative testing — Filters & dashboards
  Negative-path validation for the Filters & dashboards endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @filters @post_filter
  Scenario Outline: POST /rest/api/3/filter — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint           | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/api/3/filter | admin | 400    |
      | no Authorization header               | POST   | /rest/api/3/filter | none  | 401    |

  @filters @post_filter @deferred
  Scenario Outline: POST /rest/api/3/filter — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint           | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/filter | 403    | env-free-plan |

  @filters @put_filter_id_permission
  Scenario Outline: PUT /rest/api/3/filter/{id}/permission — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                           | role  | status |
      | generic invalid: empty/absent payload | PUT    | /rest/api/3/filter/{id}/permission | admin | 400    |
      | no Authorization header               | PUT    | /rest/api/3/filter/{id}/permission | none  | 401    |
      | nonexistent resource in path          | PUT    | /rest/api/3/filter/{id}/permission | admin | 404    |

  @filters @put_filter_id_permission @deferred
  Scenario Outline: PUT /rest/api/3/filter/{id}/permission — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                           | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/filter/{id}/permission | 403    | env-free-plan |

  @filters @post_dashboard
  Scenario Outline: POST /rest/api/3/dashboard — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint              | role  | status |
      | generic invalid: empty/absent payload | POST   | /rest/api/3/dashboard | admin | 400    |
      | no Authorization header               | POST   | /rest/api/3/dashboard | none  | 401    |

  @filters @post_dashboard @deferred
  Scenario Outline: POST /rest/api/3/dashboard — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint              | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/dashboard | 403    | env-free-plan |
