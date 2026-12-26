import { rateLimit } from 'express-rate-limit';

// Each visitor (by IP address) gets 10 tries every 5 minutes, then a 429 answer.
// Login and signup each make their own limiter, so one doesn't use up the other.
export function createAuthLimiter() {
  return rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many tries. Please wait 5 minutes, then try again.' },
  });
}
