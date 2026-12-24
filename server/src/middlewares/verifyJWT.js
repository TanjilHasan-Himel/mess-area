import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

export const verifyJWT = async (req, res, next) => {
  try {
    const cookieToken = req.cookies?.access_token;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    const token = cookieToken || bearerToken;
    if (!token) {
      return res.status(401).json({ message: "Unauthorized: Login required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch live role & block status so admin bans take effect immediately
    const { rows } = await pool.query(
      `SELECT id, full_name, email, mobile, role, auth_provider, is_blocked, onboarding_completed, avatar_url
       FROM users
       WHERE id = $1`,
      [decoded.userId]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: "Unauthorized: User not found" });
    }
    if (user.is_blocked) {
      return res.status(403).json({ message: "Forbidden: Your account is blocked" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
};
