import { Column, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Tables of the read models (prefix rm_). They are rebuilt from events and never edited by hand. */
@Entity('rm_projects')
export class ProjectViewOrmEntity {
  @PrimaryColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 150 }) name: string;
  @Column({ type: 'varchar', length: 150, default: '' }) client: string;
  @Column({ name: 'owner_id', type: 'uuid' }) ownerId: string;
  @Column({ type: 'varchar', length: 20 }) status: string;
  @Column({ name: 'start_date', type: 'date' }) startDate: string;
  @Column({ name: 'end_date', type: 'date' }) endDate: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true }) budget: string | null;
  @Column({ type: 'varchar', length: 3, nullable: true }) currency: string | null;
  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' }) syncedAt: Date;
}

@Entity('rm_tasks')
export class TaskViewOrmEntity {
  @PrimaryColumn('uuid') id: string;
  @Index() @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ name: 'milestone_id', type: 'uuid', nullable: true }) milestoneId: string | null;
  @Column({ type: 'varchar', length: 200 }) title: string;
  @Column({ type: 'varchar', length: 20 }) status: string;
  @Column({ type: 'varchar', length: 10 }) priority: string;
  @Index() @Column({ name: 'assignee_id', type: 'uuid', nullable: true }) assigneeId: string | null;
  @Column({ name: 'due_date', type: 'date', nullable: true }) dueDate: string | null;
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true }) completedAt: Date | null;
  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' }) syncedAt: Date;
}

@Entity('rm_milestones')
export class MilestoneViewOrmEntity {
  @PrimaryColumn('uuid') id: string;
  @Index() @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ type: 'varchar', length: 150 }) name: string;
  @Column({ name: 'due_date', type: 'date' }) dueDate: string;
  @Column({ type: 'varchar', length: 20 }) status: string;
  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' }) syncedAt: Date;
}

@Entity('rm_risks')
export class RiskViewOrmEntity {
  @PrimaryColumn('uuid') id: string;
  @Index() @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ type: 'varchar', length: 150 }) title: string;
  @Column({ type: 'int' }) score: number;
  @Column({ type: 'varchar', length: 10 }) level: string;
  @Column({ type: 'varchar', length: 20 }) status: string;
  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' }) syncedAt: Date;
}

@Entity('rm_members')
export class MemberViewOrmEntity {
  @PrimaryColumn('uuid') id: string;
  @Column({ name: 'full_name', type: 'varchar', length: 150 }) fullName: string;
  @Column({ type: 'varchar', length: 150 }) email: string;
  @Column({ type: 'varchar', length: 30 }) role: string;
  @UpdateDateColumn({ name: 'synced_at', type: 'timestamptz' }) syncedAt: Date;
}
