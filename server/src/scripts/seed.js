import bcrypt from "bcryptjs";
import { pool, withTransaction } from "../config/db.js";

const DEMO_PASSWORD = "Password123!";

const seed = async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await withTransaction(async (client) => {
    const upsertUser = async ({ fullName, email, mobile, role, onboardingCompleted }) => {
      const { rows } = await client.query(
        `INSERT INTO users (full_name, email, mobile, password_hash, auth_provider, role, onboarding_completed)
         VALUES ($1, $2, $3, $4, 'local', $5, $6)
         ON CONFLICT (LOWER(email)) DO UPDATE SET
           full_name = EXCLUDED.full_name,
           role = EXCLUDED.role,
           onboarding_completed = EXCLUDED.onboarding_completed
         RETURNING id, email, role`,
        [fullName, email, mobile, hash, role, onboardingCompleted]
      );
      return rows[0];
    };

    const admin = await upsertUser({
      fullName: "System Admin",
      email: "admin@messarea.com",
      mobile: "01700000001",
      role: "admin",
      onboardingCompleted: true,
    });

    const manager1 = await upsertUser({
      fullName: "Karim Rahman",
      email: "manager@messarea.com",
      mobile: "01700000002",
      role: "manager",
      onboardingCompleted: true,
    });

    const manager2 = await upsertUser({
      fullName: "Nusrat Jahan",
      email: "manager2@messarea.com",
      mobile: "01700000003",
      role: "manager",
      onboardingCompleted: true,
    });

    const student1 = await upsertUser({
      fullName: "Rafiq Islam",
      email: "student@messarea.com",
      mobile: "01700000004",
      role: "student",
      onboardingCompleted: true,
    });

    const student2 = await upsertUser({
      fullName: "Sadia Akter",
      email: "student2@messarea.com",
      mobile: "01700000005",
      role: "student",
      onboardingCompleted: true,
    });

    await client.query(
      `INSERT INTO student_profiles (
         user_id, institution, city, area, present_address, permanent_address,
         father_name, mother_name, guardian_mobile, gender
       ) VALUES
         ($1, 'Dhaka University', 'Dhaka', 'Dhanmondi', 'Road 9/A, Dhanmondi, Dhaka', 'Bogura Sadar', 'Abdur Rahim', 'Salma Begum', '01811111111', 'male'),
         ($2, 'BRAC University', 'Dhaka', 'Mirpur', 'Section 10, Mirpur, Dhaka', 'Comilla Sadar', 'Habibur Rahman', 'Ayesha Khatun', '01822222222', 'female')
       ON CONFLICT (user_id) DO NOTHING`,
      [student1.id, student2.id]
    );

    const upsertHostel = async (h) => {
      const { rows } = await client.query(
        `INSERT INTO hostels (
           manager_id, name, description, image_url, city, area, address,
           contact_mobile, contact_email, gender_type, total_rooms, mess_size,
           facilities, verification_status, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, 'verified', TRUE)
         ON CONFLICT (manager_id) DO UPDATE SET
           name = EXCLUDED.name,
           image_url = EXCLUDED.image_url,
           verification_status = 'verified',
           is_active = TRUE
         RETURNING id, manager_id`,
        [
          h.managerId,
          h.name,
          h.description,
          h.imageUrl,
          h.city,
          h.area,
          h.address,
          h.contactMobile,
          h.contactEmail,
          h.genderType,
          h.totalRooms,
          h.messSize,
          JSON.stringify(h.facilities),
        ]
      );
      return rows[0];
    };

    const hostel1 = await upsertHostel({
      managerId: manager1.id,
      name: "GreenView Scholar Mess",
      description:
        "Quiet study-friendly student residence near Dhanmondi 27 with 24/7 security, high-speed fiber Wi-Fi, and 3 home-style meals.",
      imageUrl: "/images/room-single.jpg",
      city: "Dhaka",
      area: "Dhanmondi",
      address: "House 24, Road 10/A, Dhanmondi, Dhaka",
      contactMobile: "01700000002",
      contactEmail: "manager@messarea.com",
      genderType: "male",
      totalRooms: 12,
      messSize: 36,
      facilities: ["Wi-Fi", "3 Meals", "24/7 Security", "Laundry", "Study Desk"],
    });

    const hostel2 = await upsertHostel({
      managerId: manager2.id,
      name: "LakeSide Ladies Hostel",
      description:
        "Safe and clean female hostel in Mirpur 10 close to metro rail, featuring filtered drinking water, generator backup, and attached balconies.",
      imageUrl: "/images/room-ladies.jpg",
      city: "Dhaka",
      area: "Mirpur",
      address: "Plot 14, Block C, Mirpur 10, Dhaka",
      contactMobile: "01700000003",
      contactEmail: "manager2@messarea.com",
      genderType: "female",
      totalRooms: 10,
      messSize: 28,
      facilities: ["Wi-Fi", "Generator", "CCTV", "Filtered Water", "Balcony"],
    });

    const seatsData = [
      [hostel1.id, manager1.id, "201", "Window Desk A", "shared_2", 5200, 2000, "/images/room-shared2.jpg", ["Study Desk", "Wardrobe", "Window"]],
      [hostel1.id, manager1.id, "201", "Corner Bed B", "shared_2", 5000, 2000, "/images/sample-room.jpg", ["Locker", "Reading Lamp"]],
      [hostel1.id, manager1.id, "302", "Single Studio", "single", 8500, 3000, "/images/room-single.jpg", ["Attached Bath", "Study Desk", "AC Ready"]],
      [hostel1.id, manager1.id, "104", "Economy Seat C", "shared_4", 3600, 1500, "/images/room-dorm.jpg", ["Fan", "Shared Locker"]],
      [hostel2.id, manager2.id, "401", "Balcony Bed A", "shared_2", 5600, 2500, "/images/room-ladies.jpg", ["Balcony", "Wardrobe", "Study Table"]],
      [hostel2.id, manager2.id, "402", "Quiet Single", "single", 8800, 3000, "/images/room-single.jpg", ["Attached Bath", "Study Table", "Geyser"]],
      [hostel2.id, manager2.id, "205", "Triple Share B", "shared_3", 4300, 1500, "/images/room-shared2.jpg", ["Wardrobe", "Filtered Water"]],
    ];

    for (const s of seatsData) {
      await client.query(
        `INSERT INTO seats (
           hostel_id, manager_id, room_no, seat_label, room_type,
           monthly_rent, advance_deposit, image_url, amenities
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
         ON CONFLICT (hostel_id, room_no, seat_label) DO UPDATE SET
           image_url = EXCLUDED.image_url`,
        [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], JSON.stringify(s[8])]
      );
    }

    await client.query(
      `INSERT INTO notifications (recipient_id, type, title, message, action_url)
       VALUES ($1, 'welcome', 'Welcome to messArea Admin', 'Platform seed completed. Monitor hostels and payments here.', '/dashboard/admin')
       ON CONFLICT DO NOTHING`,
      [admin.id]
    );
  });

  console.log("Seed completed. Demo password:", DEMO_PASSWORD);
  await pool.end();
};

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
