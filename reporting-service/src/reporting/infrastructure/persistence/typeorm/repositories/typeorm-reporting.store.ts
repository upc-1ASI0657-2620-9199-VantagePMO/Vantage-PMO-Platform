import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MemberView, MilestoneView, ProjectView, RiskView, TaskView } from '../../../../domain/model/read-models/read-models';
import { ReportingStore } from '../../../../domain/repositories/reporting-store';
import {
  MemberViewOrmEntity, MilestoneViewOrmEntity, ProjectViewOrmEntity, RiskViewOrmEntity, TaskViewOrmEntity,
} from '../entities/read-model.orm-entities';

/** PostgreSQL adapter of the read-model store. */
@Injectable()
export class TypeOrmReportingStore extends ReportingStore {
  constructor(
    @InjectRepository(ProjectViewOrmEntity) private readonly projects: Repository<ProjectViewOrmEntity>,
    @InjectRepository(TaskViewOrmEntity) private readonly tasks: Repository<TaskViewOrmEntity>,
    @InjectRepository(MilestoneViewOrmEntity) private readonly milestones: Repository<MilestoneViewOrmEntity>,
    @InjectRepository(RiskViewOrmEntity) private readonly risks: Repository<RiskViewOrmEntity>,
    @InjectRepository(MemberViewOrmEntity) private readonly members: Repository<MemberViewOrmEntity>,
  ) {
    super();
  }

  async upsertProject(p: ProjectView) {
    await this.projects.save({ ...p, budget: p.budget === null ? null : String(p.budget) });
  }

  async upsertTask(t: TaskView) {
    await this.tasks.save({ ...t, completedAt: t.completedAt ? new Date(t.completedAt) : null });
  }

  async assignTask(taskId: string, assigneeId: string) {
    const task = await this.tasks.findOne({ where: { id: taskId } });
    if (!task) return; // the task snapshot arrives with the next replay
    task.assigneeId = assigneeId;
    if (task.status === 'TODO') task.status = 'IN_PROGRESS';
    await this.tasks.save(task);
  }

  async upsertMilestone(m: MilestoneView) { await this.milestones.save(m); }
  async upsertRisk(r: RiskView) { await this.risks.save(r); }
  async upsertMember(m: MemberView) { await this.members.save(m); }

  async findProjects(): Promise<ProjectView[]> {
    return (await this.projects.find({ order: { name: 'ASC' } })).map(toProject);
  }

  async findProject(id: string): Promise<ProjectView | null> {
    const row = await this.projects.findOne({ where: { id } });
    return row ? toProject(row) : null;
  }

  async findTasks(projectId?: string): Promise<TaskView[]> {
    const rows = await this.tasks.find({ where: projectId ? { projectId } : {}, order: { dueDate: 'ASC' } });
    return rows.map((r) => ({
      id: r.id, projectId: r.projectId, milestoneId: r.milestoneId, title: r.title, status: r.status, priority: r.priority,
      assigneeId: r.assigneeId, dueDate: r.dueDate, completedAt: r.completedAt ? r.completedAt.toISOString() : null,
    }));
  }

  async findMilestones(projectId: string): Promise<MilestoneView[]> {
    return (await this.milestones.find({ where: { projectId } })).map(({ syncedAt, ...m }) => m);
  }

  async findRisks(projectId?: string): Promise<RiskView[]> {
    return (await this.risks.find({ where: projectId ? { projectId } : {} })).map(({ syncedAt, ...r }) => r);
  }

  async findMembers(): Promise<MemberView[]> {
    return (await this.members.find()).map(({ syncedAt, ...m }) => m);
  }
}

const toProject = (r: ProjectViewOrmEntity): ProjectView => ({
  id: r.id, name: r.name, client: r.client, ownerId: r.ownerId, status: r.status, startDate: r.startDate, endDate: r.endDate,
  budget: r.budget === null ? null : Number(r.budget), currency: r.currency,
});
