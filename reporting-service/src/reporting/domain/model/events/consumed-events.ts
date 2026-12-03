/** Integration events that feed the read models of the Reporting context. */
export const ConsumedEvents = {
  PROJECT_REGISTERED: 'projects.project-registered',
  PROJECT_UPDATED: 'projects.project-updated',
  PROJECT_STATUS_CHANGED: 'projects.project-status-changed',
  MILESTONE_ADDED: 'projects.milestone-added',
  MILESTONE_COMPLETED: 'projects.milestone-completed',
  TASK_CREATED: 'projects.task-created',
  TASK_ASSIGNED: 'projects.task-assigned',
  TASK_COMPLETED: 'projects.task-completed',
  TASK_REOPENED: 'projects.task-reopened',
  RISK_REGISTERED: 'risks.risk-registered',
  RISK_UPDATED: 'risks.risk-updated',
  USER_REGISTERED: 'iam.user-registered',
} as const;
