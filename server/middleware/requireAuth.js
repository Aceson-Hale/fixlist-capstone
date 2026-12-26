import jwt from 'jsonwebtoken';

// Only lets a request through if it has a valid login token.
// After this, req.user.sub is the id of the person who logged in.
export function requireAuth(req, res, next) {
  // The header should look like: Bearer <token>
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Your login has expired. Please log in again.' });
  }
  next();
}
