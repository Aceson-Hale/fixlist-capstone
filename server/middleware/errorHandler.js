// Catches every error the routes didn't handle. Details go to our log only;
// the caller gets a plain message.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That request is too large' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
