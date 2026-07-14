@projects
Feature: Negative testing — Projects
  Negative-path validation for the Projects endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @projects @post_project
  Scenario Outline: POST /rest/api/3/project — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                       | method | endpoint            | role   | status |
      | invalid project key format                 | POST   | /rest/api/3/project | admin  | 400    |
      | no Authorization header                    | POST   | /rest/api/3/project | none   | 401    |
      | global-admin action as member              | POST   | /rest/api/3/project | member | 403    |
      | duplicate project key (NEG already exists) | POST   | /rest/api/3/project | admin  | 409    |

  @projects @get_project_search
  Scenario Outline: GET /rest/api/3/project/search — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                                  | method | endpoint                   | role  | status |
      | generic invalid: empty/absent payload | GET    | /rest/api/3/project/search | admin | 400    |
      | no Authorization header               | GET    | /rest/api/3/project/search | none  | 401    |

  @projects @put_project_key
  Scenario Outline: PUT /rest/api/3/project/{key} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint                  | role   | status |
      | generic invalid: empty/absent payload | PUT    | /rest/api/3/project/{key} | admin  | 400    |
      | no Authorization header               | PUT    | /rest/api/3/project/{key} | none   | 401    |
      | global-admin action as member         | PUT    | /rest/api/3/project/{key} | member | 403    |
      | nonexistent resource in path          | PUT    | /rest/api/3/project/{key} | admin  | 404    |

  @projects @post_component
  Scenario Outline: POST /rest/api/3/component — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                     | method | endpoint              | role  | status |
      | generic invalid: empty/absent payload    | POST   | /rest/api/3/component | admin | 400    |
      | no Authorization header                  | POST   | /rest/api/3/component | none  | 401    |
      | project does not exist (must not create) | POST   | /rest/api/3/component | admin | 404    |

  @projects @post_component @deferred
  Scenario Outline: POST /rest/api/3/component — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint              | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/component | 403    | env-free-plan |

  @projects @post_version
  Scenario Outline: POST /rest/api/3/version — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                     | method | endpoint            | role  | status |
      | generic invalid: empty/absent payload    | POST   | /rest/api/3/version | admin | 400    |
      | no Authorization header                  | POST   | /rest/api/3/version | none  | 401    |
      | project does not exist (must not create) | POST   | /rest/api/3/version | admin | 404    |

  @projects @post_version @deferred
  Scenario Outline: POST /rest/api/3/version — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint            | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/version | 403    | env-free-plan |
