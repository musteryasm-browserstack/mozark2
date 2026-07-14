@users
Feature: Negative testing — Users & groups
  Negative-path validation for the Users & groups endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @users @get_user
  Scenario Outline: GET /rest/api/3/user — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                          | method | endpoint         | role  | status |
      | missing accountId query param | GET    | /rest/api/3/user | admin | 400    |
      | no Authorization header       | GET    | /rest/api/3/user | none  | 401    |
      | nonexistent accountId         | GET    | /rest/api/3/user | admin | 404    |

  @users @get_user @deferred
  Scenario Outline: GET /rest/api/3/user — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint         | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | GET    | /rest/api/3/user | 403    | env-free-plan |

  @users @post_user
  Scenario Outline: POST /rest/api/3/user — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint         | role   | status |
      | generic invalid: empty/absent payload | POST   | /rest/api/3/user | admin  | 400    |
      | no Authorization header               | POST   | /rest/api/3/user | none   | 401    |
      | global-admin action as member         | POST   | /rest/api/3/user | member | 403    |
      | user already exists (member account)  | POST   | /rest/api/3/user | admin  | 409    |

  @users @get_users_search
  Scenario Outline: GET /rest/api/3/users/search — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                                  | method | endpoint                 | role  | status |
      | generic invalid: empty/absent payload | GET    | /rest/api/3/users/search | admin | 400    |
      | no Authorization header               | GET    | /rest/api/3/users/search | none  | 401    |

  @users @get_users_search @deferred
  Scenario Outline: GET /rest/api/3/users/search — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                 | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | GET    | /rest/api/3/users/search | 403    | env-free-plan |

  @users @post_group
  Scenario Outline: POST /rest/api/3/group — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                       | method | endpoint          | role   | status |
      | generic invalid: empty/absent payload      | POST   | /rest/api/3/group | admin  | 400    |
      | no Authorization header                    | POST   | /rest/api/3/group | none   | 401    |
      | global-admin action as member              | POST   | /rest/api/3/group | member | 403    |
      | group already exists (seeded in BeforeAll) | POST   | /rest/api/3/group | admin  | 409    |
