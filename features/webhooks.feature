@webhooks
Feature: Negative testing — Webhooks
  Negative-path validation for the Webhooks endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @webhooks @post_webhook @security
  Scenario Outline: POST /rest/api/3/webhook — "<case>" is rejected with HTTP <status>
    Security-sensitive: it accepts a user-supplied URL, so this checks internal / localhost / cloud-metadata (SSRF) URLs are handled safely.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                      | method | endpoint            | role   | status |
      | SSRF: localhost / internal webhook target | POST   | /rest/api/3/webhook | admin  | 400    |
      | no Authorization header                   | POST   | /rest/api/3/webhook | none   | 401    |
      | global-admin action as member             | POST   | /rest/api/3/webhook | member | 403    |
      | oversized webhook jqlFilter (~300KB)      | POST   | /rest/api/3/webhook | admin  | 413    |

  @webhooks @delete_webhook
  Scenario Outline: DELETE /rest/api/3/webhook — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak

    Examples:
      | case                                  | method | endpoint            | role   | status |
      | generic invalid: empty/absent payload | DELETE | /rest/api/3/webhook | admin  | 400    |
      | no Authorization header               | DELETE | /rest/api/3/webhook | none   | 401    |
      | global-admin action as member         | DELETE | /rest/api/3/webhook | member | 403    |
