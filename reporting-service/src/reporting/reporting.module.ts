import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReadModelProjector } from './application/internal/event-handlers/read-model-projector';
import { DashboardQueryService } from './application/internal/query-services/dashboard-query.service';
import { ReportQueryService } from './application/internal/query-services/report-query.service';
import { ReportRenderer } from './domain/repositories/report-renderer';
import { ReportingStore } from './domain/repositories/reporting-store';
import { PdfKitReportRenderer } from './infrastructure/pdf/pdfkit-report.renderer';
import {
  MemberViewOrmEntity, MilestoneViewOrmEntity, ProjectViewOrmEntity, RiskViewOrmEntity, TaskViewOrmEntity,
} from './infrastructure/persistence/typeorm/entities/read-model.orm-entities';
import { TypeOrmReportingStore } from './infrastructure/persistence/typeorm/repositories/typeorm-reporting.store';
import { DashboardController } from './interfaces/rest/dashboard.controller';
import { ReportsController } from './interfaces/rest/reports.controller';

/** Reporting bounded context wiring (ports -> adapters). */
@Module({
  imports: [TypeOrmModule.forFeature([ProjectViewOrmEntity, TaskViewOrmEntity, MilestoneViewOrmEntity, RiskViewOrmEntity, MemberViewOrmEntity])],
  controllers: [DashboardController, ReportsController],
  providers: [
    ReadModelProjector,
    DashboardQueryService,
    ReportQueryService,
    { provide: ReportingStore, useClass: TypeOrmReportingStore },
    { provide: ReportRenderer, useClass: PdfKitReportRenderer },
  ],
})
export class ReportingModule {}
