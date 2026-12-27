const { query } = require('../config/db');
const { emitToUser } = require('../sockets');

async function createNotification({ userId, type = 'system', title, message, link = null, metadata = {} }) {
  const res = await query(
    `INSERT INTO notifications (user_id, type, title, message, link, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING id, user_id, type, title, message, link, metadata, is_read, created_at`,
    [userId, type, title, message, link, JSON.stringify(metadata)]
  );

  const notification = res.rows[0];
  emitToUser(userId, 'notification:new', notification);
  return notification;
}

async function logActivity({ userId = null, action, entityType = null, entityId = null, details = {} }) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [userId, action, entityType, entityId, JSON.stringify(details)]
    );
  } catch (err) {
    console.error('Failed to record activity log:', err.message);
  }
}

module.exports = {
  createNotification,
  logActivity,
};
