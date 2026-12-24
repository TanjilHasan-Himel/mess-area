import { z } from "zod";

const TRUSTED_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
]);

export function isTrustedEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] || "";
  return (
    TRUSTED_DOMAINS.has(domain) ||
    domain.endsWith(".edu.bd") ||
    domain.endsWith(".ac.bd")
  );
}

export function normalizeBdMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits.slice(0, 11);
}

export function isValidBdMobile(raw: string): boolean {
  return /^01[3-9]\d{8}$/.test(normalizeBdMobile(raw));
}

export const bdMobileSchema = z
  .string()
  .trim()
  .transform(normalizeBdMobile)
  .refine(
    (v) => /^01[3-9]\d{8}$/.test(v),
    "Enter an exact 11-digit BD mobile (013–019XXXXXXXX)"
  );

export const trustedEmailSchema = z
  .string()
  .trim()
  .email("Enter a valid email")
  .refine(
    isTrustedEmail,
    "Use Gmail, Yahoo, Outlook, iCloud, Proton, or .edu.bd email"
  );

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  email: trustedEmailSchema,
  mobile: bdMobileSchema,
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
  presentAddress: z
    .string()
    .trim()
    .min(1, "Present address is required")
    .min(5, "Present address must be at least 5 characters"),
  permanentAddress: z
    .string()
    .trim()
    .min(1, "Permanent address is required")
    .min(5, "Permanent address must be at least 5 characters"),
  fatherName: z.string().trim().min(2, "Father name is required"),
  motherName: z.string().trim().min(2, "Mother name is required"),
  guardianMobile: bdMobileSchema,
  gender: z.enum(["male", "female", "other"]),
});

export const managerOnboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Mess/Hostel name is required")
    .min(3, "Mess/Hostel name must be at least 3 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .min(3, "Description must be at least 3 characters")
    .max(1000, "Description must be under 1000 characters"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("/images/"),
      "Please upload a hostel cover photo"
    ),
  city: z.string().trim().min(2, "City is required"),
  area: z.string().trim().min(2, "Area is required"),
  address: z
    .string()
    .trim()
    .min(1, "Address is required")
    .min(5, "Address must be at least 5 characters"),
  contactMobile: bdMobileSchema,
  contactEmail: trustedEmailSchema,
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
