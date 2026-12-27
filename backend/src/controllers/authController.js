const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { signToken } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');
const { logActivity } = require('../services/notificationService');

async function isRegistrationAllowed(role) {
  try {
    const key = role === 'recruiter' ? 'allow_recruiter_registration' : 'allow_candidate_registration';
    const res = await query('SELECT setting_value FROM platform_settings WHERE setting_key = $1', [key]);
    if (res.rows.length > 0) {
      return Boolean(res.rows[0].setting_value);
    }
  } catch {
    return true;
  }
  return true;
}

const register = asyncHandler(async (req, res) => {
  const { full_name, email, password, company_name } = req.body;
  // Never allow public self-registration as administrator.
  const role = req.body.role === 'recruiter' ? 'recruiter' : 'candidate';

  const allowed = await isRegistrationAllowed(role);
  if (!allowed) {
    throw new AppError(`${role === 'recruiter' ? 'Recruiter' : 'Candidate'} registration is currently disabled.`, 403);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await withTransaction(async (client) => {
    const userRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING id, full_name, email, role, is_active, created_at`,
      [full_name.trim(), normalizedEmail, passwordHash, role]
    );
    const createdUser = userRes.rows[0];

    if (role === 'candidate') {
      await client.query(
        'INSERT INTO candidate_profiles (user_id, profile_completeness) VALUES ($1, 10)',
        [createdUser.id]
      );
    } else {
      await client.query(
        'INSERT INTO recruiter_profiles (user_id, company_name) VALUES ($1, $2)',
        [createdUser.id, (company_name || '').trim()]
      );
    }

    return createdUser;
  });

  await logActivity({
    userId: user.id,
    action: 'user_registered',
    entityType: 'user',
    entityId: user.id,
    details: { role: user.role, email: user.email },
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      token,
      user,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const userRes = await query(
    `SELECT id, full_name, email, password_hash, role, is_active, last_login_at, created_at
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
  );

  if (userRes.rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRow = userRes.rows[0];
  const valid = await bcrypt.compare(password, userRow.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!userRow.is_active) {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userRow.id]);

  const user = {
    id: userRow.id,
    full_name: userRow.full_name,
    email: userRow.email,
    role: userRow.role,
    is_active: userRow.is_active,
    last_login_at: new Date().toISOString(),
    created_at: userRow.created_at,
  };

  await logActivity({
    userId: user.id,
    action: 'user_logged_in',
    entityType: 'user',
    entityId: user.id,
  });

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user,
    },
  });
});

const me = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  let profile = null;

  if (req.user.role === 'candidate') {
    const pRes = await query('SELECT * FROM candidate_profiles WHERE user_id = $1', [userId]);
    profile = pRes.rows[0] || null;
  } else if (req.user.role === 'recruiter') {
    const pRes = await query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [userId]);
    profile = pRes.rows[0] || null;
  }

  const unreadRes = await query(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );

  res.json({
    success: true,
    data: {
      user: req.user,
      profile,
      unread_notifications: unreadRes.rows[0].count,
    },
  });
});

module.exports = {
  register,
  login,
  me,
};
