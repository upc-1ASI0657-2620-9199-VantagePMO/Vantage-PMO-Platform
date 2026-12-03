import { InMemoryEventBus } from '@vantage-pmo/event-bus';
import { TaskCommandService } from '../../src/projects/application/internal/command-services/task-command.service';
import { Project } from '../../src/projects/domain/model/aggregates/project';
import { Task } from '../../src/projects/domain/model/aggregates/task';
import { CreateTaskCommand, SetTaskCompletionCommand } from '../../src/projects/domain/model/commands/project-commands';
import { ProjectRepository } from '../../src/projects/domain/repositories/project.repository';
import { TaskRepository } from '../../src/projects/domain/repositories/task.repository';

class MemTasks extends TaskRepository {
  items = new Map<string, Task>();
  async save(t: Task) { this.items.set(t.id, t); }
  async findById(id: string) { return this.items.get(id) ?? null; }
  async findByProjectId(p: string) { return [...this.items.values()].filter((t) => t.projectId === p); }
  async findAll() { return [...this.items.values()]; }
}

// task events used by the Reporting context (Sprint 4)
describe('Task events for the Reporting context', () => {
  const project = Project.create({ name: 'ERP Logística', client: 'Transportes Andinos', startDate: '2026-10-12', endDate: '2027-01-29', budget: 85000, ownerId: 'owner' });
  const projects = { findById: async () => project, existsById: async () => true } as unknown as ProjectRepository;

  it('publishes created, completed and reopened only when the state really changes', async () => {
    const bus = new InMemoryEventBus('project-task');
    const seen: string[] = [];
    for (const t of ['projects.task-created', 'projects.task-completed', 'projects.task-reopened']) bus.subscribe(t, async (e) => { seen.push(e.type); });
    const service = new TaskCommandService(new MemTasks(), projects, bus);
    const task = await service.handleCreate(new CreateTaskCommand(project.id, 'Migrar inventario', null, 'HIGH' as any, null, '2026-12-10'));
    await service.handleSetCompletion(new SetTaskCompletionCommand(task.id, true));
    await service.handleSetCompletion(new SetTaskCompletionCommand(task.id, true));
    await service.handleSetCompletion(new SetTaskCompletionCommand(task.id, false));
    expect(seen).toEqual(['projects.task-created', 'projects.task-completed', 'projects.task-reopened']);
  });

  it('builds a snapshot with due date, status and completion time', () => {
    const task = Task.create({ projectId: 'p1', title: 'Pruebas', dueDate: '2026-12-10' });
    task.markComplete();
    const s = TaskCommandService.snapshot(task);
    expect(s).toMatchObject({ projectId: 'p1', status: 'DONE', dueDate: '2026-12-10', assigneeId: null });
    expect(s.completedAt).not.toBeNull();
  });
});
