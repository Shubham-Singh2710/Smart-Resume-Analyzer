const multer = require('multer');
const env = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `File size exceeds the ${env.maxFileSizeMb} MB limit.`,
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload failed.',
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier or input syntax.',
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced resource does not exist.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected server error occurred.'
      : err.message || 'Internal server error.';

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
