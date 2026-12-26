import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { corsOptions } from './middleware/corsOptions.js';
import { errorHandler } from './middleware/errorHandler.js';

// Builds the app without starting it, so tests can import it.
// server.js connects to the database and starts listening.
const app = express();

app.disable('x-powered-by');
app.use(cors(corsOptions));
app.use(express.json());

// Is the server awake, and has it reached the database? (1 means connected)
app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(200).json({ status: 'ok', database: connected ? 'connected' : 'not connected' });
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Must stay last
app.use(errorHandler);

export default app;
