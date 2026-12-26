// Only our own frontend (CLIENT_URL) may call this API from a browser.
// If CLIENT_URL is missing or "*", no website is allowed.
export function corsOptions(req, callback) {
  // Browsers never send a slash at the end, so remove one if it was typed in
  const clientUrl = process.env.CLIENT_URL?.trim().replace(/\/+$/, '');
  const allowed = clientUrl && clientUrl !== '*' ? clientUrl : false;
  callback(null, { origin: allowed });
}
