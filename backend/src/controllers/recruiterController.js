const { query } = require('../config/db');

async function getOrCreateRecruiterProfile(userId) {
  let res = await query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [userId]);
  if (res.rows.length === 0) {
    res = await query(
      `INSERT INTO recruiter_profiles (user_id, company_name) VALUES ($1, '') RETURNING *`,
      [userId]
    );
  }
  return res.rows[0];
}

async function getProfile(req, res, next) {
  try {
    const profile = await getOrCreateRecruiterProfile(req.user.id);
    return res.json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          full_name: req.user.full_name,
          email: req.user.email,
          role: req.user.role,
        },
        profile,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const profile = await getOrCreateRecruiterProfile(req.user.id);
    const {
      full_name,
      company_name,
      company_website,
      company_size,
      industry,
      designation,
      phone,
      location,
      company_description,
    } = req.body;

    if (full_name && full_name.trim()) {
      await query('UPDATE users SET full_name = $1 WHERE id = $2', [
        full_name.trim(),
        req.user.id,
      ]);
    }

    const updatedRes = await query(
      `UPDATE recruiter_profiles SET
        company_name = $1,
        company_website = $2,
        company_size = $3,
        industry = $4,
        designation = $5,
        phone = $6,
        location = $7,
        company_description = $8
       WHERE id = $9
       RETURNING *`,
      [
        company_name.trim(),
        company_website || null,
        company_size || null,
        industry || null,
        designation || null,
        phone || null,
        location || null,
        company_description || null,
        profile.id,
      ]
    );

    return res.json({
      success: true,
      message: 'Recruiter profile updated successfully.',
      data: updatedRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOrCreateRecruiterProfile,
  getProfile,
  updateProfile,
};
