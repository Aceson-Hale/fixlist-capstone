// Checks the live API the way two strangers would use it: npm run check-live
//
// It only talks to the website, never to the database, so it can't clear
// anything. It deletes only the job and customer it made itself. Its two
// throwaway accounts stay behind, because the app can't delete accounts.
import { randomBytes } from 'node:crypto';

const API = process.argv[2] ?? 'https://fixlist-capstone-api.onrender.com';
const RUN = `${Date.now()}-${randomBytes(3).toString('hex')}`;
const PASSWORD = randomBytes(16).toString('hex'); // new every time, never shown
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const myJobs = []; // jobs this run made and hasn't deleted yet: { id, token }
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const isFile = body instanceof FormData;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFile) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, {
    method,
    headers,
    body: isFile ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(75000), // a sleeping server needs about a minute
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

function check(name, passed, status) {
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${passed ? '' : ` (got ${status})`}`);
  if (!passed) failed += 1;
}

// Makes a throwaway account, logs in, and returns the token
async function newStranger(label) {
  const email = `stranger-${label}-${RUN}@example.com`;
  const signup = await call('POST', '/signup', {
    body: { name: `Stranger ${label}`, email, password: PASSWORD, role: 'admin' },
  });
  check(`${label}: sign up`, signup.status === 201, signup.status);
  const login = await call('POST', '/login', { body: { email, password: PASSWORD } });
  check(`${label}: log in`, login.status === 200 && Boolean(login.body?.token), login.status);
  check(`${label}: asking for admin still makes a worker`, login.body?.user?.role === 'worker');
  if (!login.body?.token) throw new Error('Could not log in, so the check stopped early');
  return { email, token: login.body.token };
}

async function run() {
  const health = await call('GET', '/health');
  check('server and database are up', health.body?.database === 'connected', health.status);

  const { token, email } = await newStranger('A');
  const { token: otherToken } = await newStranger('B');
  const wrong = await call('POST', '/login', { body: { email, password: 'not-the-password' } });
  check('a wrong password is refused (401)', wrong.status === 401, wrong.status);

  const badPhone = await call('POST', '/customers', {
    token,
    body: { name: 'Throwaway Customer', phone: '12' },
  });
  check('a phone number that is too short is refused (400)', badPhone.status === 400, badPhone.status);

  const customer = await call('POST', '/customers', {
    token,
    body: { name: 'Throwaway Customer', phone: '555-555-0100' },
  });
  check('add a customer', customer.status === 201, customer.status);

  const twice = await call('POST', '/customers', {
    token,
    body: { name: 'throwaway customer', phone: '(555) 555 0100' },
  });
  check('the same customer twice is refused (409)', twice.status === 409, twice.status);

  const details = { title: 'Live check', address: '1 Test St', customerId: customer.body?.id };
  const created = await call('POST', '/jobs', { token, body: details });
  check('create a job', created.status === 201, created.status);
  if (created.status !== 201) return;
  const { id } = created.body;
  myJobs.push({ id, token });

  const read = await call('GET', `/jobs/${id}`, { token });
  check('read the job', read.body?.title === 'Live check', read.status);

  const updated = await call('PUT', `/jobs/${id}`, {
    token,
    body: { ...details, status: 'done', price: 80 },
  });
  const isUpdated = updated.body?.status === 'done' && updated.body?.price === 80;
  check('update the job', isUpdated, updated.status);

  const bad = await call('PUT', `/jobs/${id}`, { token, body: { ...details, price: -5 } });
  check('bad input is refused (400)', bad.status === 400, bad.status);

  const match = await call('GET', `/jobs?status=done&customerId=${details.customerId}`, { token });
  check('the filters find the job', match.body?.length === 1 && match.body[0].id === id, match.status);
  const noMatch = await call('GET', '/jobs?status=quoted', { token });
  check('the filters leave out other jobs', noMatch.body?.length === 0, noMatch.status);

  const photo = new FormData();
  photo.append('image', new Blob([TINY_PNG], { type: 'image/png' }), 'photo.png');
  const uploaded = await call('POST', `/jobs/${id}/image`, { token, body: photo });
  check('upload a photo', uploaded.body?.imageUrl?.startsWith('https://'), uploaded.status);
  const fake = new FormData();
  fake.append('image', new Blob(['not a photo'], { type: 'image/png' }), 'photo.png');
  const refused = await call('POST', `/jobs/${id}/image`, { token, body: fake });
  check('a fake photo is refused (400)', refused.status === 400, refused.status);

  for (const path of ['/jobs', `/jobs/${id}`, '/customers', '/admin/jobs']) {
    const res = await call('GET', path);
    check(`no token: ${path.replace(id, ':id')} (401)`, res.status === 401, res.status);
  }

  for (const method of ['GET', 'PUT', 'DELETE']) {
    const body = method === 'PUT' ? details : undefined;
    const res = await call(method, `/jobs/${id}`, { token: otherToken, body });
    check(`another user's job: ${method} (403)`, res.status === 403, res.status);
  }
  const otherList = await call('GET', '/jobs', { token: otherToken });
  check("the other user's list is empty", otherList.body?.length === 0, otherList.status);
  const admin = await call('GET', '/admin/jobs', { token });
  check('a worker is kept out of the admin list (403)', admin.status === 403, admin.status);

  const inUse = await call('DELETE', `/customers/${details.customerId}`, { token });
  check('a customer with jobs is kept (409)', inUse.status === 409, inUse.status);

  const deleted = await call('DELETE', `/jobs/${id}`, { token });
  check('delete the job', deleted.status === 204, deleted.status);
  if (deleted.status === 204) myJobs.pop();
  const gone = await call('GET', `/jobs/${id}`, { token });
  check('the deleted job is gone (404)', gone.status === 404, gone.status);

  const removed = await call('DELETE', `/customers/${details.customerId}`, { token });
  check('delete the customer once they have no jobs', removed.status === 204, removed.status);
}

try {
  await run();
} catch (err) {
  check(`stopped early: ${err.message}`, false, 'an error');
} finally {
  // If something failed halfway, still tidy up the jobs this run made
  for (const { id, token } of myJobs) {
    const { status } = await call('DELETE', `/jobs/${id}`, { token }).catch(() => ({}));
    console.log(status === 204 ? 'Tidied up a leftover job' : `Could not delete job ${id}`);
  }
}
console.log(failed === 0 ? '\nEverything passed' : `\n${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
