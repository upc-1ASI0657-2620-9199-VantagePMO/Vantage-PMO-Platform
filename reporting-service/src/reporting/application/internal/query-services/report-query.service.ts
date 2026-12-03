import { Injectable } from '@nestjs/common';
import { ResourceNotFoundError } from '../../../../shared/domain/domain-error';
import { ReportRenderer } from '../../../domain/repositories/report-renderer';
import { ReportingStore } from '../../../domain/repositories/reporting-store';
import { MemberPerformance, PerformancePolicy } from '../../../domain/services/performance-policy';
import { ProjectReport, ProjectReportBuilder } from '../../../domain/services/project-report-builder';

/** Queries of the reports (US54, US08, US18). */
@Injectable()
export class ReportQueryService {
  constructor(
    private readonly store: ReportingStore,
    private readonly renderer: ReportRenderer,
  ) {}

  async getProjectReport(projectId: string, today: string): Promise<ProjectReport> {
    const project = await this.store.findProject(projectId);
    if (!project) throw new ResourceNotFoundError('Project', projectId);
    const [tasks, milestones, risks, members] = await Promise.all([
      this.store.findTasks(projectId), this.store.findMilestones(projectId), this.store.findRisks(projectId), this.store.findMembers(),
    ]);
    return ProjectReportBuilder.build({ project, tasks, milestones, risks, members, today });
  }

  async getProjectReportPdf(projectId: string, today: string): Promise<{ report: ProjectReport; pdf: Buffer }> {
    const report = await this.getProjectReport(projectId, today);
    return { report, pdf: await this.renderer.render(report) };
  }

  async getPerformance(today: string, projectId?: string): Promise<MemberPerformance[]> {
    const [tasks, members] = await Promise.all([this.store.findTasks(projectId), this.store.findMembers()]);
    return PerformancePolicy.evaluate(tasks, members, today);
  }
}
