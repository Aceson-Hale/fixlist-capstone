import express from 'express';
import { receivePhoto } from '../middleware/receivePhoto.js';
import { requireAuth } from '../middleware/requireAuth.js';
import Customer from '../models/Customer.js';
import Job, { STATUSES } from '../models/Job.js';
import { checkText } from '../utils/checkText.js';
import { isId } from '../utils/isId.js';
import { notBuilt } from '../utils/notBuilt.js';
import { deletePhoto, savePhoto } from '../utils/photoStorage.js';
import { showJob } from '../utils/showJob.js';

const router = express.Router();

const STATUS_PROBLEM = `Status must be one of: ${STATUSES.join(', ')}`;

// Every route below needs a login
router.use(requireAuth);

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

// Placeholder: my scheduled jobs from a given day on. It must stay above "/:id",
// or "upcoming" would be treated as a job id.
router.get('/upcoming', notBuilt);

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
  // The job is gone either way, so a photo problem is only logged
  if (req.job.imageUrl) {
    await deletePhoto(req.job.id).catch((err) => console.error('Photo not deleted:', err.message));
  }
  res.status(204).end();
});

// Add or replace a job's photo. Whose job it is gets checked before the file is read.
router.post('/:id/image', loadMyJob, receivePhoto, async (req, res) => {
  try {
    req.job.imageUrl = await savePhoto(req.job.id, req.file.buffer);
  } catch (err) {
    // Cloudinary answers 400 when a file only looks like a photo
    if (err.http_code === 400) {
      return res.status(400).json({ error: 'That photo is damaged. Please try another one.' });
    }
    console.error('Photo not saved:', err.message);
    return res.status(502).json({ error: 'The photo could not be saved. Please try again later.' });
  }
  await req.job.save();
  res.json(showJob(await req.job.populate('customerId')));
});

export default router;
