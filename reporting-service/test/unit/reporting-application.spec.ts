import { InMemoryEventBus } from '@vantage-pmo/event-bus';
import { ReadModelProjector } from '../../src/reporting/application/internal/event-handlers/read-model-projector';
import { ReportQueryService } from '../../src/reporting/application/internal/query-services/report-query.service';
import { MemberView, MilestoneView, ProjectView, RiskView, TaskView } from '../../src/reporting/domain/model/read-models/read-models';
import { ReportingStore } from '../../src/reporting/domain/repositories/reporting-store';
import { PdfKitReportRenderer } from '../../src/reporting/infrastructure/pdf/pdfkit-report.renderer';
import { ResourceNotFoundError } from '../../src/shared/domain/domain-error';

class MemStore extends ReportingStore {
  p = new Map<string, ProjectView>(); t = new Map<string, TaskView>(); m = new Map<string, MilestoneView>();
  r = new Map<string, RiskView>(); u = new Map<string, MemberView>();
  async upsertProject(x: ProjectView) { this.p.set(x.id, x); }
  async upsertTask(x: TaskView) { this.t.set(x.id, x); }
  async assignTask(id: string, who: string) { const x = this.t.get(id); if (x) { x.assigneeId = who; if (x.status === 'TODO') x.status = 'IN_PROGRESS'; } }
  async upsertMilestone(x: MilestoneView) { this.m.set(x.id, x); }
  async upsertRisk(x: RiskView) { this.r.set(x.id, x); }
  async upsertMember(x: MemberView) { this.u.set(x.id, x); }
  async findProjects() { return [...this.p.values()]; }
  async findProject(id: string) { return this.p.get(id) ?? null; }
  async findTasks(pid?: string) { return [...this.t.values()].filter((x) => !pid || x.projectId === pid); }
  async findMilestones(pid: string) { return [...this.m.values()].filter((x) => x.projectId === pid); }
  async findRisks(pid?: string) { return [...this.r.values()].filter((x) => !pid || x.projectId === pid); }
  async findMembers() { return [...this.u.values()]; }
}

describe('Reporting read models and reports', () => {
  let bus: InMemoryEventBus;
  let store: MemStore;
  let reports: ReportQueryService;

  beforeEach(async () => {
    bus = new InMemoryEventBus('reporting');
    store = new MemStore();
    new ReadModelProjector(bus, store).onModuleInit();
    reports = new ReportQueryService(store, new PdfKitReportRenderer());
    await bus.publish('iam.user-registered', { userId: 'm1', fullName: 'Ana Torres', email: 'ana@vantage.pe', role: 'MEMBER' });
    await bus.publish('projects.project-registered', {
      projectId: 'p1', name: 'ERP Logística', client: 'Transportes Andinos', ownerId: 'o1', status: 'IN_PROGRESS',
      startDate: '2026-10-12', endDate: '2027-01-29', budget: 85000, currency: 'PEN',
    });
    await bus.publish('projects.milestone-added', { projectId: 'p1', milestoneId: 'ms1', milestoneName: 'Go-live', dueDate: '2026-12-15', status: 'PENDING' });
    await bus.publish('projects.task-created', { taskId: 't1', projectId: 'p1', milestoneId: null, title: 'Migrar inventario', status: 'TODO', priority: 'HIGH', assigneeId: null, dueDate: '2026-12-01', completedAt: null });
    await bus.publish('projects.task-assigned', { taskId: 't1', projectId: 'p1', assigneeId: 'm1' });
    await bus.publish('risks.risk-registered', { riskId: 'r1', projectId: 'p1', title: 'Proveedor RFID', score: 20, level: 'CRITICAL', status: 'IDENTIFIED' });
  });

  it('projects the events into the read models (assignment moves the task to IN_PROGRESS)', async () => {
    expect(store.t.get('t1')).toMatchObject({ assigneeId: 'm1', status: 'IN_PROGRESS' });
    await bus.publish('projects.task-completed', { taskId: 't1', projectId: 'p1', milestoneId: null, title: 'Migrar inventario', status: 'DONE', priority: 'HIGH', assigneeId: 'm1', dueDate: '2026-12-01', completedAt: '2026-12-02T10:00:00Z' });
    await bus.publish('risks.risk-updated', { riskId: 'r1', projectId: 'p1', title: 'Proveedor RFID', score: 8, level: 'MEDIUM', status: 'MITIGATING' });
    expect(store.t.get('t1')!.status).toBe('DONE');
    expect(store.r.get('r1')).toMatchObject({ score: 8, status: 'MITIGATING' });
  });

  it('consolidates the project report in JSON (US54)', async () => {
    const r = await reports.getProjectReport('p1', '2026-12-03');
    expect(r.health).toMatchObject({ health: 'RED', overdueTasks: 1 });
    expect(r.milestones[0]).toMatchObject({ name: 'Go-live', overdue: false });
    expect(r.criticalTasks[0]).toMatchObject({ title: 'Migrar inventario', situation: 'OVERDUE' });
    expect(r.risks).toMatchObject({ open: 1, critical: 1, exposure: 20 });
    expect(r.team[0]).toMatchObject({ fullName: 'Ana Torres', assignedTasks: 1 });
  });

  it('renders the executive summary as a PDF document (US08)', async () => {
    const { pdf } = await reports.getProjectReportPdf('p1', '2026-12-03');
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1500);
  });

  it('fails with 404 semantics for an unknown project', async () => {
    await expect(reports.getProjectReport('nope', '2026-12-03')).rejects.toBeInstanceOf(ResourceNotFoundError);
  });
});
