import { Injectable } from '@nestjs/common';
import { isOpenProject } from '../../../domain/model/read-models/read-models';
import { HealthStatus } from '../../../domain/model/value-objects/health-status';
import { ReportingStore } from '../../../domain/repositories/reporting-store';
import { CriticalTask, CriticalTaskPolicy } from '../../../domain/services/critical-task-policy';
import { PortfolioHealthPolicy, ProjectHealth } from '../../../domain/services/portfolio-health-policy';
import { PortfolioKpiCalculator, PortfolioKpis } from '../../../domain/services/portfolio-kpi-calculator';

const ORDER: Record<HealthStatus, number> = { RED: 0, AMBER: 1, GREEN: 2 };

/** Queries of the portfolio dashboard (US07, US52, US13, US16). */
@Injectable()
export class DashboardQueryService {
  constructor(private readonly store: ReportingStore) {}

  async getPortfolioHealth(today: string, health?: HealthStatus): Promise<ProjectHealth[]> {
    const [projects, tasks] = await Promise.all([this.store.findProjects(), this.store.findTasks()]);
    return projects
      .filter(isOpenProject)
      .map((p) => PortfolioHealthPolicy.evaluate(p, tasks.filter((t) => t.projectId === p.id), today))
      .filter((h) => !health || h.health === health)
      .sort((a, b) => ORDER[a.health] - ORDER[b.health] || b.overduePercentage - a.overduePercentage);
  }

  async getCriticalTasks(today: string, windowDays?: number): Promise<CriticalTask[]> {
    const [projects, tasks] = await Promise.all([this.store.findProjects(), this.store.findTasks()]);
    return CriticalTaskPolicy.select(tasks, projects, today, windowDays);
  }

  async getKpis(today: string): Promise<PortfolioKpis> {
    const [projects, tasks, risks] = await Promise.all([this.store.findProjects(), this.store.findTasks(), this.store.findRisks()]);
    return PortfolioKpiCalculator.calculate(projects, tasks, risks, today);
  }
}
