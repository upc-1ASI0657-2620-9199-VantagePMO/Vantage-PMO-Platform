@Reporting
Feature: Critical tasks and portfolio KPIs
  As a project manager and stakeholder
  I want the tasks that need follow-up and the indicators of the portfolio
  So that I can prioritize the day and evaluate the results

  Background:
    Given I am signed in as a "PROJECT_MANAGER"
    And a project from "2026-11-02" to "2027-01-29"

  @US13
  Scenario: Overdue and due-soon tasks are listed first by date
    Given the project has the task "Configurar ambiente" with priority "MEDIUM" due on "2026-12-01"
    And the project has the task "Pruebas de carga" with priority "HIGH" due on "2026-12-05"
    And the project has the task "Capacitación" with priority "LOW" due on "2026-12-28"
    When I request the critical tasks as of "2026-12-03"
    Then the critical tasks of the project should be "Configurar ambiente" "OVERDUE" and "Pruebas de carga" "DUE_SOON"

  @US13
  Scenario: A completed task is no longer critical
    Given the project has the task "Configurar ambiente" with priority "MEDIUM" due on "2026-12-01"
    And every task of the project is completed
    When I request the critical tasks as of "2026-12-03"
    Then the project should have no critical tasks

  @US16
  Scenario: The KPIs summarize projects, tasks and risks
    Given the project has 1 tasks due on "2026-12-01" and 1 tasks due on "2026-12-20"
    And the risk "Proveedor RFID sin stock" with probability 4 and impact 5 is registered
    When I request the portfolio KPIs as of "2026-12-03"
    Then the response status should be 200
    And the KPIs should count the projects by health and status
    And the KPIs should include at least 2 tasks, 1 overdue task and 1 critical risk
