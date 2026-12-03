import { isOpenTask, ProjectView, TaskView } from '../model/read-models/read-models';
import { HealthStatus } from '../model/value-objects/health-status';

export interface ProjectHealth {
  projectId: string;
  projectName: string;
  client: string;
  status: string;
  endDate: string;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  overduePercentage: number;
  progress: number;
  health: HealthStatus;
  reason: string;
}

/**
 * Domain service that turns the overdue tasks of a project into a traffic light (US07, US52).
 * GREEN under 10 % of overdue tasks, AMBER from 10 %, RED from 25 %. A project past its end
 * date that still has open tasks is RED.
 */
export class PortfolioHealthPolicy {
  static readonly AMBER_FROM = 10;
  static readonly RED_FROM = 25;

  static evaluate(project: ProjectView, tasks: TaskView[], today: string): ProjectHealth {
    const total = tasks.length;
    const completed = tasks.filter((t) => !isOpenTask(t)).length;
    const overdue = tasks.filter((t) => isOpenTask(t) && t.dueDate !== null && t.dueDate < today).length;
    const overduePercentage = total === 0 ? 0 : round1((overdue / total) * 100);
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    let health = HealthStatus.GREEN;
    let reason = 'Sin tareas vencidas relevantes.';
    if (overduePercentage >= this.RED_FROM) {
      health = HealthStatus.RED;
      reason = `${overduePercentage}% de tareas vencidas (umbral ${this.RED_FROM}%).`;
    } else if (overduePercentage >= this.AMBER_FROM) {
      health = HealthStatus.AMBER;
      reason = `${overduePercentage}% de tareas vencidas (umbral ${this.AMBER_FROM}%).`;
    }
    if (project.endDate < today && total > completed) {
      health = HealthStatus.RED;
      reason = 'La fecha de fin ya pasó y quedan tareas abiertas.';
    }
    return {
      projectId: project.id, projectName: project.name, client: project.client, status: project.status, endDate: project.endDate,
      totalTasks: total, completedTasks: completed, overdueTasks: overdue, overduePercentage, progress, health, reason,
    };
  }
}

const round1 = (n: number): number => Math.round(n * 10) / 10;
