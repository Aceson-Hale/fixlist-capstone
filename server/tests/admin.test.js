import request from 'supertest';
import app from '../app.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import { newUser } from './helpers.js';
import { closeTestDatabase, connectTestDatabase } from './testDatabase.js';

let admin;
let worker;
let workerJob;

const setRole = (email, role) => User.updateOne({ email }, { role });

async function addJob(person, title) {
  const customer = await person('post', '/customers', { name: `${title} owner`, phone: '555-555-0100' });
  const details = { title, address: '1 Main St', customerId: customer.body.id };
  return (await person('post', '/jobs', details)).body;
}

beforeAll(async () => {
  await connectTestDatabase();
  [admin, worker] = await Promise.all([newUser('boss@example.com'), newUser('sam@example.com')]);
  await setRole('boss@example.com', 'admin');
  await User.updateOne({ email: 'sam@example.com' }, { name: 'Sam' });
  workerJob = await addJob(worker, 'Fix sink');
  await addJob(admin, 'Paint fence');
}, 120000);
afterAll(closeTestDatabase);

test('an admin sees everyone’s jobs with each worker’s name', async () => {
  const res = await admin('get', '/admin/jobs');
  expect(res.status).toBe(200);
  expect(res.body.map(({ title, worker }) => [title, worker])).toEqual([
    ['Paint fence', 'Test User'],
    ['Fix sink', 'Sam'],
  ]);
  // Nothing private about the worker is sent
  expect(res.body[1]).toEqual({ ...workerJob, worker: 'Sam' });
});

test('a worker gets 403, and no token gets 401', async () => {
  const res = await worker('get', '/admin/jobs');
  expect(res.status).toBe(403);
  expect(res.body).toEqual({ error: 'Only an admin can see this' });
  expect((await request(app).get('/admin/jobs')).status).toBe(401);
});

test('removing the admin role works straight away, even with an old token', async () => {
  await setRole('boss@example.com', 'worker');
  expect((await admin('get', '/admin/jobs')).status).toBe(403);
  await setRole('boss@example.com', 'admin');
  expect((await admin('get', '/admin/jobs')).status).toBe(200);
});

test('an admin can look but not change or delete a worker’s job', async () => {
  const change = { ...workerJob, title: 'Changed', customerId: workerJob.customer.id };
  expect((await admin('put', `/jobs/${workerJob.id}`, change)).status).toBe(403);
  expect((await admin('delete', `/jobs/${workerJob.id}`)).status).toBe(403);
  for (const method of ['post', 'put', 'delete']) {
    expect((await admin(method, '/admin/jobs', change)).status).toBe(404);
  }
  expect((await Job.findById(workerJob.id)).title).toBe('Fix sink');
});

test('an admin’s own My jobs list still has only their own jobs', async () => {
  const titles = (await admin('get', '/jobs')).body.map(({ title }) => title);
  expect(titles).toEqual(['Paint fence']);
});
