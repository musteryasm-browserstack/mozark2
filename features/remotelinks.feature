@remotelinks
Feature: Negative testing — Remote links
  Negative-path validation for the Remote links endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @remotelinks @post_issue_key_remotelink @security
  Scenario Outline: POST /rest/api/3/issue/{key}/remotelink — "<case>" is rejected with HTTP <status>
    Security-sensitive: it accepts a user-supplied URL, so this checks internal / localhost / cloud-metadata (SSRF) URLs are handled safely.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                               | method | endpoint                           | role  | status |
      | SSRF: cloud metadata / internal URL in remote link | POST   | /rest/api/3/issue/{key}/remotelink | admin | 400    |
      | no Authorization header                            | POST   | /rest/api/3/issue/{key}/remotelink | none  | 401    |
      | nonexistent resource in path                       | POST   | /rest/api/3/issue/{key}/remotelink | admin | 404    |

  @remotelinks @post_issue_key_remotelink @deferred
  Scenario Outline: POST /rest/api/3/issue/{key}/remotelink — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                           | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issue/{key}/remotelink | 403    | env-free-plan |
