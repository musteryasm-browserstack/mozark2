@attachments
Feature: Negative testing — Attachments
  Negative-path validation for the Attachments endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @attachments @post_issue_key_attachments
  Scenario Outline: POST /rest/api/3/issue/{key}/attachments — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                                    | method | endpoint                            | role  | status |
      | missing X-Atlassian-Token: no-check header (XSRF guard) | POST   | /rest/api/3/issue/{key}/attachments | admin | 400    |
      | no Authorization header                                 | POST   | /rest/api/3/issue/{key}/attachments | none  | 401    |
      | nonexistent resource in path                            | POST   | /rest/api/3/issue/{key}/attachments | admin | 404    |
      | generic text/plain body                                 | POST   | /rest/api/3/issue/{key}/attachments | admin | 415    |

  @attachments @post_issue_key_attachments @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/attachments — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                            | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/attachments | 403    | env-free-plan |
      | oversize payload is endpoint-specific — deferred (no hand-authored trigger)                              | POST   | /rest/api/3/issue/{key}/attachments | 413    | needs-trigger |

  @attachments @delete_attachment_id
  Scenario Outline: DELETE /rest/api/3/attachment/{id} — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                         | method | endpoint                    | role  | status |
      | no Authorization header      | DELETE | /rest/api/3/attachment/{id} | none  | 401    |
      | nonexistent resource in path | DELETE | /rest/api/3/attachment/{id} | admin | 404    |

  @attachments @delete_attachment_id @deferred
  Scenario Outline: DELETE /rest/api/3/attachment/{id} — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                    | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | DELETE | /rest/api/3/attachment/{id} | 403    | env-free-plan |
