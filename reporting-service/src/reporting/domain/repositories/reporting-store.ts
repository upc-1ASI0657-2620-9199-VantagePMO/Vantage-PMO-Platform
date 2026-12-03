import { MemberView, MilestoneView, ProjectView, RiskView, TaskView } from '../model/read-models/read-models';

/** Port of the read-model store. Upserts by id, so repeated or replayed events are harmless. */
export abstract class ReportingStore {
  abstract upsertProject(p: ProjectView): Promise<void>;
  abstract upsertTask(t: TaskView): Promise<void>;
  abstract assignTask(taskId: string, assigneeId: string): Promise<void>;
  abstract upsertMilestone(m: MilestoneView): Promise<void>;
  abstract upsertRisk(r: RiskView): Promise<void>;
  abstract upsertMember(m: MemberView): Promise<void>;

  abstract findProjects(): Promise<ProjectView[]>;
  abstract findProject(id: string): Promise<ProjectView | null>;
  abstract findTasks(projectId?: string): Promise<TaskView[]>;
  abstract findMilestones(projectId: string): Promise<MilestoneView[]>;
  abstract findRisks(projectId?: string): Promise<RiskView[]>;
  abstract findMembers(): Promise<MemberView[]>;
}
