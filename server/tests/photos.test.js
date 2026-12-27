import { jest } from '@jest/globals';
import request from 'supertest';

// A pretend photo store, so the tests never contact Cloudinary
const savePhoto = jest.fn();
const deletePhoto = jest.fn();
jest.unstable_mockModule('../utils/photoStorage.js', () => ({ savePhoto, deletePhoto }));

// These must load after the pretend store is in place
const { default: app } = await import('../app.js');
const { default: Customer } = await import('../models/Customer.js');
const { default: Job } = await import('../models/Job.js');
const { newUser, logIn } = await import('./helpers.js');
const { clearTestDatabase, closeTestDatabase, connectTestDatabase } = await import(
  './testDatabase.js'
);

const PHOTO_URL = 'https://photos.example/1.png';
const PNG = Buffer.from('89504e470d0a1a0a0000', 'hex');
const JPG = Buffer.from('ffd8ffe000104a46', 'hex');
const WEBP = Buffer.from('RIFF0000WEBPVP8 ');

let alice;
let tokens;
let job;

const upload = (token, buffer, { id = job.id, name = 'photo.png', field = 'image' } = {}) => {
  const req = request(app).post(`/jobs/${id}/image`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return buffer ? req.attach(field, buffer, name) : req;
};

beforeAll(async () => {
  await connectTestDatabase();
  [alice] = await Promise.all([newUser('alice@example.com'), newUser('bob@example.com')]);
  const logins = await Promise.all([logIn('alice@example.com'), logIn('bob@example.com')]);
  tokens = logins.map((res) => res.body.token);
}, 120000);
beforeEach(async () => {
  jest.resetAllMocks();
  savePhoto.mockResolvedValue(PHOTO_URL);
  deletePhoto.mockResolvedValue();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const customer = (await alice('post', '/customers', { name: 'Mrs Lee', phone: '555-555-0100' })).body;
  const details = { title: 'Fix sink', address: '1 Main St', customerId: customer.id };
  job = (await alice('post', '/jobs', details)).body;
});
afterEach(() => clearTestDatabase([Customer, Job]));
afterAll(closeTestDatabase);

test.each([['PNG', PNG], ['JPG', JPG], ['WEBP', WEBP]])('saves a %s photo', async (_, buffer) => {
  const res = await upload(tokens[0], buffer);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ...job, imageUrl: PHOTO_URL });
  expect(savePhoto).toHaveBeenCalledWith(job.id, buffer);
  expect((await alice('get', `/jobs/${job.id}`)).body.imageUrl).toBe(PHOTO_URL);
});

test.each([
  ['no file', undefined, {}],
  ['the wrong field name', PNG, { field: 'other' }],
  ['a web page pretending to be a photo', Buffer.from('<html>'), { name: 'photo.png' }],
  ['a file over 5 MB', Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), {}],
])('answers 400 for %s and stores nothing', async (_, buffer, options) => {
  const res = await upload(tokens[0], buffer, options);
  expect(res.status).toBe(400);
  expect(typeof res.body.error).toBe('string');
  expect(savePhoto).not.toHaveBeenCalled();
});

test('answers 401 with no token, 403 for someone else’s job, 404 for a missing one', async () => {
  expect((await upload(null, PNG)).status).toBe(401);
  expect((await upload(tokens[1], PNG)).status).toBe(403);
  expect((await upload(tokens[0], PNG, { id: '0'.repeat(24) })).status).toBe(404);
  expect(savePhoto).not.toHaveBeenCalled();
});

test('a storage problem keeps the job unchanged and hides the details', async () => {
  savePhoto.mockRejectedValue(new Error('secret details'));
  const res = await upload(tokens[0], PNG);
  expect(res.status).toBe(502);
  expect(JSON.stringify(res.body)).not.toContain('secret');
  expect((await Job.findById(job.id)).imageUrl).toBeUndefined();

  savePhoto.mockRejectedValue(Object.assign(new Error('bad image'), { http_code: 400 }));
  expect((await upload(tokens[0], PNG)).status).toBe(400);
});

test('editing a job keeps its photo, and deleting the job deletes the photo', async () => {
  await upload(tokens[0], PNG);
  const changes = { title: 'New', address: '1 Main St', customerId: job.customer.id };
  expect((await alice('put', `/jobs/${job.id}`, changes)).body.imageUrl).toBe(PHOTO_URL);

  deletePhoto.mockRejectedValue(new Error('storage is down'));
  expect((await alice('delete', `/jobs/${job.id}`)).status).toBe(204);
  expect(deletePhoto).toHaveBeenCalledWith(job.id);
  expect(await Job.findById(job.id)).toBe(null);
});
