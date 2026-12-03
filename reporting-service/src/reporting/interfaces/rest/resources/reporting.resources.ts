import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsISO8601, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { HealthStatus } from '../../../domain/model/value-objects/health-status';

export class AsOfQueryResource {
  @ApiPropertyOptional({ example: '2026-12-03', description: 'Cut-off date (default: today)' })
  @IsOptional() @IsISO8601({ strict: true }) asOf?: string;
}

export class HealthQueryResource extends AsOfQueryResource {
  @ApiPropertyOptional({ enum: HealthStatus, description: 'Only projects with this traffic light' })
  @IsOptional() @IsEnum(HealthStatus) health?: HealthStatus;
}

export class CriticalTasksQueryResource extends AsOfQueryResource {
  @ApiPropertyOptional({ example: 3, description: 'Days ahead considered "due soon" (default 3)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(30) windowDays?: number;
}

export class PerformanceQueryResource extends AsOfQueryResource {
  @ApiPropertyOptional({ description: 'Limit the report to one project' })
  @IsOptional() @IsUUID() projectId?: string;
}

export class ProjectHealthResource {
  @ApiProperty() projectId: string;
  @ApiProperty({ example: 'ERP Logística' }) projectName: string;
  @ApiProperty() client: string;
  @ApiProperty({ example: 'IN_PROGRESS' }) status: string;
  @ApiProperty({ example: '2027-01-29' }) endDate: string;
  @ApiProperty() totalTasks: number;
  @ApiProperty() completedTasks: number;
  @ApiProperty() overdueTasks: number;
  @ApiProperty({ example: 33.3 }) overduePercentage: number;
  @ApiProperty({ example: 40, description: '% of completed tasks' }) progress: number;
  @ApiProperty({ enum: HealthStatus }) health: HealthStatus;
  @ApiProperty() reason: string;
}

export class CriticalTaskResource {
  @ApiProperty() taskId: string;
  @ApiProperty() title: string;
  @ApiProperty() projectId: string;
  @ApiProperty() projectName: string;
  @ApiProperty({ example: 'HIGH' }) priority: string;
  @ApiProperty({ nullable: true }) assigneeId: string | null;
  @ApiProperty({ example: '2026-12-01' }) dueDate: string;
  @ApiProperty({ example: -2, description: 'Negative when overdue' }) daysLeft: number;
  @ApiProperty({ enum: ['OVERDUE', 'DUE_SOON'] }) situation: string;
}

export class PortfolioKpisResource {
  @ApiProperty() asOf: string;
  @ApiProperty({ example: { total: 3, open: 3, byStatus: { IN_PROGRESS: 2, PLANNED: 1 }, byHealth: { GREEN: 1, AMBER: 1, RED: 1 } } }) projects: object;
  @ApiProperty({ example: { total: 12, completed: 5, overdue: 3, completionRate: 42, onTimeRate: 80 } }) tasks: object;
  @ApiProperty({ example: { open: 4, critical: 1, exposure: 46 } }) risks: object;
  @ApiProperty({ example: 215000 }) budgetInExecution: number;
}

export class MemberPerformanceResource {
  @ApiProperty() memberId: string;
  @ApiProperty() fullName: string;
  @ApiProperty() assignedTasks: number;
  @ApiProperty() completedTasks: number;
  @ApiProperty() completedOnTime: number;
  @ApiProperty() openTasks: number;
  @ApiProperty() overdueTasks: number;
  @ApiProperty({ example: 60 }) completionRate: number;
  @ApiProperty({ example: 100 }) onTimeRate: number;
}

export class ProjectReportResource {
  @ApiProperty() generatedAt: string;
  @ApiProperty() asOf: string;
  @ApiProperty({ description: 'Project master data' }) project: object;
  @ApiProperty({ type: ProjectHealthResource }) health: ProjectHealthResource;
  @ApiProperty({ description: 'Milestones ordered by date, with overdue flag' }) milestones: object[];
  @ApiProperty({ example: { TODO: 2, IN_PROGRESS: 3, DONE: 5 } }) tasksByStatus: object;
  @ApiProperty({ type: [CriticalTaskResource] }) criticalTasks: CriticalTaskResource[];
  @ApiProperty({ example: { open: 2, critical: 1, exposure: 32, top: [] } }) risks: object;
  @ApiProperty({ type: [MemberPerformanceResource] }) team: MemberPerformanceResource[];
}
