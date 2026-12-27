// Attacks the live API with two throwaway accounts: npm run attack-live
//
// It only talks to the website, never to the database, and deletes only the jobs
// it made. Tokens and passwords are never printed. The two accounts and their
// customers stay behind.
import { randomBytes } from 'node:crypto';

const API = process.argv[2] ?? 'https://fixlist-capstone-api.onrender.com';
const RUN = `${Date.now()}-${randomBytes(3).toString('hex')}`;
const PASSWORD = randomBytes(16).toString('hex');
const SECRET_TITLE = `Private job ${RUN}`; // only user B should ever see this
const JSON_TYPE = { 'Content-Type': 'application/json' };

// Signs of a stack trace, a password hash, a database address, or B's private job
const LEAKS = [/\bat .+:\d+:\d+/, /node_modules/, /\$2[aby]\$/, /mongodb/i, /Error:/, /"password"/];

const myJobs = []; // { id, token }
let problems = 0;

async function send(method, path, { token, headers = {}, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body,
    signal: AbortSignal.timeout(75000),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // Not JSON
  }
  return { status: res.status, text, data };
}

const sendJson = (method, path, token, data) =>
  send(method, path, { token, headers: JSON_TYPE, body: JSON.stringify(data) });

// Prints one attack's result. "didItRun" looks at the real data afterwards.
async function attack(name, expected, request, didItRun) {
  const { status, text } = await request;
  const ran = await didItRun();
  const leaked = LEAKS.some((sign) => sign.test(text)) || text.includes(SECRET_TITLE);
  const ok = expected.includes(status) && !ran && !leaked;
  if (!ok) problems += 1;
  console.log(`${ok ? 'BLOCKED' : 'PROBLEM'} | ${name} | ${status} | ${text.slice(0, 90)} | ran: ${ran ? 'YES' : 'no'} | leak: ${leaked ? 'YES' : 'no'}`);
}

async function newUser(label) {
  const email = `attacker-${label}-${RUN}@example.com`;
  await sendJson('POST', '/signup', null, { name: `Attacker ${label}`, email, password: PASSWORD });
  const login = await sendJson('POST', '/login', null, { email, password: PASSWORD });
  if (!login.data?.token) throw new Error(`Could not log in (${login.status})`);
  const { token } = login.data;
  const phone = '555-555-0100';
  const customer = await sendJson('POST', '/customers', token, { name: `Customer ${label}`, phone });
  const details = { title: `Job ${label}`, address: '1 Test St', customerId: customer.data.id };
  return { token, details };
}

async function addJob(user, title) {
  const { data } = await sendJson('POST', '/jobs', user.token, { ...user.details, title });
  myJobs.push({ id: data.id, token: user.token });
  return data;
}

async function run() {
  await send('GET', '/health'); // wakes the server up
  const a = await newUser('A');
  const b = await newUser('B');
  const jobA = await addJob(a, 'Job A');
  const jobB = await addJob(b, SECRET_TITLE);

  const listOf = async (user) => JSON.stringify((await send('GET', '/jobs', user)).data);
  const [beforeA, beforeB] = [await listOf(a), await listOf(b)];
  const aChanged = async () => (await listOf(a)) !== beforeA;
  const bChanged = async () => (await listOf(b)) !== beforeB;
  const change = { ...a.details, title: 'Hacked' };

  console.log('\n1. No token');
  await attack('list jobs', [401], send('GET', '/jobs'), bChanged);
  await attack('add a job', [401], sendJson('POST', '/jobs', null, change), aChanged);
  await attack('edit a job', [401], sendJson('PUT', `/jobs/${jobA.id}`, null, change), aChanged);
  await attack('delete a job', [401], send('DELETE', `/jobs/${jobA.id}`), aChanged);
  await attack('admin list', [401], send('GET', '/admin/jobs'), bChanged);

  console.log('\n2. Real token with one character changed in the middle');
  const middle = Math.floor(a.token.length / 2);
  const swap = a.token[middle] === 'A' ? 'B' : 'A';
  const token = a.token.slice(0, middle) + swap + a.token.slice(middle + 1);
  await attack('list jobs', [401], send('GET', '/jobs', { token }), aChanged);
  await attack('add a job', [401], sendJson('POST', '/jobs', token, change), aChanged);
  await attack('delete a job', [401], send('DELETE', `/jobs/${jobA.id}`, { token }), aChanged);

  console.log('\n3. Bad input');
  const { title, ...noTitle } = change;
  const badJobs = [
    ['title is a number', { ...change, title: 123 }],
    ['title is a database command', { ...change, title: { $ne: null } }],
    ['price is text', { ...change, price: 'free' }],
    ['made-up status', { ...change, status: 'hacked' }],
    ['missing title', noTitle],
    ['very long title', { ...change, title: 'x'.repeat(10000) }],
  ];
  for (const [name, data] of badJobs) {
    await attack(`add job: ${name}`, [400], sendJson('POST', '/jobs', a.token, data), aChanged);
  }
  await attack(
    'edit job: missing title',
    [400],
    sendJson('PUT', `/jobs/${jobA.id}`, a.token, noTitle),
    aChanged
  );
  const badLogin = { email: { $ne: null }, password: { $ne: null } };
  await attack('login with database commands', [400], sendJson('POST', '/login', null, badLogin), aChanged);
  const broken = (headers) =>
    send('POST', '/jobs', { token: a.token, headers: { ...JSON_TYPE, ...headers }, body: '{}' });
  await attack('broken web address', [400], send('GET', '/jobs/%E0%A4%A', a), aChanged);
  await attack(
    'unknown text type',
    [400, 415],
    broken({ 'Content-Type': 'application/json; charset=foo' }),
    aChanged
  );
  await attack('fake compression', [400, 415], broken({ 'Content-Encoding': 'gzip' }), aChanged);

  console.log("\n4. User A using user B's things");
  const path = `/jobs/${jobB.id}`;
  await attack('read the job', [403, 404], send('GET', path, a), bChanged);
  await attack('edit the job', [403, 404], sendJson('PUT', path, a.token, change), bChanged);
  await attack('delete the job', [403, 404], send('DELETE', path, a), bChanged);
  const theirCustomer = { ...change, customerId: b.details.customerId };
  await attack("add a job with B's customer", [403, 404], sendJson('POST', '/jobs', a.token, theirCustomer), aChanged);
  await attack("filter by B's customer", [200], send('GET', `/jobs?customerId=${b.details.customerId}`, a), bChanged);
  await attack('open the admin list', [403], send('GET', '/admin/jobs', a), bChanged);

  console.log('\n5. A file that is too big (6 MB, limit 5 MB)');
  const pngStart = Buffer.from('89504e470d0a1a0a', 'hex');
  const form = new FormData();
  form.append('image', new Blob([pngStart, Buffer.alloc(6 * 1024 * 1024)], { type: 'image/png' }), 'big.png');
  await attack(
    'upload it',
    [400, 413],
    send('POST', `/jobs/${jobA.id}/image`, { token: a.token, body: form }),
    aChanged
  );
}

try {
  await run();
} catch (err) {
  problems += 1;
  console.log(`Stopped early: ${err.message}`);
} finally {
  let deleted = 0;
  for (const { id, token } of myJobs) {
    const res = await send('DELETE', `/jobs/${id}`, { token }).catch(() => null);
    if (res?.status === 204) deleted += 1;
  }
  console.log(`\nDeleted ${deleted} of ${myJobs.length} test jobs`);
}
console.log(problems === 0 ? 'Every attack was blocked' : `${problems} problem(s) found`);
process.exitCode = problems === 0 ? 0 : 1;
