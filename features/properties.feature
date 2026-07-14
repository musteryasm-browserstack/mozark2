@properties
Feature: Negative testing — Entity properties
  Negative-path validation for the Entity properties endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @properties @put_issue_key_properties_propkey
  Scenario Outline: PUT /rest/api/3/issue/{key}/properties/{propKey} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                 | method | endpoint                                     | role  | status |
      | invalid (overlong )255) property key | PUT    | /rest/api/3/issue/{key}/properties/{propKey} | admin | 400    |
      | no Authorization header              | PUT    | /rest/api/3/issue/{key}/properties/{propKey} | none  | 401    |
      | nonexistent resource in path         | PUT    | /rest/api/3/issue/{key}/properties/{propKey} | admin | 404    |
      | property value over the 32KB cap     | PUT    | /rest/api/3/issue/{key}/properties/{propKey} | admin | 413    |

  @properties @put_issue_key_properties_propkey @deferred
  Scenario Outline: PUT /rest/api/3/issue/{key}/properties/{propKey} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                                     | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/issue/{key}/properties/{propKey} | 403    | env-free-plan |

  @properties @put_comment_id_properties_propkey
  Scenario Outline: PUT /rest/api/3/comment/{id}/properties/{propKey} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                 | method | endpoint                                      | role  | status |
      | invalid (overlong )255) property key | PUT    | /rest/api/3/comment/{id}/properties/{propKey} | admin | 400    |
      | no Authorization header              | PUT    | /rest/api/3/comment/{id}/properties/{propKey} | none  | 401    |
      | nonexistent resource in path         | PUT    | /rest/api/3/comment/{id}/properties/{propKey} | admin | 404    |
      | property value over the 32KB cap     | PUT    | /rest/api/3/comment/{id}/properties/{propKey} | admin | 413    |

  @properties @put_comment_id_properties_propkey @deferred
  Scenario Outline: PUT /rest/api/3/comment/{id}/properties/{propKey} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                                      | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/comment/{id}/properties/{propKey} | 403    | env-free-plan |

  @properties @put_issue_key_worklog_id_properties_propkey
  Scenario Outline: PUT /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                 | method | endpoint                                                  | role  | status |
      | invalid (overlong )255) property key | PUT    | /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} | admin | 400    |
      | no Authorization header              | PUT    | /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} | none  | 401    |
      | nonexistent resource in path         | PUT    | /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} | admin | 404    |
      | property value over the 32KB cap     | PUT    | /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} | admin | 413    |

  @properties @put_issue_key_worklog_id_properties_propkey @deferred
  Scenario Outline: PUT /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                                                  | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | PUT    | /rest/api/3/issue/{key}/worklog/{id}/properties/{propKey} | 403    | env-free-plan |
