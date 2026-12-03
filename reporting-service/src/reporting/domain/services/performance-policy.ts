import { isOpenTask, MemberView, TaskView } from '../model/read-models/read-models';

export interface MemberPerformance {
  memberId: string;
  fullName: string;
  assignedTasks: number;
  completedTasks: number;
  completedOnTime: number;
  openTasks: number;
  overdueTasks: number;
  completionRate: number;
  onTimeRate: number;
}

/**
 * Individual performance per resource (US18): how many assigned tasks were finished and how
 * many of them before their due date. Members without assignments are not listed.
 */
export class PerformancePolicy {
  static evaluate(tasks: TaskView[], members: MemberView[], today: string): MemberPerformance[] {
    const names = new Map(members.map((m) => [m.id, m.fullName]));
    const byMember = new Map<string, TaskView[]>();
    for (const t of tasks) {
      if (!t.assigneeId) continue;
      byMember.set(t.assigneeId, [...(byMember.get(t.assigneeId) ?? []), t]);
    }
    return [...byMember.entries()]
      .map(([memberId, list]) => {
        const done = list.filter((t) => !isOpenTask(t));
        const onTime = done.filter((t) => !t.dueDate || (t.completedAt ?? '').substring(0, 10) <= t.dueDate).length;
        const open = list.length - done.length;
        const overdue = list.filter((t) => isOpenTask(t) && t.dueDate !== null && t.dueDate < today).length;
        return {
          memberId, fullName: names.get(memberId) ?? 'Miembro sin sincronizar',
          assignedTasks: list.length, completedTasks: done.length, completedOnTime: onTime, openTasks: open, overdueTasks: overdue,
          completionRate: pct(done.length, list.length), onTimeRate: pct(onTime, done.length),
        };
      })
      .sort((a, b) => b.completionRate - a.completionRate || a.fullName.localeCompare(b.fullName));
  }
}

const pct = (part: number, total: number): number => (total === 0 ? 0 : Math.round((part / total) * 100));
