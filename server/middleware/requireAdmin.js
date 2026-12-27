import User from '../models/User.js';

// Only lets admins through. Use it after requireAuth, which sets req.user.
// It checks the role in the database, not the one in the token, so removing
// someone's admin role works straight away.
export async function requireAdmin(req, res, next) {
  const user = await User.findById(req.user.sub);
  if (user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only an admin can see this' });
  }
  next();
}
