import { isOpenRisk, MemberView, MilestoneView, ProjectView, RiskView, TaskView } from '../model/read-models/read-models';
import { CriticalTask, CriticalTaskPolicy } from './critical-task-policy';
import { PerformancePolicy, MemberPerformance } from './performance-policy';
import { PortfolioHealthPolicy, ProjectHealth } from './portfolio-health-policy';

export interface ProjectReport {
  generatedAt: string;
  asOf: string;
  project: ProjectView;
  health: ProjectHealth;
  milestones: (MilestoneView & { overdue: boolean })[];
  tasksByStatus: Record<string, number>;
  criticalTasks: CriticalTask[];
  risks: { open: number; critical: number; exposure: number; top: RiskView[] };
  team: MemberPerformance[];
}

/**
 * Consolidates everything the executive summary needs in a single JSON structure (US54).
 * The same structure feeds the PDF renderer (US08).
 */
export class ProjectReportBuilder {
  static build(input: {
    project: ProjectView; tasks: TaskView[]; milestones: MilestoneView[]; risks: RiskView[]; members: MemberView[]; today: string;
  }): ProjectReport {
    const { project, tasks, milestones, risks, members, today } = input;
    const tasksByStatus: Record<string, number> = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
    for (const t of tasks) tasksByStatus[t.status] = (tasksByStatus[t.status] ?? 0) + 1;
    const open = risks.filter(isOpenRisk).sort((a, b) => b.score - a.score);
    return {
      generatedAt: new Date().toISOString(),
      asOf: today,
      project,
      health: PortfolioHealthPolicy.evaluate(project, tasks, today),
      milestones: [...milestones]
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map((m) => ({ ...m, overdue: m.status !== 'COMPLETED' && m.dueDate < today })),
      tasksByStatus,
      criticalTasks: CriticalTaskPolicy.select(tasks, [project], today),
      risks: {
        open: open.length,
        critical: open.filter((r) => r.level === 'CRITICAL').length,
        exposure: open.reduce((s, r) => s + r.score, 0),
        top: open.slice(0, 5),
      },
      team: PerformancePolicy.evaluate(tasks, members, today),
    };
  }
}
