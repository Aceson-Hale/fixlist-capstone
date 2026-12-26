import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createAuthLimiter } from '../middleware/rateLimit.js';
import User from '../models/User.js';
import { checkText } from '../utils/checkText.js';

const router = express.Router();

// Something, an @, something, a dot, something, with no spaces
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything after this

// Compared against when no account matches, so a wrong email takes as long
// as a wrong password and the timing doesn't give away which one it was.
const DUMMY_HASH = bcrypt.hashSync('no-account-has-this-password', 10);

// Returns the first problem with the signup details, or null if they're fine
function findSignupProblem({ name, email, password }) {
  const textProblem = checkText(name, 'Name', 100) ?? checkText(email, 'Email', 254);
  if (textProblem) return textProblem;
  if (!EMAIL_FORMAT.test(email.trim())) return 'Email must be a valid email address';
  if (typeof password !== 'string') return 'Password is required';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return 'Password is too long';
  return null;
}

// Create an account
router.post('/signup', createAuthLimiter(), async (req, res) => {
  // Take only these fields, so nobody can choose their own role
  const { name, email, password } = req.body ?? {};
  const problem = findSignupProblem({ name, email, password });
  if (problem) return res.status(400).json({ error: problem });

  try {
    const user = await User.create({ name, email, password });
    res.status(201).json({ id: user.id, name: user.name, email: user.email });
  } catch (err) {
    // 11000 is MongoDB's code for "this email is already used"
    if (err.code !== 11000) throw err;
    res.status(409).json({ error: 'An account with that email already exists' });
  }
});

// Log in and get a token that lasts 1 hour
router.post('/login', createAuthLimiter(), async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const passwordMatches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

export default router;
