import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import Customer from '../models/Customer.js';
import Job, { STATUSES } from '../models/Job.js';
import { checkText } from '../utils/checkText.js';
import { isId } from '../utils/isId.js';

const router = express.Router();

const STATUS_PROBLEM = `Status must be one of: ${STATUSES.join(', ')}`;

// Every route below needs a login
router.use(requireAuth);

// The parts of a job we send back, with the customer's details filled in
function showJob(job) {
  const customer = job.customerId;
  return {
    id: job.id,
    title: job.title,
    address: job.address,
    status: job.status,
    price: job.price ?? null,
    imageUrl: job.imageUrl ?? null,
    customer: customer && { id: customer.id, name: customer.name, phone: customer.phone },
  };
}

// For routes with an :id. Finds the job and makes sure it belongs to me.
async function loadMyJob(req, res, next) {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid job id' });
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  if (!job.userId.equals(req.user.sub)) {
    return res.status(403).json({ error: 'This job belongs to someone else' });
  }
  req.job = job;
  next();
}

// For creating and editing. Checks the details, including that the customer is mine.
async function checkJobInput(req, res, next) {
  // Take only these fields, so nobody can set the owner or the photo address
  const { title, address, customerId, status, price } = req.body ?? {};

  const textProblem = checkText(title, 'Title', 120) ?? checkText(address, 'Address', 200);
  if (textProblem) return res.status(400).json({ error: textProblem });
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: STATUS_PROBLEM });
  }
  const hasPrice = price !== undefined && price !== null;
  if (hasPrice && !(Number.isFinite(price) && price >= 0)) {
    return res.status(400).json({ error: 'Price must be a number, 0 or more' });
  }

  if (!isId(customerId)) return res.status(400).json({ error: 'Please choose a customer' });
  const customer = await Customer.findById(customerId);
  if (!customer) return res.status(400).json({ error: 'That customer does not exist' });
  if (!customer.userId.equals(req.user.sub)) {
    return res.status(403).json({ error: 'This customer belongs to someone else' });
  }

  req.jobInput = { title, address, customerId, status, price: hasPrice ? price : undefined };
  next();
}

// List my jobs, newest first. Can be filtered: /jobs?customerId=...&status=quoted
router.get('/', async (req, res) => {
  const { customerId, status } = req.query;
  const filter = { userId: req.user.sub };

  if (customerId) {
    if (!isId(customerId)) return res.status(400).json({ error: 'Invalid customer id' });
    filter.customerId = customerId;
  }
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: STATUS_PROBLEM });
    filter.status = status;
  }

  const jobs = await Job.find(filter).sort({ createdAt: -1 }).populate('customerId');
  res.json(jobs.map(showJob));
});

// View one job
router.get('/:id', loadMyJob, async (req, res) => {
  res.json(showJob(await req.job.populate('customerId')));
});

// Create a job
router.post('/', checkJobInput, async (req, res) => {
  const job = await Job.create({ ...req.jobInput, userId: req.user.sub });
  res.status(201).json(showJob(await job.populate('customerId')));
});

// Edit a job. Leaving out the price clears it; leaving out the status keeps it.
router.put('/:id', loadMyJob, checkJobInput, async (req, res) => {
  const { status = req.job.status, ...details } = req.jobInput;
  req.job.set({ ...details, status });
  await req.job.save();
  res.json(showJob(await req.job.populate('customerId')));
});

// Delete a job
router.delete('/:id', loadMyJob, async (req, res) => {
  await req.job.deleteOne();
  res.status(204).end();
});

export default router;
