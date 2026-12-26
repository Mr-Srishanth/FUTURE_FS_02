const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { Lead } = require('../src/models/Lead');

async function runTests() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Verify frontend HTML & static assets are served
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.strictEqual(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert(html.includes('FUTURE_FS_02'), 'HTML should include app title');
    assert(html.includes('screen-dashboard'), 'HTML should include dashboard screen');
    assert(html.includes('screen-leads'), 'HTML should include leads list screen');
    assert(html.includes('screen-pipeline'), 'HTML should include pipeline screen');
    assert(html.includes('screen-tasks'), 'HTML should include tasks screen');
    assert(html.includes('screen-form'), 'HTML should include add/edit form screen');
    assert(html.includes('screen-details'), 'HTML should include lead details screen');

    // 2. Verify health endpoint
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);
    const health = await healthRes.json();
    assert.strictEqual(health.status, 'ok');

    // 3. Verify validation on POST /api/leads (missing/invalid fields)
    const invalidRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email' })
    });
    assert.strictEqual(invalidRes.status, 400);
    const invalidBody = await invalidRes.json();
    assert(invalidBody.error, 'Should return validation error message');

    // 4. Create a lead (POST /api/leads)
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Lead',
        email: 'test@example.com',
        phone: '+1 555-0199',
        company: 'TestCo',
        status: 'New',
        source: 'Website',
        notes: 'Initial inquiry'
      })
    });
    assert.strictEqual(createRes.status, 201);
    const created = await createRes.json();
    assert(created._id, 'Created lead should have _id');
    assert.strictEqual(created.name, 'Test Lead');

    // 5. List leads & search/filter (GET /api/leads)
    const listRes = await fetch(`${baseUrl}/api/leads?search=TestCo&status=New`);
    assert.strictEqual(listRes.status, 200);
    const list = await listRes.json();
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0]._id, created._id);

    // 6. Get lead details (GET /api/leads/:id)
    const detailRes = await fetch(`${baseUrl}/api/leads/${created._id}`);
    assert.strictEqual(detailRes.status, 200);
    const detail = await detailRes.json();
    assert.strictEqual(detail.email, 'test@example.com');

    // 7. Update lead (PUT /api/leads/:id)
    const updateRes = await fetch(`${baseUrl}/api/leads/${created._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Lead Updated',
        email: 'test@example.com',
        phone: '+1 555-0199',
        company: 'TestCo',
        status: 'Qualified',
        source: 'Website',
        notes: 'Qualified after call'
      })
    });
    assert.strictEqual(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.strictEqual(updated.status, 'Qualified');
    assert.strictEqual(updated.name, 'Test Lead Updated');

    // 8. Dashboard stats (GET /api/leads/stats)
    const statsRes = await fetch(`${baseUrl}/api/leads/stats`);
    assert.strictEqual(statsRes.status, 200);
    const stats = await statsRes.json();
    assert.strictEqual(stats.total, 1);
    assert.strictEqual(stats.byStatus.Qualified, 1);
    assert.strictEqual(stats.bySource.Website, 1);

    // 9. Tasks CRUD linked to lead (/api/tasks)
    const taskCreateRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Follow up with Test Lead',
        priority: 'High',
        lead: created._id
      })
    });
    assert.strictEqual(taskCreateRes.status, 201);
    const createdTask = await taskCreateRes.json();
    assert.strictEqual(createdTask.lead._id, created._id);

    const taskToggleRes = await fetch(`${baseUrl}/api/tasks/${createdTask._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true })
    });
    assert.strictEqual(taskToggleRes.status, 200);
    const toggledTask = await taskToggleRes.json();
    assert.strictEqual(toggledTask.completed, true);

    const taskDeleteRes = await fetch(`${baseUrl}/api/tasks/${createdTask._id}`, {
      method: 'DELETE'
    });
    assert.strictEqual(taskDeleteRes.status, 200);

    // 10. Delete lead (DELETE /api/leads/:id)
    const deleteRes = await fetch(`${baseUrl}/api/leads/${created._id}`, {
      method: 'DELETE'
    });
    assert.strictEqual(deleteRes.status, 200);

    // 11. Confirm deleted lead returns 404
    const afterDeleteRes = await fetch(`${baseUrl}/api/leads/${created._id}`);
    assert.strictEqual(afterDeleteRes.status, 404);

    // Confirm DB is empty
    const remaining = await Lead.countDocuments();
    assert.strictEqual(remaining, 0);

    console.log('ALL E2E TESTS PASSED (11/11 assertions)');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
    await mongod.stop();
  }
}

runTests().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
