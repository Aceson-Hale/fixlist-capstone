import express from 'express';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { requireAuth } from '../middleware/requireAuth.js';
import Job from '../models/Job.js';
import { showJob } from '../utils/showJob.js';

const router = express.Router();

// List everyone's jobs, newest first, with each worker's name. View only.
router.get('/jobs', requireAuth, requireAdmin, async (req, res) => {
  const jobs = await Job.find()
    .sort({ createdAt: -1 })
    .populate('customerId')
    .populate('userId', 'name');
  res.json(jobs.map((job) => ({ ...showJob(job), worker: job.userId?.name ?? null })));
});

export default router;
