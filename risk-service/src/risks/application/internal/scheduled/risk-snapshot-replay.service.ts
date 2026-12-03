import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EVENT_BUS, EventPublisher } from '@vantage-pmo/event-bus';
import { RiskEvents } from '../../../domain/model/events/risk-events';
import { RiskRepository } from '../../../domain/repositories/risk.repository';
import { RiskCommandService } from '../command-services/risk-command.service';

/**
 * Same idea as the project replay: on start the service republishes its open risks so the
 * Reporting read models can be rebuilt (consumers upsert by id).
 */
@Injectable()
export class RiskSnapshotReplayService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RiskSnapshotReplayService.name);

  constructor(
    private readonly risks: RiskRepository,
    @Inject(EVENT_BUS) private readonly events: EventPublisher,
  ) {}

  onApplicationBootstrap(): void {
    if (process.env.EVENT_REPLAY_ON_BOOT === 'false') return;
    setTimeout(() => this.replay().catch((e) => this.logger.warn(`Replay failed: ${e.message}`)), 5_000);
  }

  async replay(): Promise<number> {
    const open = await this.risks.findOpen();
    for (const r of open) await this.events.publish(RiskEvents.RISK_UPDATED, { ...RiskCommandService.snapshot(r), replay: true });
    this.logger.log(`Replayed ${open.length} open risk(s)`);
    return open.length;
  }
}
