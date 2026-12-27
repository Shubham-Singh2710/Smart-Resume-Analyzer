const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

test('rejects unauthenticated access to protected candidate, recruiter, and admin routes', async () => {
  const paths = [
    '/api/candidate/dashboard',
    '/api/recruiter/dashboard',
    '/api/admin/dashboard',
    '/api/resumes',
    '/api/applications/my',
    '/api/notifications',
  ];

  for (const path of paths) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `Expected 401 for ${path}, got ${res.status}`);
    assert.equal(res.body.success, false);
  }
});

test('rejects public registration with administrator role', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      full_name: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'Password123',
      role: 'admin',
    });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('validates registration email and password rules', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      full_name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.ok(Array.isArray(res.body.errors) && res.body.errors.length >= 2);
});

test('returns 404 JSON for unknown API routes', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('validates UUID parameters before querying database', async () => {
  const res = await request(app).get('/api/jobs/not-a-valid-uuid');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});
