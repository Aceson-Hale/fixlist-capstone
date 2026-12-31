import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { corsOptions } from './middleware/corsOptions.js';
import { errorHandler } from './middleware/errorHandler.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import customersRouter from './routes/customers.js';
import dashboardRouter from './routes/dashboard.js';
import jobsRouter from './routes/jobs.js';

// Builds the app without starting it, so tests can import it.
// server.js connects to the database and starts listening.
const app = express();

app.disable('x-powered-by');
// On Render, requests pass through 3 proxies. Trusting exactly 3 gives us each
// visitor's real IP address, so they don't all share one login limit.
app.set('trust proxy', 3);
app.use(cors(corsOptions));
app.use(express.json());

// Is the server awake, and has it reached the database? (1 means connected)
app.get(['/api/health', '/health'], (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(200).json({ status: 'ok', database: connected ? 'connected' : 'not connected' });
});

app.use(authRouter);
app.use('/customers', customersRouter);
app.use('/jobs', jobsRouter);
app.use('/dashboard', dashboardRouter);
app.use('/admin', adminRouter);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Must stay last
app.use(errorHandler);

export default app;
