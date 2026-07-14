@issuelinks
Feature: Negative testing — Issue links
  Negative-path validation for the Issue links endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @issuelinks @post_issuelink @security
  Scenario Outline: POST /rest/api/3/issueLink — "<case>" is rejected with HTTP <status>
    Security-sensitive: this checks a business-rule violation (self-reference / illegal state) is rejected, not silently allowed.

    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                                  | method | endpoint              | role  | status |
      | self-link: inward === outward                         | POST   | /rest/api/3/issueLink | admin | 400    |
      | no Authorization header                               | POST   | /rest/api/3/issueLink | none  | 401    |
      | link references a nonexistent issue (must not create) | POST   | /rest/api/3/issueLink | admin | 404    |

  @issuelinks @post_issuelink @deferred
  Scenario Outline: POST /rest/api/3/issueLink — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint              | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issueLink | 403    | env-free-plan |

  @issuelinks @post_issuelinktype
  Scenario Outline: POST /rest/api/3/issueLinkType — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                           | method | endpoint                  | role  | status |
      | generic invalid: empty/absent payload          | POST   | /rest/api/3/issueLinkType | admin | 400    |
      | no Authorization header                        | POST   | /rest/api/3/issueLinkType | none  | 401    |
      | duplicate link-type name (seeded in BeforeAll) | POST   | /rest/api/3/issueLinkType | admin | 409    |

  @issuelinks @post_issuelinktype @deferred
  Scenario Outline: POST /rest/api/3/issueLinkType — "<case>" (deferred, not run)
    Given User sends a <method> request to Jira "<endpoint>"
    And a HTTP <status> rejection is expected
    Then this case is deferred because "<reason>"

    Examples:
      | case                                                                                                     | method | endpoint                  | status | reason        |
      | project-resource 403 needs a restrictive permission scheme — blocked on Jira Free plan (see flagged #1b) | POST   | /rest/api/3/issueLinkType | 403    | env-free-plan |
