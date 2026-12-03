import { isOpenProject, isOpenRisk, isOpenTask, ProjectView, RiskView, TaskView } from '../model/read-models/read-models';
import { HealthStatus } from '../model/value-objects/health-status';
import { PortfolioHealthPolicy } from './portfolio-health-policy';

export interface PortfolioKpis {
  asOf: string;
  projects: { total: number; open: number; byStatus: Record<string, number>; byHealth: Record<HealthStatus, number> };
  tasks: { total: number; completed: number; overdue: number; completionRate: number; onTimeRate: number };
  risks: { open: number; critical: number; exposure: number };
  budgetInExecution: number;
}

/** Performance indicators of the whole portfolio for stakeholders (US16). */
export class PortfolioKpiCalculator {
  static calculate(projects: ProjectView[], tasks: TaskView[], risks: RiskView[], today: string): PortfolioKpis {
    const byStatus: Record<string, number> = {};
    for (const p of projects) byStatus[p.status] = (byStatus[p.status] ?? 0) + 1;
    const open = projects.filter(isOpenProject);
    const byHealth = { GREEN: 0, AMBER: 0, RED: 0 } as Record<HealthStatus, number>;
    for (const p of open) byHealth[PortfolioHealthPolicy.evaluate(p, tasks.filter((t) => t.projectId === p.id), today).health]++;

    const done = tasks.filter((t) => !isOpenTask(t));
    const onTime = done.filter((t) => !t.dueDate || (t.completedAt ?? '').substring(0, 10) <= t.dueDate).length;
    const overdue = tasks.filter((t) => isOpenTask(t) && t.dueDate !== null && t.dueDate < today).length;
    const openRisks = risks.filter(isOpenRisk);
    return {
      asOf: today,
      projects: { total: projects.length, open: open.length, byStatus, byHealth },
      tasks: { total: tasks.length, completed: done.length, overdue, completionRate: pct(done.length, tasks.length), onTimeRate: pct(onTime, done.length) },
      risks: { open: openRisks.length, critical: openRisks.filter((r) => r.level === 'CRITICAL').length, exposure: openRisks.reduce((s, r) => s + r.score, 0) },
      budgetInExecution: open.reduce((s, p) => s + (p.budget ?? 0), 0),
    };
  }
}

const pct = (part: number, total: number): number => (total === 0 ? 0 : Math.round((part / total) * 100));
