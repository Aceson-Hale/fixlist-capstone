// Runs the real app on this computer with a temporary, empty database, for
// trying the screens by hand: npm run try. Everything is gone when it stops.
import { randomBytes } from 'node:crypto';
import app from '../app.js';
import User from '../models/User.js';
import { PASSWORD } from './helpers.js';
import { connectTestDatabase } from './testDatabase.js';

process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.CLIENT_URL = 'http://localhost:3001';

await connectTestDatabase();
await User.create({
  name: 'Practice Admin',
  email: 'admin@example.com',
  password: PASSWORD,
  role: 'admin',
});
app.listen(4001, () => console.log('Practice server running on port 4001'));
