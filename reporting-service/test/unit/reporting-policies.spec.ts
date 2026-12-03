import { ProjectView, TaskView } from '../../src/reporting/domain/model/read-models/read-models';
import { HealthStatus } from '../../src/reporting/domain/model/value-objects/health-status';
import { CriticalTaskPolicy } from '../../src/reporting/domain/services/critical-task-policy';
import { PerformancePolicy } from '../../src/reporting/domain/services/performance-policy';
import { PortfolioHealthPolicy } from '../../src/reporting/domain/services/portfolio-health-policy';
import { PortfolioKpiCalculator } from '../../src/reporting/domain/services/portfolio-kpi-calculator';

const today = '2026-12-03';
const project = (over: Partial<ProjectView> = {}): ProjectView => ({
  id: 'p1', name: 'ERP Logística', client: 'Transportes Andinos', ownerId: 'o1', status: 'IN_PROGRESS',
  startDate: '2026-10-12', endDate: '2027-01-29', budget: 85000, currency: 'PEN', ...over,
});
let n = 0;
const task = (over: Partial<TaskView> = {}): TaskView => ({
  id: `t${++n}`, projectId: 'p1', milestoneId: null, title: `Tarea ${n}`, status: 'TODO', priority: 'MEDIUM',
  assigneeId: null, dueDate: '2026-12-20', completedAt: null, ...over,
});

describe('Portfolio health (US07, US52)', () => {
  it('is GREEN without overdue tasks', () => {
    const h = PortfolioHealthPolicy.evaluate(project(), [task(), task({ status: 'DONE', completedAt: '2026-12-01T10:00:00Z' })], today);
    expect(h).toMatchObject({ health: HealthStatus.GREEN, overdueTasks: 0, progress: 50 });
  });

  it('is AMBER from 10 % and RED from 25 % of overdue tasks', () => {
    const ten = [task({ dueDate: '2026-12-01' }), ...Array.from({ length: 9 }, () => task())];
    expect(PortfolioHealthPolicy.evaluate(project(), ten, today).health).toBe(HealthStatus.AMBER);
    const quarter = [task({ dueDate: '2026-12-01' }), task(), task(), task()];
    expect(PortfolioHealthPolicy.evaluate(project(), quarter, today)).toMatchObject({ health: HealthStatus.RED, overduePercentage: 25 });
  });

  it('does not count completed tasks as overdue', () => {
    const h = PortfolioHealthPolicy.evaluate(project(), [task({ dueDate: '2026-11-01', status: 'DONE', completedAt: '2026-10-30T00:00:00Z' })], today);
    expect(h.health).toBe(HealthStatus.GREEN);
  });

  it('is RED when the end date passed and tasks are still open', () => {
    expect(PortfolioHealthPolicy.evaluate(project({ endDate: '2026-11-30' }), [task()], today).health).toBe(HealthStatus.RED);
  });
});

describe('Critical tasks (US13)', () => {
  it('lists overdue and due-soon tasks of open projects only', () => {
    const tasks = [
      task({ title: 'Vencida', dueDate: '2026-12-01' }),
      task({ title: 'Mañana', dueDate: '2026-12-04', priority: 'HIGH' }),
      task({ title: 'Lejana', dueDate: '2026-12-30' }),
      task({ title: 'Terminada', dueDate: '2026-12-02', status: 'DONE' }),
      task({ title: 'Cerrado', projectId: 'p2', dueDate: '2026-12-02' }),
    ];
    const list = CriticalTaskPolicy.select(tasks, [project(), project({ id: 'p2', status: 'COMPLETED' })], today);
    expect(list.map((t) => [t.title, t.situation, t.daysLeft])).toEqual([['Vencida', 'OVERDUE', -2], ['Mañana', 'DUE_SOON', 1]]);
  });
});

describe('Individual performance (US18)', () => {
  it('counts completed and on-time tasks per member', () => {
    const tasks = [
      task({ assigneeId: 'm1', status: 'DONE', dueDate: '2026-12-01', completedAt: '2026-11-30T15:00:00Z' }),
      task({ assigneeId: 'm1', status: 'DONE', dueDate: '2026-12-01', completedAt: '2026-12-02T09:00:00Z' }),
      task({ assigneeId: 'm1', dueDate: '2026-12-02' }),
      task({ assigneeId: 'm2' }),
      task(),
    ];
    const [m1, m2] = PerformancePolicy.evaluate(tasks, [{ id: 'm1', fullName: 'Ana Torres', email: 'a@x.pe', role: 'MEMBER' }], today);
    expect(m1).toMatchObject({ fullName: 'Ana Torres', assignedTasks: 3, completedTasks: 2, completedOnTime: 1, overdueTasks: 1, completionRate: 67, onTimeRate: 50 });
    expect(m2).toMatchObject({ memberId: 'm2', assignedTasks: 1, completionRate: 0 });
  });
});

describe('Portfolio KPIs (US16)', () => {
  it('summarizes projects, tasks, risks and budget in execution', () => {
    const projects = [project(), project({ id: 'p2', status: 'COMPLETED', budget: 10000 })];
    const tasks = [task({ dueDate: '2026-12-01' }), task({ status: 'DONE', completedAt: '2026-11-01T00:00:00Z' })];
    const risks = [
      { id: 'r1', projectId: 'p1', title: 'RFID', score: 20, level: 'CRITICAL', status: 'IDENTIFIED' },
      { id: 'r2', projectId: 'p1', title: 'Alcance', score: 6, level: 'MEDIUM', status: 'CLOSED' },
    ];
    const k = PortfolioKpiCalculator.calculate(projects, tasks, risks, today);
    expect(k.projects).toMatchObject({ total: 2, open: 1, byStatus: { IN_PROGRESS: 1, COMPLETED: 1 }, byHealth: { RED: 1 } });
    expect(k.tasks).toMatchObject({ total: 2, completed: 1, overdue: 1, completionRate: 50, onTimeRate: 100 });
    expect(k.risks).toEqual({ open: 1, critical: 1, exposure: 20 });
    expect(k.budgetInExecution).toBe(85000);
  });
});
