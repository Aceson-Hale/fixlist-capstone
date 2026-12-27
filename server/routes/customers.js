import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import Customer from '../models/Customer.js';
import { checkText } from '../utils/checkText.js';

const router = express.Router();

router.use(requireAuth);

const showCustomer = ({ id, name, phone }) => ({ id, name, phone });

// Two customers match if they have the same name and phone number, ignoring
// capitals, extra spaces, and how the number is written: (555) 0100 or 555-0100
function isSameCustomer(a, b) {
  const tidyName = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();
  const tidyPhone = (phone) => phone.replace(/\D/g, '');
  return tidyName(a.name) === tidyName(b.name) && tidyPhone(a.phone) === tidyPhone(b.phone);
}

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

  const myCustomers = await Customer.find({ userId: req.user.sub });
  if (myCustomers.some((existing) => isSameCustomer(existing, { name, phone }))) {
    return res
      .status(409)
      .json({ error: 'You already have this customer. Please choose them from the list.' });
  }

  const customer = await Customer.create({ userId: req.user.sub, name, phone });
  res.status(201).json(showCustomer(customer));
});

export default router;
