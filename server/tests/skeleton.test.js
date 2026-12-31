import request from 'supertest';
import app from '../app.js';
import Job from '../models/Job.js';
import { newUser } from './helpers.js';
import { closeTestDatabase, connectTestDatabase } from './testDatabase.js';

const ID = '000000000000000000000000';
const PLACEHOLDERS = [
  ['get', '/dashboard'],
  ['get', '/jobs/upcoming'],
  ['get', `/customers/${ID}`],
  ['put', `/customers/${ID}`],
];

beforeAll(connectTestDatabase, 120000);
afterAll(closeTestDatabase);

test('the health check needs no login, at both addresses', async () => {
  for (const path of ['/api/health', '/health']) {
    const res = await request(app).get(path);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  }
});

test('placeholder routes are locked, and answer 501 once logged in', async () => {
  const alice = await newUser('alice@example.com');
  for (const [method, path] of PLACEHOLDERS) {
    expect((await request(app)[method](path)).status).toBe(401);
    expect((await alice(method, path)).status).toBe(501);
  }
});

test('the new job fields refuse a badly written date or a negative cost', () => {
  const problems = (fields) => Object.keys(new Job(fields).validateSync().errors);
  expect(problems({ scheduledDate: '12/27/2026', cost: -1 })).toEqual(
    expect.arrayContaining(['scheduledDate', 'cost']),
  );
  const fine = problems({ scheduledDate: '2026-12-27', cost: 40 });
  expect(fine).not.toContain('scheduledDate');
  expect(fine).not.toContain('cost');
});
