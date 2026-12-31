import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { notBuilt } from '../utils/notBuilt.js';

const router = express.Router();

router.use(requireAuth);

// Placeholder: will add up my own jobs by status
router.get('/', notBuilt);

export default router;
