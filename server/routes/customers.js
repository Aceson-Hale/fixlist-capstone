import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import Customer from '../models/Customer.js';
import Job from '../models/Job.js';
import { checkPhone } from '../utils/checkPhone.js';
import { checkText } from '../utils/checkText.js';
import { isId } from '../utils/isId.js';
import { notBuilt } from '../utils/notBuilt.js';

const router = express.Router();

router.use(requireAuth);

const showCustomer = ({ id, name, phone }) => ({ id, name, phone });

// Two customers match if they have the same name and phone number, ignoring
// capitals, extra spaces, and how the number is written: (555) 555-0100 or 555-555-0100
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
  const problem = checkText(name, 'Customer name', 100) ?? checkPhone(phone);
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

// Placeholders: view and edit one of my customers. Both will need the same
// owner check as the delete route below.
router.get('/:id', notBuilt);
router.put('/:id', notBuilt);

// Delete one of my customers, but only if no job uses them
router.delete('/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid customer id' });
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  if (!customer.userId.equals(req.user.sub)) {
    return res.status(403).json({ error: 'This customer belongs to someone else' });
  }
  if (await Job.exists({ customerId: customer.id })) {
    return res.status(409).json({
      error: 'This customer still has jobs. Delete those jobs or change their customer first.',
    });
  }

  await customer.deleteOne();
  res.status(204).end();
});

export default router;
