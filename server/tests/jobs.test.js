import request from 'supertest';
import app from '../app.js';
import Customer from '../models/Customer.js';
import Job from '../models/Job.js';
import { newUser } from './helpers.js';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './testDatabase.js';

const MISSING_ID = '000000000000000000000000';

let alice;
let bob;
let customer; // belongs to Alice
let job; // belongs to Alice

const details = (changes) => ({
  title: 'Fix sink',
  address: '1 Main St',
  customerId: customer.id,
  ...changes,
});

// The two accounts are made once; jobs and customers start fresh for each test
beforeAll(async () => {
  await connectTestDatabase();
  [alice, bob] = await Promise.all([newUser('alice@example.com'), newUser('bob@example.com')]);
}, 120000);
beforeEach(async () => {
  customer = (await alice('post', '/customers', { name: 'Mrs Lee', phone: '555-555-0100' })).body;
  job = (await alice('post', '/jobs', details({ price: 80 }))).body;
});
afterEach(() => clearTestDatabase([Customer, Job]));
afterAll(closeTestDatabase);

test('every route answers 401 without a token', async () => {
  const routes = [
    ['get', '/customers'],
    ['post', '/customers'],
    ['get', '/jobs'],
    ['post', '/jobs'],
    ['get', `/jobs/${job.id}`],
    ['put', `/jobs/${job.id}`],
    ['delete', `/jobs/${job.id}`],
    ['delete', `/customers/${customer.id}`],
  ];
  for (const [method, path] of routes) {
    expect((await request(app)[method](path)).status).toBe(401);
  }
  expect(await Job.countDocuments()).toBe(1);
});

describe('my own jobs', () => {
  test('create, view, edit and delete', async () => {
    expect(job).toEqual({
      id: job.id,
      title: 'Fix sink',
      address: '1 Main St',
      status: 'quoted',
      price: 80,
      imageUrl: null,
      customer,
    });
    expect((await alice('get', `/jobs/${job.id}`)).body).toEqual(job);

    const changes = details({ title: 'Fix tap', status: 'done' });
    const edited = await alice('put', `/jobs/${job.id}`, changes);
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ title: 'Fix tap', status: 'done', price: null });
    expect((await alice('get', `/jobs/${job.id}`)).body).toEqual(edited.body);

    expect((await alice('delete', `/jobs/${job.id}`)).status).toBe(204);
    expect((await alice('get', `/jobs/${job.id}`)).status).toBe(404);
  });

  test('editing without a status keeps the old one', async () => {
    await alice('put', `/jobs/${job.id}`, details({ status: 'scheduled' }));
    expect((await alice('put', `/jobs/${job.id}`, details())).body.status).toBe('scheduled');
  });

  test('the filters work alone and together', async () => {
    const other = (await alice('post', '/customers', { name: 'Al', phone: '555-555-0101' })).body;
    await alice('post', '/jobs', details({ title: 'B', status: 'done' }));
    await alice('post', '/jobs', details({ title: 'C', status: 'done', customerId: other.id }));
    const titles = async (query) =>
      (await alice('get', `/jobs${query}`)).body.map(({ title }) => title);

    expect(await titles('')).toEqual(['C', 'B', 'Fix sink']);
    expect(await titles('?status=done')).toEqual(['C', 'B']);
    expect(await titles(`?customerId=${customer.id}`)).toEqual(['B', 'Fix sink']);
    expect(await titles(`?customerId=${customer.id}&status=done`)).toEqual(['B']);
    expect(await titles('?status=&customerId=')).toHaveLength(3);
  });
});

describe('bad input', () => {
  test.each([
    ['no title', { title: undefined }],
    ['blank title', { title: '  ' }],
    ['title that is not text', { title: { a: 1 } }],
    ['no address', { address: undefined }],
    ['unknown status', { status: 'lost' }],
    ['negative price', { price: -1 }],
    ['price that is not a number', { price: '80' }],
    ['no customer', { customerId: undefined }],
    ['customer that is not an id', { customerId: { $ne: null } }],
    ['customer that does not exist', { customerId: MISSING_ID }],
  ])('answers 400 for %s, creating or editing', async (_, change) => {
    expect((await alice('post', '/jobs', details(change))).status).toBe(400);
    expect((await alice('put', `/jobs/${job.id}`, details(change))).status).toBe(400);
    expect(await Job.countDocuments()).toBe(1);
    expect((await alice('get', `/jobs/${job.id}`)).body).toEqual(job);
  });

  test.each(['?status=lost', '?customerId=x', '?status=done&status=quoted'])(
    'answers 400 for /jobs%s',
    async (query) => {
      expect((await alice('get', `/jobs${query}`)).status).toBe(400);
    }
  );

  test('a database command in the address is ignored', async () => {
    const res = await bob('get', '/jobs?status[$ne]=done&userId[$ne]=x');
    expect(res.body).toEqual([]);
  });

  test('answers 400 for a badly shaped job id and 404 for a missing job', async () => {
    for (const method of ['get', 'put', 'delete']) {
      expect((await alice(method, '/jobs/banana', details())).status).toBe(400);
      expect((await alice(method, `/jobs/${MISSING_ID}`, details())).status).toBe(404);
    }
  });

  test('answers 400 for a customer with no name or phone', async () => {
    expect((await alice('post', '/customers', { phone: '555-555-0100' })).status).toBe(400);
    expect((await alice('post', '/customers', { name: 'Al' })).status).toBe(400);
  });
});

describe('phone numbers', () => {
  const add = (phone) => alice('post', '/customers', { name: 'New Person', phone });

  test.each(['12', 'banana', 'abcdefghij', '555-0100', '555-555-0100 ext', '1'.repeat(16), 5555550100])(
    'answers 400 for %s',
    async (phone) => {
      expect((await add(phone)).status).toBe(400);
      expect((await alice('get', '/customers')).body).toEqual([customer]);
    }
  );

  test.each(['5555550101', '(555) 555-0101', '+1 555.555.0101', '+44 20 7946 0958'])(
    'accepts %s',
    async (phone) => {
      expect((await add(phone)).status).toBe(201);
    }
  );
});

describe('duplicate customers', () => {
  const add = async (person, name, phone) =>
    (await person('post', '/customers', { name, phone })).status;

  test('answers 409 for the same name and phone, however they are typed', async () => {
    expect(await add(alice, 'Mrs Lee', '555-555-0100')).toBe(409);
    expect(await add(alice, ' mrs  LEE ', '(555) 555 0100')).toBe(409);
    expect((await alice('get', '/customers')).body).toEqual([customer]);
  });

  test('allows a different phone or name, and the same customer for someone else', async () => {
    expect(await add(alice, 'Mrs Lee', '555-555-0199')).toBe(201);
    expect(await add(alice, 'Mr Lee', '555-555-0100')).toBe(201);
    expect(await add(bob, 'Mrs Lee', '555-555-0100')).toBe(201);
  });
});

describe('deleting a customer', () => {
  const remove = async (person, id = customer.id) => {
    const { status } = await person('delete', `/customers/${id}`);
    return status;
  };

  test('answers 409 while they have a job, and works once they have none', async () => {
    expect(await remove(alice)).toBe(409);
    expect((await alice('get', `/jobs/${job.id}`)).body).toEqual(job);

    await alice('delete', `/jobs/${job.id}`);
    expect(await remove(alice)).toBe(204);
    expect((await alice('get', '/customers')).body).toEqual([]);
  });

  test("answers 403 for someone else's, 404 for a missing one and 400 for a bad id", async () => {
    await alice('delete', `/jobs/${job.id}`);
    expect(await remove(bob)).toBe(403);
    expect(await remove(alice, MISSING_ID)).toBe(404);
    expect(await remove(alice, 'banana')).toBe(400);
    expect((await alice('get', '/customers')).body).toEqual([customer]);
  });
});

describe("someone else's jobs and customers", () => {
  test('are not in my lists, even when I filter by their customer', async () => {
    expect((await bob('get', '/jobs')).body).toEqual([]);
    expect((await bob('get', '/customers')).body).toEqual([]);
    expect((await bob('get', `/jobs?customerId=${customer.id}`)).body).toEqual([]);
  });

  test('answer 403 to view, edit or delete, and stay the same', async () => {
    const mine = (await bob('post', '/customers', { name: 'Al', phone: '555-555-0101' })).body;
    for (const method of ['get', 'put', 'delete']) {
      const res = await bob(method, `/jobs/${job.id}`, details({ customerId: mine.id }));
      expect(res.status).toBe(403);
    }
    expect((await alice('get', `/jobs/${job.id}`)).body).toEqual(job);
  });

  test("I can't use someone else's customer on my job", async () => {
    expect((await bob('post', '/jobs', details())).status).toBe(403);
  });

  test('the request body cannot choose the owner or the photo address', async () => {
    const { userId: aliceId } = await Job.findById(job.id);
    const mine = await bob('post', '/customers', { name: 'Al', phone: '555-555-0101', userId: aliceId });
    const extra = { userId: aliceId, imageUrl: 'https://evil.example/x.png' };
    const created = await bob('post', '/jobs', details({ customerId: mine.body.id, ...extra }));
    expect(created.body.imageUrl).toBe(null);
    expect((await bob('get', '/jobs')).body).toHaveLength(1);
    expect((await alice('get', '/jobs')).body).toHaveLength(1);
    expect(await Customer.countDocuments({ userId: aliceId })).toBe(1);
  });
});
