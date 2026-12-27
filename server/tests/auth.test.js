import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import mainApp from '../app.js';
import { requireAuth } from '../middleware/requireAuth.js';
import User from '../models/User.js';
import { logIn, newVisitor, PASSWORD, post, signUp } from './helpers.js';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './testDatabase.js';

beforeAll(connectTestDatabase, 120000);
afterEach(() => clearTestDatabase());
afterAll(closeTestDatabase);

describe('signup', () => {
  test('saves a hash, and never sends the password or hash back', async () => {
    const res = await signUp('a@example.com');
    expect(res.status).toBe(201);
    expect(Object.keys(res.body).sort()).toEqual(['email', 'id', 'name']);

    const user = await User.findOne({ email: 'a@example.com' }).select('+password');
    expect(user.password).toMatch(/^\$2[aby]\$/);
    expect(user.password).not.toBe(PASSWORD);
  });

  test('always makes a worker, even if the request asks for admin', async () => {
    await signUp('a@example.com', { role: 'admin' });
    expect((await User.findOne({ email: 'a@example.com' })).role).toBe('worker');
  });

  test.each([
    ['no name', { name: undefined }, 'Name is required'],
    ['blank name', { name: '  ' }, "Name can't be blank"],
    ['bad email', { email: 'nope' }, 'Email must be a valid email address'],
    ['email that is not text', { email: { $ne: null } }, 'Email must be text'],
    ['no password', { password: undefined }, 'Password is required'],
    ['short password', { password: 'short' }, 'Password must be at least 8 characters'],
    ['very long password', { password: 'x'.repeat(73) }, 'Password is too long'],
  ])('answers 400 for %s', async (_, change, message) => {
    const res = await signUp('a@example.com', change);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: message });
    expect(await User.countDocuments()).toBe(0);
  });

  test('answers 409 for an email already used, even in capitals', async () => {
    await signUp('a@example.com');
    expect((await signUp('A@Example.com')).status).toBe(409);
  });

  test('two signups at the same moment make only one account', async () => {
    const results = await Promise.all([signUp('a@example.com'), signUp('a@example.com')]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });
});

describe('login', () => {
  test('gives a 1-hour token with no password or hash', async () => {
    const { body: account } = await signUp('a@example.com');
    const res = await logIn(' A@Example.com ');
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: account.id,
      name: 'Test User',
      email: 'a@example.com',
      role: 'worker',
    });
    const claims = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(claims.sub).toBe(account.id);
    expect(claims.exp - claims.iat).toBe(3600);
    expect(JSON.stringify(res.body)).not.toContain('$2');
  });

  test('a wrong email and a wrong password get the same answer', async () => {
    await signUp('a@example.com');
    const wrongPassword = await logIn('a@example.com', 'wrong-pass-1');
    const wrongEmail = await logIn('b@example.com');
    expect([wrongPassword.status, wrongEmail.status]).toEqual([401, 401]);
    expect(wrongPassword.body).toEqual(wrongEmail.body);
  });

  test.each([[{}], [{ email: 'a@example.com' }], [{ email: { $gt: '' }, password: PASSWORD }]])(
    'answers 400 for %j',
    async (body) => {
      expect((await post('/login', body)).status).toBe(400);
    }
  );
});

describe('broken requests', () => {
  test.each([
    ['unknown text type', { 'Content-Type': 'application/json; charset=foo' }],
    ['unknown compression', { 'Content-Encoding': 'foo' }],
    ['fake compression', { 'Content-Encoding': 'gzip' }],
  ])('%s gets a clear 4xx, not a 500', async (_, headers) => {
    const res = await post('/login', '{}').set({ 'Content-Type': 'application/json', ...headers });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect(res.body).toEqual({ error: 'That request could not be read' });
  });

  test('a broken web address gets 400', async () => {
    const { token } = (await signUp('a@example.com').then(() => logIn('a@example.com'))).body;
    const res = await request(mainApp).get('/jobs/%E0%A4%A').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'That request could not be read' });
  });
});

describe('attempt limit', () => {
  test('blocks one visitor after 10 tries, but not a different visitor', async () => {
    const ip = newVisitor();
    for (let i = 0; i < 10; i += 1) expect((await post('/login', {}, ip)).status).toBe(400);
    expect((await post('/login', {}, ip)).status).toBe(429);
    expect((await post('/login', {})).status).toBe(400);
    // Pretending to be someone else with an extra address doesn't help
    expect((await post('/login', {}, `1.2.3.4, ${ip}`)).status).toBe(429);
  });
});

describe('requireAuth', () => {
  const app = express();
  app.get('/private', requireAuth, (req, res) => res.json({ sub: req.user.sub }));
  const visit = (header) => {
    const req = request(app).get('/private');
    return header ? req.set('Authorization', header) : req;
  };
  const sign = (secret, options) => jwt.sign({ sub: 'abc' }, secret, options);

  test('lets a valid token through', async () => {
    const res = await visit(`Bearer ${sign(process.env.JWT_SECRET, { expiresIn: '1h' })}`);
    expect(res.body).toEqual({ sub: 'abc' });
  });

  test('answers 401 for a missing, fake, expired or unsigned token', async () => {
    const headers = [
      undefined,
      'Bearer nonsense',
      `Bearer ${sign('some-other-secret')}`,
      `Bearer ${sign(process.env.JWT_SECRET, { expiresIn: -1 })}`,
      `Bearer ${sign('', { algorithm: 'none' })}`,
    ];
    for (const header of headers) expect((await visit(header)).status).toBe(401);
  });
});
