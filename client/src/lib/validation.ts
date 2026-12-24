import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Enter a valid email"),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid BD mobile (01XXXXXXXXX)"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["student", "manager"]),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile is required"),
  password: z.string().min(1, "Password is required"),
});

export const studentOnboardingSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("/images/"),
      "Please upload your profile photo"
    ),
  institution: z.string().trim().min(2, "Institution is required"),
  city: z.string().trim().min(2, "City is required"),
  area: z.string().trim().min(2, "Area is required"),
  presentAddress: z.string().trim().min(5, "Present address is required"),
  permanentAddress: z.string().trim().min(5, "Permanent address is required"),
  fatherName: z.string().trim().min(2, "Father name is required"),
  motherName: z.string().trim().min(2, "Mother name is required"),
  guardianMobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid guardian mobile"),
  gender: z.enum(["male", "female", "other"]),
});

export const managerOnboardingSchema = z.object({
  name: z.string().trim().min(3, "Mess/Hostel name is required"),
  description: z.string().trim().max(1000).optional(),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("/images/"),
      "Image URL must start with https:// or /images/"
    ),
  city: z.string().trim().min(2, "City is required"),
  area: z.string().trim().min(2, "Area is required"),
  address: z.string().trim().min(5, "Address is required"),
  contactMobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid mobile number"),
  contactEmail: z.string().trim().email("Valid contact email is required"),
  genderType: z.enum(["male", "female", "coed"]),
  totalRooms: z.coerce.number().int().min(1, "At least 1 room"),
  messSize: z.coerce.number().int().min(1, "At least 1 member"),
  facilities: z.array(z.string()).default([]),
});

export const seatFormSchema = z.object({
  roomNo: z.string().trim().min(1, "Room number is required"),
  seatLabel: z.string().trim().min(1, "Seat label is required"),
  roomType: z.enum(["single", "shared_2", "shared_3", "shared_4", "dorm"]),
  monthlyRent: z.coerce.number().positive("Rent must be positive"),
  advanceDeposit: z.coerce.number().min(0, "Deposit cannot be negative"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => !v || v.startsWith("https://") || v.startsWith("/images/"),
      "Image URL must start with https:// or /images/"
    )
    .optional(),
  amenities: z.array(z.string()).default([]),
});
