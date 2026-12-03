import { Controller, Get, Param, ParseUUIDPipe, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../../shared/interfaces/rest/auth/jwt-auth.guard';
import { AuthenticatedUser, CurrentUser } from '../../../shared/interfaces/rest/auth/authenticated-user';
import { ensureRole, REPORT_MANAGERS } from '../../../shared/interfaces/rest/auth/roles';
import { ReportQueryService } from '../../application/internal/query-services/report-query.service';
import { IsoDate } from '../../domain/model/value-objects/health-status';
import { AsOfQueryResource, MemberPerformanceResource, PerformanceQueryResource, ProjectReportResource } from './resources/reporting.resources';

@ApiTags('Reports')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'Missing or invalid JWT' })
@UseGuards(JwtAuthGuard)
@Controller('api/v1/reports')
export class ReportsController {
  constructor(private readonly queries: ReportQueryService) {}

  @Get('projects/:projectId')
  @ApiOperation({ summary: 'Consolidated data of a project for the report engine (US54)' })
  @ApiOkResponse({ type: ProjectReportResource })
  @ApiResponse({ status: 404, description: 'Project not found in the reporting read model' })
  getProjectReport(@Param('projectId', ParseUUIDPipe) projectId: string, @Query() q: AsOfQueryResource) {
    return this.queries.getProjectReport(projectId, q.asOf ?? IsoDate.today());
  }

  @Get('projects/:projectId/pdf')
  @ApiOperation({ summary: 'Download the executive summary of a project as PDF (US08)' })
  @ApiProduces('application/pdf')
  @ApiResponse({ status: 200, description: 'PDF document' })
  @ApiResponse({ status: 404, description: 'Project not found in the reporting read model' })
  async downloadPdf(@Param('projectId', ParseUUIDPipe) projectId: string, @Query() q: AsOfQueryResource, @Res() res: Response) {
    const { report, pdf } = await this.queries.getProjectReportPdf(projectId, q.asOf ?? IsoDate.today());
    const file = `reporte-${report.project.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}-${report.asOf}.pdf`;
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file}"`, 'Content-Length': pdf.length });
    res.end(pdf);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Individual performance per resource: assigned, completed and on-time tasks (US18)' })
  @ApiOkResponse({ type: [MemberPerformanceResource] })
  @ApiResponse({ status: 403, description: 'Only ADMIN, PMO_LEAD or PROJECT_MANAGER' })
  getPerformance(@Query() q: PerformanceQueryResource, @CurrentUser() user: AuthenticatedUser) {
    ensureRole(user, REPORT_MANAGERS);
    return this.queries.getPerformance(q.asOf ?? IsoDate.today(), q.projectId);
  }
}
