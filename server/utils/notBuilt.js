// The answer from a route that is planned but not built yet
export function notBuilt(req, res) {
  res.status(501).json({ error: 'Not built yet' });
}
