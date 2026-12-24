import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { pool } from "../config/db.js";
import { getCookieOptions, signToken } from "../utils/jwt.js";

const googleClient = process.env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

const sanitizeUser = (row) => ({
  id: row.id,
  fullName: row.full_name,
  email: row.email,
  mobile: row.mobile,
  role: row.role,
  authProvider: row.auth_provider || "local",
  isBlocked: row.is_blocked,
  onboardingCompleted: row.onboarding_completed,
  avatarUrl: row.avatar_url,
});

export const register = async (req, res, next) => {
  try {
    const { fullName, email, mobile, password, role } = req.body;
    const normalizedEmail = email.toLowerCase();

    const existing = await pool.query(
      `SELECT id FROM users WHERE LOWER(email) = $1 OR mobile = $2 LIMIT 1`,
      [normalizedEmail, mobile]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: "An account with this email or mobile number already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (full_name, email, mobile, password_hash, auth_provider, role)
       VALUES ($1, $2, $3, $4, 'local', $5)
       RETURNING id, full_name, email, mobile, role, auth_provider, is_blocked, onboarding_completed, avatar_url`,
      [fullName, normalizedEmail, mobile, passwordHash, role]
    );

    const user = rows[0];
    const token = signToken(user);
    res.cookie("access_token", token, getCookieOptions());

    return res.status(201).json({
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const trimmed = identifier.trim();
    const digits = trimmed.replace(/\D/g, "");
    const normalizedMobile =
      digits.startsWith("880") && digits.length === 13
        ? digits.slice(2)
        : digits;

    const { rows } = await pool.query(
      `SELECT id, full_name, email, mobile, password_hash, role, auth_provider, is_blocked, onboarding_completed, avatar_url
       FROM users
       WHERE LOWER(email) = LOWER($1) OR mobile = $1 OR ($2 <> '' AND mobile = $2)
       LIMIT 1`,
      [trimmed, normalizedMobile]
    );

    const user = rows[0];
    if (!user || !user.password_hash) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    if (user.is_blocked) {
      return res.status(403).json({
        message: "Your account has been blocked by an administrator",
      });
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken(user);
    res.cookie("access_token", token, getCookieOptions());

    return res.json({
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
};

export const googleLogin = async (req, res, next) => {
  try {
    if (!googleClient || !process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        message: "Google Sign-In is not configured on this server yet",
      });
    }

    const { credential, role } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload?.sub) {
      return res.status(401).json({ message: "Invalid Google token" });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const fullName = payload.name || email.split("@")[0];
    const avatarUrl = payload.picture || null;

    const existingRes = await pool.query(
      `SELECT id, full_name, email, mobile, role, auth_provider, is_blocked, onboarding_completed, avatar_url, google_id
       FROM users
       WHERE google_id = $1 OR LOWER(email) = $2
       LIMIT 1`,
      [googleId, email]
    );

    let user = existingRes.rows[0];
    if (user) {
      if (user.is_blocked) {
        return res.status(403).json({
          message: "Your account has been blocked by an administrator",
        });
      }
      if (!user.google_id) {
        const updated = await pool.query(
          `UPDATE users
           SET google_id = $2, avatar_url = COALESCE(avatar_url, $3), updated_at = NOW()
           WHERE id = $1
           RETURNING id, full_name, email, mobile, role, auth_provider, is_blocked, onboarding_completed, avatar_url`,
          [user.id, googleId, avatarUrl]
        );
        user = updated.rows[0];
      }
    } else {
      const assignedRole = role === "manager" ? "manager" : "student";
      const inserted = await pool.query(
        `INSERT INTO users (full_name, email, auth_provider, google_id, role, avatar_url)
         VALUES ($1, $2, 'google', $3, $4, $5)
         RETURNING id, full_name, email, mobile, role, auth_provider, is_blocked, onboarding_completed, avatar_url`,
        [fullName, email, googleId, assignedRole, avatarUrl]
      );
      user = inserted.rows[0];
    }

    const token = signToken(user);
    res.cookie("access_token", token, getCookieOptions());

    return res.json({
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { rows } = await pool.query(
      `SELECT id, password_hash FROM users WHERE id = $1`,
      [req.user.id]
    );
    const account = rows[0];
    if (!account) {
      return res.status(404).json({ message: "User not found" });
    }

    if (account.password_hash) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ message: "Current password is required" });
      }
      const matches = await bcrypt.compare(
        currentPassword,
        account.password_hash
      );
      if (!matches) {
        return res
          .status(401)
          .json({ message: "Current password is incorrect" });
      }
      const sameAsOld = await bcrypt.compare(
        newPassword,
        account.password_hash
      );
      if (sameAsOld) {
        return res
          .status(400)
          .json({ message: "New password must be different from current" });
      }
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      `UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1`,
      [account.id, newHash]
    );

    return res.json({ message: "Password updated successfully" });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res) => {
  res.clearCookie("access_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return res.json({ message: "Logged out successfully" });
};

// Single DB round-trip: verifies token, checks live is_blocked, loads role profile + unread count
export const getMe = async (req, res, next) => {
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

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
    }

    const { rows } = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.mobile, u.role, u.auth_provider,
              u.is_blocked, u.onboarding_completed, u.avatar_url,
              sp.institution, sp.city AS sp_city, sp.area AS sp_area,
              sp.present_address, sp.permanent_address,
              sp.father_name, sp.mother_name, sp.guardian_mobile, sp.gender,
              h.id AS hostel_id, h.name AS hostel_name, h.city AS h_city,
              h.area AS h_area, h.verification_status, h.is_active AS hostel_active,
              h.image_url AS hostel_image_url,
              (
                SELECT COUNT(*)::int
                FROM notifications n
                WHERE n.recipient_id = u.id AND n.is_read = FALSE
              ) AS unread_count
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id AND u.role = 'student'
       LEFT JOIN hostels h ON h.manager_id = u.id AND u.role = 'manager'
       WHERE u.id = $1`,
      [decoded.userId]
    );

    const row = rows[0];
    if (!row) {
      return res.status(401).json({ message: "Unauthorized: User not found" });
    }
    if (row.is_blocked) {
      return res.status(403).json({ message: "Forbidden: Your account is blocked" });
    }

    const studentProfile =
      row.role === "student" && row.institution
        ? {
            institution: row.institution,
            city: row.sp_city,
            area: row.sp_area,
            present_address: row.present_address,
            permanent_address: row.permanent_address,
            father_name: row.father_name,
            mother_name: row.mother_name,
            guardian_mobile: row.guardian_mobile,
            gender: row.gender,
          }
        : null;

    const hostel =
      row.role === "manager" && row.hostel_id
        ? {
            id: row.hostel_id,
            name: row.hostel_name,
            city: row.h_city,
            area: row.h_area,
            verification_status: row.verification_status,
            is_active: row.hostel_active,
            image_url: row.hostel_image_url,
          }
        : null;

    return res.json({
      user: sanitizeUser(row),
      studentProfile,
      hostel,
      unreadCount: row.unread_count || 0,
    });
  } catch (err) {
    next(err);
  }
};
