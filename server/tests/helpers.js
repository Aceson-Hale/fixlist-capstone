import request from 'supertest';
import app from '../app.js';

// A made-up secret, so the tests never need the real one
process.env.JWT_SECRET = 'test-only-secret';

export const PASSWORD = 'practice-pass-1';

// Pretends to be a new visitor each time, sent through Render's proxies,
// so the tests don't run into the login limit by accident.
let visitors = 0;
export function newVisitor() {
  visitors += 1;
  return `203.0.${Math.floor(visitors / 250)}.${(visitors % 250) + 1}`;
}

export function post(path, body, ip = newVisitor()) {
  return request(app).post(path).set('X-Forwarded-For', `${ip}, 10.0.0.1, 10.0.0.2`).send(body);
}

export function signUp(email, extra = {}) {
  return post('/signup', { name: 'Test User', email, password: PASSWORD, ...extra });
}

export function logIn(email, password = PASSWORD) {
  return post('/login', { email, password });
}

// Makes an account and returns a function that sends requests as that person:
// const alice = await newUser('alice@example.com'); await alice('get', '/jobs');
export async function newUser(email) {
  await signUp(email);
  const { token } = (await logIn(email)).body;
  return (method, path, body) =>
    request(app)[method](path).set('Authorization', `Bearer ${token}`).send(body);
}
