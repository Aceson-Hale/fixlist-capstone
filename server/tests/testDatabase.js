import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// A temporary database on this computer that disappears after the tests.
// Nothing here reads .env or MONGODB_URI, so the tests can't reach the live one.
const TEST_DB_NAME = 'fixlist-capstone-test';

let memoryServer;

export async function connectTestDatabase() {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri(), { dbName: TEST_DB_NAME });
  // Wait for rules like "unique email" to be ready
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

// Empties every collection, or only the ones given
export async function clearTestDatabase(models = Object.values(mongoose.models)) {
  const { host, name } = mongoose.connection;
  if (host !== '127.0.0.1' || name !== TEST_DB_NAME) {
    throw new Error('STOPPED: not the test database, so nothing was cleared.');
  }
  for (const model of models) await model.deleteMany({});
}

export async function closeTestDatabase() {
  await mongoose.disconnect();
  await memoryServer?.stop();
}
