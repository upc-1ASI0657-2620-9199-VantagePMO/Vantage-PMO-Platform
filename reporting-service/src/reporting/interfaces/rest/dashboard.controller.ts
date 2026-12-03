import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/interfaces/rest/auth/jwt-auth.guard';
import { DashboardQueryService } from '../../application/internal/query-services/dashboard-query.service';
import { IsoDate } from '../../domain/model/value-objects/health-status';
import {
  AsOfQueryResource, CriticalTaskResource, CriticalTasksQueryResource, HealthQueryResource, PortfolioKpisResource, ProjectHealthResource,
} from './resources/reporting.resources';

@ApiTags('Dashboard')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'Missing or invalid JWT' })
@UseGuards(JwtAuthGuard)
@Controller('api/v1/dashboard')
export class DashboardController {
  constructor(private readonly queries: DashboardQueryService) {}

  @Get('portfolio-health')
  @ApiOperation({ summary: 'Traffic light of every open project from its % of overdue tasks (US07, US52)' })
  @ApiOkResponse({ type: [ProjectHealthResource] })
  getPortfolioHealth(@Query() q: HealthQueryResource) {
    return this.queries.getPortfolioHealth(q.asOf ?? IsoDate.today(), q.health);
  }

  @Get('critical-tasks')
  @ApiOperation({ summary: 'Overdue tasks and tasks due in the next days, to prioritize the daily follow-up (US13)' })
  @ApiOkResponse({ type: [CriticalTaskResource] })
  getCriticalTasks(@Query() q: CriticalTasksQueryResource) {
    return this.queries.getCriticalTasks(q.asOf ?? IsoDate.today(), q.windowDays);
  }

  @Get('kpis')
  @ApiOperation({ summary: 'Performance indicators of the portfolio for stakeholders (US16)' })
  @ApiOkResponse({ type: PortfolioKpisResource })
  getKpis(@Query() q: AsOfQueryResource) {
    return this.queries.getKpis(q.asOf ?? IsoDate.today());
  }
}
