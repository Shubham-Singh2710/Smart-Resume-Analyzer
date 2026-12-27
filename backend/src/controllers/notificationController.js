const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');

const listNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
  const unreadOnly = req.query.unread === 'true';

  const where = unreadOnly ? 'WHERE user_id = $1 AND is_read = FALSE' : 'WHERE user_id = $1';
  const [itemsRes, unreadRes] = await Promise.all([
    query(
      `SELECT id, user_id, type, title, message, link, metadata, is_read, created_at
       FROM notifications
       ${where}
       ORDER BY created_at DESC
       LIMIT $2`,
      [req.user.id, limit]
    ),
    query(
      'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
      [req.user.id]
    ),
  ]);

  res.json({
    success: true,
    data: {
      notifications: itemsRes.rows,
      unread_count: unreadRes.rows[0].count,
    },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query(
    `UPDATE notifications SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [id, req.user.id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Notification not found.', 404);
  }

  res.json({
    success: true,
    data: result.rows[0],
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [
    req.user.id,
  ]);
  res.json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  res.json({
    success: true,
    message: 'Notification deleted.',
  });
});

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
