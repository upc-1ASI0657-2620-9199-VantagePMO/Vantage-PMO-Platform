import { isOpenProject, isOpenTask, ProjectView, TaskView } from '../model/read-models/read-models';
import { IsoDate } from '../model/value-objects/health-status';

export interface CriticalTask {
  taskId: string;
  title: string;
  projectId: string;
  projectName: string;
  priority: string;
  assigneeId: string | null;
  dueDate: string;
  daysLeft: number;
  situation: 'OVERDUE' | 'DUE_SOON';
}

const PRIORITY_RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/**
 * Tasks that need follow-up today (US13): open tasks of open projects that are overdue or
 * due within the window. Overdue first, then by due date and priority.
 */
export class CriticalTaskPolicy {
  static readonly DEFAULT_WINDOW_DAYS = 3;

  static select(tasks: TaskView[], projects: ProjectView[], today: string, windowDays = this.DEFAULT_WINDOW_DAYS): CriticalTask[] {
    const open = new Map(projects.filter(isOpenProject).map((p) => [p.id, p]));
    const limit = IsoDate.addDays(today, windowDays);
    return tasks
      .filter((t) => isOpenTask(t) && t.dueDate !== null && t.dueDate <= limit && open.has(t.projectId))
      .map((t) => {
        const daysLeft = IsoDate.diffDays(today, t.dueDate!);
        return {
          taskId: t.id, title: t.title, projectId: t.projectId, projectName: open.get(t.projectId)!.name,
          priority: t.priority, assigneeId: t.assigneeId, dueDate: t.dueDate!, daysLeft,
          situation: daysLeft < 0 ? ('OVERDUE' as const) : ('DUE_SOON' as const),
        };
      })
      .sort((a, b) =>
        a.dueDate.localeCompare(b.dueDate) || (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9));
  }
}
