import bcrypt from "bcryptjs";
import { pool, withTransaction } from "../config/db.js";

const DEMO_PASSWORD = "Password123!";

const HOSTELS = [
  // Dhaka (3)
  {
    managerName: "Karim Rahman",
    email: "manager@messarea.com",
    mobile: "01711000101",
    name: "GreenView Scholar Mess",
    city: "Dhaka",
    area: "Dhanmondi",
    address: "House 24, Road 10/A, Dhanmondi, Dhaka",
    genderType: "male",
    totalRooms: 12,
    messSize: 36,
    imageUrl: "/images/room-single.jpg",
    facilities: ["Wi-Fi", "3 Meals", "24/7 Security", "Laundry", "Study Desk"],
    description:
      "Quiet study-friendly student residence near Dhanmondi 27 with fiber Wi-Fi and home-style meals.",
    seats: [
      ["201", "Window Desk A", "shared_2", 5200, 2000, "/images/room-shared2.jpg", ["Study Desk", "Wardrobe", "Window"]],
      ["202", "Single Studio", "single", 8500, 3000, "/images/room-single.jpg", ["Attached Bath", "AC Ready", "Desk"]],
      ["104", "Economy Bunk C", "shared_4", 3600, 1500, "/images/room-dorm.jpg", ["Fan", "Locker", "Wi-Fi"]],
    ],
  },
  {
    managerName: "Nusrat Jahan",
    email: "lakeside.mirpur@gmail.com",
    mobile: "01711000102",
    name: "LakeSide Ladies Hostel",
    city: "Dhaka",
    area: "Mirpur",
    address: "Plot 14, Block C, Mirpur 10, Dhaka",
    genderType: "female",
    totalRooms: 10,
    messSize: 28,
    imageUrl: "/images/room-ladies.jpg",
    facilities: ["Wi-Fi", "Generator", "CCTV", "Filtered Water", "Balcony"],
    description:
      "Safe female hostel near Mirpur 10 metro station with balcony rooms and generator backup.",
    seats: [
      ["401", "Balcony Bed A", "shared_2", 5600, 2500, "/images/room-ladies.jpg", ["Balcony", "Wardrobe", "Table"]],
      ["402", "Quiet Single", "single", 8800, 3000, "/images/room-single.jpg", ["Attached Bath", "Geyser", "Desk"]],
    ],
  },
  {
    managerName: "Mahmud Hasan",
    email: "uttara.nest@gmail.com",
    mobile: "01711000103",
    name: "Crescent Student Residence",
    city: "Dhaka",
    area: "Uttara",
    address: "House 18, Sector 11, Road 7, Uttara, Dhaka",
    genderType: "male",
    totalRooms: 14,
    messSize: 40,
    imageUrl: "/images/room-shared2.jpg",
    facilities: ["Wi-Fi", "3 Meals", "CCTV", "Filtered Water", "Lift"],
    description:
      "Modern boys mess in Uttara Sector 11 close to major universities and bus stands.",
    seats: [
      ["301", "Bright Twin A", "shared_2", 5400, 2000, "/images/room-shared2.jpg", ["Wardrobe", "Wi-Fi", "Study Desk"]],
      ["305", "Triple Share B", "shared_3", 4100, 1500, "/images/sample-room.jpg", ["Locker", "Fan", "Window"]],
    ],
  },

  // Rajshahi (3)
  {
    managerName: "Tariqul Islam",
    email: "padma.talaimari@gmail.com",
    mobile: "01711000201",
    name: "Padma Scholar Mess",
    city: "Rajshahi",
    area: "Talaimari",
    address: "Holding 42, Talaimari More, Rajshahi",
    genderType: "male",
    totalRooms: 10,
    messSize: 30,
    imageUrl: "/images/sample-room.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Study Room", "Bike Parking", "Filtered Water"],
    description:
      "Popular student mess near RUET and Talaimari with peaceful study hours and fresh meals.",
    seats: [
      ["101", "Corner Bed A", "shared_2", 3400, 1200, "/images/room-shared2.jpg", ["Study Desk", "Window", "Wi-Fi"]],
      ["203", "Single Quiet", "single", 5500, 2000, "/images/room-single.jpg", ["Attached Bath", "Bookshelf"]],
    ],
  },
  {
    managerName: "Farhana Yasmin",
    email: "rose.shahebbazar@gmail.com",
    mobile: "01711000202",
    name: "SilkCity Girls Hostel",
    city: "Rajshahi",
    area: "Shaheb Bazar",
    address: "Road 3, Alokar Mor, Shaheb Bazar, Rajshahi",
    genderType: "female",
    totalRooms: 9,
    messSize: 24,
    imageUrl: "/images/room-ladies.jpg",
    facilities: ["Wi-Fi", "CCTV", "24/7 Warden", "3 Meals", "Generator"],
    description:
      "Well-guarded ladies hostel in central Rajshahi with hygienic kitchen and spacious rooms.",
    seats: [
      ["201", "Garden View A", "shared_2", 3800, 1500, "/images/room-ladies.jpg", ["Balcony", "Wardrobe", "Mirror"]],
      ["302", "Triple Economy", "shared_3", 2900, 1000, "/images/room-dorm.jpg", ["Fan", "Locker", "Wi-Fi"]],
    ],
  },
  {
    managerName: "Sajid Ahmed",
    email: "campus.kazla@gmail.com",
    mobile: "01711000203",
    name: "Kazla Campus Nest",
    city: "Rajshahi",
    area: "Kazla",
    address: "Kazla Gate, University Road, Rajshahi",
    genderType: "male",
    totalRooms: 15,
    messSize: 45,
    imageUrl: "/images/room-dorm.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Cycle Stand", "Filtered Water"],
    description:
      "Walking distance from Rajshahi University main gate with affordable shared seats.",
    seats: [
      ["102", "Window Seat A", "shared_3", 2800, 1000, "/images/room-dorm.jpg", ["Study Lamp", "Locker"]],
      ["204", "Twin Study B", "shared_2", 3500, 1200, "/images/sample-room.jpg", ["Study Table", "Wi-Fi"]],
    ],
  },

  // Chattogram (3)
  {
    managerName: "Imran Chowdhury",
    email: "hillview.nasirabad@gmail.com",
    mobile: "01711000301",
    name: "HillView Student Mess",
    city: "Chattogram",
    area: "Nasirabad",
    address: "House 9, Lane 2, Nasirabad Housing, Chattogram",
    genderType: "male",
    totalRooms: 11,
    messSize: 32,
    imageUrl: "/images/room-single.jpg",
    facilities: ["Wi-Fi", "3 Meals", "CCTV", "24/7 Security", "Laundry"],
    description:
      "Airy hillside student mess near GEC Circle and Nasirabad educational hub.",
    seats: [
      ["201", "Hillside Twin A", "shared_2", 4600, 1800, "/images/room-shared2.jpg", ["Balcony", "Study Desk", "Wi-Fi"]],
      ["303", "Single Executive", "single", 7200, 2500, "/images/room-single.jpg", ["Attached Bath", "AC Ready"]],
    ],
  },
  {
    managerName: "Tasnim Akter",
    email: "karnaphuli.agrabad@gmail.com",
    mobile: "01711000302",
    name: "BaySide Ladies Residence",
    city: "Chattogram",
    area: "Agrabad",
    address: "Plot 12, CDA Residential, Agrabad, Chattogram",
    genderType: "female",
    totalRooms: 8,
    messSize: 22,
    imageUrl: "/images/room-ladies.jpg",
    facilities: ["Wi-Fi", "CCTV", "Generator", "Filtered Water", "24/7 Warden"],
    description:
      "Clean and secure female residence for students and young professionals in Agrabad.",
    seats: [
      ["105", "Sunny Twin A", "shared_2", 4800, 2000, "/images/room-ladies.jpg", ["Wardrobe", "Attached Bath"]],
      ["202", "Cozy Single", "single", 7500, 2500, "/images/room-single.jpg", ["Geyser", "Desk", "Balcony"]],
    ],
  },
  {
    managerName: "Nafis Uddin",
    email: "chawk.mess@gmail.com",
    mobile: "01711000303",
    name: "Chawkbazar Scholars Home",
    city: "Chattogram",
    area: "Chawkbazar",
    address: "Kaptai Rasta, Chawkbazar, Chattogram",
    genderType: "male",
    totalRooms: 13,
    messSize: 38,
    imageUrl: "/images/sample-room.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Study Desk", "Filtered Water"],
    description:
      "Budget-friendly student accommodation right next to Chattogram College and coaching centers.",
    seats: [
      ["103", "Budget Bunk B", "shared_4", 3100, 1000, "/images/room-dorm.jpg", ["Fan", "Shared Locker"]],
      ["206", "Triple Window A", "shared_3", 3800, 1500, "/images/sample-room.jpg", ["Study Table", "Wi-Fi"]],
    ],
  },

  // Rangpur (3)
  {
    managerName: "Ashraful Haque",
    email: "modern.rangpur@gmail.com",
    mobile: "01711000401",
    name: "Begum Rokeya Scholar Mess",
    city: "Rangpur",
    area: "Modern Mor",
    address: "House 15, University Road, Modern Mor, Rangpur",
    genderType: "male",
    totalRooms: 10,
    messSize: 30,
    imageUrl: "/images/room-shared2.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Bike Parking", "Filtered Water"],
    description:
      "Calm residence minutes from Begum Rokeya University with spacious reading rooms.",
    seats: [
      ["101", "Campus Twin A", "shared_2", 3000, 1000, "/images/room-shared2.jpg", ["Study Desk", "Wi-Fi", "Window"]],
      ["201", "Quiet Single", "single", 4800, 1500, "/images/room-single.jpg", ["Attached Bath", "Bookshelf"]],
    ],
  },
  {
    managerName: "Shirin Sultana",
    email: "lalbagh.ladies@gmail.com",
    mobile: "01711000402",
    name: "Northern Girls Hostel",
    city: "Rangpur",
    area: "Lalbagh",
    address: "Lalbagh Bazar Road, Ward 28, Rangpur",
    genderType: "female",
    totalRooms: 8,
    messSize: 20,
    imageUrl: "/images/room-ladies.jpg",
    facilities: ["Wi-Fi", "CCTV", "24/7 Warden", "3 Meals", "Filtered Water"],
    description:
      "Family-managed secure hostel for university and medical college female students.",
    seats: [
      ["102", "Neat Twin B", "shared_2", 3200, 1200, "/images/room-ladies.jpg", ["Wardrobe", "Study Table"]],
      ["204", "Economy Share C", "shared_3", 2600, 1000, "/images/room-dorm.jpg", ["Fan", "Locker"]],
    ],
  },
  {
    managerName: "Rashedul Alam",
    email: "jahaj.rangpur@gmail.com",
    mobile: "01711000403",
    name: "CityPoint Mess House",
    city: "Rangpur",
    area: "Jahaj Company Mor",
    address: "Station Road, Jahaj Company Mor, Rangpur",
    genderType: "coed",
    totalRooms: 12,
    messSize: 34,
    imageUrl: "/images/sample-room.jpg",
    facilities: ["Wi-Fi", "Generator", "CCTV", "Laundry", "Filtered Water"],
    description:
      "Central Rangpur residence with separate male and female floors near major transport links.",
    seats: [
      ["301", "Corner Single", "single", 5000, 1800, "/images/room-single.jpg", ["Desk", "Wardrobe", "Balcony"]],
      ["302", "Shared Study A", "shared_2", 3300, 1000, "/images/sample-room.jpg", ["Study Desk", "Wi-Fi"]],
    ],
  },

  // Barishal (3)
  {
    managerName: "Mehedi Hasan",
    email: "nathullabad.mess@gmail.com",
    mobile: "01711000501",
    name: "Kirtankhola Student Mess",
    city: "Barishal",
    area: "Nathullabad",
    address: "House 7, College Avenue, Nathullabad, Barishal",
    genderType: "male",
    totalRooms: 10,
    messSize: 28,
    imageUrl: "/images/room-shared2.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Filtered Water", "24/7 Security"],
    description:
      "Clean student mess near Nathullabad bus terminal and Barishal University route.",
    seats: [
      ["101", "East Twin A", "shared_2", 3100, 1000, "/images/room-shared2.jpg", ["Study Desk", "Fan", "Window"]],
      ["202", "Budget Seat B", "shared_4", 2400, 800, "/images/room-dorm.jpg", ["Locker", "Wi-Fi"]],
    ],
  },
  {
    managerName: "Jannatul Ferdous",
    email: "rupatoli.ladies@gmail.com",
    mobile: "01711000502",
    name: "RiverBreeze Ladies Hostel",
    city: "Barishal",
    area: "Rupatoli",
    address: "Plot 21, Housing Estate, Rupatoli, Barishal",
    genderType: "female",
    totalRooms: 9,
    messSize: 24,
    imageUrl: "/images/room-ladies.jpg",
    facilities: ["Wi-Fi", "CCTV", "24/7 Warden", "Generator", "Balcony"],
    description:
      "Safe and airy female hostel in Rupatoli Housing with quiet reading spaces.",
    seats: [
      ["201", "Veranda Twin A", "shared_2", 3400, 1200, "/images/room-ladies.jpg", ["Balcony", "Wardrobe"]],
      ["301", "Private Single", "single", 5200, 1800, "/images/room-single.jpg", ["Attached Bath", "Study Table"]],
    ],
  },
  {
    managerName: "Kamrul Islam",
    email: "sadar.barishal@gmail.com",
    mobile: "01711000503",
    name: "BellsPark Scholars Inn",
    city: "Barishal",
    area: "Sadar Road",
    address: "Line Road, Sadar Road, Barishal",
    genderType: "male",
    totalRooms: 11,
    messSize: 32,
    imageUrl: "/images/sample-room.jpg",
    facilities: ["Wi-Fi", "3 Meals", "Study Room", "CCTV", "Filtered Water"],
    description:
      "Convenient downtown Barishal mess close to BM College, library, and markets.",
    seats: [
      ["104", "Window Twin A", "shared_2", 3200, 1200, "/images/sample-room.jpg", ["Study Desk", "Window"]],
      ["205", "Triple Economy C", "shared_3", 2700, 1000, "/images/room-dorm.jpg", ["Locker", "Wi-Fi"]],
    ],
  },
];

const seed = async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await withTransaction(async (client) => {
    const upsertUser = async ({ fullName, email, mobile, role }) => {
      const { rows } = await client.query(
        `INSERT INTO users (full_name, email, mobile, password_hash, auth_provider, role, onboarding_completed)
         VALUES ($1, $2, $3, $4, 'local', $5, TRUE)
         ON CONFLICT (LOWER(email)) DO UPDATE SET
           full_name = EXCLUDED.full_name,
           mobile = EXCLUDED.mobile,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           onboarding_completed = TRUE
         RETURNING id, email, role`,
        [fullName, email, mobile, hash, role]
      );
      return rows[0];
    };

    const admin = await upsertUser({
      fullName: "System Admin",
      email: "admin@messarea.com",
      mobile: "01700000001",
      role: "admin",
    });

    const student1 = await upsertUser({
      fullName: "Rafiq Islam",
      email: "student@messarea.com",
      mobile: "01700000004",
      role: "student",
    });

    const student2 = await upsertUser({
      fullName: "Sadia Akter",
      email: "student2@messarea.com",
      mobile: "01700000005",
      role: "student",
    });

    await client.query(
      `INSERT INTO student_profiles (
         user_id, institution, city, area, present_address, permanent_address,
         father_name, mother_name, guardian_mobile, gender
       ) VALUES
         ($1, 'Dhaka University', 'Dhaka', 'Dhanmondi', 'Road 9/A, Dhanmondi, Dhaka', 'Bogura Sadar', 'Abdur Rahim', 'Salma Begum', '01811111111', 'male'),
         ($2, 'Rajshahi University', 'Rajshahi', 'Talaimari', 'Talaimari More, Rajshahi', 'Comilla Sadar', 'Habibur Rahman', 'Ayesha Khatun', '01822222222', 'female')
       ON CONFLICT (user_id) DO UPDATE SET
         city = EXCLUDED.city,
         area = EXCLUDED.area`,
      [student1.id, student2.id]
    );

    let seatCount = 0;
    for (const h of HOSTELS) {
      const manager = await upsertUser({
        fullName: h.managerName,
        email: h.email,
        mobile: h.mobile,
        role: "manager",
      });

      const hostelRes = await client.query(
        `INSERT INTO hostels (
           manager_id, name, description, image_url, city, area, address,
           contact_mobile, contact_email, gender_type, total_rooms, mess_size,
           facilities, verification_status, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, 'verified', TRUE)
         ON CONFLICT (manager_id) DO UPDATE SET
           name = EXCLUDED.name,
           city = EXCLUDED.city,
           area = EXCLUDED.area,
           image_url = EXCLUDED.image_url,
           verification_status = 'verified',
           is_active = TRUE
         RETURNING id`,
        [
          manager.id,
          h.name,
          h.description,
          h.imageUrl,
          h.city,
          h.area,
          h.address,
          h.mobile,
          h.email,
          h.genderType,
          h.totalRooms,
          h.messSize,
          JSON.stringify(h.facilities),
        ]
      );

      const hostelId = hostelRes.rows[0].id;
      for (const s of h.seats) {
        await client.query(
          `INSERT INTO seats (
             hostel_id, manager_id, room_no, seat_label, room_type,
             monthly_rent, advance_deposit, image_url, amenities
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
           ON CONFLICT (hostel_id, room_no, seat_label) DO UPDATE SET
             image_url = EXCLUDED.image_url,
             monthly_rent = EXCLUDED.monthly_rent,
             status = 'available'`,
          [hostelId, manager.id, s[0], s[1], s[2], s[3], s[4], s[5], JSON.stringify(s[6])]
        );
        seatCount += 1;
      }
    }

    await client.query(
      `INSERT INTO notifications (recipient_id, type, title, message, action_url)
       VALUES ($1, 'welcome', 'Demo Data Ready', '15 verified hostels across 5 divisions are live and ready for testing.', '/dashboard/admin')`,
      [admin.id]
    );

    console.log("Seed completed:", {
      hostels: HOSTELS.length,
      seats: seatCount,
      password: DEMO_PASSWORD,
    });
  });

  await pool.end();
};

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
