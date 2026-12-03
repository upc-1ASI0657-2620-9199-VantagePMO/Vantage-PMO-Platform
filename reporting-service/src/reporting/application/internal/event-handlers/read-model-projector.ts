import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DomainEvent, EVENT_BUS, EventSubscriber } from '@vantage-pmo/event-bus';
import { ConsumedEvents as E } from '../../../domain/model/events/consumed-events';
import { ReportingStore } from '../../../domain/repositories/reporting-store';

type Payload = Record<string, any>;

/**
 * Projects the integration events of IAM, Project & Task and Risk into the read models of
 * Reporting. Every write is an upsert by id, so duplicated deliveries and replays are harmless.
 */
@Injectable()
export class ReadModelProjector implements OnModuleInit {
  private readonly logger = new Logger(ReadModelProjector.name);

  constructor(
    @Inject(EVENT_BUS) private readonly bus: EventSubscriber,
    private readonly store: ReportingStore,
  ) {}

  onModuleInit(): void {
    const on = (types: string[], fn: (p: Payload) => Promise<void>) =>
      types.forEach((t) => this.bus.subscribe(t, (e: DomainEvent) => fn(e.payload as Payload)));

    on([E.PROJECT_REGISTERED, E.PROJECT_UPDATED, E.PROJECT_STATUS_CHANGED], (p) => this.store.upsertProject({
      id: p.projectId, name: p.name, client: p.client ?? '', ownerId: p.ownerId, status: p.status,
      startDate: p.startDate, endDate: p.endDate, budget: p.budget ?? null, currency: p.currency ?? null,
    }));
    on([E.MILESTONE_ADDED, E.MILESTONE_COMPLETED], (p) => this.store.upsertMilestone({
      id: p.milestoneId, projectId: p.projectId, name: p.milestoneName, dueDate: p.dueDate, status: p.status,
    }));
    on([E.TASK_CREATED, E.TASK_COMPLETED, E.TASK_REOPENED], (p) => this.store.upsertTask({
      id: p.taskId, projectId: p.projectId, milestoneId: p.milestoneId ?? null, title: p.title, status: p.status,
      priority: p.priority, assigneeId: p.assigneeId ?? null, dueDate: p.dueDate ?? null, completedAt: p.completedAt ?? null,
    }));
    on([E.TASK_ASSIGNED], (p) => this.store.assignTask(p.taskId, p.assigneeId));
    on([E.RISK_REGISTERED, E.RISK_UPDATED], (p) => this.store.upsertRisk({
      id: p.riskId, projectId: p.projectId, title: p.title, score: p.score, level: p.level, status: p.status ?? 'IDENTIFIED',
    }));
    on([E.USER_REGISTERED], (p) => this.store.upsertMember({ id: p.userId, fullName: p.fullName, email: p.email, role: p.role }));
    this.logger.log(`Projecting ${Object.keys(E).length} event types into the reporting read models`);
  }
}
