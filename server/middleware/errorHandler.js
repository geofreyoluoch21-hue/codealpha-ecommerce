// Runs when no route matched the request.
function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Runs when any route throws an error.
// Express 5 passes errors from async functions here automatically.
function errorHandler(err, req, res, next) {
  // The request body wasn't valid JSON.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  console.error('Unexpected error:', err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };