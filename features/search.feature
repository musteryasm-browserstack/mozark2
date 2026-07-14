@search
Feature: Negative testing — Search
  Negative-path validation for the Search endpoints — each case asserts the API
  safely rejects bad input (no 5xx, no accepted-invalid, no info leak).

  @search @post_search_jql
  Scenario Outline: POST /rest/api/3/search/jql — "<case>" is rejected with HTTP <status>
    Given User sends a <method> request to Jira "<endpoint>"
    And the caller is authenticated as "<role>"
    And the request body is the "<case>" payload
    And a HTTP <status> rejection is expected
    When the response comes back
    Then it is a safe Jira rejection - no 5xx, no accepted-invalid, no info leak
    And nothing was created or modified

    Examples:
      | case                                  | method | endpoint               | role  | status |
      | invalid JQL + negative pagination     | POST   | /rest/api/3/search/jql | admin | 400    |
      | no Authorization header               | POST   | /rest/api/3/search/jql | none  | 401    |
      | oversized JQL                         | POST   | /rest/api/3/search/jql | admin | 413    |
      | URL too long (oversized query string) | POST   | /rest/api/3/search/jql | admin | 414    |
