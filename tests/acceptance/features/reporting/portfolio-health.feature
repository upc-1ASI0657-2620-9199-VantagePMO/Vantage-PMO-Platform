@Reporting
Feature: Portfolio health dashboard
  As a PMO Lead
  I want a traffic light for every project calculated from its overdue tasks
  So that I can spot the projects in trouble

  Background:
    Given I am signed in as a "PMO_LEAD"
    And a project from "2026-11-02" to "2027-01-29"

  @US07 @US52
  Scenario Outline: The traffic light depends on the percentage of overdue tasks
    Given the project has <onTime> tasks due on "2026-12-20" and <overdue> tasks due on "2026-12-01"
    When I request the portfolio health as of "2026-12-03"
    Then the project should appear with health "<health>" and <percentage> percent of overdue tasks

    Examples:
      | onTime | overdue | health | percentage |
      | 4      | 0       | GREEN  | 0          |
      | 9      | 1       | AMBER  | 10         |
      | 3      | 1       | RED    | 25         |

  @US52
  Scenario: Completed tasks are never counted as overdue
    Given the project has 2 tasks due on "2026-12-01" and 0 tasks due on "2026-12-20"
    And every task of the project is completed
    When I request the portfolio health as of "2026-12-03"
    Then the project should appear with health "GREEN" and 0 percent of overdue tasks
    And the project progress should be 100 percent

  @US07
  Scenario: A project past its end date with open tasks is red
    Given a project from "2026-10-01" to "2026-11-30"
    And the project has 1 tasks due on "2026-11-28" and 0 tasks due on "2026-12-20"
    When I request the portfolio health as of "2026-12-03"
    Then the project should appear with health "RED" and 100 percent of overdue tasks

  @US07
  Scenario: The dashboard can show only the red projects
    Given the project has 1 tasks due on "2026-12-01" and 1 tasks due on "2026-12-20"
    When I request the "RED" projects of the portfolio as of "2026-12-03"
    Then the response status should be 200
    And every project listed should be "RED"
    And the project should be listed
