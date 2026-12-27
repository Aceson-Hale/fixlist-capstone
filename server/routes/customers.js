import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import Customer from '../models/Customer.js';
import { checkText } from '../utils/checkText.js';

const router = express.Router();

router.use(requireAuth);

const showCustomer = ({ id, name, phone }) => ({ id, name, phone });

// List my customers, A to Z
router.get('/', async (req, res) => {
  const customers = await Customer.find({ userId: req.user.sub }).sort({ name: 1 });
  res.json(customers.map(showCustomer));
});

// Add a customer
router.post('/', async (req, res) => {
  const { name, phone } = req.body ?? {};
  const problem = checkText(name, 'Customer name', 100) ?? checkText(phone, 'Phone', 30);
  if (problem) return res.status(400).json({ error: problem });

  const customer = await Customer.create({ userId: req.user.sub, name, phone });
  res.status(201).json(showCustomer(customer));
});

export default router;
