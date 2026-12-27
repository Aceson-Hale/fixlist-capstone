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
  // A 4xx status means the request itself was broken, like a bad web address or
  // unreadable text. That's the caller's mistake, not a server fault.
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'That request could not be read' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
