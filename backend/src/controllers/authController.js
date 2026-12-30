const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { signToken } = require('../middleware/auth');

async function register(req, res, next) {
  try {
    const { full_name, email, password, company_name } = req.body;
    const role = req.body.role === 'recruiter' ? 'recruiter' : 'candidate';
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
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

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const userRes = await query(
      `SELECT id, full_name, email, password_hash, role, is_active, last_login_at, created_at
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const userRow = userRes.rows[0];
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!userRow.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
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

    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    return res.json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  me,
};
