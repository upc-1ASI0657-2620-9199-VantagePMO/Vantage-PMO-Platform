@Reporting
Feature: Project reports
  As a manager
  I want an executive summary of a project in JSON and PDF
  So that I can take it to the board meetings

  Background:
    Given I am signed in as a "PMO_LEAD"
    And a project from "2026-11-02" to "2027-01-29"
    And the project has the task "Configurar ambiente" with priority "MEDIUM" due on "2026-12-01"
    And the project has the task "Pruebas de carga" with priority "HIGH" due on "2026-12-20"
    And the risk "Proveedor RFID sin stock" with probability 4 and impact 5 is registered

  @US54
  Scenario: The report consolidates health, tasks and risks of the project
    When I request the report of the project as of "2026-12-03"
    Then the response status should be 200
    And the report should show health "RED" with 1 overdue task out of 2
    And the report should list "Configurar ambiente" as a critical task
    And the report should show 1 open risk with exposure 20

  @US08
  Scenario: The executive summary is downloaded as PDF
    When I download the PDF report of the project as of "2026-12-03"
    Then the response status should be 200
    And the file should be a PDF named after the project

  @US54
  Scenario: A project unknown to Reporting returns 404
    When I request the report of the project "7f0c3c1e-0000-4000-8000-000000000000"
    Then the response status should be 404
