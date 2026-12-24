import { withTransaction } from "../config/db.js";
import { notifyAdmins } from "../services/notification.service.js";
import { getCookieOptions, signToken } from "../utils/jwt.js";

export const submitStudentOnboarding = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      institution,
      city,
      area,
      presentAddress,
      permanentAddress,
      fatherName,
      motherName,
      guardianMobile,
      gender,
    } = req.body;

    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO student_profiles (
           user_id, institution, city, area, present_address, permanent_address,
           father_name, mother_name, guardian_mobile, gender, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           institution = EXCLUDED.institution,
           city = EXCLUDED.city,
           area = EXCLUDED.area,
           present_address = EXCLUDED.present_address,
           permanent_address = EXCLUDED.permanent_address,
           father_name = EXCLUDED.father_name,
           mother_name = EXCLUDED.mother_name,
           guardian_mobile = EXCLUDED.guardian_mobile,
           gender = EXCLUDED.gender,
           updated_at = NOW()
         RETURNING *`,
        [
          userId,
          institution,
          city,
          area,
          presentAddress,
          permanentAddress,
          fatherName,
          motherName,
          guardianMobile,
          gender,
        ]
      );

      await client.query(
        `UPDATE users SET onboarding_completed = TRUE, updated_at = NOW() WHERE id = $1`,
        [userId]
      );

      return rows[0];
    });

    return res.status(200).json({
      message: "Student onboarding completed",
      profile: result,
    });
  } catch (err) {
    next(err);
  }
};

export const submitManagerOnboarding = async (req, res, next) => {
  try {
    const managerId = req.user.id;
    const {
      name,
      description,
      imageUrl,
      city,
      area,
      address,
      contactMobile,
      contactEmail,
      genderType,
      totalRooms,
      messSize,
      facilities,
    } = req.body;

    const hostel = await withTransaction(async (client) => {
      const existing = await client.query(
        `SELECT id FROM hostels WHERE manager_id = $1`,
        [managerId]
      );

      let saved;
      if (existing.rows.length > 0) {
        const updated = await client.query(
          `UPDATE hostels
           SET name = $2, description = $3, image_url = $4, city = $5, area = $6,
               address = $7, contact_mobile = $8, contact_email = $9, gender_type = $10,
               total_rooms = $11, mess_size = $12, facilities = $13::jsonb, updated_at = NOW()
           WHERE manager_id = $1
           RETURNING *`,
          [
            managerId,
            name,
            description,
            imageUrl,
            city,
            area,
            address,
            contactMobile,
            contactEmail.toLowerCase(),
            genderType,
            totalRooms,
            messSize,
            JSON.stringify(facilities),
          ]
        );
        saved = updated.rows[0];
      } else {
        const inserted = await client.query(
          `INSERT INTO hostels (
             manager_id, name, description, image_url, city, area, address,
             contact_mobile, contact_email, gender_type, total_rooms, mess_size, facilities
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)
           RETURNING *`,
          [
            managerId,
            name,
            description,
            imageUrl,
            city,
            area,
            address,
            contactMobile,
            contactEmail.toLowerCase(),
            genderType,
            totalRooms,
            messSize,
            JSON.stringify(facilities),
          ]
        );
        saved = inserted.rows[0];

        await notifyAdmins(client, {
          hostelId: saved.id,
          type: "hostel_pending_verification",
          title: "New Hostel Pending Verification",
          message: `${name} (${area}, ${city}) was submitted and awaits verification.`,
        });
      }

      await client.query(
        `UPDATE users SET onboarding_completed = TRUE, updated_at = NOW() WHERE id = $1`,
        [managerId]
      );

      return saved;
    });

    return res.status(200).json({
      message: "Hostel onboarding saved",
      hostel,
    });
  } catch (err) {
    next(err);
  }
};

// Unified completion for Google & local users: saves mobile, one-time role, and profile
export const completeOnboarding = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { fullName, mobile, role, profile } = req.body;

    // Role can only be finalized during initial onboarding for non-admin users
    const chosenRole =
      !req.user.onboarding_completed && req.user.role !== "admin"
        ? role === "manager"
          ? "manager"
          : "student"
        : req.user.role;

    const updatedUser = await withTransaction(async (client) => {
      const avatarUrl =
        chosenRole === "student" && profile?.avatarUrl
          ? profile.avatarUrl
          : null;

      const { rows } = await client.query(
        `UPDATE users
         SET full_name = COALESCE(NULLIF($2, ''), full_name),
             mobile = $3,
             role = $4,
             avatar_url = COALESCE($5, avatar_url),
             onboarding_completed = TRUE,
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, full_name, email, mobile, role, is_blocked,
                   onboarding_completed, avatar_url`,
        [userId, fullName.trim(), mobile.trim(), chosenRole, avatarUrl]
      );

      if (chosenRole === "student") {
        await client.query(
          `INSERT INTO student_profiles (
             user_id, institution, city, area, present_address, permanent_address,
             father_name, mother_name, guardian_mobile, gender, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             institution = EXCLUDED.institution,
             city = EXCLUDED.city,
             area = EXCLUDED.area,
             present_address = EXCLUDED.present_address,
             permanent_address = EXCLUDED.permanent_address,
             father_name = EXCLUDED.father_name,
             mother_name = EXCLUDED.mother_name,
             guardian_mobile = EXCLUDED.guardian_mobile,
             gender = EXCLUDED.gender,
             updated_at = NOW()`,
          [
            userId,
            profile.institution,
            profile.city,
            profile.area,
            profile.presentAddress,
            profile.permanentAddress,
            profile.fatherName,
            profile.motherName,
            profile.guardianMobile,
            profile.gender,
          ]
        );
      } else if (chosenRole === "manager") {
        const hostelRes = await client.query(
          `INSERT INTO hostels (
             manager_id, name, description, image_url, city, area, address,
             contact_mobile, contact_email, gender_type, total_rooms, mess_size, facilities
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)
           ON CONFLICT (manager_id) DO UPDATE SET
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             image_url = EXCLUDED.image_url,
             city = EXCLUDED.city,
             area = EXCLUDED.area,
             address = EXCLUDED.address,
             contact_mobile = EXCLUDED.contact_mobile,
             contact_email = EXCLUDED.contact_email,
             gender_type = EXCLUDED.gender_type,
             total_rooms = EXCLUDED.total_rooms,
             mess_size = EXCLUDED.mess_size,
             facilities = EXCLUDED.facilities,
             updated_at = NOW()
           RETURNING id, name, verification_status`,
          [
            userId,
            profile.name,
            profile.description || "",
            profile.imageUrl,
            profile.city,
            profile.area,
            profile.address,
            profile.contactMobile || mobile.trim(),
            (profile.contactEmail || req.user.email).toLowerCase(),
            profile.genderType,
            profile.totalRooms,
            profile.messSize,
            JSON.stringify(profile.facilities || []),
          ]
        );

        if (hostelRes.rows[0]?.verification_status === "pending") {
          await notifyAdmins(client, {
            hostelId: hostelRes.rows[0].id,
            type: "hostel_pending_verification",
            title: "New Hostel Pending Verification",
            message: `${hostelRes.rows[0].name} was submitted and awaits verification.`,
          });
        }
      }

      return rows[0];
    });

    const token = signToken(updatedUser);
    res.cookie("access_token", token, getCookieOptions());

    return res.json({
      user: {
        id: updatedUser.id,
        fullName: updatedUser.full_name,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        role: updatedUser.role,
        isBlocked: updatedUser.is_blocked,
        onboardingCompleted: updatedUser.onboarding_completed,
        avatarUrl: updatedUser.avatar_url,
      },
      token,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ message: "This mobile number is already registered" });
    }
    next(err);
  }
};
