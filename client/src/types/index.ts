export type Role = "student" | "manager" | "admin";

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string | null;
  role: Role;
  authProvider?: "local" | "google";
  isBlocked: boolean;
  onboardingCompleted: boolean;
  avatarUrl: string | null;
}

export interface StudentProfile {
  institution: string;
  city: string;
  area: string;
  present_address: string;
  permanent_address: string;
  father_name: string;
  mother_name: string;
  guardian_mobile: string;
  gender: "male" | "female" | "other";
}

export interface Hostel {
  id: string;
  manager_id?: string;
  name: string;
  description: string | null;
  image_url: string;
  city: string;
  area: string;
  address: string;
  contact_mobile: string;
  contact_email: string;
  gender_type: "male" | "female" | "coed";
  total_rooms: number;
  mess_size: number;
  facilities: string[];
  verification_status: "pending" | "verified" | "rejected";
  is_active: boolean;
  manager_name?: string;
  manager_email?: string;
  seat_count?: number;
}

export interface Seat {
  id: string;
  hostel_id: string;
  manager_id?: string;
  room_no: string;
  seat_label: string;
  room_type: "single" | "shared_2" | "shared_3" | "shared_4" | "dorm";
  monthly_rent: string | number;
  advance_deposit: string | number;
  image_url: string | null;
  amenities: string[];
  status: "available" | "reserved" | "occupied" | "maintenance";
  hostel_name?: string;
  hostel_description?: string;
  hostel_image_url?: string;
  city?: string;
  area?: string;
  address?: string;
  contact_mobile?: string;
  contact_email?: string;
  gender_type?: "male" | "female" | "coed";
  total_rooms?: number;
  mess_size?: number;
  facilities?: string[];
  has_active_hold?: boolean;
  active_hold_until?: string | null;
  has_active_booking?: boolean;
}

export interface Booking {
  id: string;
  student_id: string;
  hostel_id: string;
  seat_id: string;
  move_in_date: string;
  move_out_date?: string | null;
  completed_at?: string | null;
  monthly_rent_snapshot: string | number;
  booking_amount: string | number;
  status: "pending" | "paid" | "approved" | "completed" | "cancelled" | "rejected";
  payment_status: "unpaid" | "paid" | "failed" | "refund_pending" | "refunded";
  hold_expires_at: string | null;
  student_note: string | null;
  manager_note: string | null;
  created_at: string;
  room_no?: string;
  seat_label?: string;
  room_type?: string;
  hostel_name?: string;
  hostel_image_url?: string;
  city?: string;
  area?: string;
  address?: string;
  contact_mobile?: string;
  student_name?: string;
  student_email?: string;
  student_mobile?: string;
  student_avatar_url?: string | null;
  institution?: string;
  student_city?: string;
  student_area?: string;
  present_address?: string;
  permanent_address?: string;
  father_name?: string;
  mother_name?: string;
  guardian_mobile?: string;
  student_gender?: string;
  tran_id?: string | null;
  val_id?: string | null;
  gateway_payment_status?: string | null;
  raw_verified_at?: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface StudentPaymentRecord {
  id: string;
  tran_id: string;
  val_id: string | null;
  amount: string | number;
  currency: string;
  status: string;
  raw_verified_at: string | null;
  created_at: string;
  booking_id: string;
  move_in_date: string;
  booking_status: string;
  booking_amount: string | number;
  payment_status: string;
  hostel_name: string;
  room_no: string;
  seat_label: string;
  room_type: string;
}
