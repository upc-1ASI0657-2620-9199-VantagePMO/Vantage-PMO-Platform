const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');

// helpers: tasks are kept in the world so the read model can be checked once it is in sync
async function addTask(world, title, priority, dueDate) {
  const task = await world.call('POST', `/api/v1/projects/${world.project.id}/tasks`, { title, priority, dueDate });
  assert.strictEqual(world.response.status, 201, JSON.stringify(task));
  world.tasks = [...(world.tasks || []), task];
  return task;
}

const completed = (world) => (world.completedIds || []).length;

Given('the project has {int} tasks due on {string} and {int} tasks due on {string}', async function (n1, d1, n2, d2) {
  this.tasks = [];
  for (let i = 1; i <= n1; i++) await addTask(this, `Tarea ${d1} #${i}`, 'MEDIUM', d1);
  for (let i = 1; i <= n2; i++) await addTask(this, `Tarea ${d2} #${i}`, 'MEDIUM', d2);
});

Given('the project has the task {string} with priority {string} due on {string}', async function (title, priority, dueDate) {
  await addTask(this, title, priority, dueDate);
});

Given('every task of the project is completed', async function () {
  for (const t of this.tasks) {
    await this.call('PATCH', `/api/v1/tasks/${t.id}/completion`, { completed: true });
    assert.strictEqual(this.response.status, 200);
  }
  this.completedIds = this.tasks.map((t) => t.id);
});

// waits until the reporting read model has every task of the project
async function healthOf(world, query) {
  let row;
  await world.eventually(async () => {
    await world.call('GET', `/api/v1/dashboard/portfolio-health?${query}`);
    assert.strictEqual(world.response.status, 200, JSON.stringify(world.body));
    row = world.body.find((p) => p.projectId === world.project.id);
    assert.ok(row, 'project not projected yet');
    assert.strictEqual(row.totalTasks, (world.tasks || []).length, 'tasks not projected yet');
    assert.strictEqual(row.completedTasks, completed(world), 'completions not projected yet');
  });
  return row;
}

When('I request the portfolio health as of {string}', async function (asOf) {
  this.health = await healthOf(this, `asOf=${asOf}`);
});

When('I request the {string} projects of the portfolio as of {string}', async function (health, asOf) {
  this.health = await healthOf(this, `asOf=${asOf}&health=${health}`);
});

Then('the project should appear with health {string} and {int} percent of overdue tasks', function (health, pct) {
  assert.strictEqual(this.health.health, health, JSON.stringify(this.health));
  assert.strictEqual(Math.round(this.health.overduePercentage), pct);
});

Then('the project progress should be {int} percent', function (pct) {
  assert.strictEqual(this.health.progress, pct);
});

Then('every project listed should be {string}', function (health) {
  assert.ok(this.body.every((p) => p.health === health));
});

Then('the project should be listed', function () {
  assert.ok(this.body.some((p) => p.projectId === this.project.id));
});

When('I request the critical tasks as of {string}', async function (asOf) {
  const expectedDone = completed(this);
  await this.eventually(async () => {
    await this.call('GET', `/api/v1/dashboard/portfolio-health?asOf=${asOf}`);
    const row = this.body.find((p) => p.projectId === this.project.id);
    assert.ok(row && row.totalTasks === this.tasks.length && row.completedTasks === expectedDone, 'read model not in sync yet');
  });
  await this.call('GET', `/api/v1/dashboard/critical-tasks?asOf=${asOf}`);
  assert.strictEqual(this.response.status, 200);
  this.critical = this.body.filter((t) => t.projectId === this.project.id);
});

Then('the critical tasks of the project should be {string} {string} and {string} {string}', function (t1, s1, t2, s2) {
  assert.deepStrictEqual(this.critical.map((t) => [t.title, t.situation]), [[t1, s1], [t2, s2]]);
});

Then('the project should have no critical tasks', function () {
  assert.deepStrictEqual(this.critical, []);
});

When('I request the portfolio KPIs as of {string}', async function (asOf) {
  await this.eventually(async () => {
    await this.call('GET', `/api/v1/dashboard/kpis?asOf=${asOf}`);
    assert.ok(this.body.risks.critical >= 1, 'risk not projected yet');
    assert.ok(this.body.tasks.total >= 2, 'tasks not projected yet');
  });
});

Then('the KPIs should count the projects by health and status', function () {
  const { projects } = this.body;
  const byHealth = Object.values(projects.byHealth).reduce((a, b) => a + b, 0);
  const byStatus = Object.values(projects.byStatus).reduce((a, b) => a + b, 0);
  assert.strictEqual(byHealth, projects.open);
  assert.strictEqual(byStatus, projects.total);
});

Then('the KPIs should include at least {int} tasks, {int} overdue task and {int} critical risk', function (tasks, overdue, critical) {
  assert.ok(this.body.tasks.total >= tasks);
  assert.ok(this.body.tasks.overdue >= overdue);
  assert.ok(this.body.risks.critical >= critical);
});

When('I request the report of the project as of {string}', async function (asOf) {
  await this.eventually(async () => {
    await this.call('GET', `/api/v1/reports/projects/${this.project.id}?asOf=${asOf}`);
    assert.strictEqual(this.response.status, 200, 'project not projected yet');
    assert.strictEqual(this.body.health.totalTasks, this.tasks.length);
    assert.strictEqual(this.body.risks.open, 1);
  });
});

When('I request the report of the project {string}', async function (id) {
  await this.call('GET', `/api/v1/reports/projects/${id}`);
});

Then('the report should show health {string} with {int} overdue task out of {int}', function (health, overdue, total) {
  assert.deepStrictEqual([this.body.health.health, this.body.health.overdueTasks, this.body.health.totalTasks], [health, overdue, total]);
});

Then('the report should list {string} as a critical task', function (title) {
  assert.ok(this.body.criticalTasks.some((t) => t.title === title));
});

Then('the report should show {int} open risk with exposure {int}', function (open, exposure) {
  assert.strictEqual(this.body.risks.open, open);
  assert.strictEqual(this.body.risks.exposure, exposure);
});

When('I download the PDF report of the project as of {string}', async function (asOf) {
  await this.eventually(async () => {
    this.response = await fetch(`${this.baseUrl}/api/v1/reports/projects/${this.project.id}/pdf?asOf=${asOf}`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    assert.strictEqual(this.response.status, 200, 'project not projected yet');
  });
  this.file = Buffer.from(await this.response.arrayBuffer());
});

Then('the file should be a PDF named after the project', function () {
  assert.strictEqual(this.response.headers.get('content-type'), 'application/pdf');
  assert.match(this.response.headers.get('content-disposition'), /reporte-proyecto-de-aceptacion-2026-12-03\.pdf/);
  assert.strictEqual(this.file.subarray(0, 5).toString(), '%PDF-');
});

Given('the team member has {int} tasks of the project, {int} completed and {int} overdue on {string}', async function (total, done, overdue, date) {
  this.tasks = [];
  for (let i = 1; i <= total; i++) {
    const due = i <= overdue ? date : '2026-12-20';
    const task = await addTask(this, `Entregable ${i}`, 'MEDIUM', due);
    await this.call('PATCH', `/api/v1/tasks/${task.id}/assignee`, { memberId: this.member.id });
    assert.strictEqual(this.response.status, 200);
  }
  for (const t of this.tasks.slice(total - done)) await this.call('PATCH', `/api/v1/tasks/${t.id}/completion`, { completed: true });
  this.expected = { total, done };
});

When('I request the performance of the project team as of {string}', async function (asOf) {
  await this.eventually(async () => {
    await this.call('GET', `/api/v1/reports/performance?projectId=${this.project.id}&asOf=${asOf}`);
    this.row = this.body.find((m) => m.memberId === this.member.id);
    assert.ok(this.row && this.row.assignedTasks === this.expected.total && this.row.completedTasks === this.expected.done, 'not projected yet');
  });
});

Then('the team member should have {int} assigned, {int} completed and {int} overdue tasks', function (assigned, done, overdue) {
  assert.deepStrictEqual([this.row.assignedTasks, this.row.completedTasks, this.row.overdueTasks], [assigned, done, overdue]);
  assert.strictEqual(this.row.fullName, 'Miembro del Equipo');
});

When('the team member requests the performance report', async function () {
  await this.call('GET', '/api/v1/reports/performance', undefined, this.memberToken);
});
