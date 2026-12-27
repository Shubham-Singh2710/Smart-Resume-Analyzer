const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const { AppError } = require('../utils/errors');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const result = await query(
      `SELECT id, full_name, email, role, is_active, last_login_at, created_at
       FROM users
       WHERE id = $1`,
      [payload.sub]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User account no longer exists.', 401));
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return next(new AppError('Your account has been deactivated. Contact an administrator.', 403));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired. Please sign in again.', 401));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token.', 401));
    }
    next(err);
  }
}

async function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return next();

    const payload = jwt.verify(token, env.jwtSecret);
    const result = await query(
      'SELECT id, full_name, email, role, is_active FROM users WHERE id = $1 AND is_active = TRUE',
      [payload.sub]
    );
    if (result.rows.length > 0) {
      req.user = result.rows[0];
    }
    next();
  } catch {
    next();
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
}

module.exports = {
  signToken,
  authenticate,
  optionalAuthenticate,
  authorize,
};
