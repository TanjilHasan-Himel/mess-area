import bcrypt from "bcryptjs";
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

export const logout = async (req, res) => {
  res.clearCookie("access_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return res.json({ message: "Logged out successfully" });
};

export const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    let studentProfile = null;
    let hostel = null;

    if (user.role === "student") {
      const { rows } = await pool.query(
        `SELECT institution, city, area, present_address, permanent_address,
                father_name, mother_name, guardian_mobile, gender
         FROM student_profiles WHERE user_id = $1`,
        [user.id]
      );
      studentProfile = rows[0] || null;
    } else if (user.role === "manager") {
      const { rows } = await pool.query(
        `SELECT id, name, city, area, verification_status, is_active, image_url
         FROM hostels WHERE manager_id = $1`,
        [user.id]
      );
      hostel = rows[0] || null;
    }

    return res.json({
      user: sanitizeUser(user),
      studentProfile,
      hostel,
    });
  } catch (err) {
    next(err);
  }
};
