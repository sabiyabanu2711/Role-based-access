/**
 * Fallback 404 handler for unknown API endpoints.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Centralized Express error handler that avoids leaking internal stack traces.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }

  const status = Number.isInteger(err?.status) ? err.status : 500;
  const message = status >= 500 ? 'Internal server error' : err.message;
  if (status >= 500) {
    console.error('[server error]', err);
  }
  return res.status(status).json({ error: message });
}
