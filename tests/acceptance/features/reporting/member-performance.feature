@Reporting
Feature: Individual performance report
  As a leader
  I want to see the performance of each resource
  So that I can give feedback based on data

  Background:
    Given I am signed in as a "PMO_LEAD"
    And a project from "2026-11-02" to "2027-01-29"
    And a team member is registered

  @US18
  Scenario: The report counts assigned, completed and overdue tasks per member
    Given the team member has 3 tasks of the project, 1 completed and 1 overdue on "2026-12-01"
    When I request the performance of the project team as of "2026-12-03"
    Then the response status should be 200
    And the team member should have 3 assigned, 1 completed and 1 overdue tasks

  @US18
  Scenario: A team member cannot see the performance report
    Given the team member is signed in
    When the team member requests the performance report
    Then the response status should be 403
