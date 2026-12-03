import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EVENT_BUS, EventPublisher } from '@vantage-pmo/event-bus';
import { ProjectEvents, ProjectSnapshotPayload } from '../../../domain/model/events/project-events';
import { ProjectAlertReader } from '../../../domain/repositories/project-alert.reader';
import { TaskRepository } from '../../../domain/repositories/task.repository';
import { TaskCommandService } from '../command-services/task-command.service';

/**
 * The free Key Value instance is not persistent. On every start the service republishes a
 * snapshot of its projects so that the local replicas of other contexts can be rebuilt
 * (consumers upsert by id, so replays are harmless).
 */
@Injectable()
export class ProjectSnapshotReplayService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProjectSnapshotReplayService.name);

  constructor(
    private readonly reader: ProjectAlertReader,
    private readonly tasks: TaskRepository,
    @Inject(EVENT_BUS) private readonly events: EventPublisher,
  ) {}

  onApplicationBootstrap(): void {
    if (process.env.EVENT_REPLAY_ON_BOOT === 'false') return;
    setTimeout(() => this.replay().catch((e) => this.logger.warn(`Replay failed: ${e.message}`)), 5_000);
  }

  async replay(): Promise<number> {
    const projects = await this.reader.findAllSnapshots();
    for (const p of projects) {
      const payload: ProjectSnapshotPayload = {
        projectId: p.id, name: p.name, client: p.client, ownerId: p.ownerId,
        status: p.status, startDate: p.startDate, endDate: p.endDate, budget: p.budget, currency: p.currency, replay: true,
      };
      await this.events.publish(ProjectEvents.PROJECT_UPDATED, payload);
    }
    const milestones = await this.reader.findAllMilestones();
    for (const m of milestones) await this.events.publish(ProjectEvents.MILESTONE_ADDED, { ...m, replay: true });
    // tasks too, so the Reporting read models can be rebuilt
    const tasks = await this.tasks.findAll();
    for (const t of tasks) await this.events.publish(ProjectEvents.TASK_CREATED, { ...TaskCommandService.snapshot(t), replay: true });
    this.logger.log(`Replayed ${projects.length} project snapshot(s), ${milestones.length} milestone(s) and ${tasks.length} task(s)`);
    return projects.length;
  }
}
