import { pool } from "../config/db.js";

export const createNotification = async (
  clientOrPool,
  { recipientId, hostelId = null, type, title, message, actionUrl = null }
) => {
  await clientOrPool.query(
    `INSERT INTO notifications (recipient_id, hostel_id, type, title, message, action_url)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [recipientId, hostelId, type, title, message, actionUrl]
  );
};

export const notifyAdmins = async (
  clientOrPool,
  { hostelId = null, type, title, message, actionUrl = "/dashboard/admin" }
) => {
  const { rows } = await clientOrPool.query(
    `SELECT id FROM users WHERE role = 'admin' AND is_blocked = FALSE`
  );
  for (const admin of rows) {
    await createNotification(clientOrPool, {
      recipientId: admin.id,
      hostelId,
      type,
      title,
      message,
      actionUrl,
    });
  }
};
