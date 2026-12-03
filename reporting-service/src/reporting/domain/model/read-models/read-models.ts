/**
 * Read models of the Reporting context (CQRS). They are local, denormalized copies of the
 * facts published by other contexts; Reporting never writes in their databases.
 */
export interface ProjectView {
  id: string;
  name: string;
  client: string;
  ownerId: string;
  status: string;
  startDate: string;
  endDate: string;
  budget: number | null;
  currency: string | null;
}

export interface TaskView {
  id: string;
  projectId: string;
  milestoneId: string | null;
  title: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  dueDate: string | null;
  completedAt: string | null;
}

export interface MilestoneView {
  id: string;
  projectId: string;
  name: string;
  dueDate: string;
  status: string;
}

export interface RiskView {
  id: string;
  projectId: string;
  title: string;
  score: number;
  level: string;
  status: string;
}

export interface MemberView {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export const CLOSED_PROJECT_STATUSES = ['COMPLETED', 'CANCELLED'];
export const OPEN_RISK_STATUSES = ['IDENTIFIED', 'MITIGATING', 'OCCURRED'];
export const isOpenProject = (p: ProjectView): boolean => !CLOSED_PROJECT_STATUSES.includes(p.status);
export const isOpenTask = (t: TaskView): boolean => t.status !== 'DONE';
export const isOpenRisk = (r: RiskView): boolean => OPEN_RISK_STATUSES.includes(r.status);
