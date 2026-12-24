import { pool } from "../config/db.js";

export const getMyNotifications = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, hostel_id, type, title, message, action_url, is_read, created_at
       FROM notifications
       WHERE recipient_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.id]
    );
    const unreadCount = rows.filter((n) => !n.is_read).length;
    return res.json({ notifications: rows, unreadCount });
  } catch (err) {
    next(err);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS unread_count
       FROM notifications
       WHERE recipient_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    return res.json({ unreadCount: rows[0]?.unread_count || 0 });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND recipient_id = $2
       RETURNING *`,
      [id, req.user.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "Notification not found" });
    }
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS unread_count
       FROM notifications
       WHERE recipient_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    return res.json({
      notification: rows[0],
      unreadCount: countRes.rows[0]?.unread_count || 0,
    });
  } catch (err) {
    next(err);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE recipient_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    return res.json({
      message: "All notifications marked as read",
      unreadCount: 0,
    });
  } catch (err) {
    next(err);
  }
};
